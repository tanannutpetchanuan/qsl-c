const CARD_WIDTH = 1500;
const CARD_HEIGHT = 980;

const state = {
  bgImage: null,
  bgDim: 25,
  glassOpacity: 42,
  glassBlur: 10,
  callsignFont: 'Rubik',
  bodyFont: 'Inter',
  callsignScale: 100,
  bodyScale: 100,
  cardTitle: 'QSL CARD',
  myCallsign: '',
  operatorName: '',
  toRadioLabel: 'To Radio:',
  toCallsign: '',
  qsoDate: '',
  qsoUtc: '',
  qsoFreq: '',
  qsoBand: '',
  qsoMode: '',
  qsoRst: '',
  qsoPwr: '',
  rig: '',
  ant: '',
  contact: '',
  thankYou: 'Thank you For QSO.',
  qslStatus: 'PSE QSL',
  gridSquare: '',
  locationText: '',
};

const el = (id) => document.getElementById(id);

const inputIds = [
  'cardTitle',
  'myCallsign',
  'operatorName',
  'toRadioLabel',
  'toCallsign',
  'qsoDate',
  'qsoUtc',
  'qsoFreq',
  'qsoBand',
  'qsoMode',
  'qsoRst',
  'qsoPwr',
  'rig',
  'ant',
  'contact',
  'thankYou',
  'qslStatus',
  'gridSquare',
  'locationText',
];

function buildRigLine() {
  const parts = [`Rig: ${state.rig}`.trim(), `Ant: ${state.ant}`.trim()];
  if (state.contact.trim()) {
    parts.push(state.contact.trim());
  }
  return parts.join(' | ');
}

function buildFooterLeft() {
  const status = state.qslStatus.trim();
  const grid = state.gridSquare.trim();
  if (status && grid) return `${status} | Grid ${grid}`;
  if (status) return status;
  if (grid) return `Grid ${grid}`;
  return '';
}

function buildFooterRight() {
  return state.locationText.trim();
}

function renderPreview() {
  el('prevCardTitle').textContent = state.cardTitle;
  el('prevMyCallsign').textContent = state.myCallsign;
  el('prevOperator').textContent = state.operatorName;
  el('prevToRadioLabel').textContent = state.toRadioLabel;
  el('prevToCallsign').textContent = state.toCallsign;

  el('prevDate').textContent = state.qsoDate;
  el('prevUtc').textContent = state.qsoUtc;
  el('prevFreq').textContent = state.qsoFreq;
  el('prevBand').textContent = state.qsoBand;
  el('prevMode').textContent = state.qsoMode;
  el('prevRst').textContent = state.qsoRst;
  el('prevPwr').textContent = state.qsoPwr;

  el('prevRigLine').textContent = buildRigLine();
  el('prevThankYou').textContent = state.thankYou;
  el('prevFooterLeft').textContent = buildFooterLeft();
  el('prevFooterRight').textContent = buildFooterRight();

  el('cardDimLayer').style.background = `rgba(0, 0, 0, ${state.bgDim / 100})`;
  const glass = el('glassPanel');
  glass.style.background = `rgba(18, 18, 22, ${state.glassOpacity / 100})`;
  glass.style.backdropFilter = `blur(${state.glassBlur}px)`;
  glass.style.webkitBackdropFilter = `blur(${state.glassBlur}px)`;

  const card = el('qslCard');
  card.style.setProperty('--font-callsign', `"${state.callsignFont}", "Noto Sans Thai", sans-serif`);
  card.style.setProperty('--font-body', `"${state.bodyFont}", "Noto Sans Thai", sans-serif`);
  card.style.setProperty('--callsign-scale', state.callsignScale / 100);
  card.style.setProperty('--body-scale', state.bodyScale / 100);

  el('valDim').textContent = `${state.bgDim}%`;
  el('valGlass').textContent = `${state.glassOpacity}%`;
  el('valBlur').textContent = `${state.glassBlur}px`;
  el('valCallsignScale').textContent = `${state.callsignScale}%`;
  el('valBodyScale').textContent = `${state.bodyScale}%`;
}

const BG_DB_NAME = 'qsl_card_bg_db';
const BG_STORE_NAME = 'backgrounds';
const BG_RECORD_KEY = 'last_bg';
const BG_FALLBACK_KEY = 'qsl_card_last_bg_v1';

function openBgDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(BG_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(BG_STORE_NAME)) {
        req.result.createObjectStore(BG_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBgToStorage(dataUrl, name) {
  const payload = { dataUrl, name };
  try {
    const db = await openBgDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(BG_STORE_NAME, 'readwrite');
      tx.objectStore(BG_STORE_NAME).put(payload, BG_RECORD_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(BG_FALLBACK_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }
}

async function loadBgFromStorage() {
  let payload = null;
  try {
    const db = await openBgDb();
    payload = await new Promise((resolve, reject) => {
      const tx = db.transaction(BG_STORE_NAME, 'readonly');
      const req = tx.objectStore(BG_STORE_NAME).get(BG_RECORD_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    try {
      const raw = localStorage.getItem(BG_FALLBACK_KEY);
      payload = raw ? JSON.parse(raw) : null;
    } catch {
      payload = null;
    }
  }
  if (payload && payload.dataUrl) {
    applyBgDataUrl(payload.dataUrl, payload.name || 'รูปพื้นหลังที่บันทึกไว้', false);
  }
}

async function clearBgFromStorage() {
  try {
    const db = await openBgDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(BG_STORE_NAME, 'readwrite');
      tx.objectStore(BG_STORE_NAME).delete(BG_RECORD_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(BG_FALLBACK_KEY);
  } catch {
    // Ignore
  }
}

function applyBgDataUrl(dataUrl, label, persist = true) {
  const img = new Image();
  img.onload = () => {
    state.bgImage = img;
    el('cardBgLayer').style.backgroundImage = `url("${dataUrl}")`;
    el('uploadLabel').textContent = label;
    if (persist) saveBgToStorage(dataUrl, label);
  };
  img.src = dataUrl;
}

function loadBgFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    applyBgDataUrl(e.target.result, file.name, true);
  };
  reader.readAsDataURL(file);
}

const STORAGE_KEY_LAST = 'qsl_card_last_station_v1';
const STORAGE_KEY_PROFILES = 'qsl_card_profiles_v1';

const STATION_FIELDS = [
  'cardTitle',
  'myCallsign',
  'operatorName',
  'toRadioLabel',
  'rig',
  'ant',
  'contact',
  'thankYou',
  'qslStatus',
  'gridSquare',
  'locationText',
  'callsignFont',
  'bodyFont',
  'callsignScale',
  'bodyScale',
  'bgDim',
  'glassOpacity',
  'glassBlur',
];

const QSO_FIELDS = [
  'toCallsign',
  'qsoDate',
  'qsoUtc',
  'qsoFreq',
  'qsoBand',
  'qsoMode',
  'qsoRst',
  'qsoPwr',
];

function getStationSnapshot() {
  const data = {};
  STATION_FIELDS.forEach((key) => {
    data[key] = state[key];
  });
  return data;
}

function applyStationSnapshot(data) {
  if (!data || typeof data !== 'object') return;
  STATION_FIELDS.forEach((key) => {
    if (data[key] !== undefined) {
      state[key] = data[key];
      const node = el(key);
      if (node) node.value = data[key];
    }
  });
}

function saveLastStation() {
  try {
    localStorage.setItem(STORAGE_KEY_LAST, JSON.stringify(getStationSnapshot()));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLastStation() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LAST);
    if (raw) applyStationSnapshot(JSON.parse(raw));
  } catch {
    // Ignore invalid storage data
  }
}

function getSavedProfiles() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function setSavedProfiles(profiles) {
  try {
    localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors
  }
}

function renderProfileDropdown(selectedKey = '') {
  const select = el('savedProfiles');
  const profiles = getSavedProfiles();
  const keys = Object.keys(profiles).sort((a, b) => a.localeCompare(b));

  select.innerHTML = '<option value="">-- สัญญาณเรียกขานที่บันทึกไว้ --</option>';
  keys.forEach((key) => {
    const opt = document.createElement('option');
    opt.value = key;
    const opName = profiles[key].operatorName ? ` (${profiles[key].operatorName})` : '';
    opt.textContent = `${key}${opName}`;
    select.appendChild(opt);
  });

  if (selectedKey && profiles[selectedKey]) {
    select.value = selectedKey;
  }
}

function bindEvents() {
  inputIds.forEach((id) => {
    const input = el(id);
    input.addEventListener('input', () => {
      state[id] = input.value;
      if (STATION_FIELDS.includes(id)) saveLastStation();
      renderPreview();
    });
  });

  ['bgDim', 'glassOpacity', 'glassBlur', 'callsignScale', 'bodyScale'].forEach((id) => {
    const slider = el(id);
    slider.addEventListener('input', () => {
      state[id] = Number(slider.value);
      saveLastStation();
      renderPreview();
    });
  });

  ['callsignFont', 'bodyFont', 'qslStatus'].forEach((id) => {
    const select = el(id);
    select.addEventListener('change', () => {
      state[id] = select.value;
      saveLastStation();
      renderPreview();
    });
  });

  el('savedProfiles').addEventListener('change', (e) => {
    const key = e.target.value;
    if (!key) return;
    const profiles = getSavedProfiles();
    if (profiles[key]) {
      applyStationSnapshot(profiles[key]);
      saveLastStation();
      renderPreview();
    }
  });

  el('btnSaveProfile').addEventListener('click', () => {
    const key = state.myCallsign.trim();
    if (!key) {
      el('myCallsign').focus();
      return;
    }
    const profiles = getSavedProfiles();
    profiles[key] = getStationSnapshot();
    setSavedProfiles(profiles);
    renderProfileDropdown(key);
  });

  el('btnDeleteProfile').addEventListener('click', () => {
    const select = el('savedProfiles');
    const key = select.value;
    if (!key) return;
    const profiles = getSavedProfiles();
    delete profiles[key];
    setSavedProfiles(profiles);
    renderProfileDropdown();
  });

  const bgFile = el('bgFile');
  bgFile.addEventListener('change', (e) => {
    if (e.target.files[0]) loadBgFile(e.target.files[0]);
  });

  const dropzone = el('dropzone');
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) loadBgFile(e.dataTransfer.files[0]);
  });

  el('btnClearBg').addEventListener('click', () => {
    state.bgImage = null;
    bgFile.value = '';
    el('cardBgLayer').style.backgroundImage = '';
    el('uploadLabel').textContent = 'คลิกหรือลากรูปภาพมาวางที่นี่';
    clearBgFromStorage();
  });

  el('btnReset').addEventListener('click', () => {
    QSO_FIELDS.forEach((id) => {
      state[id] = '';
      el(id).value = '';
    });
    renderPreview();
  });

  el('btnDownloadPng').addEventListener('click', () => exportCard('image/png', 'png'));
  el('btnDownloadJpg').addEventListener('click', () => exportCard('image/jpeg', 'jpg'));
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(ctx, img, w, h) {
  const imgRatio = img.width / img.height;
  const canvasRatio = w / h;
  let drawW, drawH, offsetX, offsetY;

  if (imgRatio > canvasRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
    offsetY = 0;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetX = 0;
    offsetY = (h - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawBaseBackground(ctx, w, h) {
  if (state.bgImage) {
    drawCoverImage(ctx, state.bgImage, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#2b2623');
    grad.addColorStop(0.55, '#171c24');
    grad.addColorStop(1, '#0e1117');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${state.bgDim / 100})`;
  ctx.fillRect(0, 0, w, h);
}

function drawTrackedText(ctx, text, x, y, letterSpacing) {
  if (!text) return;
  let cursorX = x;
  for (const ch of text) {
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacing;
  }
}

async function exportCard(mimeType, ext) {
  await document.fonts.ready;

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');

  // 1. Background + dim layer
  drawBaseBackground(ctx, CARD_WIDTH, CARD_HEIGHT);

  const padX = CARD_WIDTH * 0.053;
  const padTop = CARD_HEIGHT * 0.075;
  const callsignFamily = `"${state.callsignFont}", "Noto Sans Thai", sans-serif`;
  const bodyFamily = `"${state.bodyFont}", "Noto Sans Thai", sans-serif`;
  const csScale = state.callsignScale / 100;
  const bdScale = state.bodyScale / 100;

  // 2. Top-left header
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.font = `500 ${Math.round(26 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  drawTrackedText(ctx, state.cardTitle.toUpperCase(), padX, padTop, 5.7);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.font = `900 ${Math.round(111 * csScale)}px ${callsignFamily}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.myCallsign, padX, padTop + 42);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.font = `400 ${Math.round(35 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillText(state.operatorName, padX, padTop + 166);
  ctx.restore();

  // 3. Glass panel geometry
  const glassX = padX;
  const glassW = CARD_WIDTH - padX * 2;
  const glassH = 342;
  const glassY = CARD_HEIGHT - 96 - glassH;
  const glassR = 21;

  // Frosted glass blur clipped to rounded rect
  ctx.save();
  drawRoundedRectPath(ctx, glassX, glassY, glassW, glassH, glassR);
  ctx.clip();

  if (state.glassBlur > 0) {
    ctx.save();
    ctx.filter = `blur(${state.glassBlur * 1.5}px)`;
    drawBaseBackground(ctx, CARD_WIDTH, CARD_HEIGHT);
    ctx.restore();
  }

  ctx.fillStyle = `rgba(18, 18, 22, ${state.glassOpacity / 100})`;
  ctx.fillRect(glassX, glassY, glassW, glassH);
  ctx.restore();

  // Glass border
  ctx.save();
  drawRoundedRectPath(ctx, glassX, glassY, glassW, glassH, glassR);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 4. Glass panel contents
  const innerX = glassX + 36;
  const innerW = glassW - 72;

  // To Radio row
  const toY = glassY + 34;
  ctx.font = `400 ${Math.round(31 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const labelText = state.toRadioLabel;
  ctx.fillText(labelText, innerX, toY + 32);

  const labelW = ctx.measureText(labelText).width;
  ctx.font = `900 ${Math.round(47 * csScale)}px ${callsignFamily}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.toCallsign, innerX + labelW + 14, toY + 33);

  // QSO table columns (same ratios as CSS grid: 1.35, 0.85, 2.15, 0.8, 1.65, 0.7, 0.7)
  const weights = [1.35, 0.85, 2.15, 0.8, 1.65, 0.7, 0.7];
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const gap = 12;
  const usableW = innerW - gap * (weights.length - 1);

  const colCenters = [];
  let curX = innerX;
  for (const w of weights) {
    const colW = (w / totalWeight) * usableW;
    colCenters.push(curX + colW / 2);
    curX += colW + gap;
  }

  const headers = ['DATE', 'UTC', 'MHz', 'BAND', 'MODE', 'RST', 'PWR'];
  const values = [
    state.qsoDate,
    state.qsoUtc,
    state.qsoFreq,
    state.qsoBand,
    state.qsoMode,
    state.qsoRst,
    state.qsoPwr,
  ];

  const headerY = glassY + 114;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${Math.round(21 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  headers.forEach((h, i) => ctx.fillText(h, colCenters[i], headerY));

  // Strong divider
  const line1Y = glassY + 136;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, line1Y);
  ctx.lineTo(innerX + innerW, line1Y);
  ctx.stroke();

  // Values
  const valY = glassY + 170;
  ctx.font = `600 ${Math.round(26 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = '#ffffff';
  values.forEach((v, i) => {
    if (v) ctx.fillText(v, colCenters[i], valY);
  });

  // Subtle divider
  const line2Y = glassY + 206;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, line2Y);
  ctx.lineTo(innerX + innerW, line2Y);
  ctx.stroke();

  // Rig / Ant / Contact
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${Math.round(24 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText(buildRigLine(), innerX, glassY + 228);

  // Thank you
  ctx.font = `500 ${Math.round(27 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.fillText(state.thankYou, innerX, glassY + 276);

  // 5. Footer
  const footerY = CARD_HEIGHT - 54;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 1;
  ctx.font = `400 ${Math.round(24 * bdScale)}px ${bodyFamily}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillText(buildFooterLeft(), padX, footerY);

  ctx.textAlign = 'right';
  ctx.fillText(buildFooterRight(), CARD_WIDTH - padX, footerY);
  ctx.restore();

  const filenameCall = (state.toCallsign || state.myCallsign || 'qsl-card')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  const link = document.createElement('a');
  link.download = `${filenameCall}.${ext}`;
  link.href = canvas.toDataURL(mimeType, 0.95);
  link.click();
}

loadLastStation();
loadBgFromStorage();
renderProfileDropdown(state.myCallsign.trim());
bindEvents();
renderPreview();
