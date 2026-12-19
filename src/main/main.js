const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, session, shell, desktopCapturer } = require('electron');
const crateService = require('./crateService');

const PARTITION = 'persist:cratedrop';
const RENDERER_DIR = path.join(__dirname, '..', 'renderer');
const APP_ICON_PATH = path.join(__dirname, '..', '..', 'assets', 'icon.png');

let mainWindow = null;
let youtubeLoginWindow = null;
let crateDropLoginWindow = null;
let localServer = null;
let localServerPort = 0;

// ---- 本地持久化 Store (收藏 / 历史 / 笔记 / 环球之旅打卡 / 偏好设置) ----

function getStorePath() {
  return path.join(app.getPath('userData'), 'cratedrop-desktop-store.json');
}

const DEFAULT_STORE = {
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
    leftVisualMode: 'cover', // 'cover' | 'osc'
    oscMode: 'wave', // 'wave' | 'fft' | 'xy'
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
};

function readStore() {
  try {
    const p = getStorePath();
    if (!fs.existsSync(p)) return structuredClone(DEFAULT_STORE);
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    return {
      ...structuredClone(DEFAULT_STORE),
      ...parsed,
      preferences: {
        ...structuredClone(DEFAULT_STORE.preferences),
        ...(parsed.preferences || {}),
        savedFilter: {
          ...structuredClone(DEFAULT_STORE.preferences.savedFilter),
          ...(parsed.preferences?.savedFilter || {}),
        },
      },
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeStore(nextStore) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(getStorePath(), JSON.stringify(nextStore, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write store:', err);
  }
}

// ---- 本地 HTTP 静态宿主 (比 file:// 稳定兼容 YouTube IFrame API，杜绝 origin='null') ----

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startLocalRendererServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.normalize(path.join(RENDERER_DIR, rel));
      if (!fullPath.startsWith(RENDERER_DIR) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      fs.createReadStream(fullPath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      localServer = server;
      localServerPort = addr.port;
      resolve(addr.port);
    });
  });
}

// ---- 配置持久化 Session：注入合法 YouTube Referer 防 Error 153 + 开启 Windows 音频 Loopback ----

function configureSession() {
  const ses = session.fromPartition(PARTITION);

  // 让 crateService 复用当前持久化分区的 Cookie 与系统网络配置，登录 CrateDrop 后自动带会话请求
  crateService.setFetchImpl((url, options) => ses.fetch(url, options));

  // 为发往 YouTube 嵌入式播放器的请求注入合法 HTTPS Referer，彻底杜绝 Error 153
  ses.webRequest.onBeforeSendHeaders(
    {
      urls: [
        'https://*.youtube.com/*',
        'https://*.youtube-nocookie.com/*',
        'https://*.googlevideo.com/*',
      ],
    },
    (details, callback) => {
      const headers = { ...details.requestHeaders };
      if (details.url.includes('/embed/') || details.url.includes('iframe_api') || details.url.includes('/youtubei/')) {
        if (!headers.Referer || headers.Referer.startsWith('http://127.0.0.1') || headers.Referer.startsWith('file://')) {
          headers.Referer = 'https://www.cratedrop.app/';
        }
      }
      callback({ requestHeaders: headers });
    },
  );

  // 允许渲染进程直接捕获 Windows 音频回环 (WASAPI loopback)，60fps 真实驱动示波器
  ses.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen'] });
      if (sources.length > 0) {
        callback({ video: sources[0], audio: 'loopback' });
      } else {
        callback({});
      }
    } catch {
      callback({});
    }
  });
}

async function createMainWindow() {
  const port = await startLocalRendererServer();
  configureSession();

  mainWindow = new BrowserWindow({
    width: 1180,
    height: 750,
    minWidth: 920,
    minHeight: 620,
    frame: false,
    title: 'CrateDrop',
    icon: APP_ICON_PATH,
    backgroundColor: '#F2EFE9',
    show: false,
    webPreferences: {
      partition: PARTITION,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
}

function openYoutubeLoginWindow() {
  if (youtubeLoginWindow && !youtubeLoginWindow.isDestroyed()) {
    youtubeLoginWindow.focus();
    return;
  }
  youtubeLoginWindow = new BrowserWindow({
    width: 500,
    height: 680,
    title: '登录 YouTube Premium 账户 · CrateDrop',
    icon: APP_ICON_PATH,
    backgroundColor: '#F2EFE9',
    autoHideMenuBar: true,
    parent: mainWindow || undefined,
    webPreferences: {
      partition: PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  youtubeLoginWindow.loadURL(
    'https://accounts.google.com/ServiceLogin?service=youtube&continue=https%3A%2F%2Fwww.youtube.com%2F',
  );

  youtubeLoginWindow.on('closed', () => {
    youtubeLoginWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('youtube-login-closed');
    }
  });
}

function openCrateDropLoginWindow() {
  if (crateDropLoginWindow && !crateDropLoginWindow.isDestroyed()) {
    crateDropLoginWindow.focus();
    return;
  }
  crateDropLoginWindow = new BrowserWindow({
    width: 500,
    height: 700,
    title: '登录 CrateDrop 账户 · CrateDrop',
    icon: APP_ICON_PATH,
    backgroundColor: '#F2EFE9',
    autoHideMenuBar: true,
    parent: mainWindow || undefined,
    webPreferences: {
      partition: PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  crateDropLoginWindow.loadURL('https://www.cratedrop.app/login');

  crateDropLoginWindow.on('closed', () => {
    crateDropLoginWindow = null;
    cache.weekly = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('cratedrop-login-closed');
    }
  });
}

async function clearCookiesForDomains(domains) {
  const ses = session.fromPartition(PARTITION);
  const allCookies = await ses.cookies.get({});
  for (const cookie of allCookies) {
    const host = (cookie.domain || '').replace(/^\./, '').toLowerCase();
    if (!domains.some((d) => host === d || host.endsWith(`.${d}`))) continue;
    const protocol = cookie.secure ? 'https' : 'http';
    const cookieUrl = `${protocol}://${host}${cookie.path || '/'}`;
    try {
      await ses.cookies.remove(cookieUrl, cookie.name);
    } catch {
      // ignore single cookie removal failure
    }
  }
}

// ---- IPC 处理器 ----

const cache = {
  weekly: null,
  onThisDay: null,
  styles: null,
  labels: null,
  journeyWeek: null,
};

function registerIpc() {
  // 窗口控制
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:toggleMaximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    }
    mainWindow.maximize();
    return true;
  });
  ipcMain.handle('window:close', () => mainWindow?.close());
  ipcMain.handle('window:openExternal', (_e, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      return shell.openExternal(url);
    }
    return false;
  });

  // YouTube & CrateDrop 双账户独立登录/注销（分域清除 Cookie，互不干扰）
  ipcMain.handle('youtube:openLogin', () => {
    openYoutubeLoginWindow();
    return true;
  });
  ipcMain.handle('youtube:logout', async () => {
    await clearCookiesForDomains(['youtube.com', 'youtube-nocookie.com', 'google.com', 'googlevideo.com']);
    return true;
  });

  ipcMain.handle('cratedrop:openLogin', () => {
    openCrateDropLoginWindow();
    return true;
  });
  ipcMain.handle('cratedrop:logout', async () => {
    await clearCookiesForDomains(['cratedrop.app', 'supabase.co']);
    cache.weekly = null;
    return true;
  });
  ipcMain.handle('cratedrop:status', () => crateService.fetchCrateDropAccount());

  // 本地持久化 Store
  ipcMain.handle('store:load', () => readStore());
  ipcMain.handle('store:save', (_e, data) => {
    writeStore(data);
    return true;
  });

  // CrateDrop APIs & 公开页面解析
  ipcMain.handle('api:discover', (_e, { filter, excludeReleaseIds, excludeVideoIds }) =>
    crateService.discoverTrack(filter, excludeReleaseIds, excludeVideoIds),
  );
  ipcMain.handle('api:daily', () => crateService.fetchDaily());
  ipcMain.handle('api:flip', () => crateService.fetchFlip());
  ipcMain.handle('api:radio', (_e, seed) => crateService.buildCrateRadio(seed));
  ipcMain.handle('api:release', (_e, id) => crateService.fetchReleaseDetail(id));
  ipcMain.handle('api:rising', () => crateService.fetchRising());
  ipcMain.handle('api:resolveRising', (_e, item) => crateService.resolveRisingItem(item));

  ipcMain.handle('api:weekly', async (_e, force = false) => {
    if (!force && cache.weekly) return cache.weekly;
    const html = await crateService.fetchHtml('/weekly');
    const parsed = crateService.parseWeeklyCrateHtml(html);
    if (parsed.items.length > 0) cache.weekly = parsed;
    return parsed;
  });
  ipcMain.handle('api:resolveWeekly', (_e, item) => crateService.resolveWeeklyItem(item));

  ipcMain.handle('api:onThisDay', async (_e, force = false) => {
    if (!force && cache.onThisDay) return cache.onThisDay;
    const html = await crateService.fetchHtml('/on-this-day');
    const parsed = crateService.parseOnThisDayHtml(html);
    if (parsed.items.length > 0) cache.onThisDay = parsed;
    return parsed;
  });
  ipcMain.handle('api:resolveOnThisDay', (_e, item) => crateService.resolveOnThisDayItem(item));

  ipcMain.handle('api:journeyWeek', async () => {
    if (cache.journeyWeek) return cache.journeyWeek;
    try {
      const html = await crateService.fetchHtml('/journey');
      cache.journeyWeek = crateService.parseCurrentJourneyWeek(html);
      return cache.journeyWeek;
    } catch {
      return null;
    }
  });

  ipcMain.handle('api:styles', async () => {
    if (cache.styles) return cache.styles;
    try {
      const html = await crateService.fetchHtml('/map/styles');
      const parsed = crateService.parseStylesMapHtml(html);
      if (parsed.length > 0) cache.styles = parsed;
      return parsed;
    } catch {
      return [];
    }
  });

  ipcMain.handle('api:labels', async () => {
    if (cache.labels) return cache.labels;
    try {
      const html = await crateService.fetchHtml('/discover/labels');
      const parsed = crateService.parseLabelsListHtml(html);
      if (parsed.length > 0) cache.labels = parsed;
      return parsed;
    } catch {
      return [];
    }
  });

  ipcMain.handle('api:lyrics', (_e, { artist, title }) => crateService.fetchLyrics(artist, title));
}

app.whenReady().then(async () => {
  registerIpc();
  await createMainWindow();
});

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
  app.quit();
});
