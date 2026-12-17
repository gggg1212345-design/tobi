const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const TARGET_URL = process.env.DARKNESS_SERVER_URL || 'http://localhost:3000/dashboard';

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#07070B',
    title: 'DARKNESS LIVE',
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const menuTemplate = [
    {
      label: 'DARKNESS LIVE',
      submenu: [
        { label: 'Painel Principal', click: () => win.loadURL(`${new URL(TARGET_URL).origin}/dashboard`) },
        { label: 'Site Oficial', click: () => win.loadURL(`${new URL(TARGET_URL).origin}/`) },
        { type: 'separator' },
        { label: 'Recarregar', role: 'reload' },
        { label: 'Sair', role: 'quit' },
      ],
    },
    {
      label: 'OBS & Ferramentas',
      submenu: [
        {
          label: 'Abrir Downloads no Navegador',
          click: () => shell.openExternal(`${new URL(TARGET_URL).origin}/downloads`),
        },
        { label: 'Ferramentas de Desenvolvedor', role: 'toggleDevTools' },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));

  win.loadURL(TARGET_URL).catch(() => {
    const localFallback = path.join(__dirname, 'web-dist', 'index.html');
    win.loadFile(localFallback);
  });
}

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
