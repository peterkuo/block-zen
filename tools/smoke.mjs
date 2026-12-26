// Lightweight CDP smoke test for block-zen (zero external npm dependencies).
// Validates core placement, undo, daily mode seed, localStorage persistence, 40px touch offset drag,
// RWD (1280x800, 390x844, 844x390), extreme locales (de/ar RTL), file:// offline.html, and 0 errors.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png'
};

function findBrowser() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium'
  ];
  return candidates.find(p => existsSync(p)) || null;
}

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(join(root, 'version.js'), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target), fetch(target + 'version.js'), fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  if (expected && ver.ok && !(await ver.text()).includes(expected)) issues.push('version mismatch');
  if (issues.length) { console.error('FAIL pages-smoke:', issues.join('; ')); process.exit(1); }
  console.log(`PASS pages-smoke: ${target} (${expected})`);
}

async function startServer() {
  const server = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    const rel = (pathname.endsWith('/') ? pathname + 'index.html' : pathname).replace(/^\/+/, '');
    const full = resolve(root, rel);
    const relCheck = relative(root, full);
    if (!relCheck || relCheck.startsWith('..') || relCheck.includes('..' + sep)) { res.writeHead(404).end(); return; }
    try {
      if (!statSync(full).isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(readFileSync(full));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

async function connectCdp(executable) {
  const userDataDir = mkdtempSync(join(tmpdir(), 'block-zen-smoke-'));
  const portFile = join(userDataDir, 'DevToolsActivePort');
  const proc = spawn(executable, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`, 'about:blank'
  ], { stdio: 'ignore' });
  let port;
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    if (existsSync(portFile)) {
      const first = readFileSync(portFile, 'utf8').split(/\r?\n/)[0]?.trim();
      if (/^\d+$/.test(first)) { port = Number(first); break; }
    }
    await new Promise(r => setTimeout(r, 120));
  }
  if (!port) { proc.kill(); rmSync(userDataDir, { recursive: true, force: true }); throw Error('Browser CDP did not start'); }
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let id = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', e => {
    const msg = JSON.parse(String(e.data));
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(Error(msg.error.message)); else res(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params || {});
    }
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const nid = id++;
    pending.set(nid, { res, rej });
    ws.send(JSON.stringify({ id: nid, method, params }));
  });
  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  };
  const close = () => {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    try { rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };
  return { send, on, close };
}

async function run() {
  const exe = findBrowser();
  if (!exe) { console.error('FAIL smoke: no Chromium/Edge binary found'); process.exit(1); }
  const { server, url } = await startServer();
  const cdp = await connectCdp(exe);
  const errors = [];
  const evalJs = async expression => {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.text || 'JS exception');
    return r.result?.value;
  };
  const waitLoad = async targetUrl => {
    let loaded;
    const p = new Promise(res => { loaded = res; });
    cdp.on('Page.loadEventFired', () => loaded());
    await cdp.send('Page.navigate', { url: targetUrl });
    await Promise.race([p, new Promise(r => setTimeout(r, 8000))]);
    await new Promise(r => setTimeout(r, 250));
  };

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    cdp.on('Runtime.exceptionThrown', e => errors.push('pageerror: ' + (e.exceptionDetails?.text || 'error')));
    cdp.on('Runtime.consoleAPICalled', e => {
      if (e.type === 'error') errors.push('console.error: ' + (e.args || []).map(a => a.value ?? a.description).join(' '));
    });

    // 1. Desktop 1280x800 + core placement + undo + reload persistence + daily seed determinism
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await waitLoad(url);

    const desktopCheck = await evalJs(`(() => {
      const cells = document.querySelectorAll('.cell').length;
      const ver = document.getElementById('version').textContent.trim();
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const boardRect = document.getElementById('board').getBoundingClientRect();
      const trayRect = document.getElementById('tray').getBoundingClientRect();
      return { cells, ver, overflow, boardH: Math.round(boardRect.height), trayBottom: Math.round(trayRect.bottom) };
    })()`);
    if (desktopCheck.cells !== 81) errors.push('expected 81 cells, got ' + desktopCheck.cells);
    if (!desktopCheck.ver.includes('Beta')) errors.push('version missing Beta tag: ' + desktopCheck.ver);
    if (desktopCheck.overflow) errors.push('desktop horizontal overflow');
    if (desktopCheck.trayBottom > 800) errors.push('desktop tray extends past 800px: ' + desktopCheck.trayBottom);

    // Core interaction: select slot 0 & place on center/open spot, verify score increases and persists across reload.
    const placeRes = await evalJs(`(() => {
      const slot = document.getElementById('slot0');
      slot.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'mouse', clientX: 50, clientY: 50 }));
      slot.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 50, clientY: 50 }));
      const selected = slot.classList.contains('selected');
      const cells = [...document.querySelectorAll('.cell')];
      let placed = false;
      for (let i = 0; i < cells.length; i++) {
        cells[i].click();
        if (Number(document.getElementById('score').textContent) > 0) { placed = true; break; }
      }
      return { selected, placed, score: Number(document.getElementById('score').textContent), undoDisabled: document.getElementById('undo').disabled };
    })()`);
    if (!placeRes.selected || !placeRes.placed || placeRes.score <= 0 || placeRes.undoDisabled) {
      errors.push('core place failed: ' + JSON.stringify(placeRes));
    }

    // Reload persistence check
    await waitLoad(url);
    const savedScore = await evalJs(`Number(document.getElementById('score').textContent)`);
    if (savedScore !== placeRes.score) errors.push(`reload lost score: expected ${placeRes.score}, got ${savedScore}`);

    // Undo restores score to 0
    const afterUndo = await evalJs(`(() => {
      document.getElementById('undo').click();
      return Number(document.getElementById('score').textContent);
    })()`);
    if (afterUndo !== 0) errors.push('undo failed: score=' + afterUndo);

    // Daily mode seed determinism check
    const dailyInfo = await evalJs(`(() => {
      document.getElementById('modeDaily').click();
      return {
        seed: document.getElementById('seedLabel').textContent,
        slots: [0,1,2].map(i => document.getElementById('slot'+i).innerHTML).join('|')
      };
    })()`);
    await evalJs(`localStorage.removeItem('block-zen.state.v1')`);
    await waitLoad(url + '#mode=daily');
    const dailyReloaded = await evalJs(`[0,1,2].map(i => document.getElementById('slot'+i).innerHTML).join('|')`);
    if (!dailyInfo.seed || dailyInfo.slots !== dailyReloaded) errors.push('daily seed not deterministic');

    // Past daily share link must NOT overwrite today's in-progress daily run
    const dailyIso = await evalJs(`(() => {
      const slot = document.getElementById('slot0');
      slot.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, pointerType: 'mouse', clientX: 50, clientY: 50 }));
      slot.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, pointerType: 'mouse', clientX: 50, clientY: 50 }));
      const kbFocusOnTap = document.querySelectorAll('.cell.kb-focus').length;
      const cells = [...document.querySelectorAll('.cell')];
      for (const c of cells) {
        c.click();
        if (Number(document.getElementById('score').textContent) > 0) break;
      }
      return { todayScore: Number(document.getElementById('score').textContent), kbFocusOnTap };
    })()`);
    if (dailyIso.kbFocusOnTap !== 0) errors.push('tap selection unexpectedly showed kb-focus: ' + dailyIso.kbFocusOnTap);
    if (dailyIso.todayScore <= 0) errors.push('daily today placement failed');

    await waitLoad(url + '#mode=daily&day=2025-01-01');
    const pastCheck = await evalJs(`(() => {
      const returnBtn = document.getElementById('returnToday');
      const pastScore = Number(document.getElementById('score').textContent);
      const returnVisible = !returnBtn.hidden;
      returnBtn.click();
      const restoredScore = Number(document.getElementById('score').textContent);
      return { pastScore, returnVisible, restoredScore };
    })()`);
    if (!pastCheck.returnVisible || pastCheck.pastScore !== 0 || pastCheck.restoredScore !== dailyIso.todayScore) {
      errors.push('past daily link overwrote today progress: ' + JSON.stringify({ dailyIso, pastCheck }));
    }

    // Keyboard selection immediately previews and highlights kb-focus
    const kbCheck = await evalJs(`(() => {
      const slot = document.getElementById('slot1');
      slot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      const focusCount = document.querySelectorAll('.cell.kb-focus').length;
      const ghostCount = document.querySelectorAll('.cell.ghost-ok, .cell.ghost-bad').length;
      const toastPopover = document.getElementById('toast').getAttribute('popover');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return { focusCount, ghostCount, toastPopover };
    })()`);
    if (kbCheck.focusCount !== 1 || kbCheck.ghostCount === 0) errors.push('keyboard select missing immediate preview: ' + JSON.stringify(kbCheck));
    if (kbCheck.toastPopover !== 'manual') errors.push('R098 #toast missing popover="manual"');

    // Touch 40px offset drag test
    const dragOffsetOk = await evalJs(`(() => {
      const slot = [0, 1, 2].map(i => document.getElementById('slot' + i)).find(s => !s.classList.contains('empty'));
      const board = document.getElementById('board').getBoundingClientRect();
      const targetX = board.left + board.width / 2;
      const targetY = board.top + board.height / 2 + 40;
      slot.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', clientX: targetX, clientY: targetY + 20 }));
      slot.dispatchEvent(new PointerEvent('pointermove', { pointerId: 9, pointerType: 'touch', clientX: targetX, clientY: targetY }));
      const ghost = document.getElementById('dragGhost');
      const shown = !ghost.hidden;
      const gRect = ghost.getBoundingClientRect();
      const gCenterY = gRect.top + gRect.height / 2;
      const deltaY = Math.round(targetY - gCenterY);
      const transform = ghost.style.transform;
      const csTransform = getComputedStyle(ghost).transform;
      slot.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 9, pointerType: 'touch', clientX: targetX, clientY: targetY }));
      return { shown, deltaY, targetY: Math.round(targetY), gCenterY: Math.round(gCenterY), transform, csTransform };
    })()`);
    if (!dragOffsetOk.shown || Math.abs(dragOffsetOk.deltaY - 40) > 6) {
      errors.push('touch 40px offset mismatch: ' + JSON.stringify(dragOffsetOk));
    }

    // 2. Mobile portrait 390x844 + extreme locales (de/ar RTL)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await waitLoad(url);
    for (const lang of ['en', 'zh-TW', 'de', 'ar']) {
      const res = await evalJs(`(() => {
        const s = document.getElementById('language');
        s.value = ${JSON.stringify(lang)};
        s.dispatchEvent(new Event('change'));
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          dir: document.documentElement.dir,
          trayBottom: Math.round(document.getElementById('tray').getBoundingClientRect().bottom),
          langW: Math.round(s.getBoundingClientRect().width)
        };
      })()`);
      if (res.overflow) errors.push(`mobile-portrait overflow (${lang})`);
      if (lang === 'ar' && res.dir !== 'rtl') errors.push('ar dir !== rtl');
      if (res.trayBottom > 844) errors.push(`mobile-portrait tray clipped (${lang}): ${res.trayBottom}`);
    }

    // 3. Mobile landscape 844x390
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
    await waitLoad(url);
    const land = await evalJs(`({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      boardBottom: Math.round(document.getElementById('board').getBoundingClientRect().bottom),
      trayBottom: Math.round(document.getElementById('tray').getBoundingClientRect().bottom)
    })`);
    if (land.overflow) errors.push('mobile-landscape overflow');
    if (land.boardBottom > 390 || land.trayBottom > 390) errors.push('mobile-landscape clipped: ' + JSON.stringify(land));

    // 4. Offline single-file HTML check via file://
    const offlinePath = join(root, 'offline.html');
    const expectedRelease = readFileSync(join(root, 'version.js'), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || 'v002';
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await waitLoad(pathToFileURL(offlinePath).href);
    const offlineRes = await evalJs(`({ cells: document.querySelectorAll('.cell').length, hasVersion: document.getElementById('version').textContent.includes(${JSON.stringify(expectedRelease)}) })`);
    if (offlineRes.cells !== 81 || !offlineRes.hasVersion) errors.push('offline.html broken: ' + JSON.stringify(offlineRes));
  } finally {
    cdp.close();
    server.close();
  }

  if (errors.length) {
    console.error(`FAIL smoke (${errors.length} issues):\n` + errors.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: 9x9 board, placement, undo, localStorage reload, daily seed, 40px touch offset, desktop+mobile portrait/landscape, de/ar RTL, file:// offline, 0 errors');
}

const urlIdx = process.argv.indexOf('--url');
if (urlIdx !== -1 && process.argv[urlIdx + 1]) await checkRemoteUrl(process.argv[urlIdx + 1]);
else await run();
