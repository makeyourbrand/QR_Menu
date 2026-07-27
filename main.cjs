const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

let mainWindow;

// Register custom protocol
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('qrmenu', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('qrmenu');
}

// Function to handle sending deep links to client router
function sendDeepLink(url) {
  if (!mainWindow) return;
  try {
    // URL format: qrmenu://auth-callback?access_token=xxx&refresh_token=yyy
    const rawPath = url.replace('qrmenu://', '');
    const hash = rawPath.startsWith('/') ? rawPath : '/' + rawPath;
    mainWindow.webContents.executeJavaScript(`
      window.location.hash = "${hash}";
    `);
  } catch (err) {
    console.error('Failed to parse deep link url:', url, err);
  }
}

// Handle single instance behavior for Windows deep linking
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      
      // On Windows, the protocol URL is passed via argv
      const url = commandLine.find(arg => arg.startsWith('qrmenu://'));
      if (url) {
        sendDeepLink(url);
      }
    }
  });

  function createWindow() {
    mainWindow = new BrowserWindow({
      width: 1280,
      height: 800,
      title: "QR Menu Admin",
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    const isDev = !app.isPackaged;

    if (isDev) {
      mainWindow.loadURL('http://localhost:5000');
      // Open DevTools in dev mode
      mainWindow.webContents.openDevTools();
    } else {
      mainWindow.loadFile(path.join(__dirname, 'client/dist/index.html'));
    }

    // Open external links (e.g. social profiles, verification links) in system browser
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http:') || url.startsWith('https:')) {
        shell.openExternal(url);
      }
      return { action: 'deny' };
    });

    // Check if app was launched via a protocol link on startup
    mainWindow.webContents.on('did-finish-load', () => {
      const url = process.argv.find(arg => arg.startsWith('qrmenu://'));
      if (url) {
        sendDeepLink(url);
      }
    });

    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  }

  app.on('ready', createWindow);

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('activate', () => {
    if (mainWindow === null) {
      createWindow();
    }
  });

  // Handle macOS open-url event
  app.on('open-url', (event, url) => {
    event.preventDefault();
    if (mainWindow) {
      sendDeepLink(url);
    } else {
      app.readyUrl = url;
    }
  });
}

