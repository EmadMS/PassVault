const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

const vaultPath = path.join(app.getPath('userData'), 'vault.enc');

const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;

let mainWindow;
let idleTimeout = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    minWidth: 800,
    minHeight: 500,
    titleBarStyle: 'hiddenInset', // Modern Mac look
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  resetIdleTimer();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Auto-lock feature (15 minutes = 900000 ms)
const LOCK_TIMEOUT = 15 * 60 * 1000;

function resetIdleTimer() {
  if (idleTimeout) clearTimeout(idleTimeout);
  idleTimeout = setTimeout(() => {
    if (mainWindow) {
      mainWindow.webContents.send('lock-vault');
    }
  }, LOCK_TIMEOUT);
}

// Reset idle timer on any IPC interaction
ipcMain.handle('ping', () => {
  resetIdleTimer();
  return 'pong';
});

// Listen for mouse/keyboard activity to reset timer
ipcMain.on('user-activity', () => {
  resetIdleTimer();
});

// IPC SERVER for Native Messaging Host
let currentPasswords = []; // Will be populated when vault is unlocked
let isLocked = true;

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/native-messaging') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (isLocked) {
        res.end(JSON.stringify({ error: 'Vault is locked' }));
        return;
      }
      try {
        const msg = JSON.parse(body);
        if (msg.type === 'GET_CREDENTIALS') {
          // Filter by URL in a real app, for now just return all (insecure, but good for demo/MVP)
          const data = currentPasswords.filter(p => msg.url.includes(p.domain) || p.domain === '*');
          res.end(JSON.stringify({ requestId: msg.requestId, data: data }));
        } else if (msg.type === 'SAVE_CREDENTIAL') {
          if (mainWindow) {
            mainWindow.webContents.send('add-password', {
              domain: msg.domain,
              username: msg.username,
              password: msg.password
            });
          }
          res.end(JSON.stringify({ requestId: msg.requestId, success: true }));
        } else {
          res.end(JSON.stringify({ requestId: msg.requestId, error: 'Unknown command' }));
        }
      } catch (e) {
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(39421, '127.0.0.1', () => {
  console.log('Native messaging IPC server running on port 39421');
});

ipcMain.handle('set-passwords', (event, passwords) => {
  currentPasswords = passwords;
  isLocked = false;
  return true;
});

ipcMain.handle('lock-vault', () => {
  isLocked = true;
  currentPasswords = [];
  return true;
});

ipcMain.handle('read-vault-file', () => {
  try {
    if (fs.existsSync(vaultPath)) {
      return fs.readFileSync(vaultPath, 'utf8');
    }
  } catch (e) {
    console.error('Failed to read vault', e);
  }
  return null;
});

ipcMain.handle('write-vault-file', (event, data) => {
  try {
    fs.writeFileSync(vaultPath, data, 'utf8');
    return true;
  } catch (e) {
    console.error('Failed to write vault', e);
    return false;
  }
});
