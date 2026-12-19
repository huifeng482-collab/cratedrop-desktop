export const GENRES = [
  ['Jazz', '爵士'],
  ['Funk / Soul', '放克 / 灵魂乐'],
  ['Electronic', '电子'],
  ['Hip Hop', '嘻哈'],
  ['Reggae', '雷鬼'],
  ['Latin', '拉丁'],
  ['Rock', '摇滚'],
  ['Folk, World, & Country', '世界 / 民谣'],
  ['Classical', '古典'],
  ['Blues', '布鲁斯'],
  ['Pop', '流行'],
  ['Stage & Screen', '原声 / 配乐'],
];

export const FORMATS = [
  ['Vinyl', '黑胶 Vinyl'],
  ['CD', 'CD'],
  ['Cassette', '磁带 Cassette'],
];

export const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

export const VIEW_THRESHOLDS = [
  [null, '不限播放量'],
  [100000, '<100K'],
  [50000, '<50K'],
  [10000, '<10K'],
  [5000, '<5K (冷门)'],
  [1000, '<1K (极冷门)'],
];

export const ERA_PRESETS = [
  ['不限年代', null, null],
  ['1950–1965', 1950, 1965],
  ['1960–1975', 1960, 1975],
  ['1965–1980', 1965, 1980],
  ['1970s', 1970, 1979],
  ['1980s', 1980, 1989],
  ['1990s', 1990, 1999],
  ['2000s+', 2000, 2026],
];

const GENRE_ZH = Object.fromEntries(GENRES);

export const STYLE_ZH = {
  Modal: '调式爵士',
  'Hard Bop': '硬波普',
  'Post Bop': '后波普',
  'Soul-Jazz': '灵魂爵士',
  'Jazz-Funk': '爵士放克',
  'Free Jazz': '自由爵士',
  'Cool Jazz': '冷爵士',
  Fusion: '融合爵士',
  Bop: '波普',
  'Avant-garde Jazz': '先锋爵士',
  'Latin Jazz': '拉丁爵士',
  'Afro-Cuban Jazz': '非洲古巴爵士',
  'Acid Jazz': '迷幻酸爵士',
  'Smooth Jazz': '轻爵士',
  Swing: '摇摆乐',
  'Big Band': '大乐队',
  'Contemporary Jazz': '当代爵士',
  'Space-Age': '太空时代',
  'Easy Listening': '轻音乐',
  Lounge: '沙发音乐',
  Exotica: '异域情调',
  'Bossa Nova': '波萨诺瓦',
  MPB: '巴西流行音乐',
  Samba: '桑巴',
  Afrobeat: '非洲节拍',
  African: '非洲律动',
  Highlife: '海莱夫',
  'Ethio-Jazz': '埃塞俄比亚爵士',
  Krautrock: '德国酸菜摇滚',
  'Library Music': '资料库音乐',
  Dub: '配音雷鬼',
  'Roots Reggae': '根源雷鬼',
  Rocksteady: '摇滚稳步',
  Ska: '斯卡',
  'Lovers Rock': '情人摇滚',
  Soul: '灵魂乐',
  Funk: '放克',
  'Psychedelic Soul': '迷幻灵魂乐',
  Boogie: '布吉',
  Disco: '迪斯科',
  'Italo-Disco': '意大利迪斯科',
  'P.Funk': '放克先驱',
  'Rhythm & Blues': '节奏布鲁斯',
  Gospel: '福音',
  'Neo Soul': '新灵魂乐',
  Boogaloo: '布加卢',
  Salsa: '萨尔萨',
  Cumbia: '昆比亚',
  Descarga: '古巴即兴',
  Tango: '探戈',
  Bolero: '波莱罗',
  Ambient: '氛围音乐',
  Downtempo: '缓拍',
  'Trip Hop': '神游舞曲',
  'Deep House': '深邃浩室',
  House: '浩室',
  Techno: '泰克诺',
  Minimal: '极简电音',
  Electro: '电音放克',
  'Synth-pop': '合成器流行',
  IDM: '智能舞曲',
  Breakbeat: '碎拍',
  'Drum n Bass': '鼓打贝斯',
  Leftfield: '左翼实验电音',
  Experimental: '实验音乐',
  Drone: '持续音',
  'Berlin-School': '柏林学派电音',
  'New Age': '新世纪',
  'Psychedelic Rock': '迷幻摇滚',
  'Prog Rock': '前卫摇滚',
  'Post-Punk': '后朋克',
  Shoegaze: '自赏摇滚',
  Surf: '冲浪摇滚',
  'Garage Rock': '车库摇滚',
  'Folk Rock': '民谣摇滚',
  'Post-Rock': '后摇',
  'Boom Bap': '黄金年代嘻哈',
  'Jazzy Hip-Hop': '爵士嘻哈',
  Instrumental: '纯器乐',
  Abstract: '抽象实验',
  Conscious: '意识说唱',
  Soundtrack: '电影原声',
  Score: '配乐',
  'City Pop': '都市流行',
  Kayōkyoku: '昭和歌谣',
  Chanson: '法国香颂',
  Flamenco: '弗拉门戈',
  Fado: '法朵',
  Hindustani: '北印度古典',
  'Delta Blues': '三角洲布鲁斯',
  'Chicago Blues': '芝加哥布鲁斯',
  'Modern Classical': '现代古典',
};

export const CURATED_STYLES = [
  'Modal', 'Hard Bop', 'Post Bop', 'Soul-Jazz', 'Jazz-Funk', 'Free Jazz', 'Cool Jazz', 'Fusion',
  'Avant-garde Jazz', 'Latin Jazz', 'Afro-Cuban Jazz', 'Acid Jazz', 'Bop', 'Contemporary Jazz',
  'Jazz-Rock', 'Free Improvisation', 'Swing', 'Big Band', 'Space-Age', 'Exotica', 'Lounge',
  'Bossa Nova', 'Future Jazz', 'Nu-Jazz', 'Spiritual Jazz', 'Soul', 'Funk', 'Psychedelic Soul',
  'Boogie', 'Disco', 'P.Funk', 'Rhythm & Blues', 'Gospel', 'Neo Soul', 'Northern Soul', 'Afrobeat',
  'MPB', 'Samba', 'Boogaloo', 'Salsa', 'Cumbia', 'Descarga', 'Son', 'Mambo', 'Bolero', 'Tango',
  'African', 'Highlife', 'Soukous', 'Ethio-Jazz', 'Dub', 'Roots Reggae', 'Rocksteady', 'Ska',
  'Lovers Rock', 'Calypso', 'Kayōkyoku', 'Chanson', 'Flamenco', 'Fado', 'Hindustani', 'Gamelan',
  'Ambient', 'Downtempo', 'Trip Hop', 'Deep House', 'House', 'Techno', 'Minimal', 'Electro',
  'Italo-Disco', 'Synth-pop', 'IDM', 'Breakbeat', 'Drum n Bass', 'Leftfield', 'Experimental',
  'Drone', 'Berlin-School', 'New Age', 'Dub Techno', 'Balearic', 'Broken Beat', 'Coldwave',
  'Krautrock', 'Psychedelic Rock', 'Prog Rock', 'Post-Punk', 'Shoegaze', 'Post-Rock', 'Space Rock',
  'Garage Rock', 'Surf', 'Folk Rock', 'Dream Pop', 'New Wave', 'No Wave', 'Canterbury Scene',
  'Boom Bap', 'Jazzy Hip-Hop', 'Instrumental', 'Abstract', 'Conscious', 'Soundtrack', 'Score',
  'Library Music', 'Delta Blues', 'Chicago Blues', 'Electric Blues', 'Modern Classical', 'Minimalism',
];

export const COUNTRIES = [
  { en: 'US', zh: '美国', region: '美洲' },
  { en: 'UK', zh: '英国', region: '欧洲' },
  { en: 'Japan', zh: '日本', region: '亚洲' },
  { en: 'Brazil', zh: '巴西', region: '美洲' },
  { en: 'France', zh: '法国', region: '欧洲' },
  { en: 'Germany', zh: '德国', region: '欧洲' },
  { en: 'Italy', zh: '意大利', region: '欧洲' },
  { en: 'Jamaica', zh: '牙买加', region: '美洲' },
  { en: 'Ethiopia', zh: '埃塞俄比亚', region: '非洲' },
  { en: 'Nigeria', zh: '尼日利亚', region: '非洲' },
  { en: 'Ghana', zh: '加纳', region: '非洲' },
  { en: 'Turkey', zh: '土耳其', region: '亚洲' },
  { en: 'Netherlands', zh: '荷兰', region: '欧洲' },
  { en: 'Sweden', zh: '瑞典', region: '欧洲' },
  { en: 'Canada', zh: '加拿大', region: '美洲' },
  { en: 'Colombia', zh: '哥伦比亚', region: '美洲' },
  { en: 'Cuba', zh: '古巴', region: '美洲' },
  { en: 'Peru', zh: '秘鲁', region: '美洲' },
  { en: 'Mexico', zh: '墨西哥', region: '美洲' },
  { en: 'Argentina', zh: '阿根廷', region: '美洲' },
  { en: 'South Africa', zh: '南非', region: '非洲' },
  { en: 'Senegal', zh: '塞内加尔', region: '非洲' },
  { en: 'Egypt', zh: '埃及', region: '非洲' },
  { en: 'Iran', zh: '伊朗', region: '亚洲' },
  { en: 'India', zh: '印度', region: '亚洲' },
  { en: 'Indonesia', zh: '印度尼西亚', region: '亚洲' },
  { en: 'Thailand', zh: '泰国', region: '亚洲' },
  { en: 'South Korea', zh: '韩国', region: '亚洲' },
  { en: 'Philippines', zh: '菲律宾', region: '亚洲' },
  { en: 'Lebanon', zh: '黎巴嫩', region: '亚洲' },
  { en: 'Spain', zh: '西班牙', region: '欧洲' },
  { en: 'Portugal', zh: '葡萄牙', region: '欧洲' },
  { en: 'Poland', zh: '波兰', region: '欧洲' },
  { en: 'Greece', zh: '希腊', region: '欧洲' },
  { en: 'Australia', zh: '澳大利亚', region: '大洋洲' },
];

const COUNTRY_ZH = {
  ...Object.fromEntries(COUNTRIES.map((c) => [c.en, c.zh])),
  USA: '美国',
  'United States': '美国',
  'United Kingdom': '英国',
  'West Germany': '西德',
  Congo: '刚果',
  Zaire: '扎伊尔(刚果)',
};

export const CURATED_LABELS = [
  { name: 'Blue Note', noteZh: '硬波普与调式爵士圣殿' },
  { name: 'Impulse!', noteZh: '灵性爵士与先锋爵士传奇' },
  { name: 'Prestige', noteZh: '纽约黄金时代硬波普厂牌' },
  { name: 'Riverside Records', noteZh: 'Bill Evans / Monk 经典爵士' },
  { name: 'ECM Records', noteZh: '欧洲冷冽空间爵士美学' },
  { name: 'Strata-East', noteZh: '70 年代独立灵性爵士' },
  { name: 'Black Jazz Records', noteZh: '奥克兰灵魂爵士宝藏' },
  { name: 'Three Blind Mice', noteZh: '日本传奇发烧爵士厂牌' },
  { name: 'CTI Records', noteZh: '70 年代精致融合爵士' },
  { name: 'Pacific Jazz', noteZh: '西海岸冷爵士名厂' },
  { name: 'Contemporary Records', noteZh: '西海岸硬朗爵士名录' },
  { name: 'Verve Records', noteZh: '经典摇摆与人声爵士' },
  { name: 'MPS Records', noteZh: '德国欧洲爵士发烧大厂' },
  { name: 'Soul Jazz Records', noteZh: '跨界冷门合辑与复刻' },
  { name: 'Studio One', noteZh: '牙买加雷鬼与斯卡摇篮' },
  { name: 'Trojan Records', noteZh: '英国雷鬼与配音经典' },
  { name: 'Fania Records', noteZh: '纽约萨尔萨与拉丁布加卢' },
  { name: 'Elenco', noteZh: '巴西波萨诺瓦设计名厂' },
  { name: 'Motown', noteZh: '底特律黄金灵魂乐' },
  { name: 'Stax', noteZh: '孟菲斯南方灵魂与放克' },
  { name: 'Salsoul Records', noteZh: '纽约迪斯科与采样宝库' },
  { name: 'KPM Music', noteZh: '英国传奇资料库音乐' },
  { name: 'Brain', noteZh: '德国酸菜摇滚核心厂牌' },
  { name: 'Warp Records', noteZh: 'IDM 与先锋电子' },
  { name: 'Ninja Tune', noteZh: '神游舞曲与冷门节拍' },
  { name: 'Stones Throw Records', noteZh: '地下爵士嘻哈与放克' },
  { name: 'Analog Africa', noteZh: '非洲与拉丁冷门黑胶挖掘' },
  { name: 'Habibi Funk', noteZh: '中东与北非复古律动' },
];

export const JOURNEY_52_STOPS = [
  { week: 1, titleEn: '1970s Brazil', titleZh: '1970s 巴西', decade: 1970, country: 'Brazil' },
  { week: 2, titleEn: '1960s Reggae from Jamaica', titleZh: '1960s 牙买加雷鬼', decade: 1960, country: 'Jamaica', genre: 'Reggae' },
  { week: 3, titleEn: '1970s Nigeria', titleZh: '1970s 尼日利亚', decade: 1970, country: 'Nigeria' },
  { week: 4, titleEn: '1980s Japan', titleZh: '1980s 日本', decade: 1980, country: 'Japan' },
  { week: 5, titleEn: '1970s Ethiopia', titleZh: '1970s 埃塞俄比亚', decade: 1970, country: 'Ethiopia' },
  { week: 6, titleEn: '1960s France', titleZh: '1960s 法国', decade: 1960, country: 'France' },
  { week: 7, titleEn: '1970s Turkey', titleZh: '1970s 土耳其', decade: 1970, country: 'Turkey', isCurrentWeek: true },
  { week: 8, titleEn: '1980s Electronic from Italy', titleZh: '1980s 意大利电子', decade: 1980, country: 'Italy', genre: 'Electronic' },
  { week: 9, titleEn: '1970s Krautrock from Germany', titleZh: '1970s 德国酸菜摇滚', decade: 1970, country: 'Germany', style: 'Krautrock' },
  { week: 10, titleEn: '1950s Jazz from the US', titleZh: '1950s 美国爵士', decade: 1950, country: 'US', genre: 'Jazz' },
  { week: 11, titleEn: '1970s Ghana', titleZh: '1970s 加纳', decade: 1970, country: 'Ghana' },
  { week: 12, titleEn: '1980s Brazil', titleZh: '1980s 巴西', decade: 1980, country: 'Brazil' },
  { week: 13, titleEn: '1960s Funk / Soul from the US', titleZh: '1960s 美国放克/灵魂', decade: 1960, country: 'US', genre: 'Funk / Soul' },
  { week: 14, titleEn: '1970s Reggae from Jamaica', titleZh: '1970s 牙买加雷鬼', decade: 1970, country: 'Jamaica', genre: 'Reggae' },
  { week: 15, titleEn: '1990s Hip Hop from the US', titleZh: '1990s 美国嘻哈', decade: 1990, country: 'US', genre: 'Hip Hop' },
  { week: 16, titleEn: '1970s India', titleZh: '1970s 印度', decade: 1970, country: 'India' },
  { week: 17, titleEn: '1960s Psychedelic Rock from the UK', titleZh: '1960s 英国迷幻摇滚', decade: 1960, country: 'UK', style: 'Psychedelic Rock' },
  { week: 18, titleEn: '1970s Peru', titleZh: '1970s 秘鲁', decade: 1970, country: 'Peru' },
  { week: 19, titleEn: '1980s South Africa', titleZh: '1980s 南非', decade: 1980, country: 'South Africa' },
  { week: 20, titleEn: '1970s Latin from Colombia', titleZh: '1970s 哥伦比亚拉丁', decade: 1970, country: 'Colombia', genre: 'Latin' },
  { week: 21, titleEn: '1960s Japan', titleZh: '1960s 日本', decade: 1960, country: 'Japan' },
  { week: 22, titleEn: '1970s Iran', titleZh: '1970s 伊朗', decade: 1970, country: 'Iran' },
  { week: 23, titleEn: '1980s France', titleZh: '1980s 法国', decade: 1980, country: 'France' },
  { week: 24, titleEn: '1970s Indonesia', titleZh: '1970s 印度尼西亚', decade: 1970, country: 'Indonesia' },
  { week: 25, titleEn: '1990s Electronic from the UK', titleZh: '1990s 英国电子', decade: 1990, country: 'UK', genre: 'Electronic' },
  { week: 26, titleEn: '1970s Mexico', titleZh: '1970s 墨西哥', decade: 1970, country: 'Mexico' },
  { week: 27, titleEn: '1960s Bossa Nova from Brazil', titleZh: '1960s 巴西波萨诺瓦', decade: 1960, country: 'Brazil', style: 'Bossa Nova' },
  { week: 28, titleEn: '1980s Nigeria', titleZh: '1980s 尼日利亚', decade: 1980, country: 'Nigeria' },
  { week: 29, titleEn: '1970s Greece', titleZh: '1970s 希腊', decade: 1970, country: 'Greece' },
  { week: 30, titleEn: '1980s Electronic from Germany', titleZh: '1980s 德国电子', decade: 1980, country: 'Germany', genre: 'Electronic' },
  { week: 31, titleEn: '1970s Cuba', titleZh: '1970s 古巴', decade: 1970, country: 'Cuba' },
  { week: 32, titleEn: '1960s Italy', titleZh: '1960s 意大利', decade: 1960, country: 'Italy' },
  { week: 33, titleEn: '1970s Thailand', titleZh: '1970s 泰国', decade: 1970, country: 'Thailand' },
  { week: 34, titleEn: '1980s Funk / Soul from the US', titleZh: '1980s 美国放克/灵魂', decade: 1980, country: 'US', genre: 'Funk / Soul' },
  { week: 35, titleEn: '1970s Argentina', titleZh: '1970s 阿根廷', decade: 1970, country: 'Argentina' },
  { week: 36, titleEn: '1960s Sweden', titleZh: '1960s 瑞典', decade: 1960, country: 'Sweden' },
  { week: 37, titleEn: '1970s Senegal', titleZh: '1970s 塞内加尔', decade: 1970, country: 'Senegal' },
  { week: 38, titleEn: '1980s Turkey', titleZh: '1980s 土耳其', decade: 1980, country: 'Turkey' },
  { week: 39, titleEn: '1970s South Korea', titleZh: '1970s 韩国', decade: 1970, country: 'South Korea' },
  { week: 40, titleEn: '1990s Japan', titleZh: '1990s 日本', decade: 1990, country: 'Japan' },
  { week: 41, titleEn: '1970s Netherlands', titleZh: '1970s 荷兰', decade: 1970, country: 'Netherlands' },
  { week: 42, titleEn: '1960s Spain', titleZh: '1960s 西班牙', decade: 1960, country: 'Spain' },
  { week: 43, titleEn: '1970s Egypt', titleZh: '1970s 埃及', decade: 1970, country: 'Egypt' },
  { week: 44, titleEn: '1980s Reggae from Jamaica', titleZh: '1980s 牙买加雷鬼', decade: 1980, country: 'Jamaica', genre: 'Reggae' },
  { week: 45, titleEn: '1970s Poland', titleZh: '1970s 波兰', decade: 1970, country: 'Poland' },
  { week: 46, titleEn: '1990s Brazil', titleZh: '1990s 巴西', decade: 1990, country: 'Brazil' },
  { week: 47, titleEn: '1970s Congo', titleZh: '1970s 扎伊尔(刚果)', decade: 1970, country: 'Congo' },
  { week: 48, titleEn: '1980s UK', titleZh: '1980s 英国', decade: 1980, country: 'UK' },
  { week: 49, titleEn: '1970s Lebanon', titleZh: '1970s 黎巴嫩', decade: 1970, country: 'Lebanon' },
  { week: 50, titleEn: '1960s Rock from the US', titleZh: '1960s 美国摇滚', decade: 1960, country: 'US', genre: 'Rock' },
  { week: 51, titleEn: '1970s Philippines', titleZh: '1970s 菲律宾', decade: 1970, country: 'Philippines' },
  { week: 52, titleEn: '1970s Australia', titleZh: '1970s 澳大利亚', decade: 1970, country: 'Australia' },
];

export function translateGenre(en) {
  return GENRE_ZH[en] || en || '';
}

export function translateCountry(en) {
  return COUNTRY_ZH[en] || en || '';
}

export function translateStyleShort(en) {
  return STYLE_ZH[en] || en || '';
}

export function translateStyleWithOriginal(en) {
  const zh = STYLE_ZH[en];
  return zh && zh !== en ? `${zh} · ${en}` : en;
}

export function formatViewsThreshold(views) {
  if (!views) return '';
  if (views >= 1000000) return `<${Math.round(views / 1000000)}M`;
  if (views >= 1000) return `<${Math.round(views / 1000)}K`;
  return `<${views}`;
}

export function filterSummaryText(filter = {}) {
  const parts = [];
  if (filter.style) parts.push(translateStyleShort(filter.style));
  else if (filter.genre) parts.push(translateGenre(filter.genre));
  else parts.push('全流派');

  if (filter.yearMin && filter.yearMax) parts.push(`${filter.yearMin}–${filter.yearMax}`);
  else if (filter.yearMin) parts.push(`${filter.yearMin}年起`);
  else if (filter.yearMax) parts.push(`${filter.yearMax}年前`);

  if (filter.country) parts.push(translateCountry(filter.country));
  if (filter.label) parts.push(filter.label);
  if (filter.maxViews) parts.push(`冷门 ${formatViewsThreshold(filter.maxViews)}`);
  if (filter.format) parts.push(filter.format);
  return parts.join(' · ') || '全部唱片';
}

export function trackSubtitleLine(track) {
  if (!track) return '';
  const parts = [];
  if (track.artist) parts.push(track.artist);
  if (track.year) parts.push(String(track.year));
  if (track.country) parts.push(translateCountry(track.country));
  const st = track.style?.[0] || track.genre?.[0];
  if (st) parts.push(translateStyleShort(st));
  return parts.join(' · ');
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
