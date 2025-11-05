const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

app.on('ready', () => {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Load the local HTML file directly
  const startUrl = `file://${path.join(__dirname, '../public/index.html')}`;
  
  mainWindow.loadURL(startUrl);
  mainWindow.webContents.openDevTools(); // Remove for production
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});