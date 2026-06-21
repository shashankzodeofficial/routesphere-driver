/**
 * Post-build script:
 * 1. Moves Expo web output (dist/) into dist/app/
 * 2. Copies the landing page to dist/index.html
 */
const fs = require('fs');
const path = require('path');

const DIST = path.resolve(__dirname, '..', 'dist');
const APP_DIR = path.join(DIST, 'app');
const LANDING_SRC = path.resolve(__dirname, '..', 'src', 'web-static', 'landing.html');

function moveDir(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const items = fs.readdirSync(src);
  for (const item of items) {
    const s = path.join(src, item);
    const d = path.join(dest, item);
    const stat = fs.statSync(s);
    if (stat.isDirectory()) {
      moveDir(s, d);
      fs.rmdirSync(s);
    } else {
      fs.renameSync(s, d);
    }
  }
}

// Ensure APP_DIR is empty
if (fs.existsSync(APP_DIR)) fs.rmSync(APP_DIR, { recursive: true });
fs.mkdirSync(APP_DIR, { recursive: true });

// Move everything from dist/ to dist/app/ (except dist/app itself)
const items = fs.readdirSync(DIST).filter(f => f !== 'app');
for (const item of items) {
  const s = path.join(DIST, item);
  const d = path.join(APP_DIR, item);
  const stat = fs.statSync(s);
  if (stat.isDirectory()) {
    moveDir(s, d);
    fs.rmdirSync(s);
  } else {
    fs.renameSync(s, d);
  }
}

// Copy landing page to dist/index.html
if (fs.existsSync(LANDING_SRC)) {
  fs.copyFileSync(LANDING_SRC, path.join(DIST, 'index.html'));
  console.log('✓ Landing page copied to dist/index.html');
} else {
  console.warn('⚠  Landing page source not found:', LANDING_SRC);
}

// Fix absolute asset paths in app/index.html: /_expo/ → /app/_expo/
const appHtml = path.join(APP_DIR, 'index.html');
if (fs.existsSync(appHtml)) {
  let html = fs.readFileSync(appHtml, 'utf8');
  html = html.replace(/"\/_expo\//g, '"/app/_expo/');
  html = html.replace(/'\/_expo\//g, "'/app/_expo/");
  // Inject mobile-frame styles (override Expo's default full-viewport styles)
  const frameStyles = `
    <style id="mobile-frame">
      *, *::before, *::after { box-sizing: border-box; }
      html, body {
        margin: 0; padding: 0; height: 100%;
        background: #0a0a12;
        display: flex; justify-content: center; align-items: flex-start;
        overflow: hidden;
      }
      @media (min-width: 480px) {
        body {
          background: radial-gradient(ellipse 80% 60% at 50% 0%, #111827 0%, #0a0a12 70%);
          align-items: center; min-height: 100vh; overflow: auto; padding: 20px 0;
        }
      }
      #root {
        width: 100%; max-width: 390px; height: 100vh; max-height: 844px;
        overflow: hidden; position: relative; flex-shrink: 0;
      }
      @media (min-width: 480px) {
        #root {
          border-radius: 44px;
          box-shadow: 0 0 0 8px #1c1c1e, 0 0 0 10px #2c2c2e, 0 0 80px rgba(0,0,0,0.8);
          height: 844px;
        }
        #root::before {
          content: ''; position: absolute; top: 12px; left: 50%;
          transform: translateX(-50%); width: 120px; height: 34px;
          background: #1c1c1e; border-radius: 20px; z-index: 9999; pointer-events: none;
        }
      }
      @media (max-width: 479px) {
        body { background: #0D1117; }
        #root { max-width: 100vw; height: 100vh; max-height: none; }
      }
    </style>`;
  // Inject after existing expo-reset style
  html = html.replace('</style>', '</style>' + frameStyles);
  fs.writeFileSync(appHtml, html, 'utf8');
  console.log('✓ Fixed asset paths and injected mobile-frame styles');
}

console.log('✓ Expo web output moved to dist/app/');
