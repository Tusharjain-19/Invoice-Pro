const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('invoiceProDesktop', {
  isDesktop: true,
  getAppInfo: () => ipcRenderer.invoke('desktop:get-app-info'),
  getBackupConfig: () => ipcRenderer.invoke('desktop:get-backup-config'),
  setBackupConfig: (partial) => ipcRenderer.invoke('desktop:set-backup-config', partial),
  selectBackupFolder: () => ipcRenderer.invoke('desktop:select-backup-folder'),
  writeAutoBackup: (payload) => ipcRenderer.invoke('desktop:write-auto-backup', payload),
  openBackupFolder: () => ipcRenderer.invoke('desktop:open-backup-folder'),
  getSystemPrinters: () => ipcRenderer.invoke('desktop:get-system-printers'),
  printWindow: (options) => ipcRenderer.invoke('desktop:print-window', options),
});
