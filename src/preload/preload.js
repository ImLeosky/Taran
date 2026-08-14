const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openAudioFiles: () => ipcRenderer.invoke('dialog:openAudio'),
  openSingleAudioFile: () => ipcRenderer.invoke('dialog:openSingleAudio'),
  openTextFile: () => ipcRenderer.invoke('dialog:openText'),
  saveProject: (data) => ipcRenderer.invoke('dialog:saveProject', data),
  openProject: () => ipcRenderer.invoke('dialog:openProject'),
  pathExists: (filePath) => ipcRenderer.invoke('fs:pathExists', filePath),
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  scanDirectory: (dirPath) => ipcRenderer.invoke('fs:scanDirectory', dirPath),
});