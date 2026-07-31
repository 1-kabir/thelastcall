const { app, BrowserWindow } = require('electron');
const path = require('path');
const os = require('os');
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true';

// Redirect all Electron cache/user data to a local path outside OneDrive
// to prevent file-locking conflicts that crash DevTools
const localDataDir = path.join(os.tmpdir(), 'thelastcall-dev');
app.setPath('userData', localDataDir);
app.commandLine.appendSwitch('disk-cache-dir', path.join(localDataDir, 'cache'));
app.commandLine.appendSwitch('disk-cache-size', '0');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
    const win = new BrowserWindow({
        width: 800,
        height: 600,
        backgroundColor: '#000000',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: false
        }
    });

    win.loadFile('index.html');
    win.setMenuBarVisibility(false);

    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
        win.webContents.openDevTools({ mode: 'detach' });
    }
}
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });

    app.on('web-contents-created', (event, contents) => {
        contents.on('console-message', (event, level, message, line, sourceId) => {
            console.log(`[Renderer] ${message} (line ${line})`);
        });
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
