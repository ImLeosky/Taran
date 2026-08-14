const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

function createMainWindow() {
    const mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        show: false,
        icon: path.join(__dirname, '..', '..', 'assets', 'icons', 'icon.png'),
        webPreferences: {
            preload: path.join(__dirname, '..', 'preload/preload.js'),
            contextIsolation: true,
        }
    });

    mainWindow.loadFile(path.join(__dirname, '..', 'renderer/index.html'));
    
    const menuTemplate = [
        { role: 'fileMenu' },
        { role: 'editMenu' },
        { role: 'viewMenu' },
        { role: 'windowMenu' },
        {
            role: 'help',
            submenu: [
                {
                    label: 'Acerca de Control de Teatro',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: 'Acerca de',
                            message: 'Taran - Control de Teatro v1.0',
                            detail: 'Desarrollado por: Leonardo Cerquera\n\nUna aplicación para simplificar el manejo de luces y sonido en producciones teatrales.',
                            icon: path.join(__dirname, '..', '..', 'assets', 'icons', 'icon.png')
                        });
                    }
                }
            ]
        }
    ];
    const menu = Menu.buildFromTemplate(menuTemplate);
    Menu.setApplicationMenu(menu);

    return mainWindow;
}

function createSplashWindow() {
    const splashWindow = new BrowserWindow({
        width: 400,
        height: 300,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
        resizable: false,
        icon: path.join(__dirname, '..', '..', 'assets', 'icons', 'icon.png'), // <-- ¡LÍNEA AÑADIDA Y CORREGIDA!
        webPreferences: {
            contextIsolation: true
        }
    });
    splashWindow.loadFile(path.join(__dirname, '..', 'renderer/splash.html'));
    return splashWindow;
}

app.whenReady().then(() => {
    const splashWindow = createSplashWindow();
    const mainWindow = createMainWindow();

    mainWindow.once('ready-to-show', () => {
        setTimeout(() => {
            splashWindow.destroy();
            mainWindow.show();
        }, 6000);
    });

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-icon-path', () => {
    return path.join(__dirname, '..', '..', 'assets', 'icons', 'icon.png');
});

// --- IPC Handlers ---

ipcMain.handle('dialog:openAudio', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'webm'] }]
  });
  return canceled ? [] : filePaths;
});

ipcMain.handle('dialog:openSingleAudio', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'webm'] }]
  });
  return canceled ? null : filePaths[0];
});

ipcMain.handle('dialog:openText', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        filters: [{ name: 'Guión / Texto', extensions: ['txt', 'md', 'html', 'htm'] }]
    });
    if (!canceled && filePaths.length > 0) {
        const buffer = fs.readFileSync(filePaths[0]);
        
        // Auto-detección inteligente de codificación (UTF-8 vs Latin1/ANSI)
        let content = '';
        if (Buffer.isUtf8 && Buffer.isUtf8(buffer)) {
            content = buffer.toString('utf-8');
        } else {
            content = buffer.toString('latin1'); // Soporte para acentos y eñes de Windows-1252/ANSI
        }
        
        return { success: true, content, filePath: filePaths[0] };
    }
    return { success: false };
});

ipcMain.handle('dialog:saveProject', async (event, data) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Guardar Configuración de la Obra',
    filters: [{ name: 'Teatro App Project', extensions: ['json'] }]
  });
  if (!canceled) {
    fs.writeFileSync(filePath, data);
    return { success: true, path: filePath };
  }
  return { success: false };
});

ipcMain.handle('dialog:openProject', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Cargar Configuración de la Obra',
    properties: ['openFile'],
    filters: [{ name: 'Teatro App Project', extensions: ['json'] }]
  });
  if (!canceled) {
    const data = fs.readFileSync(filePaths[0], 'utf-8');
    return { success: true, data: data };
  }
  return { success: false };
});

ipcMain.handle('fs:pathExists', (event, filePath) => {
    return fs.existsSync(filePath);
});

ipcMain.handle('dialog:openDirectory', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openDirectory'],
    title: 'Seleccionar Carpeta con Pistas de Audio'
  });
  return canceled ? null : filePaths[0];
});

ipcMain.handle('fs:scanDirectory', async (event, dirPath) => {
  try {
    const files = fs.readdirSync(dirPath);
    return files.map(file => ({
      name: file,
      path: path.join(dirPath, file)
    }));
  } catch (error) {
    return [];
  }
});