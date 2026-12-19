import {
  COUNTRIES,
  CURATED_LABELS,
  DECADES,
  ERA_PRESETS,
  FORMATS,
  GENRES,
  VIEW_THRESHOLDS,
  filterSummaryText,
  formatDuration,
  trackSubtitleLine,
  translateCountry,
  translateStyleShort,
  translateStyleWithOriginal,
} from './catalog.js';

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderMenuView({ destination, state, container, headingEl, subheadingEl, backBtn, actions }) {
  const isIndex = destination === 'INDEX';
  backBtn.classList.toggle('hidden', isIndex);

  if (isIndex) {
    headingEl.textContent = '00 // 全功能目录';
    subheadingEl.textContent = 'CRATEDROP CD-02 DESKTOP · 功能索引';
    renderIndexSheet(state, container, actions);
    return;
  }

  switch (destination) {
    case 'RANDOM_STYLE':
      headingEl.textContent = '01 // 随机风格';
      subheadingEl.textContent = `RANDOM STYLE · 风格池 ${state.allStyles.length} 种`;
      renderRandomStyle(state, container, actions);
      break;
    case 'CUSTOM_FILTER':
      headingEl.textContent = '01 // 自定义筛选';
      subheadingEl.textContent = filterSummaryText(state.store.preferences.savedFilter);
      renderCustomFilter(state, container, actions);
      break;
    case 'DIG_DEEPER':
      headingEl.textContent = '02 // 顺藤摸瓜';
      subheadingEl.textContent = `DIG DEEPER · ${state.currentTrack?.title || '未加载唱片'}`;
      renderDigDeeper(state, container, actions);
      break;
    case 'CRATE_RADIO':
      headingEl.textContent = '02 // 漫游电台';
      subheadingEl.textContent = 'CRATE RADIO · 10首渐进漂移队列';
      renderCrateRadio(state, container, actions);
      break;
    case 'TRACK_NOTES':
      headingEl.textContent = '02 // 曲目笔记';
      subheadingEl.textContent = 'TRACK NOTES · 本地时间戳笔记';
      renderTrackNotes(state, container, actions);
      break;
    case 'ON_THIS_DAY':
      headingEl.textContent = '03 // 历史上的今天';
      subheadingEl.textContent = state.onThisDayHeading || 'ON THIS DAY · 今日发行档案';
      renderOnThisDay(state, container, actions);
      break;
    case 'WEEKLY_CRATE':
      headingEl.textContent = '03 // 本周唱片箱';
      subheadingEl.textContent = state.weeklyTitle || "THIS WEEK'S CRATE · 每周一10张";
      renderWeeklyCrate(state, container, actions);
      break;
    case 'DIG_JOURNEY':
      headingEl.textContent = '03 // 环球唱片之旅';
      subheadingEl.textContent = `THE DIG JOURNEY · 已打卡 ${Object.keys(state.store.journeyStamps || {}).length}/52`;
      renderDigJourney(state, container, actions);
      break;
    case 'RISING':
      headingEl.textContent = '03 // 飙升榜';
      subheadingEl.textContent = 'RISING · 近期冷门高频收藏预览';
      renderRising(state, container, actions);
      break;
    case 'STYLE_MAP_LABEL':
      headingEl.textContent = '03 // 风格图谱 · 年代地图 · 厂牌';
      subheadingEl.textContent = 'STYLES · WORLD MAP · RECORD LABELS';
      renderStyleMapLabel(state, container, actions);
      break;
    case 'LOCAL_CRATE':
      headingEl.textContent = '04 // 本地唱片箱';
      subheadingEl.textContent = `${state.store.favorites.length} 张收藏 · ${state.store.history.length} 条历史`;
      renderLocalCrate(state, container, actions);
      break;
    case 'SETTINGS':
      headingEl.textContent = '05 // 偏好设置';
      subheadingEl.textContent = 'SYSTEM PREFERENCES · 播放、沉浸与双账户管理';
      renderSettings(state, container, actions);
      break;
    default:
      renderIndexSheet(state, container, actions);
  }
}

function renderIndexSheet(state, container, actions) {
  const mode = state.mode;
  const prefs = state.store.preferences;
  const randomTrailing =
    mode.type === 'RANDOM_STYLE'
      ? mode.strategy === 'LOCKED'
        ? `当前: ${translateStyleShort(mode.style)} · 已锁定`
        : '全盲盒流派 · 每次切换'
      : `已选: ${translateStyleShort(prefs.lockedRandomStyle)}`;

  const radioTrailing =
    mode.type === 'CRATE_RADIO'
      ? `队列中 · ${String(state.radioIndex + 1).padStart(2, '0')}/${String(state.radioQueue.length).padStart(2, '0')}`
      : '生成 10 首风格渐进队列';

  const curNotesCount = state.currentTrack
    ? state.store.notes.filter((n) => n.trackKey === actions.trackKey(state.currentTrack)).length
    : 0;
  const stampedCount = Object.keys(state.store.journeyStamps || {}).length;
  const delayLabel = prefs.immersiveDelaySeconds === 0 ? '沉浸关' : `沉浸 ${prefs.immersiveDelaySeconds}s`;
  const autoLabel = prefs.autoPlayNext !== false ? '连播开' : '单曲停';
  const signedCount = (prefs.youtubeSignedInHint ? 1 : 0) + (prefs.crateDropSignedInHint ? 1 : 0);
  const accLabel = signedCount === 2 ? '双账户已登录' : signedCount === 1 ? '1 账户已登录' : '账户管理';

  const row = (id, title, trailing, active = false) => `
    <button class="index-row" data-nav="${id}">
      <span class="index-row-title">${esc(title)}</span>
      <span class="index-row-right">
        ${active ? '<span class="signal-dot"></span>' : ''}
        <span>${esc(trailing)}</span>
        <i>›</i>
      </span>
    </button>
  `;

  container.innerHTML = `
    <div class="index-columns">
      <div>
        <div class="index-section">
          <div class="index-sec-header mono">01 // 探索模式</div>
          ${row('RANDOM_STYLE', '随机风格', randomTrailing, mode.type === 'RANDOM_STYLE')}
          ${row('CUSTOM_FILTER', '自定义筛选', filterSummaryText(prefs.savedFilter), mode.type === 'FILTERED')}
        </div>

        <div class="index-section">
          <div class="index-sec-header mono">02 // 当前唱片延伸</div>
          ${row('DIG_DEEPER', '顺藤摸瓜 (Dig Deeper)', '同艺人 / 制作人 / 厂牌 / 相似风格', mode.type === 'DIG_DEEPER')}
          ${row('CRATE_RADIO', '漫游电台 (Crate Radio)', radioTrailing, mode.type === 'CRATE_RADIO')}
          ${row('TRACK_NOTES', '曲目笔记', curNotesCount > 0 ? `当前唱片 ${curNotesCount} 条` : '添加听感与播放时间戳', false)}
        </div>

        <div class="index-section">
          <div class="index-sec-header mono">04 // 唱片箱与外部</div>
          ${row('LOCAL_CRATE', '本地唱片箱', `${state.store.favorites.length} 张收藏 · ${state.store.history.length} 条历史`, false)}
          ${row('EXT_YOUTUBE', '在 YouTube 中打开', '浏览器打开官方播放页', false)}
          ${row('EXT_DISCOGS', '查看 Discogs 详情', '压片档案与演职员表', false)}
          ${row('EXT_WHOSAMPLED', 'WhoSampled 采样溯源', '查询采样与被采样记录', false)}
        </div>
      </div>

      <div>
        <div class="index-section">
          <div class="index-sec-header mono">03 // CrateDrop 发现馆</div>
          ${row('ACTION_TODAY', "今日一碟 (Today's Dig)", '每日全球统一盲盒', mode.type === 'TODAY_DIG')}
          ${row('ON_THIS_DAY', '历史上的今天 (On This Day)', '各年代今日发行唱片', mode.type === 'ON_THIS_DAY')}
          ${row('WEEKLY_CRATE', '本周唱片箱 (Weekly Crate)', '每周一精选 10 张唱片', mode.type === 'WEEKLY_CRATE')}
          ${row('DIG_JOURNEY', '环球唱片之旅 (Dig Journey)', `52 周路线 · 已打卡 ${stampedCount}/52`, mode.type === 'JOURNEY')}
          ${row('RISING', '飙升榜 (Rising)', '近期冷门高频收藏预览', mode.type === 'RISING')}
          ${row('ACTION_FLIP', '月度采样挑战 (Sample Flip)', '每月指定采样黑胶', mode.type === 'SAMPLE_FLIP')}
          ${row('STYLE_MAP_LABEL', '风格图谱 · 地图 · 厂牌', '按流派 / 年代地图 / 独立厂牌浏览', mode.type === 'LABEL' || mode.type === 'WORLD_DECADE')}
        </div>

        <div class="index-section">
          <div class="index-sec-header mono">05 // 系统设置</div>
          ${row('SETTINGS', '偏好设置', `${autoLabel} · ${delayLabel} · ${accLabel}`, false)}
        </div>
      </div>
    </div>
    <div class="menu-footer mono">CRATEDROP CD-02 DESKTOP · VER 1.0.0 · 快捷键: [SPACE] 播放/暂停 · [D] DIG · [O] 示波器 · [F] 沉浸 · [M] 目录</div>
  `;

  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.nav;
      if (target === 'ACTION_TODAY') actions.openTodayDig();
      else if (target === 'ACTION_FLIP') actions.openSampleFlip();
      else if (target === 'EXT_YOUTUBE') actions.openExternal('youtube');
      else if (target === 'EXT_DISCOGS') actions.openExternal('discogs');
      else if (target === 'EXT_WHOSAMPLED') actions.openExternal('whosampled');
      else actions.navigate(target);
    });
  });
}

function renderRandomStyle(state, container, actions) {
  const prefs = state.store.preferences;
  let strategy = state.mode.type === 'RANDOM_STYLE' ? state.mode.strategy : prefs.randomStyleStrategy;
  let styleName = state.mode.type === 'RANDOM_STYLE' ? state.mode.style : prefs.lockedRandomStyle;

  const paint = () => {
    const zh = translateStyleShort(styleName);
    container.innerHTML = `
      <div class="subpage-container">
        <p class="sub-desc">从 Discogs ${state.allStyles.length}+ 细分风格池中随机破圈，跳出日常算法茧房。</p>
        <div class="flat-box">
          <div class="mono" style="font-size:11px;color:var(--ink-secondary);display:flex;align-items:center;gap:7px;">
            <span class="signal-dot"></span>
            <span>${strategy === 'LOCKED' ? '当前抽定风格 · 锁定连挖' : '全盲盒流派 · 每次 DIG 自动掷新风格'}</span>
          </div>
          <div style="font-size:24px;font-weight:700;margin-top:10px;">${esc(zh)}</div>
          ${zh !== styleName ? `<div class="mono" style="font-size:12px;color:var(--ink-secondary);margin-top:3px;">${esc(styleName)}</div>` : ''}
        </div>

        <div class="btn-bar">
          <button id="rollStyleBtn" class="flat-btn-secondary">换一个随机风格</button>
          <button id="applyStyleDigBtn" class="flat-btn-primary">应用并立即 DIG</button>
          ${state.mode.type === 'RANDOM_STYLE' ? '<button id="exitRandomBtn" class="flat-btn-secondary">退回自定义筛选</button>' : ''}
        </div>

        <div class="flat-group-title">子模式选择</div>
        <div class="chip-grid">
          <button id="stratLocked" class="flat-chip ${strategy === 'LOCKED' ? 'active' : ''}">抽定一个随机风格（锁定连挖）</button>
          <button id="stratEvery" class="flat-chip ${strategy === 'EVERY_DIG' ? 'active' : ''}">全盲盒流派（每次 DIG 换风格）</button>
        </div>
      </div>
    `;
    container.querySelector('#rollStyleBtn').onclick = () => {
      styleName = actions.pickRandomStyle(styleName);
      actions.saveRandomStyle(strategy, styleName, false);
      paint();
    };
    container.querySelector('#applyStyleDigBtn').onclick = () => {
      actions.saveRandomStyle(strategy, styleName, true);
    };
    container.querySelector('#stratLocked').onclick = () => {
      strategy = 'LOCKED';
      actions.saveRandomStyle(strategy, styleName, false);
      paint();
    };
    container.querySelector('#stratEvery').onclick = () => {
      strategy = 'EVERY_DIG';
      actions.saveRandomStyle(strategy, styleName, false);
      paint();
    };
    const exitBtn = container.querySelector('#exitRandomBtn');
    if (exitBtn) exitBtn.onclick = () => actions.exitSpecialMode(true);
  };

  paint();
}

function renderCustomFilter(state, container, actions) {
  const draft = { ...state.store.preferences.savedFilter };
  const quickStyles = [
    'Modal', 'Hard Bop', 'Post Bop', 'Soul-Jazz', 'Jazz-Funk', 'Free Jazz',
    'Cool Jazz', 'Fusion', 'Latin Jazz', 'Bossa Nova', 'Afrobeat', 'Dub',
    'Krautrock', 'Ambient', 'Deep House', 'Psychedelic Soul', 'Boom Bap',
  ];

  const paint = () => {
    container.innerHTML = `
      <div class="subpage-container">
        <div class="flat-group-title">流派 GENRE</div>
        <div class="chip-grid" id="genreChips">
          <button class="flat-chip ${!draft.genre ? 'active' : ''}" data-genre="">全部流派</button>
          ${GENRES.map(([en, zh]) => `<button class="flat-chip ${draft.genre === en ? 'active' : ''}" data-genre="${esc(en)}">${esc(zh)}</button>`).join('')}
        </div>

        <div class="flat-group-title">细分风格 STYLE（选填）</div>
        <div class="chip-grid" id="styleChips">
          <button class="flat-chip ${!draft.style ? 'active' : ''}" data-style="">不限风格</button>
          ${quickStyles.map((s) => `<button class="flat-chip ${draft.style === s ? 'active' : ''}" data-style="${esc(s)}">${esc(translateStyleShort(s))}</button>`).join('')}
        </div>

        <div class="flat-group-title">年代区间 ERA</div>
        <div class="chip-grid" id="eraChips">
          ${ERA_PRESETS.map(([lbl, minY, maxY], i) => {
            const active = draft.yearMin === minY && draft.yearMax === maxY;
            return `<button class="flat-chip ${active ? 'active' : ''}" data-era="${i}">${esc(lbl)}</button>`;
          }).join('')}
        </div>

        <div class="flat-group-title">冷门度阈值 MAX VIEWS</div>
        <div class="chip-grid" id="viewsChips">
          ${VIEW_THRESHOLDS.map(([v, lbl], i) => `<button class="flat-chip ${draft.maxViews === v ? 'active' : ''}" data-v="${i}">${esc(lbl)}</button>`).join('')}
        </div>

        <div class="flat-group-title">国家 / 地区 COUNTRY</div>
        <div class="chip-grid" id="countryChips">
          <button class="flat-chip ${!draft.country ? 'active' : ''}" data-country="">全球不限</button>
          ${COUNTRIES.slice(0, 18).map((c) => `<button class="flat-chip ${draft.country === c.en ? 'active' : ''}" data-country="${esc(c.en)}">${esc(c.zh)}</button>`).join('')}
        </div>

        <div class="flat-group-title">载体格式 FORMAT</div>
        <div class="chip-grid" id="formatChips">
          <button class="flat-chip ${!draft.format ? 'active' : ''}" data-format="">全部格式</button>
          ${FORMATS.map(([en, zh]) => `<button class="flat-chip ${draft.format === en ? 'active' : ''}" data-format="${esc(en)}">${esc(zh)}</button>`).join('')}
        </div>

        <div class="flat-group-title">厂牌 / 关键词（选填）</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <input id="filterLabelInput" class="flat-input" placeholder="厂牌，如 Blue Note / ECM" value="${esc(draft.label || '')}" />
          <input id="filterKwInput" class="flat-input" placeholder="关键词，如 quartet / piano" value="${esc(draft.keywords || '')}" />
        </div>

        <div class="btn-bar">
          <button id="resetFilterBtn" class="flat-btn-secondary">重置默认</button>
          <button id="saveFilterBtn" class="flat-btn-primary">保存并立即 DIG</button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-genre]').forEach((b) => {
      b.onclick = () => { draft.genre = b.dataset.genre || null; paint(); };
    });
    container.querySelectorAll('[data-style]').forEach((b) => {
      b.onclick = () => { draft.style = b.dataset.style || null; paint(); };
    });
    container.querySelectorAll('[data-era]').forEach((b) => {
      b.onclick = () => {
        const [, minY, maxY] = ERA_PRESETS[Number(b.dataset.era)];
        draft.yearMin = minY;
        draft.yearMax = maxY;
        paint();
      };
    });
    container.querySelectorAll('[data-v]').forEach((b) => {
      b.onclick = () => {
        draft.maxViews = VIEW_THRESHOLDS[Number(b.dataset.v)][0];
        paint();
      };
    });
    container.querySelectorAll('[data-country]').forEach((b) => {
      b.onclick = () => { draft.country = b.dataset.country || null; paint(); };
    });
    container.querySelectorAll('[data-format]').forEach((b) => {
      b.onclick = () => { draft.format = b.dataset.format || null; paint(); };
    });
    container.querySelector('#resetFilterBtn').onclick = () => {
      Object.assign(draft, {
        genre: 'Jazz', style: null, yearMin: 1960, yearMax: 1975,
        country: null, maxViews: 5000, format: null, label: null, keywords: null,
      });
      paint();
    };
    container.querySelector('#saveFilterBtn').onclick = () => {
      draft.label = container.querySelector('#filterLabelInput').value.trim() || null;
      draft.keywords = container.querySelector('#filterKwInput').value.trim() || null;
      actions.applyCustomFilter(draft);
    };
  };
  paint();
}

function renderDigDeeper(state, container, actions) {
  const track = state.currentTrack;
  if (!track) {
    container.innerHTML = '<div class="subpage-container"><p class="sub-desc">尚未加载唱片，请先按下 DIG。</p></div>';
    return;
  }
  const detail = state.releaseDetail;
  const artists = [...new Set((detail?.artists || []).map((a) => a.name).filter(Boolean))];
  if (artists.length === 0 && track.artist) artists.push(track.artist);

  const credits = (detail?.extraartists || [])
    .filter((x) => x.name)
    .sort((a, b) => {
      const score = (r = '') => (/producer/i.test(r) ? 3 : /arranged|conductor/i.test(r) ? 2 : 1);
      return score(b.role) - score(a.role);
    })
    .filter((v, idx, arr) => arr.findIndex((x) => x.name === v.name) === idx)
    .slice(0, 12);

  const labels = [...new Set([track.label, ...(detail?.labels || []).map((l) => l.name)].filter(Boolean))];
  const styles = [...new Set([...(track.style || []), ...(detail?.styles || [])].filter(Boolean))];

  container.innerHTML = `
    <div class="subpage-container">
      <div class="flat-box">
        <div class="mono" style="font-size:11px;color:var(--ink-secondary);">当前种子唱片</div>
        <div style="font-size:17px;font-weight:600;margin-top:4px;">${esc(track.title)} — ${esc(track.artist)}</div>
      </div>

      <div class="flat-group-title">同艺人 ARTIST</div>
      ${artists.map((a) => `<button class="index-row" data-dim="ARTIST" data-val="${esc(a)}"><span class="index-row-title">${esc(a)}</span><span class="index-row-right"><span>深挖同艺人作品</span><i>›</i></span></button>`).join('')}

      <div class="flat-group-title">制作人 · 编曲 · 乐手 CREDITS</div>
      ${
        state.isLoadingReleaseDetail
          ? '<p class="sub-desc mono">正在读取 Discogs 完整演职员表…</p>'
          : credits.length === 0
            ? '<p class="sub-desc">该版本未标注独立制作人，可按同厂牌或相似风格深挖。</p>'
            : credits.map((c) => `<button class="index-row" data-dim="PRODUCER" data-val="${esc(c.name)}"><span class="index-row-title">${esc(c.name)}</span><span class="index-row-right"><span>${esc(c.role || '演职人员')}</span><i>›</i></span></button>`).join('')
      }

      ${labels.length ? `<div class="flat-group-title">同厂牌 LABEL</div>${labels.map((l) => `<button class="index-row" data-dim="LABEL" data-val="${esc(l)}"><span class="index-row-title">${esc(l)}</span><span class="index-row-right"><span>顺厂牌目录深挖</span><i>›</i></span></button>`).join('')}` : ''}
      ${styles.length ? `<div class="flat-group-title">相似风格 SIMILAR STYLE</div>${styles.map((s) => `<button class="index-row" data-dim="STYLE" data-val="${esc(s)}"><span class="index-row-title">${esc(translateStyleWithOriginal(s))}</span><span class="index-row-right"><span>${track.year ? `约 ${track.year - 8}–${track.year + 8}` : '同风格深挖'}</span><i>›</i></span></button>`).join('')}` : ''}
    </div>
  `;

  container.querySelectorAll('[data-dim]').forEach((btn) => {
    btn.onclick = () => actions.startDigDeeper(btn.dataset.dim, btn.dataset.val);
  });
}

function renderCrateRadio(state, container, actions) {
  const queue = state.radioQueue || [];
  container.innerHTML = `
    <div class="subpage-container">
      <p class="sub-desc">以当前唱片为第 01 首种子：02–03 强锚定 → 04–07 单维松绑 → 08–10 二次漂移，播完自动连播。</p>
      <div class="btn-bar">
        <button id="genRadioBtn" class="flat-btn-primary" ${state.isBuildingRadio || !state.currentTrack ? 'disabled' : ''}>
          ${state.isBuildingRadio ? '正在编排 10 首漂移队列…' : '以当前唱片重新生成 / 再续 10 首'}
        </button>
      </div>
      ${
        queue.length === 0
          ? '<p class="sub-desc">点击上方按钮生成漫游电台队列。</p>'
          : queue.map((item, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              const tag = idx === 0 ? '种子' : item.driftLevel === 0 ? '锚定' : item.driftLevel === 1 ? '松绑' : '漂移';
              const active = idx === state.radioIndex && state.mode.type === 'CRATE_RADIO';
              return `
                <button class="index-row" data-ridx="${idx}">
                  <span style="display:flex;align-items:center;gap:12px;min-width:0;">
                    <span class="mono" style="font-size:12px;color:${active ? 'var(--signal-red)' : 'var(--ink-secondary)'};">${num}</span>
                    <span style="min-width:0;">
                      <div class="index-row-title">${esc(item.track.title)}</div>
                      <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc(trackSubtitleLine(item.track))}</div>
                    </span>
                  </span>
                  <span class="index-row-right"><span class="mono">${tag}</span><i>›</i></span>
                </button>
              `;
            }).join('')
      }
    </div>
  `;
  container.querySelector('#genRadioBtn').onclick = () => actions.generateCrateRadio(false);
  container.querySelectorAll('[data-ridx]').forEach((b) => {
    b.onclick = () => actions.playRadioIndex(Number(b.dataset.ridx));
  });
}

function renderTrackNotes(state, container, actions) {
  let showAll = false;
  let attachTs = true;

  const paint = () => {
    const track = state.currentTrack;
    const key = track ? actions.trackKey(track) : null;
    const notes = showAll ? state.store.notes : state.store.notes.filter((n) => n.trackKey === key);
    const tsText = formatDuration(state.player.currentSeconds);

    container.innerHTML = `
      <div class="subpage-container">
        ${
          track
            ? `
              <div style="font-weight:600;margin-bottom:10px;">${esc(track.title)} · ${esc(track.artist)}</div>
              <textarea id="noteInput" class="flat-input" rows="3" placeholder="记下鼓点采样段、独奏亮点或此刻听感…"></textarea>
              <div class="btn-bar" style="align-items:center;justify-content:space-between;">
                <button id="tsToggleBtn" class="flat-chip ${attachTs ? 'active' : ''}">${attachTs ? `附时间戳 [${tsText}]` : '不附时间戳'}</button>
                <button id="saveNoteBtn" class="flat-btn-primary">保存笔记</button>
              </div>
            `
            : ''
        }
        <div class="chip-grid">
          <button id="tabCurNotes" class="flat-chip ${!showAll ? 'active' : ''}">当前唱片</button>
          <button id="tabAllNotes" class="flat-chip ${showAll ? 'active' : ''}">全部笔记 (${state.store.notes.length})</button>
        </div>
        ${
          notes.length === 0
            ? '<p class="sub-desc">暂无曲目笔记。</p>'
            : notes.map((n) => `
              <div style="padding:12px 0;border-bottom:1px solid var(--hairline);">
                <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
                  <span class="mono" style="color:var(--ink-secondary);">
                    ${n.timestampSeconds != null ? `<strong style="color:var(--signal-red);margin-right:8px;">[${formatDuration(n.timestampSeconds)}]</strong>` : ''}
                    ${esc(n.trackTitle)} — ${esc(n.trackArtist)}
                  </span>
                  <button class="micro-link" data-del-note="${n.id}">删除</button>
                </div>
                <div style="font-size:14px;line-height:1.65;">${esc(n.content)}</div>
              </div>
            `).join('')
        }
      </div>
    `;

    const tsBtn = container.querySelector('#tsToggleBtn');
    if (tsBtn) tsBtn.onclick = () => { attachTs = !attachTs; paint(); };
    const saveBtn = container.querySelector('#saveNoteBtn');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const val = container.querySelector('#noteInput').value.trim();
        if (!val) return;
        actions.addNote(val, attachTs);
        paint();
      };
    }
    container.querySelector('#tabCurNotes').onclick = () => { showAll = false; paint(); };
    container.querySelector('#tabAllNotes').onclick = () => { showAll = true; paint(); };
    container.querySelectorAll('[data-del-note]').forEach((b) => {
      b.onclick = () => { actions.deleteNote(Number(b.dataset.delNote)); paint(); };
    });
  };
  paint();
}

function renderOnThisDay(state, container, actions) {
  if (state.isLoadingOnThisDay) {
    container.innerHTML = '<div class="subpage-container"><p class="sub-desc mono">正在拉取今日各年代发行记录…</p></div>';
    return;
  }
  const items = state.onThisDayItems || [];
  container.innerHTML = `
    <div class="subpage-container">
      <p class="sub-desc">共收录 ${items.length} 张在这一天发行的历史唱片，点击即加载试听。</p>
      ${items.map((item, idx) => `
        <button class="index-row" data-otd="${idx}">
          <span style="display:flex;align-items:center;gap:14px;min-width:0;">
            <span class="mono" style="color:var(--signal-red);font-size:12px;width:42px;">${item.year || '----'}</span>
            <span style="min-width:0;">
              <div class="index-row-title">${esc(item.title)}</div>
              <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc(item.artist)}</div>
            </span>
          </span>
          <span class="index-row-right"><i>›</i></span>
        </button>
      `).join('')}
    </div>
  `;
  container.querySelectorAll('[data-otd]').forEach((b) => {
    b.onclick = () => actions.playOnThisDayIndex(Number(b.dataset.otd));
  });
}

function renderWeeklyCrate(state, container, actions) {
  if (state.isLoadingWeekly) {
    container.innerHTML = '<div class="subpage-container"><p class="sub-desc mono">正在拉取本周 10 张唱片箱…</p></div>';
    return;
  }
  const items = state.weeklyItems || [];
  container.innerHTML = `
    <div class="subpage-container">
      <p class="sub-desc">每周一从不同角落精选 10 张唱片；点击任意一张开始试听，按 DIG 顺播全箱。</p>
      ${items.map((item, idx) => `
        <button class="index-row" data-wk="${idx}">
          <span style="display:flex;align-items:center;gap:14px;min-width:0;">
            <span class="mono" style="color:var(--ink-secondary);font-size:12px;width:26px;">${String(item.index).padStart(2, '0')}</span>
            <span style="min-width:0;">
              <div class="index-row-title">${esc(item.title)}</div>
              <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc([item.artist, item.meta].filter(Boolean).join(' · '))}</div>
            </span>
          </span>
          <span class="index-row-right"><i>›</i></span>
        </button>
      `).join('')}
    </div>
  `;
  container.querySelectorAll('[data-wk]').forEach((b) => {
    b.onclick = () => actions.playWeeklyIndex(Number(b.dataset.wk));
  });
}

function renderDigJourney(state, container, actions) {
  const stamps = state.store.journeyStamps || {};
  container.innerHTML = `
    <div class="subpage-container">
      <p class="sub-desc">52 周按地域与年代环游世界听老唱片。点击任意一站即按该站条件开挖并自动打卡。</p>
      ${state.journeyStops.map((stop) => {
        const stamp = stamps[stop.week];
        const num = String(stop.week).padStart(2, '0');
        return `
          <button class="index-row" data-jweek="${stop.week}">
            <span style="display:flex;align-items:center;gap:12px;min-width:0;">
              <span class="mono" style="font-size:12px;color:${stop.isCurrentWeek ? 'var(--signal-red)' : 'var(--ink-secondary)'};width:26px;">${num}</span>
              <span style="min-width:0;">
                <div class="index-row-title">${stop.isCurrentWeek ? '● ' : ''}${esc(stop.titleZh)}</div>
                <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc(stamp ? `已打卡 · ${stamp.title}` : stop.titleEn)}</div>
              </span>
            </span>
            <span class="index-row-right">
              <span class="mono" style="color:${stamp ? 'var(--signal-red)' : 'var(--ink-primary)'};">${stamp ? '已打卡' : '开挖'}</span>
              <i>›</i>
            </span>
          </button>
        `;
      }).join('')}
    </div>
  `;
  container.querySelectorAll('[data-jweek]').forEach((b) => {
    b.onclick = () => {
      const w = Number(b.dataset.jweek);
      const stop = state.journeyStops.find((s) => s.week === w);
      if (stop) actions.startJourneyStop(stop);
    };
  });
}

function renderRising(state, container, actions) {
  if (state.isLoadingRising) {
    container.innerHTML = '<div class="subpage-container"><p class="sub-desc mono">正在拉取飙升榜…</p></div>';
    return;
  }
  const items = state.risingItems || [];
  container.innerHTML = `
    <div class="subpage-container">
      <p class="sub-desc">CrateDrop 社区近期被高频收藏的冷门唱片（免登录公开预览 ${items.length}/${Math.max(state.risingTotal, items.length)} 条）。</p>
      ${items.map((item, idx) => {
        const meta = [item.artist, item.year, translateCountry(item.country), translateStyleShort(item.style?.[0])].filter(Boolean).join(' · ');
        return `
          <button class="index-row" data-rising="${idx}">
            <span style="display:flex;align-items:center;gap:14px;min-width:0;">
              <span class="mono" style="color:var(--signal-red);font-size:12px;width:26px;">${String(idx + 1).padStart(2, '0')}</span>
              <span style="min-width:0;">
                <div class="index-row-title">${esc(item.title)}</div>
                <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc(meta)}</div>
              </span>
            </span>
            <span class="index-row-right"><span class="mono">+${item.savers || 0} 藏</span><i>›</i></span>
          </button>
        `;
      }).join('')}
    </div>
  `;
  container.querySelectorAll('[data-rising]').forEach((b) => {
    b.onclick = () => actions.playRisingItem(items[Number(b.dataset.rising)]);
  });
}

function renderStyleMapLabel(state, container, actions) {
  let tab = 0; // 0=style, 1=map, 2=label
  let query = '';
  let decade = 1970;
  const curatedLabelMap = Object.fromEntries(CURATED_LABELS.map((l) => [l.name, l.noteZh]));

  const paint = () => {
    const q = query.trim().toLowerCase();
    let listHtml = '';
    if (tab === 0) {
      const items = state.allStyles.filter((s) => !q || s.toLowerCase().includes(q) || translateStyleShort(s).toLowerCase().includes(q));
      listHtml = `
        <input id="catSearch" class="flat-input" placeholder="搜索 ${state.allStyles.length}+ 风格（如 Modal / 爵士 / Dub）" value="${esc(query)}" style="margin-bottom:12px;" />
        ${items.slice(0, 120).map((s) => `
          <button class="index-row" data-pick-style="${esc(s)}">
            <span class="index-row-title">${esc(translateStyleWithOriginal(s))}</span>
            <span class="index-row-right"><span>开挖此风格</span><i>›</i></span>
          </button>
        `).join('')}
      `;
    } else if (tab === 1) {
      listHtml = `
        <div class="chip-grid">
          ${DECADES.map((d) => `<button class="flat-chip ${decade === d ? 'active' : ''}" data-dec="${d}">${d}s</button>`).join('')}
        </div>
        ${COUNTRIES.map((c) => `
          <button class="index-row" data-pick-country="${esc(c.en)}">
            <span class="index-row-title">${esc(c.zh)} (${esc(c.en)})</span>
            <span class="index-row-right"><span>${esc(c.region)} · ${decade}s</span><i>›</i></span>
          </button>
        `).join('')}
      `;
    } else {
      const items = state.allLabels.filter((l) => !q || l.toLowerCase().includes(q) || (curatedLabelMap[l] || '').toLowerCase().includes(q));
      listHtml = `
        <input id="catSearch" class="flat-input" placeholder="搜索独立与经典厂牌（如 Blue Note / ECM / Three Blind Mice）" value="${esc(query)}" style="margin-bottom:12px;" />
        ${items.slice(0, 120).map((l) => `
          <button class="index-row" data-pick-label="${esc(l)}">
            <span class="index-row-title">${esc(l)}</span>
            <span class="index-row-right"><span>${esc(curatedLabelMap[l] || '按厂牌目录开挖')}</span><i>›</i></span>
          </button>
        `).join('')}
      `;
    }

    container.innerHTML = `
      <div class="subpage-container">
        <div class="chip-grid">
          <button class="flat-chip ${tab === 0 ? 'active' : ''}" data-ctab="0">风格图谱 (${state.allStyles.length})</button>
          <button class="flat-chip ${tab === 1 ? 'active' : ''}" data-ctab="1">年代地图</button>
          <button class="flat-chip ${tab === 2 ? 'active' : ''}" data-ctab="2">独立厂牌 (${state.allLabels.length})</button>
        </div>
        ${listHtml}
      </div>
    `;

    container.querySelectorAll('[data-ctab]').forEach((b) => {
      b.onclick = () => { tab = Number(b.dataset.ctab); query = ''; paint(); };
    });
    const searchEl = container.querySelector('#catSearch');
    if (searchEl) {
      searchEl.focus();
      searchEl.setSelectionRange(query.length, query.length);
      searchEl.oninput = (e) => { query = e.target.value; paint(); };
    }
    container.querySelectorAll('[data-dec]').forEach((b) => {
      b.onclick = () => { decade = Number(b.dataset.dec); paint(); };
    });
    container.querySelectorAll('[data-pick-style]').forEach((b) => {
      b.onclick = () => actions.saveRandomStyle('LOCKED', b.dataset.pickStyle, true);
    });
    container.querySelectorAll('[data-pick-country]').forEach((b) => {
      b.onclick = () => actions.startWorldDecade(b.dataset.pickCountry, decade);
    });
    container.querySelectorAll('[data-pick-label]').forEach((b) => {
      b.onclick = () => actions.startLabelBrowse(b.dataset.pickLabel);
    });
  };
  paint();
}

function renderLocalCrate(state, container, actions) {
  let tab = 0;
  const paint = () => {
    const list = tab === 0 ? state.store.favorites : state.store.history;
    container.innerHTML = `
      <div class="subpage-container">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div class="chip-grid" style="margin-bottom:0;">
            <button class="flat-chip ${tab === 0 ? 'active' : ''}" data-ltab="0">已收藏 (${state.store.favorites.length})</button>
            <button class="flat-chip ${tab === 1 ? 'active' : ''}" data-ltab="1">听歌历史 (${state.store.history.length})</button>
          </div>
          ${tab === 1 && list.length ? '<button id="clearHistBtn" class="micro-link">清空历史</button>' : ''}
        </div>
        ${
          list.length === 0
            ? `<p class="sub-desc">${tab === 0 ? '尚未收藏任何唱片。' : '暂无听歌历史。'}</p>`
            : list.map((t, idx) => `
              <div class="index-row" style="cursor:pointer;" data-play-local="${idx}">
                <span style="min-width:0;">
                  <div class="index-row-title">${esc(t.title)}</div>
                  <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc(trackSubtitleLine(t))}</div>
                </span>
                <span class="index-row-right">
                  ${tab === 0 ? `<button class="micro-link" data-rm-fav="${idx}">移除</button>` : '<i>›</i>'}
                </span>
              </div>
            `).join('')
        }
      </div>
    `;
    container.querySelectorAll('[data-ltab]').forEach((b) => {
      b.onclick = () => { tab = Number(b.dataset.ltab); paint(); };
    });
    const clearBtn = container.querySelector('#clearHistBtn');
    if (clearBtn) clearBtn.onclick = () => { actions.clearHistory(); paint(); };
    container.querySelectorAll('[data-play-local]').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('[data-rm-fav]')) return;
        actions.playSavedTrack(list[Number(row.dataset.playLocal)]);
      };
    });
    container.querySelectorAll('[data-rm-fav]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        actions.removeFavorite(list[Number(b.dataset.rmFav)]);
        paint();
      };
    });
  };
  paint();
}

function renderSettings(state, container, actions) {
  const prefs = state.store.preferences;
  const autoPlayOn = prefs.autoPlayNext !== false;
  const dailyPopupOn = prefs.dailyPopupEnabled !== false;
  const cdSigned = !!prefs.crateDropSignedInHint;
  const cdStatusText = cdSigned
    ? prefs.crateDropLabel
      ? `已登录 · ${prefs.crateDropLabel}`
      : '已登录会话'
    : '未登录 / 访客';

  container.innerHTML = `
    <div class="subpage-container">
      <div class="flat-group-title">播放与启动偏好</div>
      <div class="account-card">
        <div class="account-card-left">
          <div class="account-card-title">播完自动连播</div>
          <div class="account-card-desc">当前唱片播放结束后，自动按所处探索模式抽取并播放下一张。</div>
        </div>
        <div class="account-card-actions">
          <button id="autoPlayOnBtn" class="flat-chip ${autoPlayOn ? 'active' : ''}">开启</button>
          <button id="autoPlayOffBtn" class="flat-chip ${!autoPlayOn ? 'active' : ''}">关闭</button>
        </div>
      </div>

      <div class="account-card">
        <div class="account-card-left">
          <div class="account-card-title">每日一碟首次启动弹窗</div>
          <div class="account-card-desc">每天第一次打开软件时弹出当日全球统一盲盒唱片，当天不重复打扰。</div>
        </div>
        <div class="account-card-actions">
          <button id="dailyPopOnBtn" class="flat-chip ${dailyPopupOn ? 'active' : ''}">开启</button>
          <button id="dailyPopOffBtn" class="flat-chip ${!dailyPopupOn ? 'active' : ''}">关闭</button>
          <button id="dailyPopPreviewBtn" class="flat-mini-btn">预览</button>
        </div>
      </div>

      <div class="flat-group-title">自动进入沉浸态延迟</div>
      <p class="sub-desc">播放且无鼠标/键盘交互达到设定时间后，自动隐藏顶栏与底栏，只保留左栏封面/示波器与右栏同步歌词。</p>
      <div class="chip-grid">
        ${[[0, '关闭自动沉浸'], [8, '8 秒'], [12, '12 秒 (默认)'], [20, '20 秒']].map(([sec, lbl]) => `
          <button class="flat-chip ${prefs.immersiveDelaySeconds === sec ? 'active' : ''}" data-imm="${sec}">${lbl}</button>
        `).join('')}
      </div>

      <div class="flat-group-title">账户管理 · YOUTUBE &amp; CRATEDROP</div>
      <p class="sub-desc">两个账户共享安全持久化会话且支持独立退出，互不影响。</p>

      <div class="account-card">
        <div class="account-card-left">
          <div class="account-card-title-row">
            <span class="account-card-title">YouTube Premium 账户</span>
            <span class="account-status-badge mono ${prefs.youtubeSignedInHint ? 'signed-in' : ''}">
              ${prefs.youtubeSignedInHint ? '● 已登录会话' : '未登录 / 访客'}
            </span>
          </div>
          <div class="account-card-desc">登录 Google / YouTube Premium 账户后，内嵌播放器免广告连续播放。</div>
        </div>
        <div class="account-card-actions">
          <button id="ytLoginBtn" class="flat-btn-primary">登录 / 验证</button>
          ${prefs.youtubeSignedInHint ? '<button id="ytLogoutBtn" class="flat-btn-secondary">退出</button>' : ''}
        </div>
      </div>

      <div class="account-card">
        <div class="account-card-left">
          <div class="account-card-title-row">
            <span class="account-card-title">CrateDrop 账户</span>
            <span class="account-status-badge mono ${cdSigned ? 'signed-in' : ''}">
              ${cdSigned ? `● ${esc(cdStatusText)}` : esc(cdStatusText)}
            </span>
          </div>
          <div class="account-card-desc">登录你的 CrateDrop 官网账号，以登录态访问本周唱片箱、环球之旅与 Pro 飙升榜。</div>
        </div>
        <div class="account-card-actions">
          <button id="cdLoginBtn" class="flat-btn-primary">登录 / 验证</button>
          <button id="cdRefreshBtn" class="flat-mini-btn" title="刷新登录状态">刷新</button>
          ${cdSigned ? '<button id="cdLogoutBtn" class="flat-btn-secondary">退出</button>' : ''}
        </div>
      </div>

      <div class="flat-group-title">内嵌播放器诊断</div>
      <div class="btn-bar">
        <button id="diagShowBtn" class="flat-btn-secondary">显示 / 隐藏内嵌画面</button>
        <button id="diagReloadBtn" class="flat-btn-secondary">重载 YouTube 引擎</button>
      </div>
    </div>
  `;

  container.querySelector('#autoPlayOnBtn').onclick = () => actions.setAutoPlayNext(true);
  container.querySelector('#autoPlayOffBtn').onclick = () => actions.setAutoPlayNext(false);
  container.querySelector('#dailyPopOnBtn').onclick = () => actions.setDailyPopupEnabled(true);
  container.querySelector('#dailyPopOffBtn').onclick = () => actions.setDailyPopupEnabled(false);
  container.querySelector('#dailyPopPreviewBtn').onclick = () => {
    actions.closeMenu();
    actions.previewDailyPopup();
  };

  container.querySelectorAll('[data-imm]').forEach((b) => {
    b.onclick = () => actions.setImmersiveDelay(Number(b.dataset.imm));
  });
  container.querySelector('#ytLoginBtn').onclick = () => actions.openYoutubeLogin();
  const ytOut = container.querySelector('#ytLogoutBtn');
  if (ytOut) ytOut.onclick = () => actions.logoutYoutube();

  container.querySelector('#cdLoginBtn').onclick = () => actions.openCrateDropLogin();
  container.querySelector('#cdRefreshBtn').onclick = () => actions.refreshCrateDropAccount();
  const cdOut = container.querySelector('#cdLogoutBtn');
  if (cdOut) cdOut.onclick = () => actions.logoutCrateDrop();

  container.querySelector('#diagShowBtn').onclick = () => { actions.closeMenu(); actions.toggleVideoOverlay(); };
  container.querySelector('#diagReloadBtn').onclick = () => actions.reloadPlayer();
}
