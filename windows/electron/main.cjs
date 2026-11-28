const { app, BrowserWindow, dialog, ipcMain, Menu, session, shell, utilityProcess } = require('electron');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const APP_NAME = 'InvoicePro';
const PORT = 43817;
const HOST = '127.0.0.1';
const BASE_URL = `http://${HOST}:${PORT}`;

let serverProcess;
let mainWindow;
let stopping = false;
let serverExitDetail = '';

app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.setName(APP_NAME);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(startApplication).catch(showStartupError);
}

function getConfigFilePath() {
  return path.join(app.getPath('userData'), 'desktop-config.json');
}

function getDefaultBackupFolder() {
  return path.join(app.getPath('documents'), 'InvoicePro');
}

function readDesktopConfig() {
  const configPath = getConfigFilePath();
  const defaults = {
    backupFolder: '',
    promptDismissed: false,
    lastDailyBackupAt: 0,
    lastMonthlyBackupMonth: '',
    lastAppVersion: '',
    lastKnownBackupFiles: [],
  };
  try {
    if (!fs.existsSync(configPath)) return defaults;
    const raw = fs.readFileSync(configPath, 'utf8');
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function writeDesktopConfig(nextConfig) {
  const configPath = getConfigFilePath();
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(nextConfig, null, 2), 'utf8');
  return nextConfig;
}

function createPreUpdateSafetyBackup(previousVersion) {
  try {
    const userData = app.getPath('userData');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeTag = `v${String(previousVersion || 'unknown').replace(/[^a-zA-Z0-9._-]/g, '_')}-${stamp}`;
    const targetDir = path.join(userData, 'pre-update-backups', safeTag);
    const idbDir = path.join(userData, 'IndexedDB');
    const lsDir = path.join(userData, 'Local Storage');

    if (fs.existsSync(idbDir) || fs.existsSync(lsDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
      if (fs.existsSync(idbDir)) {
        fs.cpSync(idbDir, path.join(targetDir, 'IndexedDB'), { recursive: true });
      }
      if (fs.existsSync(lsDir)) {
        fs.cpSync(lsDir, path.join(targetDir, 'Local Storage'), { recursive: true });
      }
    }
  } catch (err) {
    appendServerLog(`\n[pre-update backup warning: ${err?.message || err}]\n`);
  }
}

function appendServerLog(chunk) {
  try {
    const logDir = path.join(app.getPath('userData'), 'logs');
    fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(path.join(logDir, 'server.log'), chunk);
  } catch {
    // Logging must never block application startup.
  }
}

function sanitizeFileName(name) {
  return path.basename(String(name || 'backup.json')).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function registerDesktopIpcHandlers() {
  ipcMain.handle('desktop:get-app-info', () => ({
    version: app.getVersion(),
    userDataPath: app.getPath('userData'),
    defaultBackupFolder: getDefaultBackupFolder(),
  }));

  ipcMain.handle('desktop:get-backup-config', () => readDesktopConfig());

  ipcMain.handle('desktop:set-backup-config', (_event, partial) => {
    const current = readDesktopConfig();
    const updated = {
      ...current,
      ...(partial && typeof partial === 'object' ? partial : {}),
    };
    return writeDesktopConfig(updated);
  });

  ipcMain.handle('desktop:select-backup-folder', async () => {
    const current = readDesktopConfig();
    const defaultPath = current.backupFolder || getDefaultBackupFolder();
    try {
      fs.mkdirSync(defaultPath, { recursive: true });
    } catch {
      // Ignore if default path cannot be pre-created.
    }

    const result = await dialog.showOpenDialog(mainWindow || undefined, {
      title: 'Select InvoicePro Backup Folder',
      defaultPath,
      buttonLabel: 'Use This Folder',
      properties: ['openDirectory', 'createDirectory'],
    });

    if (result.canceled || !result.filePaths.length) {
      return { canceled: true, config: current };
    }

    const chosenFolder = result.filePaths[0];
    fs.mkdirSync(path.join(chosenFolder, 'daily-backups'), { recursive: true });
    fs.mkdirSync(path.join(chosenFolder, 'monthly-backups'), { recursive: true });
    fs.mkdirSync(path.join(chosenFolder, 'pre-update-backups'), { recursive: true });

    const updated = writeDesktopConfig({
      ...current,
      backupFolder: chosenFolder,
      promptDismissed: true,
    });
    return { canceled: false, config: updated };
  });

  ipcMain.handle('desktop:write-auto-backup', (_event, payload) => {
    const config = readDesktopConfig();
    const rootFolder = config.backupFolder || getDefaultBackupFolder();
    const allowedKinds = new Set(['daily-backups', 'monthly-backups', 'pre-update-backups', 'manual-backups']);
    const kind = allowedKinds.has(payload?.kind) ? payload.kind : 'daily-backups';
    const subDir = path.join(rootFolder, kind);
    fs.mkdirSync(subDir, { recursive: true });

    const fileName = sanitizeFileName(payload?.fileName || `invoicepro-backup-${Date.now()}.json`);
    const targetPath = path.join(subDir, fileName);
    const content = typeof payload?.jsonContent === 'string' ? payload.jsonContent : '';
    fs.writeFileSync(targetPath, content, 'utf8');

    // Rotate daily backups to keep at most 30 recent snapshots
    if (kind === 'daily-backups') {
      try {
        const files = fs.readdirSync(subDir)
          .filter(f => f.endsWith('.json'))
          .map(f => ({ name: f, mtime: fs.statSync(path.join(subDir, f)).mtimeMs }))
          .sort((a, b) => b.mtime - a.mtime);
        for (const oldFile of files.slice(30)) {
          fs.unlinkSync(path.join(subDir, oldFile.name));
        }
      } catch {
        // Ignore rotation cleanup issues.
      }
    }

    return { ok: true, filePath: targetPath, folder: rootFolder };
  });

  ipcMain.handle('desktop:open-backup-folder', async () => {
    const config = readDesktopConfig();
    const folder = config.backupFolder || getDefaultBackupFolder();
    fs.mkdirSync(folder, { recursive: true });
    const err = await shell.openPath(folder);
    return { ok: !err, folder, error: err || undefined };
  });

  ipcMain.handle('desktop:get-system-printers', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    if (!win) return [];
    try {
      const printers = await win.webContents.getPrintersAsync();
      return printers.map(p => ({
        name: p.name,
        displayName: p.displayName || p.name,
        description: p.description || '',
        status: p.status,
        isDefault: Boolean(p.isDefault),
      }));
    } catch {
      return [];
    }
  });

  ipcMain.handle('desktop:print-window', async (event, options) => {
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    if (!win) return { success: false, error: 'No active window found.' };

    return new Promise((resolve) => {
      win.webContents.print(
        {
          silent: Boolean(options?.silent && options?.deviceName),
          printBackground: true,
          deviceName: options?.deviceName || '',
          copies: Math.max(1, Number(options?.copies) || 1),
        },
        (success, failureReason) => {
          resolve({ success, error: failureReason || undefined });
        }
      );
    });
  });
}

function configureHardwarePermissions() {
  session.defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    if (!requestingOrigin.startsWith(BASE_URL)) return false;
    return ['media', 'usb', 'serial', 'hid', 'bluetooth'].includes(permission);
  });

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const url = webContents.getURL();
    if (!url.startsWith(BASE_URL)) {
      callback(false);
      return;
    }
    callback(['media', 'usb', 'serial', 'hid', 'bluetooth'].includes(permission));
  });

  session.defaultSession.setDevicePermissionHandler((details) => {
    return Boolean(details.origin && details.origin.startsWith(BASE_URL));
  });
}

async function startApplication() {
  Menu.setApplicationMenu(null);

  const config = readDesktopConfig();
  const currentVersion = app.getVersion();
  if (config.lastAppVersion && config.lastAppVersion !== currentVersion) {
    createPreUpdateSafetyBackup(config.lastAppVersion);
  }
  if (config.lastAppVersion !== currentVersion) {
    writeDesktopConfig({ ...config, lastAppVersion: currentVersion });
  }

  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const isLocal = details.url === BASE_URL || details.url.startsWith(`${BASE_URL}/`);
    const isLocalContent = details.url.startsWith('data:') || details.url.startsWith('blob:');
    callback({ cancel: !isLocal && !isLocalContent });
  });

  configureHardwarePermissions();
  registerDesktopIpcHandlers();

  const runtimeDirectory = getWritableRuntimeDirectory();
  const serverEntry = path.join(runtimeDirectory, 'server.js');
  const nextPkg = path.join(runtimeDirectory, 'node_modules', 'next', 'package.json');
  if (!fs.existsSync(serverEntry) || !fs.existsSync(nextPkg)) {
    throw new Error('The offline application files are incomplete or missing. Please reinstall InvoicePro.');
  }

  serverExitDetail = '';
  serverProcess = utilityProcess.fork(serverEntry, [], {
    cwd: runtimeDirectory,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      HOSTNAME: HOST,
      PORT: String(PORT),
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: 'pipe',
    serviceName: 'InvoicePro local application server',
  });

  if (serverProcess.stdout) {
    serverProcess.stdout.on('data', (data) => appendServerLog(data));
  }
  if (serverProcess.stderr) {
    serverProcess.stderr.on('data', (data) => {
      const text = data.toString('utf8');
      appendServerLog(text);
      if (serverExitDetail.length < 1000) serverExitDetail += text;
    });
  }
  serverProcess.on('exit', (code) => {
    if (!stopping) {
      appendServerLog(`\n[server exited with code ${code}]\n`);
      serverProcess = null;
      if (!serverExitDetail) serverExitDetail = `Local server exited unexpectedly (code ${code}).`;
    }
  });

  await waitForApplicationServer();
  createWindow();
}

function getWritableRuntimeDirectory() {
  const packagedRuntime = path.join(process.resourcesPath, 'app');
  const runtimeDirectory = path.join(app.getPath('userData'), 'runtime', app.getVersion());
  const serverEntry = path.join(runtimeDirectory, 'server.js');
  const nextPkg = path.join(runtimeDirectory, 'node_modules', 'next', 'package.json');
  const readyMarker = path.join(runtimeDirectory, '.runtime-ready');

  if (!fs.existsSync(readyMarker) || !fs.existsSync(serverEntry) || !fs.existsSync(nextPkg)) {
    if (fs.existsSync(runtimeDirectory)) {
      fs.rmSync(runtimeDirectory, { recursive: true, force: true });
    }
    fs.mkdirSync(path.dirname(runtimeDirectory), { recursive: true });
    fs.cpSync(packagedRuntime, runtimeDirectory, { recursive: true });
    fs.writeFileSync(readyMarker, `${app.getVersion()}\n`, 'utf8');
  }

  return runtimeDirectory;
}

function waitForApplicationServer(timeoutMs = 60000) {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const check = () => {
      if (stopping) return reject(new Error('InvoicePro closed during startup.'));
      if (!serverProcess) {
        return reject(new Error(serverExitDetail.trim() || 'The offline application server exited during startup.'));
      }

      const request = http.get(`${BASE_URL}/api/health`, (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', chunk => { body += chunk; });
        response.on('end', () => {
          if (response.statusCode === 200) {
            try {
              if (JSON.parse(body).app === APP_NAME) return resolve();
            } catch {
              // Keep waiting until the local InvoicePro server is ready.
            }
          }
          retry();
        });
      });

      request.setTimeout(1500, () => request.destroy());
      request.on('error', retry);
    };

    const retry = () => {
      if (!serverProcess) {
        reject(new Error(serverExitDetail.trim() || 'The offline application server exited during startup.'));
        return;
      }
      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error('The offline application server did not start. Restart InvoicePro or reinstall it.'));
        return;
      }
      setTimeout(check, 250);
    };

    check();
  });
}

function getWindowOptions(isChild = false) {
  return {
    width: isChild ? 1080 : 1440,
    height: isChild ? 820 : 920,
    minWidth: 640,
    minHeight: 480,
    show: isChild,
    title: APP_NAME,
    autoHideMenuBar: true,
    backgroundColor: '#f5f4ef',
    icon: path.join(process.resourcesPath, 'InvoicePro.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webviewTag: false,
    },
  };
}

function attachHardwarePickers(win) {
  win.webContents.session.on('select-serial-port', (event, portList, _webContents, callback) => {
    event.preventDefault();
    if (portList && portList.length > 0) {
      callback(portList[0].portId);
    } else {
      callback('');
    }
  });

  win.webContents.session.on('select-usb-device', (event, details, callback) => {
    event.preventDefault();
    if (details.deviceList && details.deviceList.length > 0) {
      callback(details.deviceList[0].deviceId);
    } else {
      callback('');
    }
  });

  win.webContents.on('select-bluetooth-device', (event, deviceList, callback) => {
    event.preventDefault();
    if (deviceList && deviceList.length > 0) {
      callback(deviceList[0].deviceId);
    } else {
      callback('');
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow(getWindowOptions(false));
  attachHardwarePickers(mainWindow);

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      if (url.startsWith('blob:')) {
        return { action: 'allow', overrideBrowserWindowOptions: getWindowOptions(true) };
      }
      const target = new URL(url);
      if (target.origin === BASE_URL) {
        return { action: 'allow', overrideBrowserWindowOptions: getWindowOptions(true) };
      }
      if (target.protocol === 'https:' && target.hostname === 'wa.me') {
        shell.openExternal(target.href);
      }
    } catch {
      // Invalid or non-HTTPS destinations stay blocked.
    }
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== BASE_URL && !url.startsWith(`${BASE_URL}/`)) event.preventDefault();
  });
  mainWindow.loadURL(BASE_URL);
  mainWindow.on('closed', () => { mainWindow = null; });
}

async function showStartupError(error) {
  await dialog.showMessageBox({
    type: 'error',
    title: APP_NAME,
    message: 'InvoicePro could not start',
    detail: error instanceof Error ? error.message : 'An unexpected startup error occurred.',
  });
  app.quit();
}

app.on('before-quit', () => {
  stopping = true;
  if (serverProcess) serverProcess.kill();
});

app.on('window-all-closed', () => app.quit());
