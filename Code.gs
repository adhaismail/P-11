/* ══════════════════════════════════════════════════════════
   PRIMA — Google Apps Script  v2.0
   Backend untuk Machine Asset Intelligence System
   
   SHEETS YANG DIBUTUHKAN:
   1. LaporanKerusakan   — data laporan dari Requestor
   2. BreakdownMaintenance — data perbaikan dari Teknisi
   3. PreventiveMaintenance — data PM dari Teknisi
   4. Sparepart          — data sparepart
   ══════════════════════════════════════════════════════════ */

const SPREADSHEET_ID = ''; // <<< GANTI DENGAN ID SPREADSHEET ANDA
const ALLOWED_ORIGINS = '*'; // Atau ganti dengan domain spesifik Anda

/* ── Header masing-masing sheet ── */
const SHEET_HEADERS = {
  LaporanKerusakan: [
    'ID Laporan', 'Timestamp', 'Nomor WR', 'Nama Mesin', 'ID Mesin',
    'Jenis Kerusakan', 'Deskripsi', 'Sejak Kapan',
    'Nama Pelapor', 'Status'
  ],
  BreakdownMaintenance: [
    'ID Breakdown', 'Timestamp', 'Nomor WR', 'Nama Mesin', 'ID Mesin',
    'Jenis Kerusakan', 'Durasi Downtime (jam)',
    'Deskripsi Tindakan', 'Nama Teknisi', 'ID Laporan Asal', 'Status'
  ],
  PreventiveMaintenance: [
    'ID PM', 'Timestamp', 'Nama Mesin', 'ID Mesin',
    'Checklist Selesai', 'Kondisi Mesin', 'Catatan',
    'Nama Teknisi', 'Status'
  ],
  Sparepart: [
    'ID Sparepart', 'Nama Sparepart', 'ID Mesin', 'Nama Mesin',
    'Lifetime (hari)', 'Tanggal Penggantian Terakhir',
    'Tanggal Penggantian Berikutnya', 'Status', 'Sisa Life (%)'
  ]
};

/* ══════════════════════════════════════════════════════════
   CORS HELPER
   ══════════════════════════════════════════════════════════ */
function createCorsResponse(data) {
  const output = ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
  return output;
}

/* ══════════════════════════════════════════════════════════
   GET — Baca data dari sheet
   ══════════════════════════════════════════════════════════ */
function doGet(e) {
  try {
    const sheet = e.parameter.sheet;
    const callback = e.parameter.callback; // untuk JSONP support

    // Ping test
    if (e.parameter.test === 'ping') {
      return createResponse({ status: 'ok', message: 'PRIMA GAS connected' }, callback);
    }

    if (!sheet) {
      return createResponse({ status: 'error', message: 'Parameter sheet diperlukan' }, callback);
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureSheetExists(ss, sheet);
    const sheetObj = ss.getSheetByName(sheet);
    const lastRow = sheetObj.getLastRow();

    if (lastRow <= 1) {
      return createResponse({ status: 'ok', data: [] }, callback);
    }

    const data = sheetObj.getRange(2, 1, lastRow - 1, sheetObj.getLastColumn()).getValues();
    const headers = sheetObj.getRange(1, 1, 1, sheetObj.getLastColumn()).getValues()[0];

    const rows = data.map(row => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = row[i]; });
      return obj;
    });

    return createResponse({ status: 'ok', data: rows }, callback);

  } catch (err) {
    return createResponse({ status: 'error', message: err.toString() }, null);
  }
}

/* Helper response — support JSON biasa dan JSONP (via callback param) */
function createResponse(data, callback) {
  const json = JSON.stringify(data);
  if (callback) {
    // JSONP: bungkus dengan nama fungsi callback
    return ContentService
      .createTextOutput(callback + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return createCorsResponse(data);
}

/* ══════════════════════════════════════════════════════════
   POST — Tulis data ke sheet
   ══════════════════════════════════════════════════════════ */
function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const { sheet, row, action } = payload;

    if (!sheet || !row) {
      return createCorsResponse({ status: 'error', message: 'Parameter sheet dan row diperlukan' });
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    ensureSheetExists(ss, sheet);
    const sheetObj = ss.getSheetByName(sheet);

    // Generate ID otomatis
    const lastRow = sheetObj.getLastRow();
    const newId = generateId(sheet, lastRow);

    // Tambahkan ID ke awal row
    const finalRow = [newId, ...row];
    sheetObj.appendRow(finalRow);

    // Auto-format timestamp column
    formatTimestampColumn(sheetObj);

    return createCorsResponse({
      status: 'ok',
      id: newId,
      message: `Data berhasil disimpan ke sheet ${sheet}`
    });

  } catch (err) {
    return createCorsResponse({ status: 'error', message: err.toString() });
  }
}

/* ══════════════════════════════════════════════════════════
   HELPER: Pastikan sheet dan header ada
   ══════════════════════════════════════════════════════════ */
function ensureSheetExists(ss, sheetName) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    const headers = SHEET_HEADERS[sheetName];
    if (headers) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      // Style header row
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#1a1d2e');
      headerRange.setFontColor('#ffffff');
      headerRange.setFontWeight('bold');
      headerRange.setFontSize(10);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

/* ══════════════════════════════════════════════════════════
   HELPER: Generate ID unik per sheet
   ══════════════════════════════════════════════════════════ */
function generateId(sheetName, lastRow) {
  const prefixes = {
    LaporanKerusakan: 'LK',
    BreakdownMaintenance: 'BD',
    PreventiveMaintenance: 'PM',
    Sparepart: 'SP'
  };
  const prefix = prefixes[sheetName] || 'REC';
  const number = String(lastRow).padStart(4, '0');
  return `${prefix}-${number}`;
}

/* ══════════════════════════════════════════════════════════
   HELPER: Format kolom timestamp agar terbaca
   ══════════════════════════════════════════════════════════ */
function formatTimestampColumn(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    // Kolom timestamp ada di kolom 2 (index B)
    sheet.getRange(2, 2, lastRow - 1, 1)
      .setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
}

/* ══════════════════════════════════════════════════════════
   UPDATE STATUS — Ubah status laporan
   ══════════════════════════════════════════════════════════ */
function updateStatus(sheetName, id, newStatus) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return false;

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      // Status column is last column
      const lastCol = sheet.getLastColumn();
      sheet.getRange(i + 1, lastCol).setValue(newStatus);
      return true;
    }
  }
  return false;
}

/* ══════════════════════════════════════════════════════════
   SETUP AWAL — Jalankan sekali untuk inisialisasi semua sheet
   Buka Apps Script Editor → Jalankan fungsi setupSheets()
   ══════════════════════════════════════════════════════════ */
function setupSheets() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  Object.keys(SHEET_HEADERS).forEach(sheetName => {
    ensureSheetExists(ss, sheetName);
  });

  SpreadsheetApp.getUi().alert(
    '✅ Setup Berhasil!\n\nSheet yang dibuat:\n• LaporanKerusakan\n• BreakdownMaintenance\n• PreventiveMaintenance\n• Sparepart\n\nDeploy sebagai Web App untuk menghubungkan ke website PRIMA.'
  );
}

/* ══════════════════════════════════════════════════════════
   TRIGGER: Email notifikasi saat ada laporan baru
   Opsional — aktifkan dengan menjalankan setupTriggers()
   ══════════════════════════════════════════════════════════ */
function setupTriggers() {
  // Hapus trigger lama
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));

  // Trigger saat spreadsheet diedit
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  ScriptApp.newTrigger('onSheetEdit')
    .forSpreadsheet(ss)
    .onEdit()
    .create();
}

function onSheetEdit(e) {
  const sheet = e.source.getActiveSheet();
  const sheetName = sheet.getName();

  // Kirim notifikasi hanya untuk sheet LaporanKerusakan
  if (sheetName === 'LaporanKerusakan') {
    const range = e.range;
    if (range.getRow() > 1 && range.getColumn() === 1) {
      // Baris baru ditambahkan
      const row = sheet.getRange(range.getRow(), 1, 1, sheet.getLastColumn()).getValues()[0];
      // Uncomment dan isi email jika ingin notifikasi:
      // sendNotificationEmail(row);
    }
  }
}

/* Opsional: Kirim email notifikasi */
/*
function sendNotificationEmail(row) {
  const TO_EMAIL = 'supervisor@perusahaan.com'; // <<< Ganti dengan email supervisor
  const subject = `[PRIMA] Laporan Kerusakan Baru: ${row[2]}`;
  const body = `
    Ada laporan kerusakan mesin baru yang masuk:
    
    ID Laporan: ${row[0]}
    Waktu: ${row[1]}
    Mesin: ${row[2]}
    Jenis Kerusakan: ${row[4]}
    Deskripsi: ${row[5]}
    Pelapor: ${row[7]}
    
    Silakan cek dashboard PRIMA untuk tindak lanjut.
  `;
  MailApp.sendEmail(TO_EMAIL, subject, body);
}
*/
