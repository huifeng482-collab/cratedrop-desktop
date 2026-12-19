const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('crateApi', {
  // 窗口控制
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  close: () => ipcRenderer.invoke('window:close'),
  openExternal: (url) => ipcRenderer.invoke('window:openExternal', url),

  // YouTube & CrateDrop 账户
  openYoutubeLogin: () => ipcRenderer.invoke('youtube:openLogin'),
  logoutYoutube: () => ipcRenderer.invoke('youtube:logout'),
  onYoutubeLoginClosed: (cb) => {
    const listener = () => cb();
    ipcRenderer.on('youtube-login-closed', listener);
    return () => ipcRenderer.removeListener('youtube-login-closed', listener);
  },

  openCrateDropLogin: () => ipcRenderer.invoke('cratedrop:openLogin'),
  logoutCrateDrop: () => ipcRenderer.invoke('cratedrop:logout'),
  fetchCrateDropAccount: () => ipcRenderer.invoke('cratedrop:status'),
  onCrateDropLoginClosed: (cb) => {
    const listener = () => cb();
    ipcRenderer.on('cratedrop-login-closed', listener);
    return () => ipcRenderer.removeListener('cratedrop-login-closed', listener);
  },

  // 本地持久化 Store
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStore: (data) => ipcRenderer.invoke('store:save', data),

  // CrateDrop & 歌词数据接口
  discover: (payload) => ipcRenderer.invoke('api:discover', payload),
  fetchDaily: () => ipcRenderer.invoke('api:daily'),
  fetchFlip: () => ipcRenderer.invoke('api:flip'),
  buildRadio: (seed) => ipcRenderer.invoke('api:radio', seed),
  fetchRelease: (id) => ipcRenderer.invoke('api:release', id),
  fetchRising: () => ipcRenderer.invoke('api:rising'),
  resolveRising: (item) => ipcRenderer.invoke('api:resolveRising', item),
  fetchWeekly: (force = false) => ipcRenderer.invoke('api:weekly', force),
  resolveWeekly: (item) => ipcRenderer.invoke('api:resolveWeekly', item),
  fetchOnThisDay: (force = false) => ipcRenderer.invoke('api:onThisDay', force),
  resolveOnThisDay: (item) => ipcRenderer.invoke('api:resolveOnThisDay', item),
  fetchJourneyWeek: () => ipcRenderer.invoke('api:journeyWeek'),
  fetchStyles: () => ipcRenderer.invoke('api:styles'),
  fetchLabels: () => ipcRenderer.invoke('api:labels'),
  fetchLyrics: (artist, title) => ipcRenderer.invoke('api:lyrics', { artist, title }),
});
