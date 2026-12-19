/**
 * LRC 同步歌词解析与时间轴匹配模块
 */
export function parseLrc(lrcText = '') {
  if (!lrcText || typeof lrcText !== 'string') return [];
  const lines = lrcText.split(/\r?\n/);
  const entries = [];
  const timeRe = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lines) {
    const timestamps = [];
    let match;
    timeRe.lastIndex = 0;
    while ((match = timeRe.exec(rawLine)) !== null) {
      const min = Number.parseInt(match[1], 10);
      const sec = Number.parseInt(match[2], 10);
      const fracRaw = match[3] || '0';
      const frac = Number.parseInt(fracRaw.padEnd(3, '0').slice(0, 3), 10) / 1000;
      timestamps.push(min * 60 + sec + frac);
    }
    if (timestamps.length === 0) continue;
    const text = rawLine.replace(timeRe, '').trim();
    if (!text) continue;
    for (const time of timestamps) {
      entries.push({ time, text });
    }
  }

  entries.sort((a, b) => a.time - b.time);
  return entries;
}

export function findActiveLyricIndex(entries, currentSeconds) {
  if (!entries || entries.length === 0) return -1;
  let active = -1;
  for (let i = 0; i < entries.length; i += 1) {
    if (entries[i].time <= currentSeconds + 0.18) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}
