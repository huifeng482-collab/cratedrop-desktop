import {
  CURATED_LABELS,
  CURATED_STYLES,
  JOURNEY_52_STOPS,
  filterSummaryText,
  formatDuration,
  trackSubtitleLine,
  translateCountry,
  translateStyleShort,
} from './catalog.js';
import { findActiveLyricIndex, parseLrc } from './lyrics.js';
import { renderMenuView } from './menuViews.js';
import { OscilloscopeEngine } from './oscilloscope.js';

const api = window.crateApi;
const osc = new OscilloscopeEngine();

const state = {
  store: {
    favorites: [],
    history: [],
    notes: [],
    journeyStamps: {},
    preferences: {
      immersiveDelaySeconds: 12,
      autoPlayNext: true,
      dailyPopupEnabled: true,
      lastDailyPopupDate: null,
      youtubeSignedInHint: false,
      crateDropSignedInHint: false,
      crateDropLabel: null,
      leftVisualMode: 'cover',
      oscMode: 'wave',
      savedFilter: {
        genre: 'Jazz',
        style: null,
        yearMin: 1960,
        yearMax: 1975,
        country: null,
        maxViews: 5000,
        format: null,
        label: null,
        keywords: null,
      },
      randomStyleStrategy: 'LOCKED',
      lockedRandomStyle: 'Modal',
    },
  },
  mode: { type: 'FILTERED' },
  currentTrack: null,
  releaseDetail: null,
  isLoadingReleaseDetail: false,
  isDigging: false,
  notice: '',
  rightTab: 'lyrics', // 'lyrics' | 'archive'
  lyrics: { status: 'idle', lines: [], plain: null, instrumental: false, activeIndex: -1 },
  isImmersive: false,
  menuDest: null,
  dailyModalData: null,
  showVideoOverlay: false,
  seenReleaseIds: [],
  seenVideoIds: [],
  radioQueue: [],
  radioIndex: 0,
  isBuildingRadio: false,
  weeklyTitle: '',
  weeklyItems: [],
  weeklyIndex: 0,
  isLoadingWeekly: false,
  onThisDayHeading: '',
  onThisDayItems: [],
  onThisDayIndex: 0,
  isLoadingOnThisDay: false,
  journeyStops: [...JOURNEY_52_STOPS],
  risingTotal: 0,
  risingItems: [],
  isLoadingRising: false,
  allStyles: [...CURATED_STYLES],
  allLabels: CURATED_LABELS.map((l) => l.name),
  player: {
    apiReady: false,
    ready: false,
    isPlaying: false,
    isBuffering: false,
    currentSeconds: 0,
    durationSeconds: 0,
    volume: 85,
    pendingVideoId: null,
    pendingAutoPlay: false,
  },
};

// ---- DOM 引用 ----
const el = {
  app: document.getElementById('app'),
  statusFilterBtn: document.getElementById('statusFilterBtn'),
  statusLabel: document.getElementById('statusLabel'),
  exitModeBtn: document.getElementById('exitModeBtn'),
  openMenuBtn: document.getElementById('openMenuBtn'),
  immersiveToggleBtn: document.getElementById('immersiveToggleBtn'),
  exitImmersiveFloat: document.getElementById('exitImmersiveFloat'),
  winMinBtn: document.getElementById('winMinBtn'),
  winMaxBtn: document.getElementById('winMaxBtn'),
  winCloseBtn: document.getElementById('winCloseBtn'),
  coverView: document.getElementById('coverView'),
  coverImg: document.getElementById('coverImg'),
  coverPlaceholder: document.getElementById('coverPlaceholder'),
  oscView: document.getElementById('oscView'),
  oscCanvas: document.getElementById('oscCanvas'),
  modeCoverBtn: document.getElementById('modeCoverBtn'),
  modeOscBtn: document.getElementById('modeOscBtn'),
  leftMetaLine: document.getElementById('leftMetaLine'),
  immTitle: document.getElementById('immTitle'),
  immArtist: document.getElementById('immArtist'),
  trackTitle: document.getElementById('trackTitle'),
  trackSubtitle: document.getElementById('trackSubtitle'),
  noticeBar: document.getElementById('noticeBar'),
  rightLyricsTab: document.getElementById('rightLyricsTab'),
  rightInfoTab: document.getElementById('rightInfoTab'),
  lyricsPane: document.getElementById('lyricsPane'),
  lyricsScroll: document.getElementById('lyricsScroll'),
  lyricBaselineCanvas: document.getElementById('lyricBaselineCanvas'),
  archivePane: document.getElementById('archivePane'),
  archiveContent: document.getElementById('archiveContent'),
  seekCanvas: document.getElementById('seekCanvas'),
  timeCurrent: document.getElementById('timeCurrent'),
  timeDuration: document.getElementById('timeDuration'),
  dockTitle: document.getElementById('dockTitle'),
  dockArtist: document.getElementById('dockArtist'),
  favBtn: document.getElementById('favBtn'),
  favStar: document.getElementById('favStar'),
  favLabel: document.getElementById('favLabel'),
  playPauseBtn: document.getElementById('playPauseBtn'),
  playGlyph: document.getElementById('playGlyph'),
  playLabel: document.getElementById('playLabel'),
  digBtn: document.getElementById('digBtn'),
  digText: document.getElementById('digText'),
  volMuteBtn: document.getElementById('volMuteBtn'),
  volumeCanvas: document.getElementById('volumeCanvas'),
  volReadout: document.getElementById('volReadout'),
  ytOpenBtn: document.getElementById('ytOpenBtn'),
  toggleVideoBtn: document.getElementById('toggleVideoBtn'),
  menuOverlay: document.getElementById('menuOverlay'),
  menuBackBtn: document.getElementById('menuBackBtn'),
  menuHeading: document.getElementById('menuHeading'),
  menuSubheading: document.getElementById('menuSubheading'),
  menuCloseBtn: document.getElementById('menuCloseBtn'),
  menuBody: document.getElementById('menuBody'),
  ytHostWrapper: document.getElementById('ytHostWrapper'),
  ytOverlayHeader: document.getElementById('ytOverlayHeader'),
  ytReloadBtn: document.getElementById('ytReloadBtn'),
  ytHideBtn: document.getElementById('ytHideBtn'),
  ytPlayerMount: document.getElementById('ytPlayerMount'),
  dailyModalOverlay: document.getElementById('dailyModalOverlay'),
  dailyModalDate: document.getElementById('dailyModalDate'),
  dailyModalCloseBtn: document.getElementById('dailyModalCloseBtn'),
  dailyModalCover: document.getElementById('dailyModalCover'),
  dailyModalCoverPlaceholder: document.getElementById('dailyModalCoverPlaceholder'),
  dailyModalTitle: document.getElementById('dailyModalTitle'),
  dailyModalMeta: document.getElementById('dailyModalMeta'),
  dailyModalLabel: document.getElementById('dailyModalLabel'),
  dailyModalSkipBtn: document.getElementById('dailyModalSkipBtn'),
  dailyModalPlayBtn: document.getElementById('dailyModalPlayBtn'),
};

function trackKey(track) {
  if (!track) return '';
  return track.id || track.youtubeVideoId || `rel_${track.discogsReleaseId || 0}`;
}

function bestCoverUrl(track) {
  if (!track) return '';
  return (
    track.coverImageUrl ||
    track.thumbnailUrl ||
    (track.youtubeVideoId ? `https://i.ytimg.com/vi/${track.youtubeVideoId}/hqdefault.jpg` : '')
  );
}

function persistStore() {
  api.saveStore(state.store);
}

function modeStatusLabel() {
  const m = state.mode;
  switch (m.type) {
    case 'FILTERED':
      return filterSummaryText(state.store.preferences.savedFilter);
    case 'RANDOM_STYLE':
      return m.strategy === 'LOCKED'
        ? `随机风格 · ${translateStyleShort(m.style)}`
        : `随机风格 · 每次切换 · ${translateStyleShort(m.style)}`;
    case 'DIG_DEEPER': {
      const dimZh = { ARTIST: '同艺人', PRODUCER: '同制作人', LABEL: '同厂牌', STYLE: '相似风格' }[m.dimension] || '深挖';
      return `深挖 · ${dimZh} · ${m.target}`;
    }
    case 'CRATE_RADIO': {
      const i = String(state.radioIndex + 1).padStart(2, '0');
      const total = String(state.radioQueue.length).padStart(2, '0');
      return `电台 · ${i}/${total} · ${m.seedTitle}`;
    }
    case 'TODAY_DIG':
      return `今日一碟 · ${m.date || 'TODAY'}`;
    case 'ON_THIS_DAY':
      return `历史上的今天 · ${m.dateLabel}`;
    case 'WEEKLY_CRATE':
      return `本周唱片箱 · ${String(state.weeklyIndex + 1).padStart(2, '0')}/${String(state.weeklyItems.length).padStart(2, '0')}`;
    case 'JOURNEY':
      return `环球之旅 · 第${String(m.stop.week).padStart(2, '0')}站 · ${m.stop.titleZh}`;
    case 'SAMPLE_FLIP':
      return `月度采样 · ${m.month}`;
    case 'RISING':
      return `飙升榜 · ${m.label}`;
    case 'LABEL':
      return `厂牌 · ${m.label}`;
    case 'WORLD_DECADE':
      return `年代地图 · ${m.decade}s · ${translateCountry(m.country)}`;
    default:
      return filterSummaryText(state.store.preferences.savedFilter);
  }
}

// ---- YouTube IFrame 播放器（按需懒创建 + 防死锁） ----
let ytPlayer = null;
let ytProgressTimer = null;

function initYoutubeApiScript() {
  window.onYouTubeIframeAPIReady = () => {
    state.player.apiReady = true;
    if (state.player.pendingVideoId) {
      loadYoutubeVideo(state.player.pendingVideoId, state.player.pendingAutoPlay);
    }
  };
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  tag.async = true;
  tag.onerror = () => {
    setNotice('无法连接 YouTube 播放器脚本，请检查网络环境');
  };
  document.head.appendChild(tag);
}

function createYoutubePlayer(videoId, autoPlay) {
  if (!window.YT?.Player || !videoId) return;
  el.ytPlayerMount.innerHTML = '<div id="ytInnerPlayer"></div>';
  state.player.ready = false;

  ytPlayer = new window.YT.Player('ytInnerPlayer', {
    width: '100%',
    height: '100%',
    videoId,
    host: 'https://www.youtube.com',
    playerVars: {
      autoplay: autoPlay ? 1 : 0,
      controls: 1,
      disablekb: 1,
      fs: 0,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      iv_load_policy: 3,
      enablejsapi: 1,
      origin: window.location.origin,
    },
    events: {
      onReady: (ev) => {
        state.player.ready = true;
        try {
          ev.target.unMute();
          ev.target.setVolume(state.player.volume);
        } catch {}
        startProgressTicker();
        if (state.player.pendingAutoPlay) {
          try { ev.target.playVideo(); } catch {}
        }
      },
      onStateChange: (ev) => {
        const code = ev.data;
        state.player.isPlaying = code === 1;
        state.player.isBuffering = code === 3;
        osc.setPlaybackState({ isPlaying: state.player.isPlaying, volume: state.player.volume / 100 });
        if (code === 1) {
          setNotice('');
          scheduleImmersiveTimer();
        } else if (code === 2 || code === 0) {
          clearImmersiveTimer();
        }
        if (
          code === 0 &&
          (state.store.preferences.autoPlayNext !== false ||
            state.mode.type === 'CRATE_RADIO' ||
            state.mode.type === 'WEEKLY_CRATE')
        ) {
          digNext(true);
        }
        renderControls();
      },
      onError: (ev) => {
        state.player.isPlaying = false;
        state.player.isBuffering = false;
        const map = {
          100: '该曲目已被 YouTube 移除或设为私密',
          101: '版权方禁止嵌入播放，请点击右下角「YouTube ↗」打开',
          150: '版权方禁止嵌入播放，请点击右下角「YouTube ↗」打开',
          153: '来源校验异常 (Error 153)，点击「画面」或「重载」重试',
        };
        setNotice(map[ev.data] || `YouTube 播放异常 (错误码 ${ev.data})`);
        renderControls();
      },
    },
  });
}

function loadYoutubeVideo(videoId, autoPlay = true) {
  if (!videoId) return;
  state.player.pendingVideoId = videoId;
  state.player.pendingAutoPlay = !!autoPlay;
  state.player.currentSeconds = 0;
  state.player.durationSeconds = 0;
  state.player.isPlaying = false;
  state.player.isBuffering = !!autoPlay;
  osc.setPlaybackState({ isPlaying: false, volume: state.player.volume / 100 });
  renderControls();
  drawSeekBar();

  if (!state.player.apiReady) return;
  if (!ytPlayer) {
    createYoutubePlayer(videoId, autoPlay);
    return;
  }
  if (!state.player.ready) return;
  try {
    ytPlayer.unMute();
    ytPlayer.setVolume(state.player.volume);
    if (autoPlay) ytPlayer.loadVideoById(videoId);
    else ytPlayer.cueVideoById(videoId);
  } catch {
    createYoutubePlayer(videoId, autoPlay);
  }
}

function togglePlayPause() {
  onUserActivity();
  const vid = state.currentTrack?.youtubeVideoId || state.player.pendingVideoId;
  if (!vid) return;

  if (state.player.isPlaying) {
    state.player.pendingAutoPlay = false;
    try { ytPlayer?.pauseVideo(); } catch {}
    return;
  }

  state.player.pendingAutoPlay = true;
  if (!ytPlayer || !state.player.ready) {
    loadYoutubeVideo(vid, true);
    return;
  }
  try {
    ytPlayer.unMute();
    ytPlayer.setVolume(state.player.volume);
    const st = ytPlayer.getPlayerState?.();
    if (st === -1 || st === 5 || st === 0) {
      ytPlayer.loadVideoById(vid);
    } else {
      ytPlayer.playVideo();
    }
  } catch {
    createYoutubePlayer(vid, true);
  }
}

function seekToSeconds(sec) {
  const clamped = Math.max(0, Math.min(state.player.durationSeconds || sec, sec));
  state.player.currentSeconds = clamped;
  try { ytPlayer?.seekTo(clamped, true); } catch {}
  drawSeekBar();
  syncActiveLyric();
}

function startProgressTicker() {
  if (ytProgressTimer) clearInterval(ytProgressTimer);
  ytProgressTimer = setInterval(() => {
    if (!ytPlayer || !state.player.ready) return;
    try {
      const cur = ytPlayer.getCurrentTime?.() || 0;
      const dur = ytPlayer.getDuration?.() || 0;
      state.player.currentSeconds = cur;
      if (dur > 0) state.player.durationSeconds = dur;
      drawSeekBar();
      syncActiveLyric();
    } catch {}
  }, 250);
}

// ---- 工业风精细刻度进度条 Canvas ----
let isDraggingSeek = false;

function drawSeekBar() {
  const canvas = el.seekCanvas;
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const baselineY = rect.height * 0.74;
  const ticks = 60;
  for (let i = 0; i <= ticks; i += 1) {
    const x = (i / ticks) * rect.width;
    const major = i % 5 === 0;
    const len = major ? 9 : 4.5;
    ctx.strokeStyle = major ? 'rgba(122, 119, 112, 0.65)' : '#D6D2C8';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, baselineY - 2 - len);
    ctx.lineTo(x, baselineY - 2);
    ctx.stroke();
  }

  // 底轨
  ctx.strokeStyle = '#C4BFB4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, baselineY);
  ctx.lineTo(rect.width, baselineY);
  ctx.stroke();

  const dur = state.player.durationSeconds || 0;
  const frac = dur > 0 ? Math.max(0, Math.min(1, state.player.currentSeconds / dur)) : 0;
  const thumbX = frac * rect.width;

  // 已播轨
  ctx.strokeStyle = '#1E1E1D';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, baselineY);
  ctx.lineTo(thumbX, baselineY);
  ctx.stroke();

  // 黑色细竖块游标
  const tw = 4;
  const th = 12;
  ctx.fillStyle = '#1E1E1D';
  ctx.fillRect(Math.max(0, Math.min(rect.width - tw, thumbX - tw / 2)), baselineY - th / 2, tw, th);

  ctx.restore();

  el.timeCurrent.textContent = formatDuration(state.player.currentSeconds);
  el.timeDuration.textContent = dur > 0 ? formatDuration(dur) : '--:--';
}

// ---- 工业风精细刻度音量推子 Canvas（与进度条同款拟物精密刻度） ----
let isDraggingVol = false;
let lastNonZeroVolume = 85;

function setVolumeLevel(nextVol) {
  const v = Math.max(0, Math.min(100, Math.round(nextVol)));
  if (v > 0) lastNonZeroVolume = v;
  state.player.volume = v;
  osc.setPlaybackState({ isPlaying: state.player.isPlaying, volume: v / 100 });
  try {
    if (v === 0) {
      ytPlayer?.mute();
    } else {
      ytPlayer?.unMute();
      ytPlayer?.setVolume(v);
    }
  } catch {}
  drawVolumeRuler();
}

function drawVolumeRuler() {
  const canvas = el.volumeCanvas;
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const baselineY = rect.height * 0.72;
  const ticks = 20;
  for (let i = 0; i <= ticks; i += 1) {
    const x = (i / ticks) * rect.width;
    const major = i % 5 === 0;
    const len = major ? 7.5 : 4;
    ctx.strokeStyle = major ? 'rgba(122, 119, 112, 0.72)' : '#D6D2C8';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, baselineY - 2.5 - len);
    ctx.lineTo(x, baselineY - 2.5);
    ctx.stroke();
  }

  // 平直细凹轨道
  ctx.strokeStyle = '#C4BFB4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, baselineY);
  ctx.lineTo(rect.width, baselineY);
  ctx.stroke();

  const frac = Math.max(0, Math.min(1, state.player.volume / 100));
  const thumbX = frac * rect.width;

  // 激活音量轨
  ctx.strokeStyle = state.player.volume === 0 ? '#9D9990' : '#1E1E1D';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(0, baselineY);
  ctx.lineTo(thumbX, baselineY);
  ctx.stroke();

  // 博朗拟物推子块（带极细高光刻槽线）
  const tw = 6;
  const th = 12;
  const tx = Math.max(0, Math.min(rect.width - tw, thumbX - tw / 2));
  const ty = baselineY - th / 2;
  ctx.fillStyle = state.player.volume === 0 ? '#7A7770' : '#1E1E1D';
  ctx.fillRect(tx, ty, tw, th);
  // 推子中线微白刻槽
  ctx.fillStyle = state.player.volume === 0 ? '#D9381E' : '#F2EFE9';
  ctx.fillRect(tx + 2.5, ty + 2, 1, th - 4);

  ctx.restore();

  el.volReadout.textContent = String(state.player.volume).padStart(2, '0');
  el.volMuteBtn.classList.toggle('muted', state.player.volume === 0);
}

function bindVolumeInteraction() {
  const calcVol = (clientX) => {
    const rect = el.volumeCanvas.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return frac * 100;
  };
  el.volumeCanvas.addEventListener('mousedown', (e) => {
    isDraggingVol = true;
    onUserActivity();
    setVolumeLevel(calcVol(e.clientX));
  });
  window.addEventListener('mousemove', (e) => {
    if (!isDraggingVol) return;
    setVolumeLevel(calcVol(e.clientX));
  });
  window.addEventListener('mouseup', () => {
    isDraggingVol = false;
  });
  el.volumeCanvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      onUserActivity();
      const delta = e.deltaY < 0 ? 5 : -5;
      setVolumeLevel(state.player.volume + delta);
    },
    { passive: false },
  );
  el.volMuteBtn.onclick = () => {
    onUserActivity();
    if (state.player.volume > 0) {
      setVolumeLevel(0);
    } else {
      setVolumeLevel(lastNonZeroVolume || 85);
    }
  };
}

function bindSeekInteraction() {
  const calcSec = (clientX) => {
    const rect = el.seekCanvas.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return frac * (state.player.durationSeconds || 0);
  };
  el.seekCanvas.addEventListener('mousedown', (e) => {
    isDraggingSeek = true;
    onUserActivity();
    if (state.player.durationSeconds > 0) seekToSeconds(calcSec(e.clientX));
  });
  window.addEventListener('mousemove', (e) => {
    if (!isDraggingSeek) return;
    if (state.player.durationSeconds > 0) seekToSeconds(calcSec(e.clientX));
  });
  window.addEventListener('mouseup', () => {
    isDraggingSeek = false;
  });
}

// ---- 歌词加载与实时滚动同步 ----
async function loadLyricsForTrack(track) {
  state.lyrics = { status: 'loading', lines: [], plain: null, instrumental: false, activeIndex: -1 };
  renderLyricsPane();
  if (!track) return;

  try {
    const res = await api.fetchLyrics(track.artist || '', track.title || '');
    if (trackKey(state.currentTrack) !== trackKey(track)) return;
    const synced = parseLrc(res?.syncedLyrics || '');
    state.lyrics = {
      status: res?.status || 'not_found',
      lines: synced,
      plain: res?.plainLyrics || null,
      instrumental: !!res?.instrumental,
      activeIndex: -1,
    };
  } catch {
    state.lyrics = { status: 'not_found', lines: [], plain: null, instrumental: false, activeIndex: -1 };
  }
  renderLyricsPane();
  syncActiveLyric();
}

function renderLyricsPane() {
  const { status, lines, plain, instrumental } = state.lyrics;
  if (status === 'loading') {
    el.lyricsScroll.innerHTML = '<div class="lyric-empty mono">正在检索同步歌词…</div>';
    return;
  }
  if (lines.length > 0) {
    el.lyricsScroll.innerHTML = lines
      .map((l, i) => `<div class="lyric-line" data-lidx="${i}" data-ltime="${l.time}">${l.text.replace(/</g, '&lt;')}</div>`)
      .join('');
    el.lyricsScroll.querySelectorAll('[data-ltime]').forEach((node) => {
      node.addEventListener('click', () => {
        const sec = Number.parseFloat(node.dataset.ltime);
        if (!Number.isNaN(sec)) seekToSeconds(sec);
      });
    });
    return;
  }
  if (plain) {
    el.lyricsScroll.innerHTML = `<div class="lyric-plain">${plain.replace(/</g, '&lt;')}</div>`;
    return;
  }
  if (instrumental) {
    el.lyricsScroll.innerHTML = `
      <div class="lyric-empty">
        <div>纯器乐作品，请静心欣赏</div>
        <div class="lyric-empty-sub mono">INSTRUMENTAL · 可将左侧切换为「示波器」观赏实时音频波形</div>
      </div>
    `;
    return;
  }
  el.lyricsScroll.innerHTML = `
    <div class="lyric-empty">
      <div>该冷门唱片暂未收录歌词</div>
      <div class="lyric-empty-sub mono">NO LYRICS RECORDED · 多数爵士与黑胶器乐无歌词，可切换左侧「示波器」或查看「档案」</div>
    </div>
  `;
}

function syncActiveLyric() {
  if (state.lyrics.lines.length === 0) return;
  const idx = findActiveLyricIndex(state.lyrics.lines, state.player.currentSeconds);
  if (idx === state.lyrics.activeIndex) return;
  state.lyrics.activeIndex = idx;

  const nodes = el.lyricsScroll.querySelectorAll('.lyric-line');
  nodes.forEach((n, i) => {
    n.classList.toggle('active', i === idx);
    n.classList.toggle('past', idx >= 0 && i < idx);
  });

  if (idx >= 0 && nodes[idx]) {
    const activeNode = nodes[idx];
    const targetScroll = activeNode.offsetTop - el.lyricsScroll.clientHeight * 0.36;
    el.lyricsScroll.scrollTo({ top: Math.max(0, targetScroll), behavior: 'smooth' });
  }
}

// ---- 原碟档案视图（点击副信息右侧极轻「档案」时展示） ----
async function ensureReleaseDetail() {
  const relId = state.currentTrack?.discogsReleaseId;
  if (!relId || state.releaseDetail?.id === relId) return;
  state.isLoadingReleaseDetail = true;
  renderArchivePane();
  try {
    state.releaseDetail = await api.fetchRelease(relId);
  } catch {
    state.releaseDetail = null;
  } finally {
    state.isLoadingReleaseDetail = false;
    renderArchivePane();
    if (state.menuDest === 'DIG_DEEPER') refreshMenu();
  }
}

function renderArchivePane() {
  const t = state.currentTrack;
  const d = state.releaseDetail;
  if (!t) {
    el.archiveContent.innerHTML = '<div class="lyric-empty">暂无唱片档案</div>';
    return;
  }
  const credits = (d?.extraartists || []).slice(0, 6).map((c) => `${c.role}: ${c.name}`).join('  /  ');
  const tracks = d?.tracklist || [];

  el.archiveContent.innerHTML = `
    <div class="archive-meta-row">
      <div>厂牌：${(t.label || d?.labels?.[0]?.name || '—').replace(/</g, '&lt;')} ${t.catalogNumber ? `· ${t.catalogNumber}` : ''}</div>
      <div>流派与风格：${([...(t.genre || []), ...(t.style || [])].map(translateStyleShort).join(' / ') || '—').replace(/</g, '&lt;')}</div>
      ${credits ? `<div>演职员：${credits.replace(/</g, '&lt;')}</div>` : ''}
    </div>
    ${
      state.isLoadingReleaseDetail
        ? '<div class="lyric-empty mono">正在加载原碟曲目表…</div>'
        : tracks.length === 0
          ? '<div class="lyric-empty-sub" style="padding-top:16px;">该版本暂未收录完整分轨曲目表。</div>'
          : tracks
              .map(
                (tr) => `
                  <div class="archive-track-row">
                    <span class="archive-pos mono">${(tr.position || '').replace(/</g, '&lt;')}</span>
                    <span class="archive-name">${(tr.title || '').replace(/</g, '&lt;')}</span>
                    <span class="archive-dur mono">${(tr.duration || '').replace(/</g, '&lt;')}</span>
                  </div>
                `,
              )
              .join('')
    }
  `;
}

// ---- 核心 DIG 与唱片呈现 ----
function markSeen(track) {
  if (track.discogsReleaseId > 0) state.seenReleaseIds.push(track.discogsReleaseId);
  if (track.youtubeVideoId) state.seenVideoIds.push(track.youtubeVideoId);
  state.seenReleaseIds = state.seenReleaseIds.slice(-40);
  state.seenVideoIds = state.seenVideoIds.slice(-40);
}

function presentTrack(track, autoPlay = true) {
  markSeen(track);
  state.currentTrack = track;
  state.releaseDetail = null;
  state.isDigging = false;
  setNotice('');

  // 记录本地听歌历史
  const key = trackKey(track);
  state.store.history = [track, ...state.store.history.filter((x) => trackKey(x) !== key)].slice(0, 120);
  if (state.mode.type === 'JOURNEY') {
    state.store.journeyStamps[state.mode.stop.week] = {
      trackKey: key,
      title: track.title,
      artist: track.artist,
      at: Date.now(),
    };
  }
  persistStore();

  renderAll();
  loadYoutubeVideo(track.youtubeVideoId, autoPlay);
  loadLyricsForTrack(track);
  if (state.rightTab === 'archive') ensureReleaseDetail();
}

function pickRandomStyle(exclude) {
  const pool = state.allStyles.length ? state.allStyles : CURATED_STYLES;
  if (pool.length <= 1) return pool[0] || 'Modal';
  let picked = pool[Math.floor(Math.random() * pool.length)];
  for (let i = 0; i < 6 && picked === exclude; i += 1) {
    picked = pool[Math.floor(Math.random() * pool.length)];
  }
  return picked;
}

async function digNext(autoPlay = true) {
  if (state.isDigging) return;
  onUserActivity();
  state.isDigging = true;
  setNotice('');
  renderControls();

  try {
    let track = null;
    const m = state.mode;
    if (m.type === 'FILTERED') {
      track = await api.discover({
        filter: state.store.preferences.savedFilter,
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    } else if (m.type === 'RANDOM_STYLE') {
      let style = m.style;
      if (m.strategy === 'EVERY_DIG') {
        style = pickRandomStyle(style);
        state.mode = { type: 'RANDOM_STYLE', strategy: 'EVERY_DIG', style };
        state.store.preferences.lockedRandomStyle = style;
        persistStore();
      }
      track = await api.discover({
        filter: { style },
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    } else if (m.type === 'DIG_DEEPER') {
      const f =
        m.dimension === 'ARTIST'
          ? { artist: m.target }
          : m.dimension === 'LABEL'
            ? { label: m.target }
            : m.dimension === 'STYLE'
              ? { style: m.target, yearMin: m.baseYear ? m.baseYear - 8 : null, yearMax: m.baseYear ? m.baseYear + 8 : null }
              : { keywords: m.target, genre: m.baseGenre || null };
      track = await api.discover({
        filter: f,
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    } else if (m.type === 'CRATE_RADIO') {
      const nextIdx = state.radioIndex + 1;
      if (nextIdx < state.radioQueue.length) {
        state.radioIndex = nextIdx;
        track = state.radioQueue[nextIdx].track;
      } else {
        const seed = state.radioQueue[state.radioQueue.length - 1]?.track || state.currentTrack;
        const newQ = await api.buildRadio(seed);
        state.radioQueue = newQ;
        state.radioIndex = newQ.length > 1 ? 1 : 0;
        state.mode = { type: 'CRATE_RADIO', seedTitle: seed.title };
        track = newQ[state.radioIndex].track;
      }
    } else if (m.type === 'WEEKLY_CRATE' && state.weeklyItems.length > 0) {
      state.weeklyIndex = (state.weeklyIndex + 1) % state.weeklyItems.length;
      track = await api.resolveWeekly(state.weeklyItems[state.weeklyIndex]);
    } else if (m.type === 'ON_THIS_DAY' && state.onThisDayItems.length > 0) {
      state.onThisDayIndex = (state.onThisDayIndex + 1) % state.onThisDayItems.length;
      track = await api.resolveOnThisDay(state.onThisDayItems[state.onThisDayIndex]);
    } else if (m.type === 'JOURNEY') {
      const s = m.stop;
      track = await api.discover({
        filter: {
          country: s.country,
          yearMin: s.decade,
          yearMax: s.decade + 9,
          genre: s.genre || null,
          style: s.style || null,
        },
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    } else if (m.type === 'LABEL') {
      track = await api.discover({
        filter: { label: m.label },
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    } else if (m.type === 'WORLD_DECADE') {
      track = await api.discover({
        filter: { country: m.country, yearMin: m.decade, yearMax: m.decade + 9 },
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    } else {
      state.mode = { type: 'FILTERED' };
      track = await api.discover({
        filter: state.store.preferences.savedFilter,
        excludeReleaseIds: state.seenReleaseIds,
        excludeVideoIds: state.seenVideoIds,
      });
    }
    presentTrack(track, autoPlay);
  } catch (err) {
    state.isDigging = false;
    setNotice(err?.message || '抽取失败，请再按一次 DIG');
    renderControls();
  }
}

// ---- 沉浸态与交互唤醒 ----
let immersiveTimer = null;
let exitFloatHideTimer = null;

function clearImmersiveTimer() {
  if (immersiveTimer) {
    clearTimeout(immersiveTimer);
    immersiveTimer = null;
  }
}

function scheduleImmersiveTimer() {
  clearImmersiveTimer();
  const sec = state.store.preferences.immersiveDelaySeconds;
  if (!sec || sec <= 0 || !state.player.isPlaying || state.menuDest || state.isImmersive) return;
  immersiveTimer = setTimeout(() => {
    if (state.player.isPlaying && !state.menuDest && state.currentTrack) {
      setImmersive(true);
    }
  }, sec * 1000);
}

function setImmersive(on) {
  state.isImmersive = !!on;
  el.app.classList.toggle('immersive', state.isImmersive);
  if (state.isImmersive) {
    // 沉浸态强制展示同步歌词视图
    state.rightTab = 'lyrics';
    renderRightTab();
    el.exitImmersiveFloat.classList.add('hidden');
  } else {
    el.exitImmersiveFloat.classList.add('hidden');
    scheduleImmersiveTimer();
    drawSeekBar();
    drawVolumeRuler();
  }
}

function onUserActivity() {
  if (state.isImmersive) {
    el.exitImmersiveFloat.classList.remove('hidden');
    clearTimeout(exitFloatHideTimer);
    exitFloatHideTimer = setTimeout(() => {
      el.exitImmersiveFloat.classList.add('hidden');
    }, 2400);
    return;
  }
  scheduleImmersiveTimer();
}

// ---- 视图刷新 ----
function setNotice(msg) {
  state.notice = msg || '';
  el.noticeBar.textContent = state.notice;
  el.noticeBar.classList.toggle('hidden', !state.notice);
}

function setLeftVisualMode(mode) {
  state.store.preferences.leftVisualMode = mode;
  persistStore();
  const isOsc = mode === 'osc';
  el.coverView.classList.toggle('hidden', isOsc);
  el.oscView.classList.toggle('hidden', !isOsc);
  el.modeCoverBtn.classList.toggle('active', !isOsc);
  el.modeOscBtn.classList.toggle('active', isOsc);
  if (isOsc) osc.tryEnableLiveLoopback();
  renderLeftMeta();
}

function renderLeftMeta() {
  const isOsc = state.store.preferences.leftVisualMode === 'osc';
  if (isOsc) return; // 示波器模式下由 OscilloscopeEngine 实时刷新 RMS / PEAK 读数
  const t = state.currentTrack;
  if (!t) {
    el.leftMetaLine.textContent = 'CRATEDROP CD-02 · STANDBY';
    return;
  }
  const bits = [t.label, t.catalogNumber, t.format].filter(Boolean);
  el.leftMetaLine.textContent = bits.length ? bits.join(' · ').toUpperCase() : 'DISCOGS ARCHIVE · VINYL';
}

function renderRightTab() {
  const isLyrics = state.rightTab === 'lyrics';
  el.rightLyricsTab.classList.toggle('active', isLyrics);
  el.rightInfoTab.classList.toggle('active', !isLyrics);
  el.lyricsPane.classList.toggle('hidden', !isLyrics);
  el.archivePane.classList.toggle('hidden', isLyrics);
}

function renderControls() {
  const t = state.currentTrack;
  const isFav = t ? state.store.favorites.some((f) => trackKey(f) === trackKey(t)) : false;
  el.favStar.textContent = isFav ? '★' : '☆';
  el.favStar.classList.toggle('filled', isFav);
  el.favLabel.textContent = isFav ? '已收藏' : '收藏';

  el.playGlyph.textContent = state.player.isPlaying ? '❚❚' : '▶';
  el.playLabel.textContent = state.player.isBuffering ? '缓冲' : state.player.isPlaying ? '暂停' : '播放';
  el.digText.textContent = state.isDigging ? '···' : 'DIG';
}

function renderAll() {
  const t = state.currentTrack;
  el.statusLabel.textContent = modeStatusLabel();
  el.exitModeBtn.classList.toggle('hidden', state.mode.type === 'FILTERED');

  const cover = bestCoverUrl(t);
  if (cover) {
    el.coverImg.src = cover;
    el.coverImg.classList.remove('hidden');
    el.coverPlaceholder.classList.add('hidden');
  } else {
    el.coverImg.classList.add('hidden');
    el.coverPlaceholder.classList.remove('hidden');
    el.coverPlaceholder.textContent = state.isDigging ? 'DIGGING···' : 'NO SLEEVE';
  }

  el.trackTitle.textContent = t?.title || (state.isDigging ? '正在翻找唱片箱…' : '按下 DIG 开始挖宝');
  el.trackSubtitle.textContent = t ? trackSubtitleLine(t) : 'CrateDrop · 哑光极简桌面端';
  el.immTitle.textContent = t?.title || 'CrateDrop';
  el.immArtist.textContent = t?.artist || '';
  el.dockTitle.textContent = t?.title || '—';
  el.dockArtist.textContent = t?.artist || '—';

  renderLeftMeta();
  renderRightTab();
  renderControls();
  drawSeekBar();
  drawVolumeRuler();
}

// ---- 全功能目录导航与业务回调 ----
const menuActions = {
  trackKey,
  pickRandomStyle,
  navigate(dest) {
    openMenu(dest);
  },
  closeMenu() {
    closeMenu();
  },
  saveRandomStyle(strategy, style, digNow) {
    state.store.preferences.randomStyleStrategy = strategy;
    state.store.preferences.lockedRandomStyle = style;
    persistStore();
    state.mode = { type: 'RANDOM_STYLE', strategy, style };
    renderAll();
    if (digNow) {
      closeMenu();
      digNext(true);
    }
  },
  applyCustomFilter(filter) {
    state.store.preferences.savedFilter = { ...filter };
    persistStore();
    state.mode = { type: 'FILTERED' };
    closeMenu();
    digNext(true);
  },
  exitSpecialMode(close = false) {
    state.mode = { type: 'FILTERED' };
    if (close) closeMenu();
    renderAll();
  },
  startDigDeeper(dimension, target) {
    state.mode = {
      type: 'DIG_DEEPER',
      dimension,
      target,
      baseYear: state.currentTrack?.year || null,
      baseGenre: state.currentTrack?.genre?.[0] || null,
    };
    closeMenu();
    digNext(true);
  },
  async generateCrateRadio(stayInMenu = false) {
    if (!state.currentTrack) return;
    state.isBuildingRadio = true;
    refreshMenu();
    try {
      const q = await api.buildRadio(state.currentTrack);
      state.radioQueue = q;
      state.radioIndex = 0;
      state.mode = { type: 'CRATE_RADIO', seedTitle: state.currentTrack.title };
      state.isBuildingRadio = false;
      if (!stayInMenu && q.length > 1) {
        menuActions.playRadioIndex(1);
      } else {
        refreshMenu();
      }
    } catch (err) {
      state.isBuildingRadio = false;
      setNotice(err?.message || '生成漫游电台失败');
      refreshMenu();
    }
  },
  playRadioIndex(idx) {
    if (!state.radioQueue[idx]) return;
    state.radioIndex = idx;
    state.mode = { type: 'CRATE_RADIO', seedTitle: state.radioQueue[0]?.track?.title || '电台' };
    closeMenu();
    presentTrack(state.radioQueue[idx].track, true);
  },
  addNote(content, withTs) {
    if (!state.currentTrack) return;
    state.store.notes.unshift({
      id: Date.now(),
      trackKey: trackKey(state.currentTrack),
      trackTitle: state.currentTrack.title,
      trackArtist: state.currentTrack.artist,
      timestampSeconds: withTs ? Math.floor(state.player.currentSeconds) : null,
      content,
      createdAt: Date.now(),
    });
    persistStore();
  },
  deleteNote(id) {
    state.store.notes = state.store.notes.filter((n) => n.id !== id);
    persistStore();
  },
  async openTodayDig() {
    closeMenu();
    state.isDigging = true;
    renderControls();
    try {
      const res = await api.fetchDaily();
      if (!res?.track) throw new Error('今日一碟暂时为空');
      state.mode = { type: 'TODAY_DIG', date: res.date || '' };
      presentTrack(res.track, true);
    } catch (err) {
      state.isDigging = false;
      setNotice(err?.message || '获取今日一碟失败');
      renderControls();
    }
  },
  async openSampleFlip() {
    closeMenu();
    state.isDigging = true;
    renderControls();
    try {
      const res = await api.fetchFlip();
      state.mode = { type: 'SAMPLE_FLIP', month: res.month };
      presentTrack(res.track, true);
    } catch (err) {
      state.isDigging = false;
      setNotice(err?.message || '获取月度采样失败');
      renderControls();
    }
  },
  async playOnThisDayIndex(idx) {
    const item = state.onThisDayItems[idx];
    if (!item) return;
    closeMenu();
    state.isDigging = true;
    renderControls();
    try {
      const d = new Date();
      const label = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      state.onThisDayIndex = idx;
      state.mode = { type: 'ON_THIS_DAY', dateLabel: label };
      const track = await api.resolveOnThisDay(item);
      presentTrack(track, true);
    } catch (err) {
      state.isDigging = false;
      setNotice(err?.message || '该历史唱片暂无可播放音源');
      renderControls();
    }
  },
  async playWeeklyIndex(idx) {
    const item = state.weeklyItems[idx];
    if (!item) return;
    closeMenu();
    state.isDigging = true;
    renderControls();
    try {
      state.weeklyIndex = idx;
      state.mode = { type: 'WEEKLY_CRATE' };
      const track = await api.resolveWeekly(item);
      presentTrack(track, true);
    } catch (err) {
      state.isDigging = false;
      setNotice(err?.message || '加载本周唱片失败');
      renderControls();
    }
  },
  startJourneyStop(stop) {
    state.mode = { type: 'JOURNEY', stop };
    closeMenu();
    digNext(true);
  },
  async playRisingItem(item) {
    closeMenu();
    state.isDigging = true;
    renderControls();
    try {
      state.mode = { type: 'RISING', label: item.title };
      const track = await api.resolveRising(item);
      presentTrack(track, true);
    } catch (err) {
      state.isDigging = false;
      setNotice(err?.message || '解析飙升榜音源失败');
      renderControls();
    }
  },
  startWorldDecade(country, decade) {
    state.mode = { type: 'WORLD_DECADE', country, decade };
    closeMenu();
    digNext(true);
  },
  startLabelBrowse(label) {
    state.mode = { type: 'LABEL', label };
    closeMenu();
    digNext(true);
  },
  playSavedTrack(track) {
    closeMenu();
    presentTrack(track, true);
  },
  removeFavorite(track) {
    state.store.favorites = state.store.favorites.filter((f) => trackKey(f) !== trackKey(track));
    persistStore();
    renderControls();
  },
  clearHistory() {
    state.store.history = [];
    persistStore();
  },
  openExternal(kind) {
    const t = state.currentTrack;
    if (!t) return;
    if (kind === 'youtube') {
      api.openExternal(t.youtubeUrl || `https://www.youtube.com/watch?v=${t.youtubeVideoId}`);
    } else if (kind === 'discogs') {
      const url =
        t.discogsUrl ||
        (t.discogsReleaseId > 0
          ? `https://www.discogs.com/release/${t.discogsReleaseId}`
          : `https://www.discogs.com/search/?q=${encodeURIComponent(`${t.artist} ${t.title}`)}&type=release`);
      api.openExternal(url);
    } else if (kind === 'whosampled') {
      api.openExternal(`https://www.whosampled.com/search/?q=${encodeURIComponent(`${t.artist} ${t.title}`)}`);
    }
  },
  setImmersiveDelay(sec) {
    state.store.preferences.immersiveDelaySeconds = sec;
    persistStore();
    refreshMenu();
  },
  setAutoPlayNext(enabled) {
    state.store.preferences.autoPlayNext = !!enabled;
    persistStore();
    refreshMenu();
  },
  setDailyPopupEnabled(enabled) {
    state.store.preferences.dailyPopupEnabled = !!enabled;
    persistStore();
    refreshMenu();
  },
  previewDailyPopup() {
    checkDailyPopup(true);
  },
  openYoutubeLogin() {
    api.openYoutubeLogin();
  },
  async logoutYoutube() {
    await api.logoutYoutube();
    state.store.preferences.youtubeSignedInHint = false;
    persistStore();
    menuActions.reloadPlayer();
    refreshMenu();
  },
  openCrateDropLogin() {
    api.openCrateDropLogin();
  },
  async refreshCrateDropAccount() {
    await syncCrateDropAccount();
    refreshMenu();
  },
  async logoutCrateDrop() {
    await api.logoutCrateDrop();
    state.store.preferences.crateDropSignedInHint = false;
    state.store.preferences.crateDropLabel = null;
    state.weeklyItems = [];
    state.risingItems = [];
    persistStore();
    refreshMenu();
  },
  toggleVideoOverlay() {
    state.showVideoOverlay = !state.showVideoOverlay;
    el.ytHostWrapper.className = state.showVideoOverlay ? 'yt-host-visible' : 'yt-host-hidden';
    el.ytOverlayHeader.classList.toggle('hidden', !state.showVideoOverlay);
  },
  reloadPlayer() {
    if (state.currentTrack?.youtubeVideoId) {
      createYoutubePlayer(state.currentTrack.youtubeVideoId, true);
    }
  },
};

function openMenu(dest = 'INDEX') {
  clearImmersiveTimer();
  setImmersive(false);
  state.menuDest = dest;
  el.menuOverlay.classList.remove('hidden');
  refreshMenu();

  if (dest === 'DIG_DEEPER') ensureReleaseDetail();
  if (dest === 'CRATE_RADIO' && state.radioQueue.length === 0 && state.currentTrack) {
    menuActions.generateCrateRadio(true);
  }
  if (dest === 'WEEKLY_CRATE' && state.weeklyItems.length === 0 && !state.isLoadingWeekly) {
    state.isLoadingWeekly = true;
    refreshMenu();
    api.fetchWeekly().then((p) => {
      state.weeklyTitle = p.weekLabel;
      state.weeklyItems = p.items || [];
    }).catch(() => {}).finally(() => {
      state.isLoadingWeekly = false;
      if (state.menuDest === 'WEEKLY_CRATE') refreshMenu();
    });
  }
  if (dest === 'ON_THIS_DAY' && state.onThisDayItems.length === 0 && !state.isLoadingOnThisDay) {
    state.isLoadingOnThisDay = true;
    refreshMenu();
    api.fetchOnThisDay().then((p) => {
      state.onThisDayHeading = p.heading;
      state.onThisDayItems = p.items || [];
    }).catch(() => {}).finally(() => {
      state.isLoadingOnThisDay = false;
      if (state.menuDest === 'ON_THIS_DAY') refreshMenu();
    });
  }
  if (dest === 'RISING' && state.risingItems.length === 0 && !state.isLoadingRising) {
    state.isLoadingRising = true;
    refreshMenu();
    api.fetchRising().then((r) => {
      state.risingTotal = r.total || 0;
      state.risingItems = r.items || [];
    }).catch(() => {}).finally(() => {
      state.isLoadingRising = false;
      if (state.menuDest === 'RISING') refreshMenu();
    });
  }
  if (dest === 'SETTINGS') {
    syncCrateDropAccount().then(() => {
      if (state.menuDest === 'SETTINGS') refreshMenu();
    });
  }
}

// ---- 每日一碟首次启动弹窗 & CrateDrop 账户状态同步 ----
function localTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hideDailyModal() {
  el.dailyModalOverlay.classList.add('hidden');
}

function showDailyModal(dateStr, track) {
  state.dailyModalData = { date: dateStr, track };
  el.dailyModalDate.textContent = `TODAY'S DIG · ${dateStr || localTodayKey()}`;
  el.dailyModalTitle.textContent = track.title || '今日一碟';
  el.dailyModalMeta.textContent = trackSubtitleLine(track) || track.artist || '';
  const extra = [track.label, track.catalogNumber, track.format].filter(Boolean).join(' · ');
  el.dailyModalLabel.textContent = extra ? extra.toUpperCase() : 'DAILY GLOBAL RECORD';

  const cover = bestCoverUrl(track);
  if (cover) {
    el.dailyModalCover.src = cover;
    el.dailyModalCover.classList.remove('hidden');
    el.dailyModalCoverPlaceholder.classList.add('hidden');
  } else {
    el.dailyModalCover.classList.add('hidden');
    el.dailyModalCoverPlaceholder.classList.remove('hidden');
  }
  el.dailyModalOverlay.classList.remove('hidden');
}

async function checkDailyPopup(forcePreview = false) {
  const today = localTodayKey();
  if (!forcePreview) {
    if (state.store.preferences.dailyPopupEnabled === false) return;
    if (state.store.preferences.lastDailyPopupDate === today) return;
  }
  try {
    const res = await api.fetchDaily();
    if (!res?.track) return;
    const dateKey = res.date || today;
    if (!forcePreview && state.store.preferences.lastDailyPopupDate === dateKey) return;
    state.store.preferences.lastDailyPopupDate = dateKey;
    persistStore();
    showDailyModal(dateKey, res.track);
  } catch {
    // 静默忽略，不影响正常启动淘碟
  }
}

async function syncCrateDropAccount() {
  try {
    const info = await api.fetchCrateDropAccount();
    state.store.preferences.crateDropSignedInHint = !!info?.signedIn;
    if (info?.signedIn) {
      const base = info.username ? `@${info.username}` : info.displayName || '';
      const proTag = info.isPro ? (base ? `${base} · PRO` : 'PRO') : base;
      state.store.preferences.crateDropLabel = proTag || null;
    } else {
      state.store.preferences.crateDropLabel = null;
    }
    persistStore();
  } catch {
    // ignore
  }
}

function closeMenu() {
  state.menuDest = null;
  el.menuOverlay.classList.add('hidden');
  renderAll();
  scheduleImmersiveTimer();
}

function refreshMenu() {
  if (!state.menuDest) return;
  renderMenuView({
    destination: state.menuDest,
    state,
    container: el.menuBody,
    headingEl: el.menuHeading,
    subheadingEl: el.menuSubheading,
    backBtn: el.menuBackBtn,
    actions: menuActions,
  });
}

// ---- 事件绑定与启动初始化 ----
function bindEvents() {
  el.winMinBtn.onclick = () => api.minimize();
  el.winMaxBtn.onclick = () => api.toggleMaximize();
  el.winCloseBtn.onclick = () => api.close();

  el.statusFilterBtn.onclick = () => openMenu('CUSTOM_FILTER');
  el.exitModeBtn.onclick = () => menuActions.exitSpecialMode(false);
  el.openMenuBtn.onclick = () => openMenu('INDEX');
  el.immersiveToggleBtn.onclick = () => setImmersive(true);
  el.exitImmersiveFloat.onclick = () => setImmersive(false);

  el.menuCloseBtn.onclick = () => closeMenu();
  el.menuBackBtn.onclick = () => openMenu('INDEX');

  el.modeCoverBtn.onclick = () => setLeftVisualMode('cover');
  el.modeOscBtn.onclick = () => setLeftVisualMode('osc');
  el.coverView.onclick = () => togglePlayPause();

  document.querySelectorAll('.osc-mode-btn').forEach((btn) => {
    btn.onclick = () => {
      const m = btn.dataset.osc;
      state.store.preferences.oscMode = m;
      persistStore();
      osc.setMode(m);
      document.querySelectorAll('.osc-mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
    };
  });

  el.rightLyricsTab.onclick = () => {
    state.rightTab = 'lyrics';
    renderRightTab();
  };
  el.rightInfoTab.onclick = () => {
    state.rightTab = 'archive';
    renderRightTab();
    ensureReleaseDetail();
  };

  el.noticeBar.onclick = () => menuActions.toggleVideoOverlay();

  el.favBtn.onclick = () => {
    const t = state.currentTrack;
    if (!t) return;
    const k = trackKey(t);
    const exists = state.store.favorites.some((f) => trackKey(f) === k);
    state.store.favorites = exists
      ? state.store.favorites.filter((f) => trackKey(f) !== k)
      : [t, ...state.store.favorites];
    persistStore();
    renderControls();
  };

  el.playPauseBtn.onclick = () => togglePlayPause();
  el.digBtn.onclick = () => digNext(true);
  el.ytOpenBtn.onclick = () => menuActions.openExternal('youtube');
  if (el.toggleVideoBtn) el.toggleVideoBtn.onclick = () => menuActions.toggleVideoOverlay();
  el.ytHideBtn.onclick = () => menuActions.toggleVideoOverlay();
  el.ytReloadBtn.onclick = () => menuActions.reloadPlayer();

  // 键盘快捷键（排除输入框聚焦时）
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key === 'd' || e.key === 'D') {
      el.digBtn.classList.add('pressed');
      setTimeout(() => el.digBtn.classList.remove('pressed'), 110);
      digNext(true);
    } else if (e.key === 'f' || e.key === 'F') {
      if (!state.menuDest) setImmersive(!state.isImmersive);
    } else if (e.key === 'o' || e.key === 'O') {
      const next = state.store.preferences.leftVisualMode === 'cover' ? 'osc' : 'cover';
      setLeftVisualMode(next);
    } else if (e.key === 'm' || e.key === 'M') {
      if (state.menuDest) closeMenu();
      else openMenu('INDEX');
    } else if (e.key === 'Escape') {
      if (!el.dailyModalOverlay.classList.contains('hidden')) hideDailyModal();
      else if (state.showVideoOverlay) menuActions.toggleVideoOverlay();
      else if (state.menuDest) closeMenu();
      else if (state.isImmersive) setImmersive(false);
    }
  });

  el.dailyModalCloseBtn.onclick = () => hideDailyModal();
  el.dailyModalSkipBtn.onclick = () => hideDailyModal();
  el.dailyModalOverlay.onclick = (e) => {
    if (e.target === el.dailyModalOverlay) hideDailyModal();
  };
  el.dailyModalPlayBtn.onclick = () => {
    const data = state.dailyModalData;
    hideDailyModal();
    if (data?.track) {
      state.mode = { type: 'TODAY_DIG', date: data.date || localTodayKey() };
      presentTrack(data.track, true);
    }
  };

  window.addEventListener('mousemove', onUserActivity);
  window.addEventListener('resize', () => {
    drawSeekBar();
    drawVolumeRuler();
  });

  api.onYoutubeLoginClosed(() => {
    state.store.preferences.youtubeSignedInHint = true;
    persistStore();
    menuActions.reloadPlayer();
    if (state.menuDest === 'SETTINGS' || state.menuDest === 'INDEX') refreshMenu();
  });

  api.onCrateDropLoginClosed(async () => {
    state.weeklyItems = [];
    state.risingItems = [];
    await syncCrateDropAccount();
    if (state.menuDest === 'SETTINGS' || state.menuDest === 'INDEX') refreshMenu();
  });

  bindSeekInteraction();
  bindVolumeInteraction();
}

async function bootstrap() {
  state.store = await api.loadStore();
  bindEvents();
  initYoutubeApiScript();

  osc.setMode(state.store.preferences.oscMode || 'wave');
  document.querySelectorAll('.osc-mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.osc === (state.store.preferences.oscMode || 'wave'));
  });
  osc.attach({
    mainCanvas: el.oscCanvas,
    baselineCanvas: el.lyricBaselineCanvas,
    readoutEl: el.leftMetaLine,
  });

  setLeftVisualMode(state.store.preferences.leftVisualMode || 'cover');
  renderAll();

  // 自动拉取首张唱片（默认就绪不突发吵声，点击播放或按 DIG 自动播放）
  digNext(false);

  // 每天首次打开软件时弹出「今日一碟」盲盒卡片
  checkDailyPopup(false);

  // 后台静默同步 CrateDrop 账户状态、630+ 风格、厂牌表与 52 周当前周次
  syncCrateDropAccount();
  api.fetchStyles().then((remote) => {
    if (remote?.length) state.allStyles = [...new Set([...CURATED_STYLES, ...remote])];
  }).catch(() => {});
  api.fetchLabels().then((remote) => {
    if (remote?.length) state.allLabels = [...new Set([...CURATED_LABELS.map((l) => l.name), ...remote])];
  }).catch(() => {});
  api.fetchJourneyWeek().then((w) => {
    if (w) state.journeyStops = JOURNEY_52_STOPS.map((s) => ({ ...s, isCurrentWeek: s.week === w }));
  }).catch(() => {});
}

bootstrap();
