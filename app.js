'use strict';

// Top-level live score read by site.js canApplyUpdate() guard.
let score = 0;

(() => {
  const SIZE = 9;
  const SCHEMA_VERSION = 1;
  const LANG_KEY = 'block-zen.language';
  const STATE_KEY = 'block-zen.state.v1';
  const TOUCH_OFFSET_Y = 40;
  const PUBLIC_URL = 'https://peterkuo.github.io/block-zen/';

  // Curated calm wood-block shapes [row, col] with weights & natural wood tone (1..5).
  const PIECE_DEFS = [
    { id: 'dot', cells: [[0, 0]], w: 4, tone: 1 },
    { id: 'd2h', cells: [[0, 0], [0, 1]], w: 5, tone: 1 },
    { id: 'd2v', cells: [[0, 0], [1, 0]], w: 5, tone: 1 },
    { id: 'i3h', cells: [[0, 0], [0, 1], [0, 2]], w: 6, tone: 4 },
    { id: 'i3v', cells: [[0, 0], [1, 0], [2, 0]], w: 6, tone: 4 },
    { id: 'l3a', cells: [[0, 0], [1, 0], [1, 1]], w: 5, tone: 2 },
    { id: 'l3b', cells: [[0, 0], [0, 1], [1, 0]], w: 5, tone: 2 },
    { id: 'l3c', cells: [[0, 0], [0, 1], [1, 1]], w: 5, tone: 2 },
    { id: 'l3d', cells: [[0, 1], [1, 0], [1, 1]], w: 5, tone: 2 },
    { id: 'o2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], w: 7, tone: 3 },
    { id: 'i4h', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], w: 4, tone: 5 },
    { id: 'i4v', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], w: 4, tone: 5 },
    { id: 't4a', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], w: 4, tone: 4 },
    { id: 't4b', cells: [[0, 1], [1, 0], [1, 1], [2, 1]], w: 4, tone: 4 },
    { id: 't4c', cells: [[0, 1], [1, 0], [1, 1], [1, 2]], w: 4, tone: 4 },
    { id: 't4d', cells: [[0, 0], [1, 0], [1, 1], [2, 0]], w: 4, tone: 4 },
    { id: 'l4a', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], w: 4, tone: 2 },
    { id: 'l4b', cells: [[0, 1], [1, 1], [2, 1], [2, 0]], w: 4, tone: 2 },
    { id: 'l4c', cells: [[0, 0], [0, 1], [0, 2], [1, 0]], w: 3, tone: 2 },
    { id: 'l4d', cells: [[0, 0], [0, 1], [0, 2], [1, 2]], w: 3, tone: 2 },
    { id: 's4h', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], w: 3, tone: 5 },
    { id: 'z4h', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], w: 3, tone: 5 },
    { id: 'i5h', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], w: 2, tone: 3 },
    { id: 'i5v', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], w: 2, tone: 3 },
    { id: 'o3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], w: 2, tone: 3 },
    { id: 'bigLa', cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], w: 2, tone: 2 },
    { id: 'bigLb', cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], w: 2, tone: 2 }
  ];
  const PIECE_MAP = Object.fromEntries(PIECE_DEFS.map(p => [p.id, p]));
  const TOTAL_WEIGHT = PIECE_DEFS.reduce((acc, p) => acc + p.w, 0);

  const el = id => document.getElementById(id);

  // Safe storage wrappers (only direct getItem/setItem/removeItem calls for archive isolation compatibility).
  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch {}
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch {}
  }

  // Global error escape hatch so players never face a blank screen.
  const errorBanner = el('errorBanner');
  function showFatalNotice() {
    if (errorBanner) errorBanner.hidden = false;
  }
  window.addEventListener('error', showFatalNotice);
  window.addEventListener('unhandledrejection', showFatalNotice);

  // Language handling matching webapp-kit conventions.
  const languageSelect = el('language');
  let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (!langChoice) langChoice = matchLanguage(safeGet(LANG_KEY));

  languageSelect.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    languageSelect.add(new Option(text.name, code));
  }

  function currentLang() {
    return langChoice || detectLanguage(navigator.languages, navigator.language);
  }
  function t(key, vars) {
    const dict = messages[currentLang()] || messages.en;
    let str = dict[key] ?? messages.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) str = str.replaceAll('{' + k + '}', String(v));
    }
    return str;
  }

  // Date & seeded PRNG (mulberry32).
  function getTodayString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function nextRng(state) {
    let s = (state + 0x6D2B79F5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return { state: s, value: ((r ^ (r >>> 14)) >>> 0) / 4294967296 };
  }
  function emptyBoard() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }
  function cloneBoard(b) {
    return b.map(row => row.slice());
  }
  function pieceDims(piece) {
    let maxR = 0, maxC = 0;
    for (const [r, c] of piece.cells) {
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }
    return { rows: maxR + 1, cols: maxC + 1 };
  }
  function drawPiece(rngState) {
    const step = nextRng(rngState);
    let pick = step.value * TOTAL_WEIGHT;
    for (const def of PIECE_DEFS) {
      pick -= def.w;
      if (pick <= 0) return { id: def.id, state: step.state };
    }
    return { id: PIECE_DEFS[0].id, state: step.state };
  }
  function drawTray(rngState) {
    const tray = [];
    let s = rngState >>> 0;
    for (let i = 0; i < 3; i++) {
      const drawn = drawPiece(s);
      s = drawn.state;
      tray.push(drawn.id);
    }
    return { tray, rngState: s };
  }

  function createRun(mode, day) {
    const seed = mode === 'daily'
      ? hashSeed('block-zen-daily:' + day)
      : ((Date.now() ^ Math.floor(Math.random() * 0xFFFFFFFF)) >>> 0);
    const { tray, rngState } = drawTray(seed);
    return {
      day: mode === 'daily' ? day : '',
      seed,
      rngState,
      board: emptyBoard(),
      tray,
      score: 0,
      combo: 0,
      maxCombo: 0,
      movesSinceClear: 0,
      lines: 0,
      status: 'playing',
      undo: null
    };
  }

  function parseHashParams() {
    const raw = location.hash ? location.hash.slice(1) : '';
    if (!raw) return {};
    const out = {};
    for (const part of raw.split('&')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = decodeURIComponent(part.slice(0, idx));
      const v = decodeURIComponent(part.slice(idx + 1));
      if (k === 'mode' && (v === 'daily' || v === 'endless')) out.mode = v;
      if (k === 'day' && /^\d{4}-\d{2}-\d{2}$/.test(v)) out.day = v;
    }
    return out;
  }

  function isValidBoard(b) {
    if (!Array.isArray(b) || b.length !== SIZE) return false;
    for (const row of b) {
      if (!Array.isArray(row) || row.length !== SIZE) return false;
      for (const cell of row) {
        if (!Number.isInteger(cell) || cell < 0 || cell > 5) return false;
      }
    }
    return true;
  }

  function sanitizeRun(raw, mode, fallbackDay) {
    if (!raw || typeof raw !== 'object') return createRun(mode, fallbackDay);
    if (!isValidBoard(raw.board)) return createRun(mode, fallbackDay);
    if (!Array.isArray(raw.tray) || raw.tray.length !== 3) return createRun(mode, fallbackDay);
    const tray = raw.tray.map(id => (id === null || (typeof id === 'string' && PIECE_MAP[id])) ? id : null);
    if (tray.every(x => x === null)) return createRun(mode, fallbackDay);
    const num = (v, min = 0) => (Number.isInteger(v) && v >= min && v < 1e9 ? v : 0);
    const day = mode === 'daily' && typeof raw.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day)
      ? raw.day
      : (mode === 'daily' ? fallbackDay : '');
    let undo = null;
    if (raw.undo && typeof raw.undo === 'object' && isValidBoard(raw.undo.board) && Array.isArray(raw.undo.tray) && raw.undo.tray.length === 3) {
      undo = {
        board: cloneBoard(raw.undo.board),
        tray: raw.undo.tray.map(id => (id === null || (typeof id === 'string' && PIECE_MAP[id])) ? id : null),
        score: num(raw.undo.score),
        combo: num(raw.undo.combo),
        maxCombo: num(raw.undo.maxCombo),
        movesSinceClear: num(raw.undo.movesSinceClear),
        lines: num(raw.undo.lines),
        rngState: (raw.undo.rngState >>> 0),
        status: raw.undo.status === 'gameover' ? 'gameover' : 'playing'
      };
    }
    return {
      day,
      seed: (raw.seed >>> 0),
      rngState: (raw.rngState >>> 0),
      board: cloneBoard(raw.board),
      tray,
      score: num(raw.score),
      combo: num(raw.combo),
      maxCombo: num(raw.maxCombo),
      movesSinceClear: num(raw.movesSinceClear),
      lines: num(raw.lines),
      status: raw.status === 'gameover' ? 'gameover' : 'playing',
      undo
    };
  }

  function pruneDailyArchive(archive) {
    const keys = Object.keys(archive).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse();
    const out = {};
    for (const k of keys.slice(0, 14)) out[k] = archive[k];
    return out;
  }

  function loadStore() {
    const today = getTodayString();
    const hash = parseHashParams();
    const activeDay = hash.day || today;
    const base = {
      schemaVersion: SCHEMA_VERSION,
      mode: hash.mode || 'endless',
      sound: true,
      bestEndless: 0,
      dailyBests: {},
      runs: {
        endless: createRun('endless', ''),
        daily: createRun('daily', today),
        dailyArchive: {}
      }
    };
    const raw = safeGet(STATE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          base.mode = hash.mode || (parsed.mode === 'daily' ? 'daily' : 'endless');
          base.sound = typeof parsed.sound === 'boolean' ? parsed.sound : true;
          base.bestEndless = Number.isInteger(parsed.bestEndless) && parsed.bestEndless >= 0 ? parsed.bestEndless : 0;
          if (parsed.dailyBests && typeof parsed.dailyBests === 'object' && !Array.isArray(parsed.dailyBests)) {
            for (const [k, v] of Object.entries(parsed.dailyBests)) {
              if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isInteger(v) && v >= 0 && v < 1e9) {
                base.dailyBests[k] = v;
              }
            }
          }
          if (parsed.runs && typeof parsed.runs === 'object') {
            base.runs.endless = sanitizeRun(parsed.runs.endless, 'endless', '');
            if (parsed.runs.dailyArchive && typeof parsed.runs.dailyArchive === 'object' && !Array.isArray(parsed.runs.dailyArchive)) {
              for (const [k, v] of Object.entries(parsed.runs.dailyArchive)) {
                if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
                  base.runs.dailyArchive[k] = sanitizeRun(v, 'daily', k);
                }
              }
            }
            const savedDaily = parsed.runs.daily;
            if (savedDaily && typeof savedDaily.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(savedDaily.day)) {
              if (savedDaily.day === today) {
                base.runs.daily = sanitizeRun(savedDaily, 'daily', today);
              } else if (!base.runs.dailyArchive[savedDaily.day]) {
                base.runs.dailyArchive[savedDaily.day] = sanitizeRun(savedDaily, 'daily', savedDaily.day);
              }
            }
          }
        }
      } catch {}
    }
    if (activeDay !== today && !base.runs.dailyArchive[activeDay]) {
      base.runs.dailyArchive[activeDay] = createRun('daily', activeDay);
    }
    base.runs.dailyArchive = pruneDailyArchive(base.runs.dailyArchive);
    return { store: base, activeDailyDay: activeDay };
  }

  const loaded = loadStore();
  const store = loaded.store;
  let activeDailyDay = loaded.activeDailyDay;
  let selectedSlot = -1;
  let kbActive = false;
  let kbRow = 4;
  let kbCol = 4;
  let hintTimer = null;
  let toastTimer = null;
  let clearTimer = null;
  let clearingKeys = new Set();
  let dragState = null;
  let audioCtx = null;

  function activeRun() {
    if (store.mode !== 'daily') return store.runs.endless;
    const today = getTodayString();
    if (activeDailyDay === today) {
      if (store.runs.daily.day !== today) {
        if (store.runs.daily.day && /^\d{4}-\d{2}-\d{2}$/.test(store.runs.daily.day)) {
          store.runs.dailyArchive[store.runs.daily.day] = store.runs.daily;
          store.runs.dailyArchive = pruneDailyArchive(store.runs.dailyArchive);
        }
        store.runs.daily = createRun('daily', today);
      }
      return store.runs.daily;
    }
    if (!store.runs.dailyArchive[activeDailyDay]) {
      store.runs.dailyArchive[activeDailyDay] = createRun('daily', activeDailyDay);
      store.runs.dailyArchive = pruneDailyArchive(store.runs.dailyArchive);
    }
    return store.runs.dailyArchive[activeDailyDay];
  }

  function currentBest() {
    if (store.mode === 'daily') {
      const day = activeRun().day || activeDailyDay || getTodayString();
      return store.dailyBests[day] || 0;
    }
    return store.bestEndless;
  }

  function updateBest(val) {
    if (store.mode === 'daily') {
      const day = activeRun().day || activeDailyDay || getTodayString();
      if (val > (store.dailyBests[day] || 0)) store.dailyBests[day] = val;
    } else if (val > store.bestEndless) {
      store.bestEndless = val;
    }
  }

  function saveStore() {
    store.runs.dailyArchive = pruneDailyArchive(store.runs.dailyArchive || {});
    safeSet(STATE_KEY, JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      mode: store.mode,
      sound: store.sound,
      bestEndless: store.bestEndless,
      dailyBests: store.dailyBests,
      runs: store.runs
    }));
  }

  // Optional gentle wood knock/chime via Web Audio API — ONLY on user gesture, ZERO silent loops.
  function playWoodTone(kind) {
    if (!store.sound) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
      if (!audioCtx) audioCtx = new AudioCtor();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const play = (freq, delay, dur, gainPeak) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + delay);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + delay + dur);
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.02);
      };
      if (kind === 'place') {
        play(210, 0, 0.07, 0.11);
      } else if (kind === 'clear') {
        play(392, 0, 0.13, 0.1);
        play(523.25, 0.045, 0.18, 0.09);
      } else if (kind === 'combo') {
        play(440, 0, 0.12, 0.1);
        play(554.37, 0.04, 0.16, 0.09);
        play(659.25, 0.08, 0.22, 0.09);
      }
    } catch {}
  }

  // Board rule math.
  function canPlace(board, pieceId, r0, c0) {
    const piece = PIECE_MAP[pieceId];
    if (!piece) return false;
    for (const [dr, dc] of piece.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return false;
      if (board[r][c] !== 0) return false;
    }
    return true;
  }

  function pieceHasAnyFit(board, pieceId) {
    if (!pieceId || !PIECE_MAP[pieceId]) return false;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(board, pieceId, r, c)) return true;
      }
    }
    return false;
  }

  function findClears(board) {
    const rows = [];
    const cols = [];
    const boxes = [];
    for (let r = 0; r < SIZE; r++) {
      if (board[r].every(v => v !== 0)) rows.push(r);
    }
    for (let c = 0; c < SIZE; c++) {
      let full = true;
      for (let r = 0; r < SIZE; r++) {
        if (board[r][c] === 0) { full = false; break; }
      }
      if (full) cols.push(c);
    }
    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        let full = true;
        for (let r = br * 3; r < br * 3 + 3; r++) {
          for (let c = bc * 3; c < bc * 3 + 3; c++) {
            if (board[r][c] === 0) { full = false; break; }
          }
          if (!full) break;
        }
        if (full) boxes.push([br, bc]);
      }
    }
    const cells = new Set();
    for (const r of rows) for (let c = 0; c < SIZE; c++) cells.add(r * SIZE + c);
    for (const c of cols) for (let r = 0; r < SIZE; r++) cells.add(r * SIZE + c);
    for (const [br, bc] of boxes) {
      for (let r = br * 3; r < br * 3 + 3; r++) {
        for (let c = bc * 3; c < bc * 3 + 3; c++) cells.add(r * SIZE + c);
      }
    }
    return { units: rows.length + cols.length + boxes.length, cells };
  }

  function previewClears(board, pieceId, r0, c0) {
    if (!canPlace(board, pieceId, r0, c0)) return new Set();
    const copy = cloneBoard(board);
    const piece = PIECE_MAP[pieceId];
    for (const [dr, dc] of piece.cells) copy[r0 + dr][c0 + dc] = piece.tone;
    return findClears(copy).cells;
  }

  // Build 9x9 board DOM once.
  const boardEl = el('board');
  const cellEls = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell';
      btn.setAttribute('role', 'gridcell');
      btn.dataset.row = String(r);
      btn.dataset.col = String(c);
      btn.setAttribute('aria-label', `${r + 1},${c + 1}`);
      if ((Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1) btn.classList.add('alt');
      if (c === 2 || c === 5) btn.classList.add('box-right');
      if (r === 2 || r === 5) btn.classList.add('box-bottom');
      if (c === 8) btn.classList.add('last-col');
      if (r === 8) btn.classList.add('last-row');
      btn.addEventListener('click', () => handleCellClick(r, c));
      boardEl.appendChild(btn);
      cellEls.push(btn);
    }
  }

  function clearPreviewClasses() {
    for (const node of cellEls) {
      node.classList.remove('ghost-ok', 'ghost-bad', 'will-clear');
    }
  }

  function showPreviewAt(slotIdx, r0, c0) {
    clearPreviewClasses();
    const run = activeRun();
    const pieceId = run.tray[slotIdx];
    const piece = PIECE_MAP[pieceId];
    if (!piece) return;
    const valid = canPlace(run.board, pieceId, r0, c0);
    for (const [dr, dc] of piece.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
        cellEls[r * SIZE + c].classList.add(valid ? 'ghost-ok' : 'ghost-bad');
      }
    }
    if (valid) {
      const clears = previewClears(run.board, pieceId, r0, c0);
      for (const idx of clears) cellEls[idx].classList.add('will-clear');
    }
  }

  function centerAnchorForCell(pieceId, r, c) {
    const piece = PIECE_MAP[pieceId];
    if (!piece) return [r, c];
    const dims = pieceDims(piece);
    return [r - Math.floor(dims.rows / 2), c - Math.floor(dims.cols / 2)];
  }

  boardEl.addEventListener('pointermove', e => {
    if (selectedSlot === -1 || dragState || e.pointerType !== 'mouse') return;
    const cell = e.target?.closest?.('.cell');
    if (!cell) return;
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    const run = activeRun();
    const pieceId = run.tray[selectedSlot];
    if (!pieceId) return;
    kbActive = false;
    const [ar, ac] = centerAnchorForCell(pieceId, r, c);
    showPreviewAt(selectedSlot, ar, ac);
  });

  boardEl.addEventListener('pointerleave', () => {
    if (selectedSlot !== -1 && !dragState && !kbActive) {
      clearPreviewClasses();
    }
  });

  function showHint(text) {
    const node = el('hintLine');
    if (!node) return;
    node.textContent = text;
    clearTimeout(hintTimer);
    if (text) hintTimer = setTimeout(() => { node.textContent = ''; }, 1800);
  }

  function showToast(text) {
    const node = el('toast');
    if (!node) return;
    node.textContent = text;
    if (typeof node.showPopover === 'function') {
      try { node.hidePopover(); } catch {}
      try { node.showPopover(); } catch { node.setAttribute('data-open', 'true'); }
    } else {
      node.setAttribute('data-open', 'true');
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (typeof node.hidePopover === 'function') {
        try { node.hidePopover(); } catch {}
      }
      node.removeAttribute('data-open');
    }, 1850);
  }

  function renderPieceVisual(pieceId, tilePx) {
    const piece = PIECE_MAP[pieceId];
    const dims = pieceDims(piece);
    const grid = document.createElement('div');
    grid.className = 'piece-grid';
    grid.style.gridTemplateColumns = `repeat(${dims.cols}, ${tilePx}px)`;
    grid.style.gridTemplateRows = `repeat(${dims.rows}, ${tilePx}px)`;
    const filled = new Set(piece.cells.map(([r, c]) => r + ',' + c));
    for (let r = 0; r < dims.rows; r++) {
      for (let c = 0; c < dims.cols; c++) {
        const tile = document.createElement('div');
        if (filled.has(r + ',' + c)) {
          tile.className = 'piece-tile tone-' + piece.tone;
        }
        grid.appendChild(tile);
      }
    }
    return grid;
  }

  function renderBoard() {
    const run = activeRun();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const idx = r * SIZE + c;
        const val = run.board[r][c];
        const cell = cellEls[idx];
        cell.classList.remove('filled', 'tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5', 'clearing', 'kb-focus');
        if (val > 0) cell.classList.add('filled', 'tone-' + val);
        if (clearingKeys.has(idx)) cell.classList.add('clearing');
        if (selectedSlot !== -1 && kbActive && r === kbRow && c === kbCol) cell.classList.add('kb-focus');
      }
    }
  }

  const SLOT_IDS = ['slot0', 'slot1', 'slot2'];

  function renderTray() {
    const run = activeRun();
    for (let i = 0; i < 3; i++) {
      const slotEl = el(SLOT_IDS[i]);
      const pieceId = run.tray[i];
      slotEl.replaceChildren();
      slotEl.classList.toggle('selected', i === selectedSlot && Boolean(pieceId));
      slotEl.classList.toggle('dragging', Boolean(dragState && dragState.slot === i));
      if (!pieceId) {
        slotEl.classList.add('empty');
        slotEl.classList.remove('unplayable');
        slotEl.disabled = true;
        slotEl.setAttribute('aria-label', t('pieceSlot', { n: i + 1 }));
        continue;
      }
      slotEl.classList.remove('empty');
      slotEl.disabled = run.status === 'gameover';
      const playable = pieceHasAnyFit(run.board, pieceId);
      slotEl.classList.toggle('unplayable', !playable);
      const piece = PIECE_MAP[pieceId];
      const dims = pieceDims(piece);
      const maxDim = Math.max(dims.rows, dims.cols);
      const tilePx = maxDim >= 5 ? 12 : maxDim === 4 ? 14 : maxDim === 3 ? 17 : 19;
      slotEl.appendChild(renderPieceVisual(pieceId, tilePx));
      slotEl.setAttribute('aria-label', t('pieceSlot', { n: i + 1 }));
    }
  }

  function renderStatus() {
    const run = activeRun();
    score = run.score;
    el('score').textContent = String(run.score);
    el('best').textContent = String(currentBest());
    el('combo').textContent = run.combo > 0 ? '×' + run.combo : '—';
    el('modeEndless').setAttribute('aria-pressed', String(store.mode === 'endless'));
    el('modeDaily').setAttribute('aria-pressed', String(store.mode === 'daily'));
    el('undo').disabled = !run.undo;
    const isDaily = store.mode === 'daily';
    const dayStr = run.day || activeDailyDay || getTodayString();
    const isPastDay = isDaily && dayStr !== getTodayString();
    el('dailyMeta').hidden = !isDaily;
    el('seedLabel').textContent = isDaily ? t('dailySeed', { day: dayStr }) : '';
    el('returnToday').hidden = !isPastDay;
    el('soundToggle').checked = store.sound;

    const gameover = el('gameover');
    gameover.hidden = run.status !== 'gameover';
    if (run.status === 'gameover') {
      el('finalScore').textContent = String(run.score);
      el('finalBest').textContent = String(currentBest());
      el('finalLines').textContent = String(run.lines);
      el('finalCombo').textContent = String(run.maxCombo);
      el('retryUndo').hidden = !run.undo;
    }
  }

  function renderAll() {
    clearPreviewClasses();
    renderBoard();
    renderTray();
    renderStatus();
  }

  function checkGameOver(run) {
    const remaining = run.tray.filter(Boolean);
    if (!remaining.length) return false;
    return !remaining.some(id => pieceHasAnyFit(run.board, id));
  }

  function placePiece(slotIdx, r0, c0) {
    const run = activeRun();
    if (run.status === 'gameover') return false;
    const pieceId = run.tray[slotIdx];
    const piece = PIECE_MAP[pieceId];
    if (!piece || !canPlace(run.board, pieceId, r0, c0)) return false;

    // Cancel any pending clear animation timer so rapid placements never collide.
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
      clearingKeys = new Set();
    }

    // Save single-step undo snapshot before mutating.
    run.undo = {
      board: cloneBoard(run.board),
      tray: run.tray.slice(),
      score: run.score,
      combo: run.combo,
      maxCombo: run.maxCombo,
      movesSinceClear: run.movesSinceClear || 0,
      lines: run.lines,
      rngState: run.rngState,
      status: run.status
    };

    for (const [dr, dc] of piece.cells) {
      run.board[r0 + dr][c0 + dc] = piece.tone;
    }
    run.score += piece.cells.length;
    run.tray[slotIdx] = null;
    selectedSlot = -1;

    const { units, cells } = findClears(run.board);
    if (units > 0) {
      run.combo += 1;
      run.movesSinceClear = 0;
      if (run.combo > run.maxCombo) run.maxCombo = run.combo;
      run.lines += units;
      const bonus = units * 10 * run.combo + (units > 1 ? (units - 1) * 15 : 0);
      run.score += bonus;

      clearingKeys = cells;
      renderAll();
      const baseHint = run.combo > 1 ? t('comboHint', { n: run.combo }) : t('clearLineHint', { n: units });
      showHint(`${baseHint} · +${bonus}`);
      playWoodTone(run.combo > 1 ? 'combo' : 'clear');

      for (const idx of cells) {
        const rr = Math.floor(idx / SIZE);
        const cc = idx % SIZE;
        run.board[rr][cc] = 0;
      }
      clearTimer = setTimeout(() => {
        clearTimer = null;
        clearingKeys = new Set();
        renderBoard();
      }, 210);
    } else {
      run.movesSinceClear = (run.movesSinceClear || 0) + 1;
      if (run.movesSinceClear >= 3) run.combo = 0;
      playWoodTone('place');
    }

    updateBest(run.score);

    // Refill tray when all 3 pieces are placed.
    if (run.tray.every(x => x === null)) {
      const next = drawTray(run.rngState);
      run.tray = next.tray;
      run.rngState = next.rngState;
    }

    if (checkGameOver(run)) {
      run.status = 'gameover';
    }

    saveStore();
    if (units === 0) renderAll();
    else {
      renderTray();
      renderStatus();
    }
    return true;
  }

  function handleCellClick(r, c) {
    if (selectedSlot === -1) return;
    kbActive = false;
    const run = activeRun();
    const pieceId = run.tray[selectedSlot];
    if (!pieceId) return;
    // Match hover preview & drag center alignment first, fallback to direct top-left cell.
    const [cr, cc] = centerAnchorForCell(pieceId, r, c);
    if (placePiece(selectedSlot, cr, cc)) return;
    placePiece(selectedSlot, r, c);
  }

  function handleUndo() {
    const run = activeRun();
    if (!run.undo) return;
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    const snap = run.undo;
    run.board = snap.board;
    run.tray = snap.tray;
    run.score = snap.score;
    run.combo = snap.combo;
    run.maxCombo = snap.maxCombo;
    run.movesSinceClear = snap.movesSinceClear || 0;
    run.lines = snap.lines;
    run.rngState = snap.rngState;
    run.status = snap.status;
    run.undo = null;
    selectedSlot = -1;
    clearingKeys = new Set();
    saveStore();
    showHint(t('undoHint'));
    renderAll();
  }

  function startNewRun() {
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    if (store.mode === 'daily') {
      const today = getTodayString();
      const day = activeDailyDay || today;
      if (day === today) store.runs.daily = createRun('daily', today);
      else store.runs.dailyArchive[day] = createRun('daily', day);
    } else {
      store.runs.endless = createRun('endless', '');
    }
    selectedSlot = -1;
    clearingKeys = new Set();
    saveStore();
    renderAll();
  }

  function requestNewGame() {
    if (el('helpDialog').open) el('helpDialog').close();
    const run = activeRun();
    if (run.score === 0 && run.status === 'playing' && !run.undo) {
      startNewRun();
      return;
    }
    el('confirmDialog').showModal();
  }

  function switchMode(targetMode) {
    if (store.mode === targetMode) return;
    store.mode = targetMode;
    selectedSlot = -1;
    clearingKeys = new Set();
    saveStore();
    renderAll();
  }

  function returnToTodayDaily() {
    const today = getTodayString();
    activeDailyDay = today;
    store.mode = 'daily';
    if (location.protocol !== 'file:' && location.hash) {
      history.replaceState(null, '', location.pathname + location.search + '#mode=daily');
    }
    selectedSlot = -1;
    clearingKeys = new Set();
    saveStore();
    renderAll();
  }

  // Drag mechanics with 40px upward thumb offset on touch/pen pointers.
  const ghostEl = el('dragGhost');

  function computeBoardDropCoords(clientX, clientY, pieceId, offsetY) {
    const rect = boardEl.getBoundingClientRect();
    const cellW = rect.width / SIZE;
    const cellH = rect.height / SIZE;
    const dims = pieceDims(PIECE_MAP[pieceId]);
    const centerX = clientX;
    const centerY = clientY - offsetY;
    const topLeftX = centerX - (dims.cols * cellW) / 2;
    const topLeftY = centerY - (dims.rows * cellH) / 2;
    const col = Math.round((topLeftX - rect.left) / cellW);
    const row = Math.round((topLeftY - rect.top) / cellH);
    const inside =
      centerX >= rect.left - cellW &&
      centerX <= rect.right + cellW &&
      centerY >= rect.top - cellH &&
      centerY <= rect.bottom + cellH;
    return { row, col, inside, centerX, centerY, cellW };
  }

  function moveDrag(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.active && Math.hypot(dx, dy) > 6) {
      dragState.active = true;
      const run = activeRun();
      const rect = boardEl.getBoundingClientRect();
      const tilePx = Math.max(18, Math.floor((rect.width / SIZE) - 4));
      ghostEl.replaceChildren(renderPieceVisual(run.tray[dragState.slot], tilePx));
      ghostEl.hidden = false;
      el(SLOT_IDS[dragState.slot]).classList.add('dragging');
    }
    if (!dragState.active) return;

    const run = activeRun();
    const pieceId = run.tray[dragState.slot];
    if (!pieceId) return;
    const drop = computeBoardDropCoords(e.clientX, e.clientY, pieceId, dragState.offsetY);
    const gw = ghostEl.offsetWidth || 60;
    const gh = ghostEl.offsetHeight || 60;
    ghostEl.style.transform = `translate3d(${Math.round(drop.centerX - gw / 2)}px, ${Math.round(drop.centerY - gh / 2)}px, 0)`;

    if (drop.inside) {
      showPreviewAt(dragState.slot, drop.row, drop.col);
    } else {
      clearPreviewClasses();
    }
  }

  function endDrag(e, cancelled) {
    if (!dragState || (e && e.pointerId !== dragState.pointerId)) return;
    const st = dragState;
    dragState = null;
    ghostEl.hidden = true;
    ghostEl.style.transform = '';
    ghostEl.replaceChildren();
    clearPreviewClasses();
    const slotNode = el(SLOT_IDS[st.slot]);
    if (slotNode) slotNode.classList.remove('dragging');

    if (st.active && !cancelled && e) {
      const run = activeRun();
      const pieceId = run.tray[st.slot];
      if (pieceId) {
        const drop = computeBoardDropCoords(e.clientX, e.clientY, pieceId, st.offsetY);
        if (drop.inside && placePiece(st.slot, drop.row, drop.col)) {
          return;
        }
      }
      renderTray();
    } else if (!st.active && !cancelled) {
      // Short tap toggles selection for accessible tap-to-place play without showing kb-focus box.
      const run = activeRun();
      if (run.tray[st.slot] && run.status === 'playing') {
        kbActive = false;
        selectedSlot = selectedSlot === st.slot ? -1 : st.slot;
        clearPreviewClasses();
        renderBoard();
        renderTray();
      }
    } else {
      renderTray();
    }
  }

  for (let i = 0; i < 3; i++) {
    const slotEl = el(SLOT_IDS[i]);
    slotEl.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      const run = activeRun();
      if (run.status === 'gameover' || !run.tray[i]) return;
      kbActive = false;
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      const dims = pieceDims(PIECE_MAP[run.tray[i]]);
      const extraLift = isTouch && dims.rows >= 4 ? 4 : 0;
      dragState = {
        slot: i,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetY: isTouch ? TOUCH_OFFSET_Y + extraLift : 0,
        active: false
      };
      try { slotEl.setPointerCapture(e.pointerId); } catch {}
    });
    slotEl.addEventListener('pointermove', moveDrag);
    slotEl.addEventListener('pointerup', e => endDrag(e, false));
    slotEl.addEventListener('pointercancel', e => endDrag(e, true));
    slotEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        const run = activeRun();
        if (run.tray[i] && run.status === 'playing') {
          selectedSlot = selectedSlot === i ? -1 : i;
          kbActive = selectedSlot !== -1;
          renderBoard();
          renderTray();
          if (selectedSlot !== -1) showPreviewAt(selectedSlot, kbRow, kbCol);
          else clearPreviewClasses();
        }
      }
    });
  }

  window.addEventListener('blur', () => {
    if (dragState) endDrag(null, true);
  });

  // Keyboard navigation on board when a piece is selected.
  document.addEventListener('keydown', e => {
    if (el('helpDialog').open || el('confirmDialog').open) return;
    if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
      e.preventDefault();
      el('helpDialog').showModal();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (selectedSlot === -1) return;
    if (e.key === 'ArrowUp') { e.preventDefault(); kbActive = true; kbRow = Math.max(0, kbRow - 1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); kbActive = true; kbRow = Math.min(SIZE - 1, kbRow + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); kbActive = true; kbCol = Math.max(0, kbCol - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); kbActive = true; kbCol = Math.min(SIZE - 1, kbCol + 1); }
    else if (e.key === 'Enter' || e.key === ' ') {
      if (document.activeElement?.classList?.contains('tray-slot')) return;
      e.preventDefault();
      placePiece(selectedSlot, kbRow, kbCol);
      return;
    } else if (e.key === 'Escape') {
      selectedSlot = -1;
      kbActive = false;
      clearPreviewClasses();
      renderBoard();
      renderTray();
      return;
    } else {
      return;
    }
    renderBoard();
    showPreviewAt(selectedSlot, kbRow, kbCol);
  });

  // Share (R053 + R102: main header + game-over summary with stats & monospace board glyph).
  function formatBoardGlyph(board) {
    let hasFilled = false;
    const rows = board.map(row => row.map(v => {
      if (v > 0) hasFilled = true;
      return v > 0 ? '■' : '□';
    }).join(''));
    return hasFilled ? rows.join('\n') : '';
  }

  async function handleShare() {
    const run = activeRun();
    const dayStr = run.day || activeDailyDay || getTodayString();
    const modeLabel = store.mode === 'daily'
      ? t('shareDailyTag', { day: dayStr })
      : t('endless');
    const url = store.mode === 'daily'
      ? `${PUBLIC_URL}#mode=daily&day=${encodeURIComponent(dayStr)}`
      : PUBLIC_URL;
    const parts = [
      t('shareSummary', { app: t('appName'), mode: modeLabel, score: run.score }),
      t('shareStats', { lines: run.lines, combo: run.maxCombo })
    ];
    const glyph = formatBoardGlyph(run.board);
    if (glyph) parts.push(glyph);
    parts.push(url);
    const text = parts.join('\n');
    const fallbackBox = el('shareFallback');
    const fallbackText = el('shareText');

    if (navigator.share) {
      try {
        await navigator.share({ title: t('appName'), text, url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        showToast(t('shareCopied'));
        fallbackBox.hidden = true;
        return;
      } catch {}
    }
    fallbackText.value = text;
    fallbackBox.hidden = false;
    el('helpDialog').showModal();
    fallbackText.select();
  }

  // Translation & UI sync.
  function translate() {
    const code = currentLang();
    const dict = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = dict.appName;
    el('appTitle').textContent = dict.appName;
    el('version').textContent = RELEASE + ' · ' + dict.betaTag;
    languageSelect.options[0].textContent = dict.auto;
    languageSelect.value = langChoice || 'auto';

    for (const [id, key] of [
      ['language', 'language'], ['help', 'help'], ['close', 'close'],
      ['share', 'share'], ['undo', 'undo'], ['newGame', 'newGame']
    ]) {
      const node = el(id);
      if (node) node.setAttribute('aria-label', dict[key]);
    }
    boardEl.setAttribute('aria-label', dict.boardLabel);
    el('tray').setAttribute('aria-label', dict.trayLabel);
    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.dataset.text;
      if (dict[k]) node.textContent = dict[k];
    }
    renderStatus();
    renderTray();
  }

  languageSelect.onchange = () => {
    langChoice = matchLanguage(languageSelect.value);
    if (langChoice) safeSet(LANG_KEY, langChoice);
    else safeRemove(LANG_KEY);
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => {
    if (!langChoice) translate();
  });

  // Wire all visible controls.
  el('help').onclick = () => el('helpDialog').showModal();
  el('share').onclick = handleShare;
  el('retryShare').onclick = handleShare;
  el('retryUndo').onclick = handleUndo;
  el('modeEndless').onclick = () => switchMode('endless');
  el('modeDaily').onclick = () => switchMode('daily');
  el('returnToday').onclick = returnToTodayDaily;
  el('undo').onclick = handleUndo;
  el('newGame').onclick = requestNewGame;
  el('retryBtn').onclick = startNewRun;
  el('confirmCancel').onclick = () => el('confirmDialog').close();
  el('confirmOk').onclick = () => {
    el('confirmDialog').close();
    startNewRun();
  };
  el('soundToggle').onchange = e => {
    store.sound = Boolean(e.target.checked);
    saveStore();
    if (store.sound) playWoodTone('place');
  };
  el('errorReload').onclick = () => {
    errorBanner.hidden = true;
    try { renderAll(); } catch { history.go(0); }
  };

  function applyHashNavigation() {
    const hash = parseHashParams();
    if (!hash.mode && !hash.day) return;
    if (hash.day) {
      const today = getTodayString();
      activeDailyDay = hash.day;
      if (hash.day !== today && !store.runs.dailyArchive[hash.day]) {
        store.runs.dailyArchive[hash.day] = createRun('daily', hash.day);
        store.runs.dailyArchive = pruneDailyArchive(store.runs.dailyArchive);
      }
    }
    if (hash.mode) store.mode = hash.mode;
    selectedSlot = -1;
    kbActive = false;
    clearingKeys = new Set();
    saveStore();
    renderAll();
  }
  window.addEventListener('hashchange', applyHashNavigation);

  // Save on lock screen / tab hide.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveStore();
  });
  window.addEventListener('pagehide', saveStore);

  translate();
  renderAll();
})();
