const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App information
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getPlatform: () => ipcRenderer.invoke('get-platform'),

  // Update checking
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),

  // Game controls
  onNewGame: (callback) => ipcRenderer.on('new-game', callback),
  onTogglePause: (callback) => ipcRenderer.on('toggle-pause', callback),
  onOpenSettings: (callback) => ipcRenderer.on('open-settings', callback),

  // Remove listeners
  removeAllListeners: (event) => ipcRenderer.removeAllListeners(event),

  // Platform detection
  platform: process.platform,
  isElectron: true
});

// Also expose a simple way to check if we're in Electron
contextBridge.exposeInMainWorld('isElectron', true);