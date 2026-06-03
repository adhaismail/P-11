/* ══════════════════════════════════════════════════════════
   PRIMA — script.js  v3.0
   Vanilla JavaScript — No frameworks
   ══════════════════════════════════════════════════════════ */

'use strict';

/* ══════════════════════════════════════════════════════════
   1. GOOGLE APPS SCRIPT INTEGRATION
   ══════════════════════════════════════════════════════════ */

const CONFIG = {
  GAS_URL: localStorage.getItem('prima-gas-url') || 'https://script.google.com/macros/s/AKfycbwimtr1MTD8ZyS-nnfOW_JoUNf3gqn0jHqNudv5sS_WH5SCMkXIXWdFc6HFCssas6sAXw/exec',
};

/* POST data ke Google Spreadsheet */
async function gasPost(sheet, row) {
  const url = CONFIG.GAS_URL;
  if (!url) { console.warn('GAS_URL not configured'); return { status: 'mock' }; }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheet, row }),
    });
    const data = await res.json().catch(() => ({ status: 'ok' }));
    return data;
  } catch (err) {
    // Fallback no-cors jika CORS belum dikonfigurasi
    try {
      await fetch(url, {
        method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheet, row }),
      });
      return { status: 'ok' };
    } catch (err2) {
      return { status: 'error', message: err2.message };
    }
  }
}

/* GET data dari Google Spreadsheet — tanpa custom header agar tidak trigger CORS preflight */
async function gasGet(sheet) {
  const url = CONFIG.GAS_URL;
  if (!url) return null;
  try {
    const res = await fetch(`${url}?sheet=${encodeURIComponent(sheet)}`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!res.ok) return null;
    const text = await res.text();
    try { return JSON.parse(text); } catch { return null; }
  } catch (err) {
    return null;
  }
}

/* ══════════════════════════════════════════════════════════
   1b. DATA SYNC — Ambil & cache data dari Spreadsheet
   ══════════════════════════════════════════════════════════ */

/* Cache lokal agar tidak fetch berulang */
const SHEET_CACHE = {
  LaporanKerusakan: null,
  BreakdownMaintenance: null,
  PreventiveMaintenance: null,
  lastFetch: {}
};

const CACHE_TTL_MS = 30000; // 30 detik

/* Set untuk menyimpan ID laporan yang sudah ditangani teknisi di sesi ini
   — mencegah card muncul lagi saat loadLaporanKerusakanForTech() dipanggil ulang */
const dismissedLaporanIds = new Set();

async function fetchSheetData(sheetName, forceRefresh = false) {
  const now = Date.now();
  const lastFetch = SHEET_CACHE.lastFetch[sheetName] || 0;
  if (!forceRefresh && SHEET_CACHE[sheetName] && (now - lastFetch) < CACHE_TTL_MS) {
    return SHEET_CACHE[sheetName];
  }
  const result = await gasGet(sheetName);
  if (result && result.status === 'ok') {
    SHEET_CACHE[sheetName] = result.data || [];
    SHEET_CACHE.lastFetch[sheetName] = now;
    return SHEET_CACHE[sheetName];
  }
  return SHEET_CACHE[sheetName] || [];
}

/* ── Nama mesin dari ID ── */
function machineNameFromId(id) {
  const m = MACHINES.find(m => m.id === id);
  return m ? m.name : id;
}

/* ══════════════════════════════════════════════════════════
   2. MOCK DUMMY DATA
   ══════════════════════════════════════════════════════════ */

const MACHINES = [
  { id: 'MCH-001', name: 'Ilapak 1',                      location: 'Line Ilapak',   status: 'Running', health: 88, lastPM: '2025-05-10' },
  { id: 'MCH-002', name: 'Ilapak 2',                      location: 'Line Ilapak',   status: 'Running', health: 76, lastPM: '2025-04-28' },
  { id: 'MCH-003', name: 'Ilapak 3',                      location: 'Line Ilapak',   status: 'Running', health: 82, lastPM: '2025-05-03' },
  { id: 'MCH-004', name: 'Ilapak 4',                      location: 'Line Ilapak',   status: 'Running', health: 79, lastPM: '2025-05-12' },
  { id: 'MCH-005', name: 'Ilapak 5',                      location: 'Line Ilapak',   status: 'Running', health: 91, lastPM: '2025-05-05' },
  { id: 'MCH-006', name: 'Ilapak 6',                      location: 'Line Ilapak',   status: 'Down',    health: 22, lastPM: '2025-03-10' },
  { id: 'MCH-007', name: 'Ilapak 7',                      location: 'Line Ilapak',   status: 'Running', health: 85, lastPM: '2025-04-20' },
  { id: 'MCH-008', name: 'Ilapak 8',                      location: 'Line Ilapak',   status: 'PM',      health: 57, lastPM: '2025-05-18' },
  { id: 'MCH-009', name: 'Ilapak 9',                      location: 'Line Ilapak',   status: 'Running', health: 73, lastPM: '2025-05-01' },
  { id: 'MCH-010', name: 'Ilapak 10',                     location: 'Line Ilapak',   status: 'Running', health: 68, lastPM: '2025-04-25' },
  { id: 'MCH-011', name: 'Ilapak 11',                     location: 'Line Ilapak',   status: 'Running', health: 80, lastPM: '2025-05-08' },
  { id: 'MCH-012', name: 'Ilapak 12',                     location: 'Line Ilapak',   status: 'Down',    health: 18, lastPM: '2025-02-15' },
  { id: 'MCH-013', name: 'SIG 5',                         location: 'Line SIG',      status: 'Running', health: 90, lastPM: '2025-05-14' },
  { id: 'MCH-014', name: 'SIG 6',                         location: 'Line SIG',      status: 'PM',      health: 62, lastPM: '2025-05-19' },
  { id: 'MCH-015', name: 'Unifill A',                     location: 'Line Unifill',  status: 'Running', health: 87, lastPM: '2025-05-11' },
  { id: 'MCH-016', name: 'Unifill B',                     location: 'Line Unifill',  status: 'Running', health: 83, lastPM: '2025-05-07' },
  { id: 'MCH-017', name: 'Chimei 1 (Sig 6)',              location: 'Area Chimei',   status: 'Running', health: 75, lastPM: '2025-04-30' },
  { id: 'MCH-018', name: 'Chimei 3A (Ilapak 1)',          location: 'Area Chimei',   status: 'Running', health: 71, lastPM: '2025-04-22' },
  { id: 'MCH-019', name: 'Chimei 4B (Ilapak 3, 4)',       location: 'Area Chimei',   status: 'Running', health: 78, lastPM: '2025-05-02' },
  { id: 'MCH-020', name: 'Chimei 5 (Ilapak 5)',           location: 'Area Chimei',   status: 'Down',    health: 14, lastPM: '2025-01-20' },
  { id: 'MCH-021', name: 'Chimei 5B (Unifill B)',         location: 'Area Chimei',   status: 'Running', health: 84, lastPM: '2025-05-09' },
  { id: 'MCH-022', name: 'Chimei 8A (Ilapak 8)',          location: 'Area Chimei',   status: 'Running', health: 69, lastPM: '2025-04-18' },
  { id: 'MCH-023', name: 'Chimei 9A (Ilapak 11)',         location: 'Area Chimei',   status: 'PM',      health: 55, lastPM: '2025-05-20' },
  { id: 'MCH-024', name: 'Chimei 10 (Ilapak 2, 12)',      location: 'Area Chimei',   status: 'Running', health: 77, lastPM: '2025-05-04' },
  { id: 'MCH-025', name: 'Chimei 11 (Ilapak 9, 10)',      location: 'Area Chimei',   status: 'Running', health: 81, lastPM: '2025-05-06' },
  { id: 'MCH-026', name: 'Chimei 12 (Ilapak 6, 7)',       location: 'Area Chimei',   status: 'Running', health: 86, lastPM: '2025-05-13' },
  { id: 'MCH-027', name: 'Jinsung 1',                     location: 'Line Jinsung',  status: 'Running', health: 93, lastPM: '2025-05-16' },
  { id: 'MCH-028', name: 'Jinsung 2',                     location: 'Line Jinsung',  status: 'Running', health: 89, lastPM: '2025-05-15' },
  { id: 'MCH-029', name: 'Jinsung 3',                     location: 'Line Jinsung',  status: 'Running', health: 74, lastPM: '2025-04-27' },
  { id: 'MCH-030', name: 'Jinsung 4',                     location: 'Line Jinsung',  status: 'Down',    health: 11, lastPM: '2025-01-10' },
  { id: 'MCH-031', name: 'Jinsung 5',                     location: 'Line Jinsung',  status: 'Running', health: 82, lastPM: '2025-05-03' },
  { id: 'MCH-032', name: 'Jihcheng',                      location: 'Area Mixing',   status: 'Running', health: 88, lastPM: '2025-05-10' },
  { id: 'MCH-033', name: 'Cosmec',                        location: 'Area Mixing',   status: 'PM',      health: 60, lastPM: '2025-05-21' },
  { id: 'MCH-034', name: 'FBD Glatt',                     location: 'Area FBD',      status: 'Running', health: 95, lastPM: '2025-05-17' },
  { id: 'MCH-035', name: 'FBD 2',                         location: 'Area FBD',      status: 'Running', health: 87, lastPM: '2025-05-12' },
  { id: 'MCH-036', name: 'FBD 3',                         location: 'Area FBD',      status: 'Running', health: 79, lastPM: '2025-05-05' },
  { id: 'MCH-037', name: 'FBD 4',                         location: 'Area FBD',      status: 'Down',    health: 25, lastPM: '2025-03-01' },
  { id: 'MCH-038', name: 'FBD 6',                         location: 'Area FBD',      status: 'Running', health: 83, lastPM: '2025-05-08' },
  { id: 'MCH-039', name: 'Temach',                        location: 'Area Mixing',   status: 'Running', health: 70, lastPM: '2025-04-15' },
  { id: 'MCH-040', name: 'Super Mixer',                   location: 'Area Mixing',   status: 'Running', health: 77, lastPM: '2025-05-02' },
  { id: 'MCH-041', name: 'Super Mixer 1',                 location: 'Area Mixing',   status: 'Running', health: 81, lastPM: '2025-05-06' },
  { id: 'MCH-042', name: 'Silverson',                     location: 'Area Mixing',   status: 'PM',      health: 58, lastPM: '2025-05-22' },
  { id: 'MCH-043', name: 'Tetra 1',                       location: 'Area Tetra',    status: 'Running', health: 92, lastPM: '2025-05-14' },
  { id: 'MCH-044', name: 'Tetra 2',                       location: 'Area Tetra',    status: 'Running', health: 88, lastPM: '2025-05-11' },
  { id: 'MCH-045', name: 'Tetra 3',                       location: 'Area Tetra',    status: 'Running', health: 85, lastPM: '2025-05-09' },
  { id: 'MCH-046', name: 'Storage Tank 1',                location: 'Area Storage',  status: 'Running', health: 96, lastPM: '2025-05-17' },
  { id: 'MCH-047', name: 'Storage Tank 2',                location: 'Area Storage',  status: 'Running', health: 94, lastPM: '2025-05-16' },
  { id: 'MCH-048', name: 'Storage Tank 3',                location: 'Area Storage',  status: 'Running', health: 91, lastPM: '2025-05-14' },
  { id: 'MCH-049', name: 'Storage Tank 4',                location: 'Area Storage',  status: 'Running', health: 89, lastPM: '2025-05-13' },
  { id: 'MCH-050', name: 'Storage Tank 5',                location: 'Area Storage',  status: 'Running', health: 87, lastPM: '2025-05-12' },
  { id: 'MCH-051', name: 'Storage Tank 6',                location: 'Area Storage',  status: 'Running', health: 85, lastPM: '2025-05-10' },
  { id: 'MCH-052', name: 'Storage Tank 7',                location: 'Area Storage',  status: 'Running', health: 83, lastPM: '2025-05-09' },
  { id: 'MCH-053', name: 'Storage Tank 8',                location: 'Area Storage',  status: 'Running', health: 80, lastPM: '2025-05-08' },
  { id: 'MCH-054', name: 'Storage Tank 9',                location: 'Area Storage',  status: 'Running', health: 78, lastPM: '2025-05-07' },
  { id: 'MCH-055', name: 'Storage Tank 10',               location: 'Area Storage',  status: 'PM',      health: 64, lastPM: '2025-05-20' },
  { id: 'MCH-056', name: 'Storage Tank 11',               location: 'Area Storage',  status: 'Running', health: 76, lastPM: '2025-05-06' },
  { id: 'MCH-057', name: 'Storage Tank 12',               location: 'Area Storage',  status: 'Running', health: 74, lastPM: '2025-05-05' },
];

const SPAREPARTDATA = [
  { name: 'Bearing 6204 (MCH-001)',    machine: 'MCH-001', life: 88, status: 'good',     nextReplace: '2025-09-01' },
  { name: 'V-Belt A42 (MCH-002)',      machine: 'MCH-002', life: 45, status: 'warning',  nextReplace: '2025-06-15' },
  { name: 'Hydraulic Seal (MCH-003)',  machine: 'MCH-003', life: 12, status: 'critical', nextReplace: 'OVERDUE' },
  { name: 'Motor Brush (MCH-005)',     machine: 'MCH-005', life: 73, status: 'good',     nextReplace: '2025-08-10' },
  { name: 'Filter Element (AC-1)',     machine: 'MCH-007', life: 38, status: 'warning',  nextReplace: '2025-06-05' },
  { name: 'Coolant Pump (MCH-001)',    machine: 'MCH-001', life: 91, status: 'good',     nextReplace: '2025-10-20' },
  { name: 'Coupling (MCH-004)',        machine: 'MCH-004', life: 56, status: 'good',     nextReplace: '2025-07-30' },
  { name: 'Drive Chain (MCH-008)',     machine: 'MCH-008', life: 22, status: 'critical', nextReplace: 'OVERDUE' },
];

const HISTORY_DATA = [
  { date: '2025-05-22 09:14', machine: 'MCH-003', type: 'breakdown', technician: 'Andi Pratama',    desc: 'Hydraulic seal leakage causing pressure loss. Replaced main seal and performed pressure test.', downtime: '6h', severity: 'High' },
  { date: '2025-05-20 14:30', machine: 'MCH-001', type: 'pm',        technician: 'Budi Santoso',    desc: 'Monthly PM completed. Lubrication, belt tension check, electrical inspection all passed.', downtime: '1.5h', checklist: '7/7' },
  { date: '2025-05-18 10:00', machine: 'MCH-004', type: 'pm',        technician: 'Citra Dewi',      desc: 'Quarterly PM. Replaced coupling insert, adjusted spindle clearance.', downtime: '3h', checklist: '6/7' },
  { date: '2025-05-15 16:45', machine: 'MCH-009', type: 'breakdown', technician: 'Doni Kurniawan',  desc: 'Motor overheated due to dust blockage in cooling fins. Cleaned and replaced thermal fuse.', downtime: '4h', severity: 'Medium' },
  { date: '2025-05-12 08:20', machine: 'MCH-006', type: 'breakdown', technician: 'Eko Wibowo',      desc: 'Injection mold clamping unit failure. Replaced damaged toggle link assembly.', downtime: '12h', severity: 'Critical' },
  { date: '2025-05-10 13:00', machine: 'MCH-002', type: 'sparepart', technician: 'Fitri Handayani', desc: 'Preventive replacement of V-belt A42 — reached 80% life cycle.', downtime: '0.5h', part: 'V-Belt A42' },
  { date: '2025-05-08 11:30', machine: 'MCH-005', type: 'pm',        technician: 'Andi Pratama',    desc: 'Weekly PM. Robot TCP calibration, joint lubrication, safety relay test.', downtime: '2h', checklist: '7/7' },
  { date: '2025-04-30 09:00', machine: 'MCH-007', type: 'pm',        technician: 'Budi Santoso',    desc: 'Monthly filter replacement. Air dryer coalescer and pre-filter changed.', downtime: '1h', checklist: '5/7' },
];

const PM_SCHEDULES = [
  { machine: 'MCH-001', type: 'Monthly PM',        date: '2025-06-10', technician: 'Budi Santoso',    status: 'Pending' },
  { machine: 'MCH-002', type: 'Weekly PM',          date: '2025-05-27', technician: 'Fitri Handayani', status: 'Overdue' },
  { machine: 'MCH-004', type: 'Quarterly Overhaul', date: '2025-07-01', technician: 'Citra Dewi',      status: 'Pending' },
  { machine: 'MCH-005', type: 'Weekly PM',          date: '2025-05-29', technician: 'Andi Pratama',    status: 'Pending' },
  { machine: 'MCH-007', type: 'Monthly PM',         date: '2025-06-05', technician: 'Budi Santoso',    status: 'Pending' },
  { machine: 'MCH-008', type: 'Monthly PM',         date: '2025-05-24', technician: 'Doni Kurniawan',  status: 'Done' },
  { machine: 'MCH-010', type: 'Weekly PM',          date: '2025-05-26', technician: 'Eko Wibowo',      status: 'Overdue' },
];

const ALERTS_DATA = [
  { machine: 'MCH-003', title: 'Hydraulic pressure critical',  desc: 'Pressure dropped to 18% — immediate inspection required', time: '09:14', color: 'var(--danger)' },
  { machine: 'MCH-009', title: 'Motor temperature high',       desc: 'Temperature 87°C — threshold exceeded for 2h',            time: '07:30', color: 'var(--orange)' },
  { machine: 'MCH-006', title: 'Long downtime alert',          desc: 'Machine down >48h — escalate to engineering',             time: 'Yesterday', color: 'var(--danger)' },
];

/* ══════════════════════════════════════════════════════════
   3. THEME MANAGEMENT
   ══════════════════════════════════════════════════════════ */

function getTheme() {
  return localStorage.getItem('prima-theme') || 'light';
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('prima-theme', theme);
  document.querySelectorAll('#theme-icon-sun, #theme-icon-moon').forEach(el => {
    el.classList.toggle('hidden',
      el.id === (theme === 'dark' ? 'theme-icon-moon' : 'theme-icon-sun')
    );
  });
}

function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  // Smooth transition: add class, set theme, remove class after transition
  document.body.classList.add('theme-transitioning');
  setTheme(next);
  setTimeout(() => {
    document.body.classList.remove('theme-transitioning');
  }, 380);
  // Redraw charts to match new theme
  requestAnimationFrame(() => { drawBreakdownChart(); });
}

document.getElementById('login-theme-toggle').addEventListener('click', toggleTheme);
document.getElementById('sup-theme-toggle').addEventListener('click', toggleTheme);
document.getElementById('tech-theme-toggle').addEventListener('click', toggleTheme);
document.getElementById('req-theme-toggle').addEventListener('click', toggleTheme);

setTheme(getTheme());

/* ══════════════════════════════════════════════════════════
   4. AUTH / LOGIN  — PIN-based, role auto-detected
   ══════════════════════════════════════════════════════════ */

/* User database: username → { pin, role, displayName, initials } */
const USERS = {
  supervisor: { pin: '1234', role: 'supervisor', displayName: 'Supervisor', initials: 'SV' },
  technician: { pin: '5678', role: 'technician', displayName: 'Technician', initials: 'TC' },
  safril:     { pin: '9999', role: 'supervisor', displayName: 'Safril',     initials: 'SF' },
  andi:       { pin: '1111', role: 'technician', displayName: 'Andi Pratama', initials: 'AP' },
  requestor:  { pin: '0000', role: 'requestor',  displayName: 'Requestor',  initials: 'RQ' },
};

/* PIN visibility toggle */
document.getElementById('toggle-pin').addEventListener('click', () => {
  const input = document.getElementById('login-pin');
  const isText = input.type === 'text';
  input.type = isText ? 'password' : 'text';
  // Swap eye icon
  const svg = document.getElementById('eye-icon');
  svg.innerHTML = isText
    ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
    : '<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
});

/* Allow only numbers in PIN field */
document.getElementById('login-pin').addEventListener('input', function() {
  this.value = this.value.replace(/\D/g, '');
});

/* Login */
document.getElementById('login-btn').addEventListener('click', handleLogin);
document.getElementById('login-pin').addEventListener('keydown', e => {
  if (e.key === 'Enter') handleLogin();
});
document.getElementById('login-username').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('login-pin').focus();
});

function handleLogin() {
  const username = document.getElementById('login-username').value.trim().toLowerCase();
  const pin      = document.getElementById('login-pin').value;
  const errorEl  = document.getElementById('login-error');
  const btnText  = document.querySelector('#login-btn .btn-text');
  const btnLoader = document.querySelector('#login-btn .btn-loader');

  btnText.classList.add('hidden');
  btnLoader.classList.remove('hidden');
  errorEl.classList.add('hidden');

  setTimeout(() => {
    const user = USERS[username];
    if (user && user.pin === pin) {
      // Role determined automatically from the user record
      if (user.role === 'supervisor') {
        // Update supervisor display name
        const nameEls = document.querySelectorAll('#sup-name-sidebar, #sup-name-welcome');
        nameEls.forEach(el => { if (el) el.textContent = user.displayName; });
        const avatarEl = document.getElementById('sup-avatar');
        if (avatarEl) avatarEl.textContent = user.initials;
        const roleEl = document.getElementById('sup-role-sidebar');
        if (roleEl) roleEl.textContent = 'Supervisor';
        showPage('page-supervisor');
      } else if (user.role === 'technician') {
        // Update technician display name
        const techNameEl = document.getElementById('tech-name-display');
        if (techNameEl) techNameEl.textContent = user.displayName;
        const techHeaderNameEl = document.getElementById('tech-header-name');
        if (techHeaderNameEl) techHeaderNameEl.textContent = user.displayName;
        const techAvatarEl = document.getElementById('tech-avatar');
        if (techAvatarEl) techAvatarEl.textContent = user.initials;
        showPage('page-technician');
      } else {
        // Requestor
        const reqNameEl = document.getElementById('req-name-display');
        if (reqNameEl) reqNameEl.textContent = user.displayName;
        const reqHeaderNameEl = document.getElementById('req-header-name');
        if (reqHeaderNameEl) reqHeaderNameEl.textContent = user.displayName;
        const reqAvatarEl = document.getElementById('req-avatar');
        if (reqAvatarEl) reqAvatarEl.textContent = user.initials;
        showPage('page-requestor');
      }
      showToast('Selamat datang kembali, ' + user.displayName + '! 👋', 'success');
    } else {
      errorEl.classList.remove('hidden');
      document.getElementById('login-pin').value = '';
      document.getElementById('login-pin').focus();
    }
    btnText.classList.remove('hidden');
    btnLoader.classList.add('hidden');
  }, 300);
}

/* Logout */
document.getElementById('sup-logout').addEventListener('click', () => {
  showPage('page-login');
  document.getElementById('login-username').value = '';
  document.getElementById('login-pin').value = '';
  showToast('Berhasil keluar dari sistem', 'info');
});
document.getElementById('tech-logout').addEventListener('click', () => {
  showPage('page-login');
  document.getElementById('login-username').value = '';
  document.getElementById('login-pin').value = '';
  showToast('Berhasil keluar dari sistem', 'info');
});
document.getElementById('req-logout').addEventListener('click', () => {
  showPage('page-login');
  document.getElementById('login-username').value = '';
  document.getElementById('login-pin').value = '';
  showToast('Berhasil keluar dari sistem', 'info');
});

/* ══════════════════════════════════════════════════════════
   5. PAGE ROUTING
   ══════════════════════════════════════════════════════════ */

function showPage(pageId) {
  const target = document.getElementById(pageId);
  if (!target) return;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  target.classList.add('active');
  // Scroll internal content containers, not window
  const mainContent = target.querySelector('.main-content');
  const techContent = target.querySelector('.tech-content');
  if (mainContent) mainContent.scrollTop = 0;
  if (techContent) techContent.scrollTop = 0;
  if (pageId === 'page-supervisor') initSupervisor();
  if (pageId === 'page-technician') initTechnician();
  if (pageId === 'page-requestor') initRequestor();
}

/* ══════════════════════════════════════════════════════════
   6. SUPERVISOR INIT
   ══════════════════════════════════════════════════════════ */

let supervisorInitialized = false;

function initSupervisor() {
  if (supervisorInitialized) return;
  supervisorInitialized = true;

  initTopbarDate();
  initSidebarNav();
  initDashboard();
  initMachineHistory();
  initPMSchedule();
  initSparepartMgmt();

  // Pastikan dashboard langsung aktif saat pertama masuk
  // Use a small delay so the layout is rendered before drawing the chart
  requestAnimationFrame(() => {
    activateSupervisorView('dashboard');
    // Delay chart draw slightly to ensure container has proper dimensions
    setTimeout(() => {
      drawBreakdownChart();
      // Load data dari Google Spreadsheet untuk dashboard supervisor
      loadBreakdownDataForSupervisor();
    }, 80);
  });
}

/* ── Shared clock: one rAF loop drives supervisor, technician & requestor clocks ── */
let _clockSup = null, _clockTech = null, _clockReq = null;
let _lastSecond = -1;

function _clockTick() {
  const now = new Date();
  const sec = now.getSeconds();
  if (sec !== _lastSecond) {
    _lastSecond = sec;
    const dateStr = now.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const html = `<span class="dt-date">${dateStr}</span><span class="dt-time">${timeStr}</span>`;
    if (_clockSup)  _clockSup.innerHTML  = html;
    if (_clockTech) _clockTech.innerHTML = html;
    if (_clockReq)  _clockReq.innerHTML  = html;
  }
  requestAnimationFrame(_clockTick);
}

function initTopbarDate() {
  _clockSup = document.getElementById('topbar-date');
  if (!_clockSup) return;
  // Kick off the shared loop only once
  if (!_clockTech) requestAnimationFrame(_clockTick);
}

function initTechDateTime() {
  _clockTech = document.getElementById('tech-header-date');
  if (!_clockTech) return;
  if (!_clockSup) requestAnimationFrame(_clockTick);
}

function initSidebarNav() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebar-overlay');
  const hamburger = document.getElementById('hamburger');
  const closeBtn  = document.getElementById('sidebar-close');

  hamburger.addEventListener('click', () => {
    sidebar.classList.add('open');
    overlay.classList.remove('closing');
    overlay.classList.add('open');
  });

  function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.add('closing');
    setTimeout(() => {
      overlay.classList.remove('open', 'closing');
    }, 380);
  }

  closeBtn.addEventListener('click', closeSidebar);
  overlay.addEventListener('click', closeSidebar);

  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      activateSupervisorView(item.dataset.view);
      closeSidebar();
    });
  });
}

function activateSupervisorView(view) {
  document.querySelectorAll('.nav-item').forEach(i => {
    i.classList.toggle('active', i.dataset.view === view);
  });

  const currentView = document.querySelector('.view.active');
  const targetView  = document.getElementById('view-' + view);

  if (!targetView || currentView === targetView) return;

  // Fade out current, then fade in target
  if (currentView) {
    currentView.classList.remove('active');
  }
  // Kecil delay agar transisi fade-out mulai dulu
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      targetView.classList.add('active');
      // Redraw chart after dashboard view is shown (fixes blank chart on first load)
      if (view === 'dashboard') {
        requestAnimationFrame(() => {
          drawBreakdownChart();
        });
      }
    });
  });

  const titles = {
    'dashboard':        'Dasbor',
    'machine-history':  'Riwayat Mesin',
    'pm-schedule':      'Jadwal PM',
    'sparepart-mgmt':   'Sparepart Management',
  };
  document.getElementById('view-title').textContent = titles[view] || view;

  // Refresh data riwayat setiap kali tab Riwayat Mesin dibuka
  if (view === 'machine-history') {
    loadBreakdownDataForSupervisor();
  }
}

/* ══════════════════════════════════════════════════════════
   7. DASHBOARD
   ══════════════════════════════════════════════════════════ */

function initDashboard() {
  initDashboardMachineFilter();
  initBreakdownFilters();
  drawBreakdownChart();
}

function initDashboardMachineFilter() {
  const machineOptions = [
    { value: '', label: 'Semua Mesin' },
    ...MACHINES.map(m => ({ value: m.id, label: m.name }))
  ];
  initSearchableSelect('dash-machine-wrap', machineOptions, 'Semua Mesin', '');

  document.getElementById('dash-machine-select').addEventListener('change', function() {
    updateDashboardByMachine(this.value);
  });

  updateDashboardByMachine('');
}

function updateDashboardByMachine(machineId) {
  // Filter sparepart data by machine
  const filteredSpareParts = machineId
    ? SPAREPARTDATA.filter(s => s.machine === machineId)
    : SPAREPARTDATA;

  // Sparepart Aktif: all spareParts in scope
  const sparepartAktif = filteredSpareParts.length;

  // Sparepart Overtime: status 'critical'
  const sparepartOvertime = filteredSpareParts.filter(s => s.status === 'critical').length;

  // Sparepart Akan Overtime: status 'warning'
  const sparepartAkanOvertime = filteredSpareParts.filter(s => s.status === 'warning').length;

  // Update KPI cards with animation
  animateCount(document.querySelectorAll('.kpi-value[data-count]')[0], sparepartAktif);
  animateCount(document.querySelectorAll('.kpi-value[data-count]')[1], sparepartOvertime);
  animateCount(document.querySelectorAll('.kpi-value[data-count]')[2], sparepartAkanOvertime);

  // Update badge in lifetime card
  const badge = document.getElementById('sp-lifetime-machine-badge');
  if (badge) {
    if (machineId) {
      const m = MACHINES.find(m => m.id === machineId);
      badge.textContent = m ? m.name : machineId;
    } else {
      badge.textContent = 'Semua Mesin';
    }
  }

  // Render lifetime sparepart grid
  renderSparepartLifetime(filteredSpareParts);
}

function renderSparepartLifetime(data) {
  const grid = document.getElementById('sparepart-lifetime-grid');
  if (!grid) return;

  if (!data.length) {
    grid.innerHTML = '<div class="sp-lt-empty">Tidak ada data sparepart untuk mesin ini.</div>';
    return;
  }

  const machineName = id => MACHINES.find(m => m.id === id)?.name || id;
  const statusLabel = { good: 'Baik', warning: 'Perlu Perhatian', critical: 'Kritis' };

  // Sort: critical first, then warning, then good
  const sorted = [...data].sort((a, b) => {
    const order = { critical: 0, warning: 1, good: 2 };
    return (order[a.status] ?? 3) - (order[b.status] ?? 3);
  });

  grid.innerHTML = sorted.map(s => {
    const isOverdue = s.nextReplace === 'OVERDUE';
    return `
    <div class="sp-lt-item status-${s.status}">
      <div class="sp-lt-header">
        <div>
          <div class="sp-lt-name">${s.name.replace(/\s*\(MCH-\d+\)/, '').replace(/\s*\(AC-\d+\)/, '')}</div>
          <div style="margin-top:3px">
            <span class="sp-lt-machine-tag">${machineName(s.machine)}</span>
          </div>
        </div>
        <span class="sp-lt-pct ${s.status}">${s.life}%</span>
      </div>
      <div class="sp-lt-bar-wrap">
        <div class="sp-lt-bar-fill ${s.status}" style="width:${s.life}%"></div>
      </div>
      <div class="sp-lt-footer">
        <div class="sp-lt-next ${isOverdue ? 'overdue' : ''}">
          Penggantian: <span>${isOverdue ? '⚠ OVERDUE' : s.nextReplace}</span>
        </div>
        <span class="sp-lt-status-chip ${s.status}">${statusLabel[s.status] || s.status}</span>
      </div>
    </div>`;
  }).join('');
}

function animateCount(el, target) {
  if (!el) return;
  el.dataset.count = target;
  const duration = 500;
  let start = null;
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function step(ts) {
    if (!start) start = ts;
    const progress = Math.min((ts - start) / duration, 1);
    el.textContent = Math.round(easeOut(progress) * target);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderHealthTable(data) {
  const tbody = document.getElementById('health-tbody');
  tbody.innerHTML = data.map(m => {
    const healthClass  = m.health >= 70 ? 'good' : m.health >= 40 ? 'fair' : 'critical';
    const statusClass  = { Running: 'sb-running', Down: 'sb-down', PM: 'sb-pm' }[m.status];
    const statusLabel  = { Running: 'Berjalan', Down: 'Mati', PM: 'Perawatan' }[m.status] || m.status;
    return `<tr>
      <td>${m.name}</td>
      <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
      <td style="color:var(--text-2);font-family:var(--font-mono);font-size:.8rem">${m.lastPM}</td>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="health-bar"><div class="health-fill ${healthClass}" style="width:${m.health}%"></div></div>
          <span style="font-size:.78rem;color:var(--text-2);font-family:var(--font-mono)">${m.health}%</span>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function initHealthSearch() {
  document.getElementById('health-search').addEventListener('input', function() {
    const q = this.value.toLowerCase();
    renderHealthTable(MACHINES.filter(m =>
      m.name.toLowerCase().includes(q)
    ));
  });
}

function renderAlerts() {
  document.getElementById('alerts-list').innerHTML = ALERTS_DATA.map(a => `
    <div class="alert-item">
      <div class="alert-item-header">
        <span class="alert-item-title">
          <span class="alert-dot" style="background:${a.color}"></span>
          ${a.title}
        </span>
        <span class="alert-time">${a.time}</span>
      </div>
      <div class="alert-desc">${a.desc}</div>
    </div>
  `).join('');
}

function renderSparepartGrid() {
  document.getElementById('sparepart-grid').innerHTML = SPAREPARTDATA.map(s => `
    <div class="sp-item">
      <div class="sp-top">
        <span class="sp-name">${s.name}</span>
        <span class="sp-pct" style="color:${s.status==='critical'?'var(--danger)':s.status==='warning'?'var(--warning)':'var(--success)'}">${s.life}%</span>
      </div>
      <div class="sp-bar"><div class="sp-fill ${s.status}" style="width:${s.life}%"></div></div>
      <div class="sp-meta">Berikutnya: ${s.nextReplace}</div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════════════════════
   8. CHARTS (Pure Canvas)
   ══════════════════════════════════════════════════════════ */

function getCSSColor(varName) {
  return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
}

/* ── Mock data generator: yearly (12 months) or monthly (weeks in month) ── */
const BREAKDOWN_YEARLY = {
  2023: { bd: [5,6,4,7,3,5,8,4,6,4,5,3], pm: [7,8,8,7,9,8,7,9,8,9,9,8] },
  2024: { bd: [4,5,6,7,4,7,8,5,6,5,7,4], pm: [8,8,9,8,9,8,9,9,9,9,9,8] },
  2025: { bd: [4,7,5,8,3,6,9,4,7,5,6,3], pm: [8,8,9,8,10,9,8,10,9,9,10,9] },
  2026: { bd: [3,5,4,6,2,4,0,0,0,0,0,0], pm: [9,9,9,9,10,9,0,0,0,0,0,0] },
};

/* Per-month mock: 4 weeks */
const MONTH_NAMES_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const MONTH_SHORT    = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];

function getMonthlyData(year, month) {
  const base = BREAKDOWN_YEARLY[year] || BREAKDOWN_YEARLY[2025];
  const seed = (base.bd[month] + month + year) % 7;
  const bd = [
    Math.max(0, base.bd[month] - 2 + (seed % 3)),
    Math.max(0, Math.floor(base.bd[month] / 2) + (seed % 2)),
    Math.max(0, base.bd[month] - 1 + ((seed + 1) % 3)),
    Math.max(0, base.bd[month] - 3 + (seed % 2)),
  ];
  const pm = [
    Math.max(1, Math.floor(base.pm[month] / 4)),
    Math.max(1, Math.round(base.pm[month] / 4)),
    Math.max(1, Math.floor(base.pm[month] / 4)),
    Math.max(1, base.pm[month] - Math.floor(base.pm[month] * 3 / 4)),
  ];
  return { bd, pm };
}

/* State for current filter */
let _bdFilterMonth = '';   // '' = all months
let _bdFilterYear  = 2025;

function initBreakdownFilters() {
  const selMonth  = document.getElementById('bd-filter-month');
  const inputYear = document.getElementById('bd-filter-year');
  const yearStatus = document.getElementById('bd-year-status');
  if (!selMonth || !inputYear) return;

  // Seed with current year
  const currentYear = new Date().getFullYear();
  _bdFilterYear = currentYear;
  inputYear.value = String(currentYear);

  // Only allow digits while typing
  inputYear.addEventListener('keypress', e => {
    if (!/[0-9]/.test(e.key)) e.preventDefault();
  });

  // Live feedback + apply on valid 4-digit year
  inputYear.addEventListener('input', () => {
    const raw = inputYear.value.replace(/\D/g, '');
    inputYear.value = raw; // strip any stray non-digits

    inputYear.classList.remove('bd-year-valid', 'bd-year-invalid');
    if (yearStatus) yearStatus.className = 'bd-year-input-status';

    if (raw.length !== 4) return; // wait for full year

    const yr = parseInt(raw);
    if (yr >= 2000 && yr <= 2100) {
      inputYear.classList.add('bd-year-valid');
      if (yearStatus) yearStatus.classList.add('ok');
      _bdFilterYear = yr;
      drawBreakdownChart();
    } else {
      inputYear.classList.add('bd-year-invalid');
      if (yearStatus) yearStatus.classList.add('err');
    }
  });

  // Also apply on Enter / blur if value looks reasonable
  function tryApply() {
    const yr = parseInt(inputYear.value);
    if (!isNaN(yr) && yr >= 2000 && yr <= 2100 && yr !== _bdFilterYear) {
      _bdFilterYear = yr;
      inputYear.classList.remove('bd-year-invalid');
      inputYear.classList.add('bd-year-valid');
      if (yearStatus) { yearStatus.className = 'bd-year-input-status ok'; }
      drawBreakdownChart();
    }
  }
  inputYear.addEventListener('blur',  tryApply);
  inputYear.addEventListener('keydown', e => { if (e.key === 'Enter') { inputYear.blur(); } });

  selMonth.addEventListener('change', () => {
    _bdFilterMonth = selMonth.value;
    drawBreakdownChart();
  });
}

function drawBreakdownChart() {
  const canvas = document.getElementById('chart-breakdown');
  if (!canvas) return;
  const ctx    = canvas.getContext('2d');
  const dpr    = window.devicePixelRatio || 1;
  const parent = canvas.parentElement;
  const W      = parent.clientWidth - 44;
  const H      = 200;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(dpr, dpr);

  const isDark  = getTheme() === 'dark';
  const textClr = isDark ? 'rgba(139,148,158,.9)'  : 'rgba(100,116,139,.9)';
  const gridClr = isDark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)';

  /* ── Decide what data to render ── */
  let labels, bdData, pmData;
  const isMonthView = _bdFilterMonth !== '';

  if (isMonthView) {
    const monthIdx = parseInt(_bdFilterMonth);
    const { bd, pm } = getMonthlyData(_bdFilterYear, monthIdx);
    labels = ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4'];
    bdData = bd;
    pmData = pm;
  } else {
    const yearData = BREAKDOWN_YEARLY[_bdFilterYear] || BREAKDOWN_YEARLY[2025];
    labels = MONTH_SHORT;
    bdData = yearData.bd;
    pmData = yearData.pm;
  }

  const maxVal  = Math.max(...bdData, ...pmData, 1);
  const maxAxis = Math.ceil(maxVal / 2) * 2;

  const padL = 36, padR = 20, padT = 20, padB = 32;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const n      = labels.length;

  ctx.clearRect(0, 0, W, H);

  /* ── Grid lines ── */
  const gridLines = 4;
  for (let i = 0; i <= gridLines; i++) {
    const y = padT + (chartH / gridLines) * i;
    ctx.beginPath();
    ctx.strokeStyle = gridClr;
    ctx.lineWidth = 1;
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
    ctx.fillStyle = textClr;
    ctx.font = '10px DM Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxAxis - (maxAxis / gridLines) * i), padL - 5, y + 3);
  }

  /* ── X-axis labels ── */
  for (let i = 0; i < n; i++) {
    const x = padL + (i / (n - 1)) * chartW;
    ctx.fillStyle = textClr;
    ctx.font = isMonthView ? '9px DM Sans, sans-serif' : '10px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], x, H - padB + 14);

    /* Subtle vertical tick */
    ctx.beginPath();
    ctx.strokeStyle = gridClr;
    ctx.lineWidth = 1;
    ctx.moveTo(x, padT + chartH);
    ctx.lineTo(x, padT + chartH + 4);
    ctx.stroke();
  }

  /* ── Helper: point coords ── */
  function ptX(i) { return padL + (i / (n - 1)) * chartW; }
  function ptY(v) { return padT + chartH - (v / maxAxis) * chartH; }

  /* ── Draw one line series ── */
  function drawLine(data, strokeColor, fillColor) {
    /* Area fill */
    ctx.beginPath();
    ctx.moveTo(ptX(0), padT + chartH);
    ctx.lineTo(ptX(0), ptY(data[0]));
    for (let i = 1; i < n; i++) {
      const x0 = ptX(i - 1), y0 = ptY(data[i - 1]);
      const x1 = ptX(i),     y1 = ptY(data[i]);
      const cpX = (x0 + x1) / 2;
      ctx.bezierCurveTo(cpX, y0, cpX, y1, x1, y1);
    }
    ctx.lineTo(ptX(n - 1), padT + chartH);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    /* Line stroke */
    ctx.beginPath();
    ctx.moveTo(ptX(0), ptY(data[0]));
    for (let i = 1; i < n; i++) {
      const x0 = ptX(i - 1), y0 = ptY(data[i - 1]);
      const x1 = ptX(i),     y1 = ptY(data[i]);
      const cpX = (x0 + x1) / 2;
      ctx.bezierCurveTo(cpX, y0, cpX, y1, x1, y1);
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 1;
    ctx.stroke();

    /* Dot markers */
    for (let i = 0; i < n; i++) {
      const x = ptX(i), y = ptY(data[i]);
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#181B26' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  /* PM line (behind) */
  drawLine(
    pmData,
    '#6C63FF',
    isDark ? 'rgba(108,99,255,0.10)' : 'rgba(108,99,255,0.08)'
  );

  /* Breakdown line (front) */
  drawLine(
    bdData,
    '#FF6B6B',
    isDark ? 'rgba(255,107,107,0.12)' : 'rgba(255,107,107,0.09)'
  );

  /* Title annotation in month view */
  if (isMonthView) {
    const monthIdx = parseInt(_bdFilterMonth);
    ctx.globalAlpha = 1;
    ctx.fillStyle = isDark ? 'rgba(232,234,255,0.40)' : 'rgba(26,29,46,0.30)';
    ctx.font = '10px DM Sans, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${MONTH_NAMES_ID[monthIdx]} ${_bdFilterYear}`, padL, padT - 6);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawStatusDonut() {
  const canvas = document.getElementById('chart-status');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const W = 160, H = 160;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(dpr, dpr);

  const cx = W / 2, cy = H / 2, r = 64, inner = 42;
  const segments = [
    { val: 17, color: '#6BCB77' },
    { val: 4,  color: '#FFD93D' },
    { val: 3,  color: '#FF6B6B' },
  ];
  const total = segments.reduce((s, x) => s + x.val, 0);
  let angle = -Math.PI / 2;

  segments.forEach(seg => {
    const sweep = (seg.val / total) * 2 * Math.PI;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + sweep); ctx.closePath();
    ctx.fillStyle = seg.color; ctx.globalAlpha = 0.9; ctx.fill();
    angle += sweep;
  });

  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(cx, cy, inner, 0, 2 * Math.PI);
  ctx.fillStyle = getTheme() === 'dark' ? '#181B26' : '#ffffff';
  ctx.fill();

  ctx.fillStyle = getTheme() === 'dark' ? '#E8EAFF' : '#1A1D2E';
  ctx.font = 'bold 22px Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(total, cx, cy - 6);
  ctx.font = '11px DM Sans, sans-serif';
  ctx.fillStyle = getTheme() === 'dark' ? '#8B8FA8' : '#5C5F7A';
  ctx.fillText('Mesin', cx, cy + 12);
}

window.addEventListener('resize', () => {
  requestAnimationFrame(() => { drawBreakdownChart(); });
});

/* ══════════════════════════════════════════════════════════
   9. MACHINE HISTORY VIEW
   ══════════════════════════════════════════════════════════ */

/* Menyimpan data history yang sudah di-load dari spreadsheet (bukan dummy) */
let _liveHistoryData = [];

function initMachineHistory() {
  initSearchableSelect('hist-machine-wrap',
    [{ value: '', label: 'Semua Mesin' }, ...MACHINES.map(m => ({ value: m.id, label: m.name }))],
    'Semua Mesin'
  );

  // Tampilkan loading state dulu
  const container = document.getElementById('history-timeline');
  container.innerHTML = '<p style="color:var(--text-2);padding:32px;text-align:center">Memuat data riwayat…</p>';

  document.getElementById('hist-filter-btn').addEventListener('click', () => {
    const mf   = document.getElementById('hist-machine-select').value;
    const from = document.getElementById('hist-date-from').value;
    const to   = document.getElementById('hist-date-to').value;
    const type = document.getElementById('hist-type-filter').value;

    let data = [..._liveHistoryData];
    if (mf)   data = data.filter(d => d.machine === mf);
    if (type) data = data.filter(d => d.type === type);
    if (from) data = data.filter(d => d._rawDate && d._rawDate >= new Date(from));
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      data = data.filter(d => d._rawDate && d._rawDate <= toEnd);
    }
    renderTimeline(data);
  });
}

function renderTimeline(data) {
  const container = document.getElementById('history-timeline');
  if (!data.length) {
    container.innerHTML = `
      <div style="color:var(--text-2);padding:40px 24px;text-align:center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:40px;height:40px;color:var(--text-3);margin-bottom:12px"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        <p style="margin:0;font-size:.88rem">Belum ada data riwayat dari spreadsheet.<br>
        ${!CONFIG.GAS_URL ? '<span style="font-size:.78rem;color:var(--text-3)">Konfigurasi GAS URL untuk menampilkan data nyata.</span>' : '<span style="font-size:.78rem;color:var(--text-3)">Data akan muncul setelah teknisi menginput laporan.</span>'}</p>
      </div>`;
    return;
  }
  const icons = {
    breakdown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    pm:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
    sparepart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>`,
  };
  const machineName = id => MACHINES.find(m => m.id === id)?.name || id;

  container.innerHTML = data.map(d => `
    <div class="tl-entry">
      <div class="tl-dot ${d.type}">${icons[d.type] || icons.breakdown}</div>
      <div class="tl-body">
        <div class="tl-header">
          <span class="tl-machine">${machineName(d.machine)}</span>
          <span class="tl-time">${d.date}</span>
        </div>
        <p class="tl-desc">${d.desc || '—'}</p>
        <div class="tl-meta">
          ${d.technician ? `<span class="tl-tag">👷 ${d.technician}</span>` : ''}
          ${d.downtime   ? `<span class="tl-tag">⏱ ${d.downtime}</span>` : ''}
          ${d.nomorWR    ? `<span class="tl-tag">📋 WR: ${d.nomorWR}</span>` : ''}
          ${d.severity   ? `<span class="tl-tag" style="color:var(--danger)">⚠ ${d.severity}</span>` : ''}
          ${d.checklist  ? `<span class="tl-tag">✅ Checklist: ${d.checklist}</span>` : ''}
          ${d.part       ? `<span class="tl-tag">🔩 ${d.part}</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════════════════════
   10. PM SCHEDULE VIEW
   ══════════════════════════════════════════════════════════ */

let pmSchedules = [...PM_SCHEDULES];
let calYear, calMonth;

function initPMSchedule() {
  renderPMTable();
  const now = new Date();
  calYear  = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();

  document.getElementById('cal-prev').addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById('cal-next').addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  document.getElementById('add-pm-btn').addEventListener('click', openPMModal);
  document.getElementById('pm-modal-close').addEventListener('click', closePMModal);
  document.getElementById('pm-modal-cancel').addEventListener('click', closePMModal);
  document.getElementById('pm-modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('pm-modal-overlay')) closePMModal();
  });
  document.getElementById('pm-modal-save').addEventListener('click', savePMSchedule);

  const MODAL_TYPES = ['Inspeksi Harian','PM Mingguan','PM Bulanan','Overhaul Triwulan'];
  initSearchableSelect('modal-machine-wrap', MACHINES.map(m => ({ value: m.id, label: m.name })), '-- Pilih Mesin --');
  initSearchableSelect('modal-type-wrap', MODAL_TYPES.map(t => ({ value: t, label: t })), 'Inspeksi Harian', MODAL_TYPES[0]);
}

function renderPMTable() {
  const machineName = id => MACHINES.find(m => m.id === id)?.name || id;
  document.getElementById('pm-tbody').innerHTML = pmSchedules.map((s, i) => `
    <tr>
      <td>${machineName(s.machine)}</td>
      <td>${s.type}</td>
      <td style="font-family:var(--font-mono);font-size:.82rem">${s.date}</td>
      <td>${s.technician}</td>
      <td><span class="badge ${s.status==='Done'?'badge-green':s.status==='Overdue'?'badge-red':'badge-yellow'}">${s.status==='Done'?'Selesai':s.status==='Overdue'?'Terlambat':'Menunggu'}</span></td>
      <td><button class="btn btn-sm btn-ghost" onclick="markPMDone(${i})">Tandai Selesai</button></td>
    </tr>
  `).join('');
}

window.markPMDone = function(i) {
  pmSchedules[i].status = 'Done';
  renderPMTable(); renderCalendar();
  showToast('PM ditandai selesai ✓', 'success');
};

function renderCalendar() {
  const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  document.getElementById('cal-month-label').textContent = `${monthNames[calMonth]} ${calYear}`;
  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';

  ['Min','Sen','Sel','Rab','Kam','Jum','Sab'].forEach(d => {
    grid.insertAdjacentHTML('beforeend', `<div class="cal-header-cell">${d}</div>`);
  });

  const firstDay  = new Date(calYear, calMonth, 1).getDay();
  const daysTotal = new Date(calYear, calMonth + 1, 0).getDate();
  const today     = new Date();

  const pmDates = pmSchedules.reduce((acc, s) => {
    const d = new Date(s.date);
    if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
      acc[d.getDate()] = s.status;
    }
    return acc;
  }, {});

  for (let i = 0; i < firstDay; i++) {
    grid.insertAdjacentHTML('beforeend', '<div class="cal-cell other-month"></div>');
  }
  for (let day = 1; day <= daysTotal; day++) {
    const isToday = day === today.getDate() && calMonth === today.getMonth() && calYear === today.getFullYear();
    const hasPM   = pmDates[day];
    const isOver  = hasPM === 'Overdue';
    grid.insertAdjacentHTML('beforeend',
      `<div class="cal-cell${isToday?' today':''}${hasPM&&!isToday?(isOver?' overdue':' has-event'):''}\">${day}</div>`
    );
  }
}

function openPMModal() {
  const overlay = document.getElementById('pm-modal-overlay');
  overlay.classList.remove('hidden', 'hiding');
  document.getElementById('modal-date').value = new Date().toISOString().split('T')[0];
}
function closePMModal() {
  const overlay = document.getElementById('pm-modal-overlay');
  overlay.classList.add('hiding');
  setTimeout(() => {
    overlay.classList.add('hidden');
    overlay.classList.remove('hiding');
  }, 280);
}
function savePMSchedule() {
  const machine = document.getElementById('modal-machine').value;
  const type    = document.getElementById('modal-type').value;
  const date    = document.getElementById('modal-date').value;
  const tech    = document.getElementById('modal-tech').value.trim();

  if (!machine || !date) { showToast('Mohon isi semua field yang diperlukan', 'error'); return; }

  pmSchedules.push({ machine, type, date, technician: tech || 'Belum Ditugaskan', status: 'Pending' });
  renderPMTable(); renderCalendar(); closePMModal();
  showToast('Jadwal PM berhasil ditambahkan', 'success');
  gasPost('PreventiveMaintenance', [new Date().toISOString(), machine, type, date, tech, 'Pending']);
}

/* ══════════════════════════════════════════════════════════
   11. SPAREPART MANAGEMENT (SUPERVISOR)
   ══════════════════════════════════════════════════════════ */

/* Local sparepart store — seeded from SPAREPARTDATA, extended via form */
let sparepartStore = SPAREPARTDATA.map((s, i) => ({
  id: 'SP-' + String(i + 1).padStart(3, '0'),
  name: s.name.replace(/\s*\(MCH-\d+\)/, '').replace(/\s*\(AC-\d+\)/, '').trim(),
  machine: s.machine,
  lifetimeDays: Math.round(s.life * 3.65),  // rough conversion: % → days (100% ≈ 365 days)
  lastReplace:  s.nextReplace === 'OVERDUE' ? '2025-01-01' : (() => {
    const d = new Date(s.nextReplace);
    d.setDate(d.getDate() - Math.round(s.life * 3.65));
    return d.toISOString().split('T')[0];
  })(),
  status: s.status,
  life: s.life,
  nextReplace: s.nextReplace,
}));

let _spFilterMachine = '';

function initSparepartMgmt() {
  const machineOptions = [
    { value: '', label: 'Semua Mesin' },
    ...MACHINES.map(m => ({ value: m.id, label: m.name }))
  ];

  // Machine select for the form
  initSearchableSelect('sp-machine-wrap', MACHINES.map(m => ({ value: m.id, label: m.name })), '-- Pilih Mesin --');

  // Machine filter for the list
  initSearchableSelect('sp-filter-machine-wrap', machineOptions, 'Semua Mesin', '');
  document.getElementById('sp-filter-machine-input').addEventListener('change', function() {
    _spFilterMachine = this.value;
    renderSparepartMgmtGrid();
  });

  // Set default date for last replace to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('sp-last-replace-input').value = today;

  // Add button
  document.getElementById('sp-add-btn').addEventListener('click', addSparepart);

  renderSparepartMgmtGrid();
}

function calcSparepartStatus(lastReplace, lifetimeDays) {
  const last = new Date(lastReplace);
  const now  = new Date();
  const daysPassed = Math.floor((now - last) / (1000 * 60 * 60 * 24));
  const life = Math.max(0, Math.round(((lifetimeDays - daysPassed) / lifetimeDays) * 100));
  const nextDate = new Date(last);
  nextDate.setDate(nextDate.getDate() + lifetimeDays);

  let status;
  if (daysPassed >= lifetimeDays) status = 'critical';
  else if (life <= 30) status = 'warning';
  else status = 'good';

  const isOverdue = daysPassed >= lifetimeDays;
  const nextReplace = isOverdue ? 'OVERDUE' : nextDate.toISOString().split('T')[0];

  return { life: Math.min(life, 100), status, nextReplace, isOverdue, daysPassed };
}

function addSparepart() {
  const name        = document.getElementById('sp-name-input').value.trim();
  const machine     = document.getElementById('sp-machine-input').value;
  const lifetime    = parseInt(document.getElementById('sp-lifetime-input').value);
  const lastReplace = document.getElementById('sp-last-replace-input').value;

  if (!name || !machine || !lifetime || !lastReplace) {
    showToast('Mohon lengkapi semua field yang diperlukan', 'error');
    return;
  }
  if (lifetime < 1) {
    showToast('Lifetime harus lebih dari 0 hari', 'error');
    return;
  }

  const { life, status, nextReplace } = calcSparepartStatus(lastReplace, lifetime);
  const newId = 'SP-' + String(sparepartStore.length + 1).padStart(3, '0');

  sparepartStore.unshift({
    id: newId,
    name,
    machine,
    lifetimeDays: lifetime,
    lastReplace,
    status,
    life,
    nextReplace,
  });

  // Reset form
  document.getElementById('sp-name-input').value = '';
  document.getElementById('sp-machine-input').value = '';
  const disp = document.getElementById('sp-machine-display');
  disp.textContent = '-- Pilih Mesin --';
  disp.classList.add('ss-placeholder');
  document.getElementById('sp-lifetime-input').value = '';
  document.getElementById('sp-last-replace-input').value = new Date().toISOString().split('T')[0];

  renderSparepartMgmtGrid();
  showToast(`Sparepart "${name}" berhasil ditambahkan ✓`, 'success');
}

function deleteSparepart(id) {
  const idx = sparepartStore.findIndex(s => s.id === id);
  if (idx === -1) return;
  const name = sparepartStore[idx].name;
  sparepartStore.splice(idx, 1);
  renderSparepartMgmtGrid();
  showToast(`Sparepart "${name}" dihapus`, 'info');
}

window.deleteSparepart = deleteSparepart;

function renderSparepartMgmtGrid() {
  const grid      = document.getElementById('sp-mgmt-grid');
  const countEl   = document.getElementById('sp-mgmt-count');
  if (!grid) return;

  const machineName = id => MACHINES.find(m => m.id === id)?.name || id;
  const statusLabel = { good: 'Baik', warning: 'Perlu Perhatian', critical: 'Kritis' };

  let data = _spFilterMachine
    ? sparepartStore.filter(s => s.machine === _spFilterMachine)
    : [...sparepartStore];

  // Recalculate live status for all items
  data = data.map(s => {
    const { life, status, nextReplace, isOverdue } = calcSparepartStatus(s.lastReplace, s.lifetimeDays);
    return { ...s, life, status, nextReplace, isOverdue };
  });

  // Sort: critical → warning → good
  data.sort((a, b) => {
    const order = { critical: 0, warning: 1, good: 2 };
    return (order[a.status] ?? 3) - (order[b.status] ?? 3);
  });

  if (countEl) {
    const total    = data.length;
    const critical = data.filter(s => s.status === 'critical').length;
    const warning  = data.filter(s => s.status === 'warning').length;
    countEl.innerHTML = `
      <span class="sp-count-total">${total} Sparepart</span>
      ${critical ? `<span class="sp-count-chip critical">${critical} Kritis</span>` : ''}
      ${warning  ? `<span class="sp-count-chip warning">${warning} Perlu Perhatian</span>` : ''}
    `;
  }

  if (!data.length) {
    grid.innerHTML = '<div class="sp-mgmt-empty">Tidak ada sparepart ditemukan untuk mesin yang dipilih.</div>';
    return;
  }

  grid.innerHTML = data.map(s => `
    <div class="sp-mgmt-item status-${s.status}">
      <div class="sp-mgmt-item-header">
        <div class="sp-mgmt-item-info">
          <span class="sp-mgmt-item-name">${s.name}</span>
          <span class="sp-lt-machine-tag">${machineName(s.machine)}</span>
        </div>
        <div class="sp-mgmt-item-right">
          <span class="sp-lt-pct ${s.status}">${s.life}%</span>
          <button class="sp-mgmt-delete-btn" onclick="deleteSparepart('${s.id}')" title="Hapus sparepart">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
          </button>
        </div>
      </div>
      <div class="sp-lt-bar-wrap">
        <div class="sp-lt-bar-fill ${s.status}" style="width:${s.life}%"></div>
      </div>
      <div class="sp-mgmt-item-meta">
        <div class="sp-mgmt-meta-row">
          <span class="sp-mgmt-meta-label">Lifetime</span>
          <span class="sp-mgmt-meta-val">${s.lifetimeDays} hari</span>
        </div>
        <div class="sp-mgmt-meta-row">
          <span class="sp-mgmt-meta-label">Penggantian terakhir</span>
          <span class="sp-mgmt-meta-val">${s.lastReplace}</span>
        </div>
        <div class="sp-mgmt-meta-row">
          <span class="sp-mgmt-meta-label">Penggantian berikutnya</span>
          <span class="sp-mgmt-meta-val ${s.isOverdue ? 'sp-overdue-text' : ''}">${s.isOverdue ? '⚠ OVERDUE' : s.nextReplace}</span>
        </div>
      </div>
      <div class="sp-lt-footer" style="margin-top:8px">
        <span></span>
        <span class="sp-lt-status-chip ${s.status}">${statusLabel[s.status] || s.status}</span>
      </div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════════════════════
   12. SETTINGS
   ══════════════════════════════════════════════════════════ */

function initSettings() {
  const saved = localStorage.getItem('prima-gas-url');
  if (saved) {
    CONFIG.GAS_URL = saved;
    const urlEl = document.getElementById('gas-url');
    if (urlEl) urlEl.value = saved;
  }

  const urlEl = document.getElementById('gas-url');
  if (urlEl) {
    urlEl.addEventListener('change', function() {
      CONFIG.GAS_URL = this.value.trim();
      localStorage.setItem('prima-gas-url', CONFIG.GAS_URL);
      showToast('URL Google Apps Script disimpan ✓', 'success');
    });
  }

  const testBtn = document.getElementById('test-connection-btn');
  if (testBtn) {
    testBtn.addEventListener('click', async () => {
      const statusEl = document.getElementById('connection-status');
      if (!statusEl) return;
      statusEl.classList.remove('hidden', 'ok', 'fail');
      statusEl.textContent = 'Menguji koneksi…';
      const url = CONFIG.GAS_URL;
      if (!url) { statusEl.classList.add('fail'); statusEl.textContent = '✗ Belum ada URL yang dikonfigurasi'; return; }
      try {
        const res = await fetch(url + '?test=ping');
        const data = await res.json();
        if (data && data.status === 'ok') {
          statusEl.classList.add('ok'); statusEl.textContent = '✓ Koneksi berhasil — PRIMA GAS terhubung';
        } else {
          statusEl.classList.add('ok'); statusEl.textContent = '✓ URL dapat dijangkau';
        }
      } catch {
        // Try no-cors fallback
        try {
          await fetch(url + '?test=ping', { mode: 'no-cors' });
          statusEl.classList.add('ok'); statusEl.textContent = '✓ URL dapat dijangkau (mode no-cors)';
        } catch {
          statusEl.classList.add('fail'); statusEl.textContent = '✗ Koneksi gagal — periksa URL dan deployment';
        }
      }
    });
  }
}

/* ══════════════════════════════════════════════════════════
   12b. REQUESTOR INIT
   ══════════════════════════════════════════════════════════ */

let requestorInitialized = false;

function initRequestor() {
  if (requestorInitialized) return;
  requestorInitialized = true;

  // Init datetime clock for requestor header
  _clockReq = document.getElementById('req-header-date');
  if (_clockReq && !_clockSup && !_clockTech) requestAnimationFrame(_clockTick);

  // Populate machine select
  initSearchableSelect('req-machine-wrap', MACHINES.map(m => ({ value: m.id, label: m.name })), '-- Pilih Mesin --');

  // Populate failure type select
  const FAILURE_TYPES = [
    'Mesin tidak menyala','Suara tidak normal / berisik','Getaran berlebihan',
    'Kebocoran (oli/cairan)','Asap atau bau terbakar','Mesin berhenti tiba-tiba',
    'Penurunan performa produksi','Kerusakan fisik / komponen rusak',
    'Alarm / indikator error menyala','Lainnya'
  ];
  initSearchableSelect('req-failure-type-wrap', FAILURE_TYPES.map(t => ({ value: t, label: t })), '-- Pilih Jenis Kerusakan --');

  // Set default datetime-local to now
  const sinceEl = document.getElementById('req-since');
  if (sinceEl) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    sinceEl.value = now.toISOString().slice(0, 16);
  }

  // Submit
  document.getElementById('req-submit-btn').addEventListener('click', submitRequestorReport);
}

async function submitRequestorReport() {
  const workRequest = document.getElementById('req-work-request').value.trim();
  const machineId   = document.getElementById('req-machine').value;
  const failureType = document.getElementById('req-failure-type').value;
  const description = document.getElementById('req-description').value.trim();
  const reporter    = document.getElementById('req-reporter-name').value.trim();
  const since       = document.getElementById('req-since').value;

  if (!workRequest || !machineId || !failureType || !description || !reporter) {
    showToast('Mohon lengkapi semua field yang wajib diisi', 'error');
    return;
  }

  const btn = document.getElementById('req-submit-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-loader"></span> Mengirim laporan…';

  const machineName = machineNameFromId(machineId);

  /* Row: [Timestamp, Nomor WR, Nama Mesin, ID Mesin, Jenis Kerusakan, Deskripsi, Sejak Kapan, Nama Pelapor, Status] */
  const nowTs = new Date();
  const tsFormatted = nowTs.toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  });
  const row = [
    tsFormatted,
    workRequest,
    machineName,
    machineId,
    failureType,
    description,
    since,
    reporter,
    'Menunggu'    // Status awal = Menunggu ditangani teknisi
  ];

  const result = await gasPost('LaporanKerusakan', row);
  const isConnected = CONFIG.GAS_URL && result.status === 'ok';

  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg> Kirim Laporan Kerusakan`;
    if (isConnected) {
      showToast('Laporan berhasil dikirim ke Google Spreadsheet! Tim teknisi akan segera menindaklanjuti. ✓', 'success');
    } else {
      showToast('Laporan dicatat (mode lokal). Konfigurasikan GAS URL untuk sinkronisasi.', 'info');
    }
    resetRequestorForm();
  }, 1000);
}

function resetRequestorForm() {
  const reqWR = document.getElementById('req-work-request');
  if (reqWR) reqWR.value = '';
  const reqMachine = document.getElementById('req-machine');
  if (reqMachine) reqMachine.value = '';
  const reqMachineDisplay = document.getElementById('req-machine-display');
  if (reqMachineDisplay) { reqMachineDisplay.textContent = '-- Pilih Mesin --'; reqMachineDisplay.classList.add('ss-placeholder'); }
  const reqFailure = document.getElementById('req-failure-type');
  if (reqFailure) reqFailure.value = '';
  const reqFailureDisplay = document.getElementById('req-failure-type-display');
  if (reqFailureDisplay) { reqFailureDisplay.textContent = '-- Pilih Jenis Kerusakan --'; reqFailureDisplay.classList.add('ss-placeholder'); }
  document.getElementById('req-description').value = '';
  document.getElementById('req-reporter-name').value = '';
  // Reset datetime to now
  const sinceEl = document.getElementById('req-since');
  if (sinceEl) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    sinceEl.value = now.toISOString().slice(0, 16);
  }
}



let techInitialized = false;

function initTechnician() {
  if (techInitialized) return;
  techInitialized = true;

  initTechDateTime();
  initTechNav();
  populateMachineSelects();
  initPMForm();
  initBDForm();
  initTechHistory();
  initTechSparepart();
  // Keep pm-datetime updated
  const dtEl = document.getElementById('pm-datetime');
  if (dtEl) {
    dtEl.value = new Date().toLocaleString('en-GB');
    setInterval(() => { dtEl.value = new Date().toLocaleString('en-GB'); }, 60000);
  }
  // Load daftar laporan kerusakan dari Spreadsheet
  loadLaporanKerusakanForTech();
}

function initTechNav() {
  document.querySelectorAll('.tech-card').forEach(card => {
    card.addEventListener('click', () => {
      const targetView = 'tech-' + card.dataset.techview;
      showTechView(targetView);
      // Setiap kali teknisi membuka Breakdown Maintenance, muat ulang data laporan terbaru
      if (targetView === 'tech-bd-input') {
        SHEET_CACHE.lastFetch['LaporanKerusakan'] = 0; // force refresh dari spreadsheet
        loadLaporanKerusakanForTech();
      }
    });
  });
  document.querySelectorAll('.back-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      showTechView(btn.dataset.back);
    });
  });
}

function showTechView(id) {
  const current = document.querySelector('.tech-view.active');
  const target  = document.getElementById(id);
  if (!target || current === target) return;

  const isBack = id === 'tech-home';

  if (current) {
    // Apply exit animation class, then hide after animation
    const exitClass = isBack ? 'slide-exit-right' : 'slide-exit-left';
    current.style.animation = isBack
      ? 'techViewSlideOutRight var(--t-md) var(--ease-smooth) both'
      : 'techViewSlideOutLeft var(--t-md) var(--ease-smooth) both';
    const curr = current;
    setTimeout(() => {
      curr.classList.remove('active', 'slide-back');
      curr.style.animation = '';
    }, 180);
  }

  // Show target with small delay so exit animation starts first
  target.classList.remove('slide-back');
  if (isBack) target.classList.add('slide-back');

  // Small delay so both animations overlap nicely
  setTimeout(() => {
    target.classList.add('active');
  }, current ? 40 : 0);

  // Scroll the content container, not the window
  const techContent = document.querySelector('.tech-content');
  if (techContent) techContent.scrollTop = 0;
}

function populateMachineSelects() {
  initSearchableSelect('pm-machine-wrap', MACHINES.map(m => ({ value: m.id, label: m.name })), '-- Pilih Mesin --');
  initSearchableSelect('bd-machine-wrap', MACHINES.map(m => ({ value: m.id, label: m.name })), '-- Pilih Mesin --');
}

/* ══════════════════════════════════════════════════════════
   13. PM FORM (TECHNICIAN)
   ══════════════════════════════════════════════════════════ */

function initPMForm() {
  document.querySelectorAll('#pm-condition .cond-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#pm-condition .cond-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.getElementById('pm-photo').addEventListener('change', function() {
    previewPhoto(this, 'pm-photo-preview');
  });

  document.getElementById('pm-submit-btn').addEventListener('click', submitPM);
}

async function submitPM() {
  const machineId  = document.getElementById('pm-machine').value;
  const condition  = document.querySelector('#pm-condition .cond-btn.active')?.dataset.val;
  const notes      = document.getElementById('pm-notes').value.trim();
  const techName   = document.getElementById('pm-tech-name').value.trim();

  if (!machineId || !techName) {
    showToast('Mohon isi mesin dan nama teknisi', 'error'); return;
  }

  const checked = [...document.querySelectorAll('#pm-checklist input:checked')].map(c => c.nextElementSibling.textContent);
  const btn = document.getElementById('pm-submit-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-loader"></span> Mengirim…';

  const machineName = machineNameFromId(machineId);

  /* Row: [Timestamp, Nama Mesin, ID Mesin, Checklist, Kondisi, Catatan, Teknisi, Status] */
  const nowTs = new Date();
  const tsFormatted = nowTs.toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  });
  const row = [
    tsFormatted,
    machineName,
    machineId,
    checked.join('; '),
    condition || '—',
    notes,
    techName,
    'Selesai'
  ];
  const result = await gasPost('PreventiveMaintenance', row);
  const isConnected = CONFIG.GAS_URL && result.status === 'ok';

  HISTORY_DATA.unshift({
    date: new Date().toLocaleString('id-ID'), machine: machineId, type: 'pm', technician: techName,
    desc: `PM selesai. Kondisi: ${condition}. ${notes}`, downtime: '—', checklist: `${checked.length}/7`,
  });

  // Invalidate dashboard cache
  SHEET_CACHE.lastFetch['PreventiveMaintenance'] = 0;

  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg> Kirim Laporan Preventive Maintenance`;
    if (isConnected) {
      showToast('Laporan PM berhasil disimpan ke Google Spreadsheet! ✓', 'success');
    } else {
      showToast('Laporan PM dicatat (mode lokal). ✓', 'success');
    }
    showTechView('tech-home');
    resetPMForm();
  }, 1000);
}

function resetPMForm() {
  const pmMachineInput = document.getElementById('pm-machine');
  if (pmMachineInput) pmMachineInput.value = '';
  const pmMachineDisplay = document.getElementById('pm-machine-display');
  if (pmMachineDisplay) { pmMachineDisplay.textContent = '-- Pilih Mesin --'; pmMachineDisplay.classList.add('ss-placeholder'); }
  document.querySelectorAll('#pm-checklist input').forEach(c => c.checked = false);
  document.getElementById('pm-notes').value = '';
  document.getElementById('pm-tech-name').value = '';
  document.getElementById('pm-photo-preview').classList.add('hidden');
  document.getElementById('pm-photo-preview').innerHTML = '';
}

/* ══════════════════════════════════════════════════════════
   14. BREAKDOWN FORM (TECHNICIAN)
   ══════════════════════════════════════════════════════════ */

function initBDForm() {
  initBDFailureSelect();

  // Refresh laporan button
  const refreshBtn = document.getElementById('refresh-laporan-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      SHEET_CACHE.lastFetch['LaporanKerusakan'] = 0; // Force refresh
      loadLaporanKerusakanForTech();
    });
  }

  // "Tambah Deskripsi" button — adds a new dropdown + textarea row each click
  const addDescBtn = document.getElementById('bd-add-desc-btn');
  if (addDescBtn) {
    addDescBtn.addEventListener('click', () => {
      const list = document.getElementById('bd-desc-list');
      const idx  = list.children.length;
      const row  = document.createElement('div');
      row.className = 'bd-desc-row form-group';
      row.dataset.idx = idx;
      row.innerHTML = `
        <div class="bd-desc-inner">
          <div class="bd-desc-select-wrap">
            <select class="form-input bd-desc-type" data-idx="${idx}">
              <option value="">-- Pilih Tipe --</option>
              <option value="Pergantian Sparepart">Pergantian Sparepart</option>
              <option value="Perbaikan">Perbaikan</option>
              <option value="Pengecekan">Pengecekan</option>
            </select>
          </div>
          <div class="bd-desc-text-wrap">
            <textarea class="form-input form-textarea bd-desc-text" data-idx="${idx}" placeholder="Deskripsi…" rows="2"></textarea>
          </div>
          <button class="bd-desc-remove" type="button" title="Hapus" onclick="removeBDDescRow(this)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:14px;height:14px"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
      list.appendChild(row);
      // Animate in
      requestAnimationFrame(() => row.classList.add('bd-desc-visible'));
    });
  }

  document.getElementById('bd-submit-btn').addEventListener('click', submitBD);
}

window.removeBDDescRow = function(btn) {
  const row = btn.closest('.bd-desc-row');
  if (row) row.remove();
};

async function submitBD() {
  const machine  = document.getElementById('bd-machine').value;
  const failure  = document.getElementById('bd-failure').value;
  const downtime = document.getElementById('bd-downtime').value;
  const techName = document.getElementById('bd-tech-name').value.trim();

  // Collect dynamic description rows
  const descRows = [...document.querySelectorAll('.bd-desc-row')].map(row => {
    const type = row.querySelector('.bd-desc-type').value;
    const text = row.querySelector('.bd-desc-text').value.trim();
    return { type, text };
  });

  if (!machine || !failure || !techName) {
    showToast('Mohon isi semua field yang wajib diisi', 'error'); return;
  }

  const btn = document.getElementById('bd-submit-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-loader"></span> Mengirim…';

  const machineName = machineNameFromId(machine);
  const descSummary = descRows.map(r => `[${r.type}] ${r.text}`).filter(s => s.length > 4).join(' | ');
  const laporanAsalId = document.getElementById('bd-laporan-asal-id')?.value || '';
  const nomorWR = (() => {
    if (!laporanAsalId || !SHEET_CACHE.LaporanKerusakan) return '';
    const laporan = SHEET_CACHE.LaporanKerusakan.find(l => l['ID Laporan'] === laporanAsalId);
    return laporan ? (laporan['Nomor WR'] || laporan['Nomor Work Request'] || '') : '';
  })();

  // ── LANGSUNG hapus card dari tampilan saat tombol submit ditekan ──
  if (laporanAsalId) {
    dismissedLaporanIds.add(laporanAsalId);
    const cardEl = document.querySelector(`.laporan-card[data-laporan-id="${laporanAsalId}"]`);
    if (cardEl) {
      cardEl.style.transition = 'opacity 0.25s ease, transform 0.25s ease, max-height 0.3s ease';
      cardEl.style.opacity = '0';
      cardEl.style.transform = 'translateX(40px)';
      cardEl.style.overflow = 'hidden';
      setTimeout(() => {
        cardEl.style.maxHeight = cardEl.scrollHeight + 'px';
        requestAnimationFrame(() => { cardEl.style.maxHeight = '0'; cardEl.style.margin = '0'; cardEl.style.padding = '0'; });
        setTimeout(() => {
          cardEl.remove();
          const container = document.getElementById('tech-bd-laporan-list');
          const remaining = container ? container.querySelectorAll('.laporan-card').length : 0;
          const badgeEl   = container ? container.querySelector('.laporan-badge-count') : null;
          if (badgeEl) badgeEl.textContent = remaining;
          if (remaining === 0 && container) {
            const mandiriHtml = renderLaporanMandiriSection();
            container.innerHTML = `<div class="laporan-empty"><p>Tidak ada laporan kerusakan masuk.</p></div>${mandiriHtml}`;
          }
        }, 300);
      }, 250);
    }
    // Update cache lokal supaya reload tidak memunculkan card lagi
    if (SHEET_CACHE.LaporanKerusakan) {
      const laporan = SHEET_CACHE.LaporanKerusakan.find(l => l['ID Laporan'] === laporanAsalId);
      if (laporan) laporan['Status'] = 'Selesai';
    }
  }

  /* Row: [Timestamp, Nomor WR, Nama Mesin, ID Mesin, Jenis Kerusakan, Durasi Downtime,
           Deskripsi Tindakan, Nama Teknisi, ID Laporan Asal, Status] */
  const nowTs = new Date();
  const tsFormatted = nowTs.toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  });
  const row = [
    tsFormatted,
    nomorWR,
    machineName,
    machine,
    failure,
    downtime,
    descSummary,
    techName,
    laporanAsalId,
    'Selesai'
  ];
  const result = await gasPost('BreakdownMaintenance', row);
  const isConnected = CONFIG.GAS_URL && result.status === 'ok';

  SHEET_CACHE.lastFetch['LaporanKerusakan'] = 0;

  // Tambah ke history lokal
  HISTORY_DATA.unshift({
    date: nowTs.toLocaleString('id-ID'), machine, type: 'breakdown', technician: techName,
    desc: `${failure}. ${descSummary}`, downtime: downtime ? downtime + 'j' : '—',
  });

  // Invalidate dashboard cache agar supervisor dapat data baru
  SHEET_CACHE.lastFetch['BreakdownMaintenance'] = 0;

  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> Kirim Laporan Breakdown Maintenance`;
    if (isConnected) {
      showToast('Laporan breakdown berhasil disimpan ke Google Spreadsheet! ✓', 'success');
    } else {
      showToast('Laporan breakdown dicatat (mode lokal). ✓', 'success');
    }
    showTechView('tech-home');
    resetBDForm();
  }, 1000);
}

function resetBDForm() {
  ['bd-machine','bd-failure','bd-downtime','bd-tech-name'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const bdMachineDisplay = document.getElementById('bd-machine-display');
  if (bdMachineDisplay) { bdMachineDisplay.textContent = '-- Pilih Mesin --'; bdMachineDisplay.classList.add('ss-placeholder'); }
  const bdFailureDisplay = document.getElementById('bd-failure-display');
  if (bdFailureDisplay) { bdFailureDisplay.textContent = '-- Pilih Jenis Kerusakan --'; bdFailureDisplay.classList.add('ss-placeholder'); }
  // Clear laporan asal
  const laporanAsalEl = document.getElementById('bd-laporan-asal-id');
  if (laporanAsalEl) laporanAsalEl.value = '';
  const laporanAsalBanner = document.getElementById('bd-laporan-asal-banner');
  if (laporanAsalBanner) laporanAsalBanner.classList.add('hidden');
  // Clear all dynamic description rows
  const list = document.getElementById('bd-desc-list');
  if (list) list.innerHTML = '';
}

/* ══════════════════════════════════════════════════════════
   14b. DAFTAR LAPORAN KERUSAKAN (TEKNISI)
   — Ambil dari Google Spreadsheet, tampil di halaman BD
   ══════════════════════════════════════════════════════════ */

async function loadLaporanKerusakanForTech() {
  const container = document.getElementById('tech-bd-laporan-list');
  if (!container) return;

  // Hanya tampilkan loading jika container benar-benar kosong
  const hasCards = container.querySelectorAll('.laporan-card').length > 0;
  if (!hasCards) {
    container.innerHTML = `<div class="laporan-loading"><span class="btn-loader" style="display:inline-block;margin-right:8px"></span>Memuat laporan kerusakan…</div>`;
  }

  if (!CONFIG.GAS_URL) {
    container.innerHTML = `
      <div class="laporan-empty">
        <p>GAS URL belum dikonfigurasi.</p>
        <button class="btn btn-ghost btn-sm" onclick="showGasSetupHint()">Cara Konfigurasi →</button>
      </div>${renderLaporanMandiriSection()}`;
    return;
  }

  let data = [];
  try {
    const url = CONFIG.GAS_URL + '?sheet=LaporanKerusakan';
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    if (res.ok) {
      const text = await res.text();
      const json = JSON.parse(text);
      if (json && json.status === 'ok' && Array.isArray(json.data)) {
        data = json.data;
      }
    }
  } catch (e) {
    console.warn('GAS fetch failed:', e);
  }

  renderLaporanKerusakanTable(data, container);
}

function renderLaporanKerusakanTable(data, container) {
  if (!data || !data.length) {
    container.innerHTML = `
      <div class="laporan-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:40px;height:40px;color:var(--text-3)">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        <p>Tidak ada laporan kerusakan masuk.</p>
        ${!CONFIG.GAS_URL ? `<p style="font-size:.8rem;color:var(--text-3)">Tips: Konfigurasi GAS URL agar data tersinkron lintas perangkat.</p><button class="btn btn-ghost btn-sm" onclick="showGasSetupHint()">Cara Konfigurasi →</button>` : ''}
      </div>
      ${renderLaporanMandiriSection()}`;
    return;
  }

  // Hanya tampilkan laporan yang belum selesai — yang sudah selesai disembunyikan
  // Juga sembunyikan laporan yang sudah di-dismiss di sesi ini
  const pending = data.filter(d => {
    const status = (d['Status'] || '').toLowerCase();
    const id = d['ID Laporan'] || '';
    return status !== 'selesai' && !dismissedLaporanIds.has(id);
  });

  let html = '';

  if (pending.length) {
    html += `<div class="laporan-section-title">
      <span class="laporan-badge-count danger">${pending.length}</span> Laporan Masuk — Perlu Tindakan
    </div>`;
    html += pending.map(d => renderLaporanCard(d, true)).join('');
  } else {
    html = `<div class="laporan-empty"><p>Tidak ada laporan kerusakan masuk.</p></div>`;
  }

  // Tambahkan section Laporan Mandiri di bawah
  html += renderLaporanMandiriSection();

  container.innerHTML = html;
}

function renderLaporanMandiriSection() {
  return `
    <div class="laporan-mandiri-section">
      <div class="laporan-section-title laporan-mandiri-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;color:var(--accent)">
          <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
        </svg>
        Perbaikan Mandiri Teknisi
      </div>
      <div class="laporan-mandiri-desc">Gunakan ini untuk mencatat perbaikan mesin yang Anda temukan sendiri tanpa laporan dari requestor.</div>
      <button class="btn btn-primary laporan-mandiri-btn" id="btn-laporan-mandiri" onclick="openLaporanMandiri()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
        </svg>
        Laporan Mandiri
      </button>
    </div>`;
}

/* ── Parse timestamp dari spreadsheet — support format lokal id-ID maupun ISO ── */
function parseTimestamp(tsRaw) {
  if (!tsRaw) return null;
  // Jika sudah Date object
  if (tsRaw instanceof Date) return isNaN(tsRaw) ? null : tsRaw;
  const s = String(tsRaw).trim();
  if (!s || s === '—') return null;

  // Coba parse langsung (ISO / format yang JS kenali)
  let d = new Date(s);
  if (!isNaN(d)) return d;

  // Format id-ID: "03/06/2026, 09.55.59" atau "03/06/2026 09.55.59"
  // dd/mm/yyyy, HH.mm.ss atau dd/mm/yyyy HH:mm:ss
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})[,\s]+(\d{2})[.:](\d{2})(?:[.:](\d{2}))?/);
  if (m) {
    d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0));
    return isNaN(d) ? null : d;
  }
  return null;
}

function renderLaporanCard(d, showButton) {
  const id           = d['ID Laporan'] || '';
  const nomorWR      = d['Nomor WR'] || d['Nomor Work Request'] || id || '\u2014';
  const machineName  = d['Nama Mesin'] || d['ID Mesin'] || '\u2014';
  const machineId    = d['ID Mesin'] || '';
  const failure      = d['Jenis Kerusakan'] || '\u2014';
  const desc         = d['Deskripsi'] || '';
  const reporter     = d['Nama Pelapor'] || '\u2014';
  const status       = d['Status'] || 'Menunggu';
  // Format tanggal & waktu \u2014 semua pakai DM Sans
  const tsRaw        = d['Timestamp'];
  let tsDate = '—', tsTime = '';
  if (tsRaw) {
    const dt = parseTimestamp(tsRaw);
    if (dt) {
      tsDate = dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      tsTime = dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
  }
  const statusClass  = status.toLowerCase() === 'selesai' ? 'badge-green' : 'badge-red';

  return `
    <div class="laporan-card glass" data-laporan-id="${id}">
      <div class="laporan-card-header">
        <div class="laporan-card-meta">
          <span class="laporan-wr-badge">${nomorWR}</span>
          <span class="badge ${statusClass}">${status}</span>
        </div>
        <span class="laporan-ts">${tsDate}${tsTime ? ' \u00b7 ' + tsTime : ''}</span>
      </div>
      <div class="laporan-card-body">
        <div class="laporan-machine">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;flex-shrink:0"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>
          <strong>${machineName}</strong>
        </div>
        <div class="laporan-failure-tag">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:13px;height:13px;color:var(--danger)"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
          ${failure}
        </div>
        ${desc ? `<p class="laporan-desc">${desc}</p>` : ''}
        <div class="laporan-reporter">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          Dilaporkan oleh: ${reporter}
        </div>
      </div>
      ${showButton ? `
      <div class="laporan-card-footer">
        <button class="btn btn-danger btn-sm" onclick="prefillBDFromLaporan('${id}','${machineId}','${failure.replace(/'/g, "\\'")}','${machineName.replace(/'/g, "\\'")}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>
          Perbaiki
        </button>
      </div>` : ''}
    </div>`;
}


/* Isi form BD dari laporan yang dipilih teknisi */
window.prefillBDFromLaporan = function(laporanId, machineId, failure, machineName) {
  // Simpan ID laporan asal
  const laporanAsalEl = document.getElementById('bd-laporan-asal-id');
  if (laporanAsalEl) laporanAsalEl.value = laporanId;

  // Tampilkan banner referensi laporan
  const banner = document.getElementById('bd-laporan-asal-banner');
  if (banner) {
    banner.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;color:var(--orange)"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
      Merespons Laporan: <strong>${laporanId}</strong>
    `;
    banner.classList.remove('hidden');
  }

  // Pre-fill mesin
  const bdMachineInput   = document.getElementById('bd-machine');
  const bdMachineDisplay = document.getElementById('bd-machine-display');
  if (bdMachineInput)   bdMachineInput.value   = machineId;
  if (bdMachineDisplay) {
    bdMachineDisplay.textContent = machineName;
    bdMachineDisplay.classList.remove('ss-placeholder');
  }

  // Pre-fill jenis kerusakan
  const bdFailureInput   = document.getElementById('bd-failure');
  const bdFailureDisplay = document.getElementById('bd-failure-display');
  if (bdFailureInput && failure) {
    bdFailureInput.value = failure;
    if (bdFailureDisplay) {
      bdFailureDisplay.textContent = failure;
      bdFailureDisplay.classList.remove('ss-placeholder');
    }
  }

  // Scroll ke bagian form BD (ada di bawah daftar laporan, dalam view yang sama)
  const formEl = document.querySelector('#tech-bd-input .tech-form');
  if (formEl) {
    setTimeout(() => formEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }
  showToast('Form diisi dari laporan ' + laporanId + ' — lengkapi dan kirim.', 'info');
};

window.showGasSetupHint = function() {
  showToast('Masukkan URL Google Apps Script di halaman Settings, atau langsung di variabel CONFIG.GAS_URL', 'info');
};

/* Buka form BD dalam mode Laporan Mandiri (tanpa laporan asal dari requestor) */
window.openLaporanMandiri = function() {
  // Reset form BD terlebih dahulu
  resetBDForm();

  // Tampilkan banner khusus mandiri
  const banner = document.getElementById('bd-laporan-asal-banner');
  if (banner) {
    banner.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;color:var(--accent)">
        <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
      </svg>
      <strong>Laporan Mandiri</strong> — Perbaikan ditemukan sendiri oleh teknisi
    `;
    banner.classList.remove('hidden');
    banner.classList.add('banner-mandiri');
  }

  // Scroll ke form BD
  const formEl = document.querySelector('#tech-bd-input .tech-form');
  if (formEl) {
    setTimeout(() => formEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }
  showToast('Mode Laporan Mandiri — isi form dan kirim laporan.', 'info');
};

/* ══════════════════════════════════════════════════════════
   14c. SUPERVISOR DASHBOARD — Load data dari Spreadsheet
   ══════════════════════════════════════════════════════════ */

async function loadBreakdownDataForSupervisor() {
  if (!CONFIG.GAS_URL) {
    // Tidak ada koneksi spreadsheet — tampilkan pesan kosong
    _liveHistoryData = [];
    renderTimeline([]);
    return;
  }

  const [bdData, pmData, lkData] = await Promise.all([
    fetchSheetData('BreakdownMaintenance', true),
    fetchSheetData('PreventiveMaintenance', true),
    fetchSheetData('LaporanKerusakan', true),
  ]);

  const entries = [];

  // ── Breakdown entries ──
  if (Array.isArray(bdData)) {
    bdData.forEach(row => {
      const ts = parseTimestamp(row['Timestamp']);
      entries.push({
        _gasId:     row['ID Breakdown'] || '',
        _rawDate:   ts,
        date:       ts ? ts.toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '—',
        machine:    row['ID Mesin'] || '',
        type:       'breakdown',
        technician: row['Nama Teknisi'] || '—',
        desc:       [row['Jenis Kerusakan'], row['Deskripsi Tindakan']].filter(Boolean).join('. '),
        downtime:   row['Durasi Downtime (jam)'] ? row['Durasi Downtime (jam)'] + ' jam' : '',
        nomorWR:    row['Nomor WR'] || '',
      });
    });
  }

  // ── Preventive Maintenance entries ──
  if (Array.isArray(pmData)) {
    pmData.forEach(row => {
      const ts = parseTimestamp(row['Timestamp']);
      entries.push({
        _gasId:     row['ID PM'] || '',
        _rawDate:   ts,
        date:       ts ? ts.toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '—',
        machine:    row['ID Mesin'] || '',
        type:       'pm',
        technician: row['Nama Teknisi'] || '—',
        desc:       row['Catatan'] || 'Preventive Maintenance selesai.',
        checklist:  row['Checklist Selesai'] || '',
      });
    });
  }

  // Urutkan: terbaru di atas
  entries.sort((a, b) => {
    if (!a._rawDate && !b._rawDate) return 0;
    if (!a._rawDate) return 1;
    if (!b._rawDate) return -1;
    return b._rawDate - a._rawDate;
  });

  _liveHistoryData = entries;
  renderTimeline(_liveHistoryData);

  // Update KPI notifikasi dari LaporanKerusakan
  if (Array.isArray(lkData) && lkData.length) {
    updateBreakdownKPI(bdData || [], lkData);
  }
}

function updateBreakdownKPI(bdData, lkData) {
  // Hitung laporan yang masih pending
  const pending = lkData.filter(d => (d['Status'] || '').toLowerCase() !== 'selesai').length;
  // Badge notifikasi
  const badge = document.querySelector('.notif-badge');
  if (badge && pending > 0) {
    badge.textContent = pending;
    badge.style.display = 'flex';
  } else if (badge) {
    badge.style.display = 'none';
  }
}

/* ══════════════════════════════════════════════════════════
   15. TECH MACHINE HISTORY
   ══════════════════════════════════════════════════════════ */

function initTechHistory() {
  // Populate machine select in tech filter bar
  const techMachineSel = document.getElementById('tech-hist-machine-select');
  if (techMachineSel) {
    MACHINES.forEach(m => {
      techMachineSel.insertAdjacentHTML('beforeend', `<option value="${m.id}">${m.name}</option>`);
    });
  }

  renderTechTimeline(HISTORY_DATA);

  // Filter button (same logic as supervisor)
  const techFilterBtn = document.getElementById('tech-hist-filter-btn');
  if (techFilterBtn) {
    techFilterBtn.addEventListener('click', () => {
      const mf   = document.getElementById('tech-hist-machine-select').value;
      const from = document.getElementById('tech-hist-date-from').value;
      const to   = document.getElementById('tech-hist-date-to').value;
      const type = document.getElementById('tech-hist-type-filter').value;

      let data = [...HISTORY_DATA];
      if (mf)   data = data.filter(d => d.machine === mf);
      if (type) data = data.filter(d => d.type === type);
      if (from) data = data.filter(d => d.date >= from);
      if (to)   data = data.filter(d => d.date <= to + ' 99');
      renderTechTimeline(data);
    });
  }
}

function renderTechTimeline(data) {
  const container = document.getElementById('tech-timeline');
  const machineName = id => MACHINES.find(m => m.id === id)?.name || id;
  const icons = {
    breakdown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>`,
    pm:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
    sparepart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>`,
  };

  if (!data.length) {
    container.innerHTML = '<p style="color:var(--text-2);text-align:center;padding:32px">Tidak ada riwayat ditemukan</p>';
    return;
  }

  container.innerHTML = data.map(d => `
    <div class="tl-entry">
      <div class="tl-dot ${d.type}">${icons[d.type]}</div>
      <div class="tl-body">
        <div class="tl-header">
          <span class="tl-machine">${machineName(d.machine)}</span>
          <span class="tl-time" style="font-size:.72rem">${d.date}</span>
        </div>
        <p class="tl-desc">${d.desc}</p>
        <div class="tl-meta">
          ${d.technician ? `<span class="tl-tag">👷 ${d.technician}</span>` : ''}
          ${d.downtime   ? `<span class="tl-tag">⏱ ${d.downtime}</span>` : ''}
          ${d.severity   ? `<span class="tl-tag" style="color:var(--danger)">⚠ ${d.severity}</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════════════════════
   16. TECH SPAREPART
   ══════════════════════════════════════════════════════════ */

function initTechSparepart() {
  const container = document.getElementById('tech-sparepart-list');
  container.innerHTML = SPAREPARTDATA.map(s => `
    <div class="sp-tech-item">
      <div class="sp-tech-top">
        <span class="sp-tech-name">${s.name}</span>
        <span class="sp-tech-status sps-${s.status}">${s.status==='good'?'Baik':s.status==='warning'?'Perhatian':'Kritis'}</span>
      </div>
      <div class="sp-progress-bar">
        <div class="sp-progress-fill ${s.status}" style="width:${s.life}%"></div>
      </div>
      <div class="sp-tech-meta">
        <span>${s.life}% sisa usia pakai</span>
        <span>Berikutnya: ${s.nextReplace}</span>
      </div>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════════════════════
   SEARCHABLE SELECT — replaces native <select> elements
   ══════════════════════════════════════════════════════════ */

function initSearchableSelect(wrapId, options, placeholder, defaultValue) {
  const wrap     = document.getElementById(wrapId);
  if (!wrap) return;

  // Derive child element IDs from the wrap ID prefix
  const prefix   = wrapId.replace('-wrap', '');
  const display  = document.getElementById(prefix + '-display');
  const dropdown = document.getElementById(prefix + '-dropdown');
  const listEl   = document.getElementById(prefix + '-list');
  const hidden   = document.getElementById(prefix.replace('-machine-wrap','').replace('-wrap',''));

  // Fallback: scan children
  const allHidden  = wrap.querySelectorAll('input[type="hidden"]');
  const hiddenInput = allHidden[0];
  const searchInput = wrap.querySelector('.ss-search');

  function renderList(filter) {
    const q = (filter || '').toLowerCase();
    const filtered = options.filter(o => o.label.toLowerCase().includes(q));
    listEl.innerHTML = filtered.map(o =>
      `<div class="ss-option${hiddenInput.value === o.value ? ' selected' : ''}" data-value="${o.value}" data-label="${o.label}">${o.label}</div>`
    ).join('') || `<div class="ss-option ss-no-result">Tidak ditemukan</div>`;
  }

  function openDropdown() {
    document.querySelectorAll('.ss-dropdown').forEach(d => {
      if (d !== dropdown) d.classList.add('hidden');
    });
    dropdown.classList.remove('hidden');
    searchInput.value = '';
    renderList('');
    searchInput.focus();
  }

  function closeDropdown() {
    dropdown.classList.add('hidden');
    searchInput.value = '';
  }

  function selectOption(value, label) {
    hiddenInput.value = value;
    display.textContent = label || placeholder;
    display.classList.toggle('ss-placeholder', !value);
    closeDropdown();
    // Dispatch change event so form handlers can listen
    hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
  }

  display.addEventListener('click', e => {
    e.stopPropagation();
    if (dropdown.classList.contains('hidden')) openDropdown();
    else closeDropdown();
  });

  searchInput.addEventListener('input', () => renderList(searchInput.value));
  searchInput.addEventListener('click', e => e.stopPropagation());

  listEl.addEventListener('click', e => {
    const opt = e.target.closest('.ss-option');
    if (!opt || opt.classList.contains('ss-no-result')) return;
    selectOption(opt.dataset.value, opt.dataset.label);
  });

  document.addEventListener('click', e => {
    if (!wrap.contains(e.target)) closeDropdown();
  });

  // Set default if provided
  if (defaultValue !== undefined) {
    const def = options.find(o => o.value === defaultValue);
    if (def) selectOption(def.value, def.label);
    else { display.textContent = placeholder; display.classList.add('ss-placeholder'); }
  } else {
    display.textContent = placeholder;
    display.classList.add('ss-placeholder');
  }

  renderList('');
}

/* Also init BD failure options when BD form is initialized */
function initBDFailureSelect() {
  const BD_FAILURES = [
    { value: 'Kerusakan Mekanis',      label: 'Kerusakan Mekanis' },
    { value: 'Gangguan Listrik',        label: 'Gangguan Listrik' },
    { value: 'Kebocoran Hidrolik',      label: 'Kebocoran Hidrolik' },
    { value: 'Sensor Bermasalah',       label: 'Sensor Bermasalah' },
    { value: 'Error Software',          label: 'Error Software' },
    { value: 'Overheat / Panas Lebih',  label: 'Overheat / Panas Lebih' },
    { value: 'Getaran / Suara',         label: 'Getaran / Suara' },
    { value: 'Sparepart Aus',           label: 'Sparepart Aus' },
    { value: 'Lainnya',                 label: 'Lainnya' },
  ];
  initSearchableSelect('bd-failure-wrap', BD_FAILURES, '-- Pilih Jenis Kerusakan --');
}

/* ══════════════════════════════════════════════════════════
   17. UTILITIES
   ══════════════════════════════════════════════════════════ */

function showToast(message, type = 'info') {
  const icons = {
    success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `${icons[type]}<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function previewPhoto(input, previewId) {
  const preview = document.getElementById(previewId);
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = e => {
      preview.innerHTML = `<img src="${e.target.result}" alt="Preview" />`;
      preview.classList.remove('hidden');
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/* ══════════════════════════════════════════════════════════
   18. INIT ON LOAD
   ══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  showPage('page-login');
});
