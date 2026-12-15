#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const CWD = process.cwd();
const AGENT_DIR = path.join(CWD, '.agent');
const TMP_DIR = path.join(AGENT_DIR, 'tmp');
const PROFILE_DIR = path.join(AGENT_DIR, 'chrome-profile');
const SHOTS_DIR = path.join(AGENT_DIR, 'screenshots');
const REPORT_PATH = path.join(AGENT_DIR, 'verify-report.json');

process.env.TMPDIR = TMP_DIR;
process.env.TEMP = TMP_DIR;

for (const dir of [AGENT_DIR, TMP_DIR, PROFILE_DIR, SHOTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const args = process.argv.slice(2);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : null;
};

const targetUrlArg = getArg('--url');
const distDir = path.resolve(CWD, getArg('--dist') || 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(rootDir)) {
      reject(new Error(`Build directory not found: ${rootDir}. Run "npm run build" first or pass --url.`));
      return;
    }

    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safePath === '/' ? 'index.html' : safePath);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        const fallback = path.join(rootDir, 'index.html');
        if (fs.existsSync(fallback)) {
          filePath = fallback;
        } else {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
    server.on('error', reject);
  });
}

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
  { name: 'tablet-768', width: 768, height: 1024, isMobile: false },
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
];

const WEBGL_INSTRUMENTATION = () => {
  window.__WEBGL_TELEMETRY__ = {
    createdContexts: [],
    activeContextCount: 0,
    disposedCount: 0,
    intersectionObserverUsed: false,
  };

  const NativeIO = window.IntersectionObserver;
  if (NativeIO) {
    window.IntersectionObserver = class extends NativeIO {
      constructor(cb, opts) {
        super(cb, opts);
        window.__WEBGL_TELEMETRY__.intersectionObserverUsed = true;
      }
    };
  }

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs = {}) {
    const ctx = origGetContext.call(this, type, attrs);
    if (ctx && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
      const entry = {
        type,
        powerPreference: attrs?.powerPreference || 'default',
        canvasRef: new WeakRef(this),
        disposed: false,
      };
      this.dataset.webglTracked = 'true';
      window.__WEBGL_TELEMETRY__.createdContexts.push(entry);
      window.__WEBGL_TELEMETRY__.activeContextCount += 1;

      const loseExt = ctx.getExtension('WEBGL_lose_context');
      if (loseExt && typeof loseExt.loseContext === 'function') {
        const origLose = loseExt.loseContext.bind(loseExt);
        loseExt.loseContext = () => {
          if (!entry.disposed) {
            entry.disposed = true;
            window.__WEBGL_TELEMETRY__.disposedCount += 1;
            window.__WEBGL_TELEMETRY__.activeContextCount = Math.max(0, window.__WEBGL_TELEMETRY__.activeContextCount - 1);
          }
          return origLose();
        };
      }
    }
    return ctx;
  };
};

async function runAudit() {
  let serverObj = null;
  let baseUrl = targetUrlArg;
  if (!baseUrl) {
    serverObj = await startStaticServer(distDir);
    baseUrl = serverObj.url;
  }
  const report = {
    timestamp: new Date().toISOString(),
    url: baseUrl,
    viewports: {},
    keyboardAndMotion: {},
    passed: true,
    failures: [],
  };

  const bundledExe = chromium.executablePath();
  const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const edgeExe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const launchOpts = {
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  };
  if (!fs.existsSync(bundledExe)) {
    if (fs.existsSync(chromeExe)) launchOpts.executablePath = chromeExe;
    else if (fs.existsSync(edgeExe)) launchOpts.executablePath = edgeExe;
  }

  const context = await chromium.launchPersistentContext(PROFILE_DIR, launchOpts);

  try {
    for (const vp of VIEWPORTS) {
      const page = await context.newPage();
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.addInitScript(WEBGL_INSTRUMENTATION);

      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) {
          failedRequests.push({ url: res.url(), status: res.status() });
        }
      });
      page.on('requestfailed', (req) => {
        failedRequests.push({ url: req.url(), error: req.failure()?.errorText || 'requestfailed' });
      });

      await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(500);

      const scrollStats = await page.evaluate(async () => {
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const steps = [0, Math.round(maxY * 0.33), Math.round(maxY * 0.66), maxY];
        let maxActiveWebglInViewport = 0;

        for (const y of steps) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 250));
          const canvases = Array.from(document.querySelectorAll('canvas'));
          const visibleWebgl = canvases.filter((c) => {
            if (c.dataset.webglTracked !== 'true') return false;
            const style = getComputedStyle(c);
            if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return false;
            const r = c.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
          });
          if (visibleWebgl.length > maxActiveWebglInViewport) {
            maxActiveWebglInViewport = visibleWebgl.length;
          }
        }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 200));
        return { maxActiveWebglInViewport };
      });

      const domAudit = await page.evaluate((isMobile) => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth;

        const brokenImages = Array.from(document.querySelectorAll('img'))
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || img.alt || 'unnamed-img');

        const hiddenSections = Array.from(document.querySelectorAll('main section, section'))
          .filter((sec) => {
            const st = getComputedStyle(sec);
            return st.display !== 'none' && (parseFloat(st.opacity) === 0 || st.visibility === 'hidden');
          })
          .map((sec) => sec.id || sec.className || 'section');

        const parseRgba = (str) => {
          const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (!m) return null;
          return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
        };
        const luminance = ({ r, g, b }) => {
          const toLin = (c) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
        };
        const getEffectiveBg = (el) => {
          let cur = el;
          while (cur) {
            const bg = parseRgba(getComputedStyle(cur).backgroundColor);
            if (bg && bg.a > 0.2) return bg;
            cur = cur.parentElement;
          }
          return { r: 255, g: 255, b: 255, a: 1 };
        };

        const lowContrastNodes = [];
        const textCandidates = Array.from(document.querySelectorAll('h1, h2, h3, p, a, button, label'));
        for (const el of textCandidates.slice(0, 120)) {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.1) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const txt = (el.innerText || '').trim();
          if (!txt) continue;

          const fg = parseRgba(st.color);
          const bg = getEffectiveBg(el);
          if (!fg || fg.a < 0.2) continue;
          const l1 = luminance(fg);
          const l2 = luminance(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          const fontSize = parseFloat(st.fontSize) || 16;
          const isBold = parseInt(st.fontWeight, 10) >= 700;
          const minRatio = fontSize >= 24 || (fontSize >= 18.66 && isBold) ? 3.0 : 4.5;
          if (ratio < minRatio) {
            lowContrastNodes.push({
              tag: el.tagName.toLowerCase(),
              text: txt.slice(0, 40),
              ratio: Number(ratio.toFixed(2)),
              required: minRatio,
            });
          }
        }

        const smallTouchTargets = [];
        if (isMobile) {
          const interactive = Array.from(document.querySelectorAll('a, button, input, select, textarea, [role="button"]'));
          for (const el of interactive) {
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden') continue;
            if (el.tagName === 'A' && el.closest('p, li') && !el.closest('nav')) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.height < 44 || rect.width < 44) {
              smallTouchTargets.push({
                tag: el.tagName.toLowerCase(),
                text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 32),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              });
            }
          }
        }

        const webgl = window.__WEBGL_TELEMETRY__ || { createdContexts: [] };
        const canvasDprIssues = [];
        for (const c of document.querySelectorAll('canvas[data-webgl-tracked="true"]')) {
          const rect = c.getBoundingClientRect();
          if (rect.width > 0) {
            const effectiveDpr = c.width / rect.width;
            if (effectiveDpr > 1.55) {
              canvasDprIssues.push({ effectiveDpr: Number(effectiveDpr.toFixed(2)) });
            }
          }
        }
        const powerPrefIssues = webgl.createdContexts
          .filter((ctx) => ctx.powerPreference !== 'low-power')
          .map((ctx) => ctx.powerPreference);

        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflow,
          brokenImages,
          hiddenSections,
          lowContrastNodes: lowContrastNodes.slice(0, 10),
          smallTouchTargets: smallTouchTargets.slice(0, 10),
          webglSummary: {
            createdCount: webgl.createdContexts.length,
            intersectionObserverUsed: webgl.intersectionObserverUsed,
            canvasDprIssues,
            powerPrefIssues,
          },
        };
      }, vp.isMobile);

      await page.screenshot({ path: path.join(SHOTS_DIR, `${vp.name}.png`), fullPage: true });
      await page.close();

      const vpFailures = [];
      if (consoleErrors.length) vpFailures.push(`consoleErrors(${consoleErrors.length})`);
      if (pageErrors.length) vpFailures.push(`pageErrors(${pageErrors.length})`);
      if (failedRequests.length) vpFailures.push(`httpFailures(${failedRequests.length})`);
      if (domAudit.overflow) vpFailures.push(`horizontalOverflow(${domAudit.scrollWidth}>${domAudit.innerWidth})`);
      if (domAudit.brokenImages.length) vpFailures.push(`brokenImages(${domAudit.brokenImages.length})`);
      if (domAudit.hiddenSections.length) vpFailures.push(`hiddenSections(${domAudit.hiddenSections.length})`);
      if (domAudit.lowContrastNodes.length) vpFailures.push(`lowContrast(${domAudit.lowContrastNodes.length})`);
      if (vp.isMobile && domAudit.smallTouchTargets.length) vpFailures.push(`smallTouchTargets(${domAudit.smallTouchTargets.length})`);
      if (scrollStats.maxActiveWebglInViewport > 1) vpFailures.push(`webglInViewport(${scrollStats.maxActiveWebglInViewport}>1)`);
      if (domAudit.webglSummary.canvasDprIssues.length) vpFailures.push('webglDprExceeds1.5');
      if (domAudit.webglSummary.powerPrefIssues.length) vpFailures.push('webglMissingLowPower');

      if (vpFailures.length) {
        report.passed = false;
        report.failures.push({ viewport: vp.name, issues: vpFailures });
      }

      report.viewports[vp.name] = {
        consoleErrors,
        pageErrors,
        failedRequests,
        maxActiveWebglInViewport: scrollStats.maxActiveWebglInViewport,
        ...domAudit,
      };
    }

    const kmPage = await context.newPage();
    await kmPage.setViewportSize({ width: 1440, height: 900 });
    await kmPage.emulateMedia({ reducedMotion: 'reduce' });
    await kmPage.goto(baseUrl, { waitUntil: 'networkidle', timeout: 30000 });
    await kmPage.waitForTimeout(400);

    const reducedMotionAudit = await kmPage.evaluate(() => {
      const hiddenSections = Array.from(document.querySelectorAll('main section, section')).filter((sec) => {
        const st = getComputedStyle(sec);
        return st.display !== 'none' && (parseFloat(st.opacity) === 0 || st.visibility === 'hidden');
      });
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return { prefersReduced, hiddenSectionsCount: hiddenSections.length };
    });

    await kmPage.screenshot({ path: path.join(SHOTS_DIR, 'reduced-motion-1440.png'), fullPage: false });

    const paletteTriggerExists = await kmPage.locator('[data-command-palette], [aria-keyshortcuts*="k" i], button:has-text("Ctrl+K"), button:has-text("Cmd+K")').count();
    let shortcutWorks = 'not-present';
    if (paletteTriggerExists > 0) {
      await kmPage.keyboard.press('Control+k');
      await kmPage.waitForTimeout(200);
      const dialogOpen = await kmPage.locator('[role="dialog"], [data-command-palette-dialog]').count();
      if (dialogOpen > 0) {
        await kmPage.keyboard.press('Escape');
        await kmPage.waitForTimeout(200);
        const dialogAfterEsc = await kmPage.locator('[role="dialog"], [data-command-palette-dialog]').count();
        shortcutWorks = dialogAfterEsc === 0 ? 'pass' : 'fail-esc';
      } else {
        shortcutWorks = 'fail-ctrl-k';
      }
    }

    const rmToggle = kmPage.locator('[data-reduced-motion-toggle], button:has-text("Reduce motion"), button:has-text("Reduced motion")').first();
    let rmToggleWorks = 'not-present';
    if ((await rmToggle.count()) > 0) {
      await rmToggle.click();
      await kmPage.waitForTimeout(150);
      const attr = await kmPage.evaluate(() => document.documentElement.dataset.reducedMotion || document.body.dataset.reducedMotion || null);
      rmToggleWorks = attr !== null ? 'pass' : 'clicked';
    }

    if (reducedMotionAudit.hiddenSectionsCount > 0) {
      report.passed = false;
      report.failures.push({ viewport: 'reduced-motion-1440', issues: [`hiddenSections(${reducedMotionAudit.hiddenSectionsCount})`] });
    }
    if (shortcutWorks.startsWith('fail')) {
      report.passed = false;
      report.failures.push({ viewport: 'keyboard-1440', issues: [shortcutWorks] });
    }

    report.keyboardAndMotion = {
      reducedMotionAudit,
      ctrlKAndEsc: shortcutWorks,
      reduceMotionToggle: rmToggleWorks,
    };

    await kmPage.close();
  } finally {
    await context.close();
    if (serverObj?.server) serverObj.server.close();
  }

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`Verification ${report.passed ? 'PASSED' : 'FAILED'} -> ${REPORT_PATH}`);
  if (!report.passed) {
    console.error(JSON.stringify(report.failures, null, 2));
    process.exitCode = 1;
  }
}

runAudit().catch((err) => {
  console.error('auto-verify error:', err);
  process.exitCode = 1;
});
