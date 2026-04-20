const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { fork } = require('child_process');

let mainWindow;
let serverProcess;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        title: "DolcePolaris POS",
        icon: path.join(__dirname, 'public', 'images', 'dolcepolaris-logo.png'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    // Ocultar menú superior
    mainWindow.setMenuBarVisibility(false);

    // Cargar la URL del servidor Express
    mainWindow.loadURL('http://localhost:3000');

    mainWindow.on('closed', function () {
        mainWindow = null;
    });
}

app.on('ready', () => {
    const userDataPath = app.getPath('userData');

    // Iniciar el servidor Express como un proceso hijo
    serverProcess = fork(path.join(__dirname, 'app.js'), [], {
        env: { 
            ...process.env, 
            NODE_ENV: 'production', 
            ELECTRON_RUNNING: 'true',
            DATA_PATH: userDataPath
        }
    });

    serverProcess.on('message', (msg) => {
        if (msg === 'server-started') {
            createWindow();
        }
    });

    // Si el servidor no envía mensaje, intentar cargar después de un breve delay
    setTimeout(() => {
        if (!mainWindow) createWindow();
    }, 2000);
});

ipcMain.on('close-app', () => {
    if (serverProcess) serverProcess.kill();
    app.quit();
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') {
        if (serverProcess) serverProcess.kill();
        app.quit();
    }
});

app.on('activate', function () {
    if (mainWindow === null) {
        createWindow();
    }
});
