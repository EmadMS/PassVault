const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  ping: () => ipcRenderer.invoke('ping'),
  notifyActivity: () => ipcRenderer.send('user-activity'),
  onLockVault: (callback) => ipcRenderer.on('lock-vault', () => callback()),
  onAddPassword: (callback) => ipcRenderer.on('add-password', (event, cred) => callback(cred)),
  setPasswords: (passwords) => ipcRenderer.invoke('set-passwords', passwords),
  lockVault: () => ipcRenderer.invoke('lock-vault'),
  readVaultFile: () => ipcRenderer.invoke('read-vault-file'),
  writeVaultFile: (data) => ipcRenderer.invoke('write-vault-file', data)
});
