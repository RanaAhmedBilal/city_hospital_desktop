import { app, BrowserWindow, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { registerIpcHandlers } from './ipc/router';
import { disconnectPrisma } from './database/prisma';
import { setupProcessErrorHandlers } from './errors/mainErrorHandler';

// Initialize centralized process-level crash and unhandled rejection guards
setupProcessErrorHandlers();

let mainWindow: BrowserWindow | null = null;

/**
 * Validate URL protocol and hostname against trusted hospital domain whitelist
 */
function isAllowedExternalUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);

    // Strictly require http or https scheme
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    // Allowed local and trusted hospital domains
    const allowedDomains = [
      'localhost',
      '127.0.0.1',
      'cityhospital.org',
      'cityhospital.com',
    ];

    return allowedDomains.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

async function createWindow() {
  const appPath = app.getAppPath();
  const iconIcoPath = path.join(appPath, 'build/icon.ico');
  const iconPngPath = path.join(appPath, 'build/icon.png');
  const windowIcon = fs.existsSync(iconIcoPath) ? iconIcoPath : fs.existsSync(iconPngPath) ? iconPngPath : undefined;

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: 'City General & Maternity Hospital - HMS',
    backgroundColor: '#0f172a',
    ...(windowIcon ? { icon: windowIcon } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // Auto-adjust application window size to full screen display dimensions
  mainWindow.maximize();

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  // Register all typed IPC routes
  registerIpcHandlers();

  // Handle external links safely in system browser with strict scheme & domain validation
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      shell.openExternal(url);
    } else {
      console.warn(`[Security Warning] Blocked external link navigation attempt to untrusted URL: ${url}`);
    }
    return { action: 'deny' };
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

  if (isDev && process.env.WAIT_ON) {
    await mainWindow.loadURL(process.env.WAIT_ON);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist-renderer/index.html'));
  }

  // Centralized monitoring for renderer crashes / process loss
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error(`[FATAL: Renderer Process Gone] Reason: ${details.reason}, ExitCode: ${details.exitCode}`);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('child-process-gone', (_event, details) => {
  console.error(`[Child Process Gone] Type: ${details.type}, Reason: ${details.reason}, ExitCode: ${details.exitCode}`);
});

app.whenReady().then(createWindow);

app.on('window-all-closed', async () => {
  await disconnectPrisma();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
