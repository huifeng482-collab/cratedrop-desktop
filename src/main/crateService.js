const BASE_URL = 'https://www.cratedrop.app';
const LRCLIB_URL = 'https://lrclib.net/api';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

let fetchImpl = (...args) => fetch(...args);

function setFetchImpl(fn) {
  if (typeof fn === 'function') fetchImpl = fn;
}

async function fetchJson(url, extraHeaders = {}) {
  const res = await fetchImpl(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
      Referer: `${BASE_URL}/`,
      ...extraHeaders,
    },
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(
      res.status === 404
        ? '当前筛选条件暂无匹配唱片 (404)'
        : res.status === 429
          ? '请求过于频繁，请稍候再试 (429)'
          : `接口请求失败 (HTTP ${res.status})`,
    );
    err.status = res.status;
    err.body = text;
    throw err;
  }
  return JSON.parse(text);
}

async function fetchHtml(path) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const res = await fetchImpl(`${BASE_URL}${clean}`, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
      Referer: `${BASE_URL}/`,
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`页面加载失败 (HTTP ${res.status})`);
  return res.text();
}

async function fetchCrateDropAccount() {
  try {
    const [profileRes, subRes] = await Promise.all([
      fetchImpl(`${BASE_URL}/api/community/profile`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', Referer: `${BASE_URL}/` },
        signal: AbortSignal.timeout(12000),
      }).catch(() => null),
      fetchImpl(`${BASE_URL}/api/account/subscription`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', Referer: `${BASE_URL}/` },
        signal: AbortSignal.timeout(12000),
      }).catch(() => null),
    ]);

    let signedIn = false;
    let username = null;
    let displayName = null;
    let isPro = false;

    if (profileRes && profileRes.ok) {
      const p = await profileRes.json().catch(() => null);
      if (p?.profile || p?.user || p?.signedIn) {
        signedIn = true;
        username = p?.profile?.username || p?.username || null;
        displayName = p?.profile?.display_name || p?.displayName || username;
      }
    }

    if (subRes && subRes.ok) {
      const s = await subRes.json().catch(() => null);
      if (s && s.status && s.status !== 'anonymous') {
        signedIn = true;
      }
      if (s?.isPro || s?.active || s?.status === 'active' || s?.status === 'trialing') {
        signedIn = true;
        isPro = true;
      }
    }

    // 兜底用 /api/journey 返回的 signedIn 标记准确检测会话状态
    if (!signedIn) {
      const jRes = await fetchImpl(`${BASE_URL}/api/journey`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', Referer: `${BASE_URL}/` },
        signal: AbortSignal.timeout(10000),
      }).catch(() => null);
      if (jRes && jRes.ok) {
        const j = await jRes.json().catch(() => null);
        if (j?.signedIn) signedIn = true;
      }
    }

    return { signedIn, username, displayName, isPro };
  } catch {
    return { signedIn: false, username: null, displayName: null, isPro: false };
  }
}

function decodeHtmlEntities(input = '') {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function stripTags(input = '') {
  return input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseWeeklyCrateHtml(html) {
  const weekMatch = html.match(/Week of [A-Za-z0-9 ,]+/);
  const weekLabel = weekMatch ? weekMatch[0].trim() : '本周精选';
  const re =
    /<span[^>]*>(\d{2})<\/span>\s*<img[^>]*src="https:\/\/i\.ytimg\.com\/vi\/([a-zA-Z0-9_-]{11})\/[^"]*"[^>]*\/>\s*<div[^>]*>\s*<a[^>]*href="\/track\/([0-9a-f-]+)"[^>]*>([\s\S]*?)<\/a>\s*<p[^>]*>([\s\S]*?)<\/p>/g;
  const seen = new Set();
  const items = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    const trackId = m[3];
    if (seen.has(trackId)) continue;
    seen.add(trackId);
    const rawLink = decodeHtmlEntities(stripTags(m[4]));
    const meta = decodeHtmlEntities(stripTags(m[5]));
    const parts = rawLink.split(' · ');
    const artist = (parts[0] || '').trim();
    const title = (parts.slice(1).join(' · ') || rawLink).trim();
    items.push({
      index: Number.parseInt(m[1], 10) || items.length + 1,
      youtubeVideoId: m[2],
      trackId,
      artist,
      title,
      meta,
    });
  }
  return { weekLabel, items };
}

function parseOnThisDayHtml(html) {
  let heading = '历史上的今天';
  const items = [];
  const scriptRe = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = scriptRe.exec(html)) !== null) {
    const raw = m[1].trim();
    if (!raw.includes('ItemList')) continue;
    try {
      const root = JSON.parse(raw);
      if (root['@type'] !== 'ItemList') continue;
      if (root.name) heading = root.name;
      for (const el of root.itemListElement || []) {
        const item = el.item;
        if (!item) continue;
        const url = item.url || '';
        const relMatch = url.match(/discogs\.com\/release\/(\d+)/);
        const releaseId = relMatch ? Number.parseInt(relMatch[1], 10) : 0;
        const datePublished = item.datePublished || '';
        const year = Number.parseInt(datePublished.slice(0, 4), 10) || null;
        if (item.name && releaseId > 0) {
          items.push({
            position: el.position || items.length + 1,
            title: item.name.trim(),
            artist: item.byArtist?.name?.trim() || 'Unknown Artist',
            datePublished,
            year,
            discogsUrl: url,
            discogsReleaseId: releaseId,
          });
        }
      }
    } catch {
      // ignore invalid json-ld blocks
    }
  }
  items.sort((a, b) => (b.year || 0) - (a.year || 0));
  return { heading, items };
}

function parseStylesMapHtml(html) {
  const re = /href="\/discover\/style\/[^"]+">([^<]+)<\/a>/g;
  const set = new Set();
  let m;
  while ((m = re.exec(html)) !== null) {
    const val = decodeHtmlEntities(m[1]).trim();
    if (val && val.length <= 48) set.add(val);
  }
  return [...set];
}

function parseLabelsListHtml(html) {
  const re = /href="\/discover\/label\/[^"]+">([^<]+)<\/a>/g;
  const set = new Set();
  let m;
  while ((m = re.exec(html)) !== null) {
    const val = decodeHtmlEntities(m[1]).trim();
    if (val && val.length <= 64) set.add(val);
  }
  return [...set];
}

function parseTrackPageYoutubeId(html) {
  const m = html.match(/youtubeVideoId\\?"\s*:\s*\\?"([a-zA-Z0-9_-]{11})\\?"/);
  return m ? m[1] : null;
}

function parseCurrentJourneyWeek(html) {
  const m = html.match(/Stop\s+(\d+)\s+of\s+52/);
  return m ? Number.parseInt(m[1], 10) : null;
}

function buildDiscoverUrl(filter = {}, excludeReleaseIds = [], excludeVideoIds = []) {
  const params = new URLSearchParams();
  if (filter.genre) params.set('genre', filter.genre);
  if (filter.style) params.set('style', filter.style);
  if (filter.country) params.set('country', filter.country);
  if (filter.yearMin) params.set('yearMin', String(filter.yearMin));
  if (filter.yearMax) params.set('yearMax', String(filter.yearMax));
  if (filter.maxViews) params.set('maxViews', String(filter.maxViews));
  if (filter.format) params.set('format', filter.format);
  if (filter.label) params.set('label', filter.label);
  if (filter.artist) params.set('artist', filter.artist);
  if (filter.keywords) params.set('kw', filter.keywords);
  for (const id of (excludeReleaseIds || []).slice(-20)) {
    if (id > 0) params.append('exclude', String(id));
  }
  for (const vid of (excludeVideoIds || []).slice(-20)) {
    if (vid) params.append('exvid', vid);
  }
  const qs = params.toString();
  return qs ? `${BASE_URL}/api/discover?${qs}` : `${BASE_URL}/api/discover`;
}

async function discoverTrack(filter = {}, excludeReleaseIds = [], excludeVideoIds = []) {
  try {
    const data = await fetchJson(buildDiscoverUrl(filter, excludeReleaseIds, excludeVideoIds));
    if (data?.track) return data.track;
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  // 去掉排除列表重试
  try {
    const data = await fetchJson(buildDiscoverUrl(filter, [], []));
    if (data?.track) return data.track;
  } catch (e) {
    if (e.status !== 404 || !filter.style) throw e;
  }
  // 冷门 style 降级为关键词匹配
  if (filter.style) {
    const kwFilter = { ...filter, style: null, keywords: filter.style };
    const data = await fetchJson(buildDiscoverUrl(kwFilter, [], []));
    if (data?.track) return data.track;
  }
  throw new Error('当前条件暂无匹配唱片，请尝试放宽筛选或换个风格');
}

async function fetchDaily() {
  return fetchJson(`${BASE_URL}/api/daily`);
}

async function fetchFlip() {
  const data = await fetchJson(`${BASE_URL}/api/flip`);
  if (!data?.flip) throw new Error('本月采样挑战暂无数据');
  let track = null;
  if (data.flip.youtube_video_id) {
    try {
      const full = await fetchJson(`${BASE_URL}/api/tracks?v=${encodeURIComponent(data.flip.youtube_video_id)}`);
      track = full?.track || null;
    } catch {
      track = null;
    }
  }
  if (!track) {
    track = {
      id: data.flip.track_id || '',
      title: data.flip.title || '',
      artist: data.flip.artist || '',
      year: data.flip.year || null,
      youtubeVideoId: data.flip.youtube_video_id || '',
      discogsUrl: data.flip.discogs_url || null,
      coverImageUrl: data.flip.cover || null,
      genre: [],
      style: [],
    };
  }
  return { month: data.month || data.flip.month || '', track };
}

async function buildCrateRadio(seed) {
  const params = new URLSearchParams();
  if (seed.id) params.set('trackId', seed.id);
  if (seed.genre?.length) params.set('genre', JSON.stringify(seed.genre));
  if (seed.year) params.set('year', String(seed.year));
  if (seed.artist) params.set('artist', seed.artist);
  if (seed.label) params.set('label', seed.label);
  const qs = params.toString();

  const [r0, r1, r2] = await Promise.all([
    fetchJson(`${BASE_URL}/api/recommend?${qs}&drift=0`).catch(() => ({ tracks: [] })),
    fetchJson(`${BASE_URL}/api/recommend?${qs}&drift=1`).catch(() => ({ tracks: [] })),
    fetchJson(`${BASE_URL}/api/recommend?${qs}&drift=2`).catch(() => ({ tracks: [] })),
  ]);

  const used = new Set();
  const queue = [];
  const seedKey = seed.youtubeVideoId || seed.id;
  if (seedKey) used.add(seedKey);
  queue.push({ track: seed, driftLevel: 0 });

  const append = (list, maxCount, driftLevel) => {
    let added = 0;
    for (const t of list || []) {
      if (added >= maxCount) break;
      const k = t.youtubeVideoId || t.id;
      if (k && !used.has(k)) {
        used.add(k);
        queue.push({ track: t, driftLevel });
        added += 1;
      }
    }
  };

  append(r0.tracks, 2, 0);
  append(r1.tracks, 4, 1);
  append(r2.tracks, 3, 2);

  let tries = 0;
  const primaryGenre = seed.genre?.[0] || null;
  while (queue.length < 10 && tries < 6) {
    tries += 1;
    const driftLevel = queue.length < 3 ? 0 : queue.length < 7 ? 1 : 2;
    const f =
      driftLevel === 0
        ? { genre: primaryGenre, style: seed.style?.[0] || null, yearMin: seed.year ? seed.year - 5 : null, yearMax: seed.year ? seed.year + 5 : null }
        : driftLevel === 1
          ? { genre: primaryGenre, yearMin: seed.year ? seed.year - 10 : null, yearMax: seed.year ? seed.year + 10 : null }
          : { genre: primaryGenre };
    try {
      const extra = await discoverTrack(f, [], [...used]);
      const k = extra.youtubeVideoId || extra.id;
      if (k && !used.has(k)) {
        used.add(k);
        queue.push({ track: extra, driftLevel });
      }
    } catch {
      break;
    }
  }
  return queue;
}

async function fetchReleaseDetail(discogsReleaseId) {
  return fetchJson(`${BASE_URL}/api/release/${discogsReleaseId}`);
}

async function resolveOnThisDayItem(item) {
  const [playback, detail] = await Promise.all([
    fetchJson(`${BASE_URL}/api/release/${item.discogsReleaseId}?playback=1`).catch(() => null),
    fetchJson(`${BASE_URL}/api/release/${item.discogsReleaseId}`).catch(() => null),
  ]);
  let videoId = playback?.ids?.[0] || '';
  if (!videoId) {
    const q = `${item.artist} ${item.title}`.trim();
    const sr = await fetchJson(`${BASE_URL}/api/search/tracks?q=${encodeURIComponent(q)}`).catch(() => null);
    videoId = sr?.tracks?.[0]?.videoId || '';
  }
  if (!videoId) throw new Error('该历史唱片暂无可播放 YouTube 音源');
  return {
    id: `otd_${item.discogsReleaseId}`,
    discogsReleaseId: item.discogsReleaseId,
    title: detail?.title || item.title,
    artist: detail?.artists?.map((a) => a.name).join(', ') || item.artist,
    year: detail?.year || item.year,
    genre: detail?.genres?.length ? detail.genres : playback?.genres || [],
    style: detail?.styles?.length ? detail.styles : playback?.styles || [],
    country: detail?.country || null,
    label: detail?.labels?.[0]?.name || null,
    catalogNumber: detail?.labels?.[0]?.catno || null,
    format: detail?.formats?.[0]?.name || 'Vinyl',
    youtubeVideoId: videoId,
    discogsUrl: item.discogsUrl,
    coverImageUrl: detail?.images?.[0]?.uri || null,
    thumbnailUrl: detail?.images?.[0]?.uri150 || null,
  };
}

async function resolveWeeklyItem(item) {
  try {
    const res = await fetchJson(`${BASE_URL}/api/tracks?v=${encodeURIComponent(item.youtubeVideoId)}`);
    if (res?.track) return res.track;
  } catch {
    // fallback below
  }
  const ym = (item.meta || '').match(/\b(19\d{2}|20\d{2})\b/);
  return {
    id: item.trackId,
    title: item.title,
    artist: item.artist,
    year: ym ? Number.parseInt(ym[1], 10) : null,
    youtubeVideoId: item.youtubeVideoId,
    genre: [],
    style: [],
  };
}

async function fetchRising() {
  return fetchJson(`${BASE_URL}/api/pro/rising`);
}

async function resolveRisingItem(item) {
  let vid = null;
  if (item.id) {
    try {
      const html = await fetchHtml(`/track/${item.id}`);
      vid = parseTrackPageYoutubeId(html);
    } catch {
      vid = null;
    }
  }
  if (vid) {
    try {
      const full = await fetchJson(`${BASE_URL}/api/tracks?v=${encodeURIComponent(vid)}`);
      if (full?.track) return full.track;
    } catch {
      // fallback below
    }
    return {
      id: item.id,
      title: item.title,
      artist: item.artist,
      year: item.year,
      country: item.country,
      style: item.style || [],
      genre: [],
      coverImageUrl: item.cover || null,
      youtubeVideoId: vid,
    };
  }
  const sr = await fetchJson(`${BASE_URL}/api/search/tracks?q=${encodeURIComponent(`${item.artist} ${item.title}`)}`);
  const hit = sr?.tracks?.[0];
  if (!hit?.videoId) throw new Error('未能解析该飙升唱片的播放音源');
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    year: item.year,
    country: item.country,
    style: item.style || [],
    genre: [],
    coverImageUrl: item.cover || hit.thumbnail || null,
    youtubeVideoId: hit.videoId,
  };
}

function cleanLyricsQueryPart(str = '') {
  return str
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s*\/\s*.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchLyrics(artist = '', title = '') {
  const cleanArtist = cleanLyricsQueryPart(artist);
  const cleanTitle = cleanLyricsQueryPart(title);
  if (!cleanTitle) {
    return { status: 'empty', instrumental: false, syncedLyrics: null, plainLyrics: null };
  }

  // 1. 尝试精准查询
  try {
    const exactUrl = `${LRCLIB_URL}/get?artist_name=${encodeURIComponent(cleanArtist)}&track_name=${encodeURIComponent(cleanTitle)}`;
    const exact = await fetchJson(exactUrl, { 'User-Agent': 'CrateDropDesktop/1.0' });
    if (exact && (exact.syncedLyrics || exact.plainLyrics || exact.instrumental)) {
      return {
        status: 'found',
        instrumental: !!exact.instrumental && !exact.syncedLyrics && !exact.plainLyrics,
        syncedLyrics: exact.syncedLyrics || null,
        plainLyrics: exact.plainLyrics || null,
        sourceTrack: `${exact.artistName || cleanArtist} - ${exact.trackName || cleanTitle}`,
      };
    }
  } catch {
    // fall through to search
  }

  // 2. 模糊检索择优（优先带 syncedLyrics 的结果）
  try {
    const q = [cleanArtist, cleanTitle].filter(Boolean).join(' ');
    const list = await fetchJson(`${LRCLIB_URL}/search?q=${encodeURIComponent(q)}`, {
      'User-Agent': 'CrateDropDesktop/1.0',
    });
    if (Array.isArray(list) && list.length > 0) {
      const best =
        list.find((x) => x.syncedLyrics) ||
        list.find((x) => x.plainLyrics) ||
        list.find((x) => x.instrumental) ||
        list[0];
      if (best) {
        return {
          status: 'found',
          instrumental: !!best.instrumental && !best.syncedLyrics && !best.plainLyrics,
          syncedLyrics: best.syncedLyrics || null,
          plainLyrics: best.plainLyrics || null,
          sourceTrack: `${best.artistName || cleanArtist} - ${best.trackName || cleanTitle}`,
        };
      }
    }
  } catch {
    // ignore
  }

  return { status: 'not_found', instrumental: false, syncedLyrics: null, plainLyrics: null };
}

module.exports = {
  BASE_URL,
  setFetchImpl,
  fetchCrateDropAccount,
  discoverTrack,
  fetchDaily,
  fetchFlip,
  buildCrateRadio,
  fetchReleaseDetail,
  fetchRising,
  resolveRisingItem,
  resolveWeeklyItem,
  resolveOnThisDayItem,
  fetchLyrics,
  fetchHtml,
  parseWeeklyCrateHtml,
  parseOnThisDayHtml,
  parseStylesMapHtml,
  parseLabelsListHtml,
  parseTrackPageYoutubeId,
  parseCurrentJourneyWeek,
};
