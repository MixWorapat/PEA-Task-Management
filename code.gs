/**
 * PEA Mechanical Job Management System - Backend API
 * Supports React Frontend via doGet/doPost
 */

// Spreadsheet ID ของคุณ
const SPREADSHEET_ID = '128p2wrkeCBJR4--kuTpxdBY8zP1qlJG9bCMrjFA52II';

// ตั้งค่าชื่อ Sheet และ Column ให้ตรงกับไฟล์ Google Sheet
const DB_CONFIG = {
  SHEET_NAMES: {
    USERS: 'Account',
    JOBS: 'งาน_กบค.', 
    OPERATIONS: 'การออกปฏิบัติงาน',
    PARTS: 'เบิกอะไหล่'
  },
  COLUMNS: {
    USERS: { 
      ID: 'รหัสพนักงาน', 
      PASS: 'Password', 
      NAME: 'ชื่อ-นามสกุล', 
      ROLE: 'Level', 
      DEPT: 'แผนก', 
      POS: 'ตำแหน่ง', 
      IMG: 'รูปภาพ' 
    },
    JOBS: { 
      ID: 'เลขงาน', 
      DESC: 'รายละเอียด', 
      JOB_TYPE: 'ประเภทงาน', 
      PENDING_TYPE: 'ประเภทงานค้าง', 
      PENDING_DESC: 'รายละเอียดงานค้าง', 
      DATE_RECV: 'วันที่รับงาน', 
      DURATION: 'ระยะเวลางานค้าง (เดือน)', 
      SENDER: 'ผู้ส่งงาน', 
      RESPONSIBLE: 'ผู้รับผิดชอบงาน', 
      STATUS: 'สถานะ', 
      APPROVER: 'ผู้อนุมัติ', 
      CLOSE_DATE: 'วันที่ปิดงาน', 
      DEPT: 'แผนก', 
      ATTACH: 'เอกสารแนบ' 
    },
    OPERATIONS: { 
      ID: 'ปฏิบัติงาน_ID', 
      JOB_ID: 'เลขงาน',    
      SEQ: 'ครั้งที่',
      WORKER: 'ผู้ออกปฏิบัติงาน', 
      START_DATE: 'วันที่ออกปฏิบัติงาน',
      END_DATE: 'วันที่กลับจากปฏิบัติงาน',
      LOCATION: 'สถานที่ปฏิบัติงาน', 
      REMARK: 'หมายเหตุ' 
    },
    PARTS: { 
      ID: 'ID',           
      JOB_ID: 'เลขงาน',    
      SEQ: 'ลำดับ',
      TYPE: 'ชนิด',
      DATE: 'วันที่เบิกอะไหล่',
      VENDOR: 'ผู้ขาย/รับจ้าง',
      APPROVE_DATE: 'วันที่อนุมัติจัดซื้อ/ว่าจ้าง',
      DELIVERY_DATE: 'วันที่ร้านส่งของ',
      INVOICE_NO: 'เลขที่ใบสำคัญ',
      DUE_DATE: 'กำหนดส่งมอบ',
      TOTAL_INC_VAT: 'จำนวนเงิน (รวมภาษี)',
      TOTAL_EXC_VAT: 'จำนวนเงิน (ไม่รวมภาษี)',
      ITEM_COUNT: 'จำนวนรายการ',
      ATTACH: 'เอกสารแนบ'
    }
  }
};

// --- CORE UTILS ---

function _findColumnIndex(headers, possibleNames) {
  for (let name of possibleNames) {
    const idx = headers.indexOf(name);
    if (idx !== -1) return idx;
  }
  return -1;
}

let _dbInstance = null;
function _getDb() {
  if (_dbInstance) return _dbInstance;
  _dbInstance = SpreadsheetApp.openById(SPREADSHEET_ID);
  return _dbInstance;
}

/**
 * ฟังก์ชัน: ดึงข้อมูลแบบ Filter เฉพาะแถวที่ต้องการ
 */
function _getFilteredData(sheetName, filterColumnName, filterValue) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    
    const data = sheet.getDataRange().getDisplayValues();
    if (data.length < 2) return [];
    
    const headers = data[0].map(h => String(h || '').trim());
    const filterIdx = headers.indexOf(filterColumnName);
    if (filterIdx === -1) return [];

    const targetValue = String(filterValue).trim();
    const results = [];

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][filterIdx]).trim() === targetValue) {
        let obj = {};
        headers.forEach((header, index) => {
          obj[header] = String(data[i][index] || '').trim();
        });
        results.push(obj);
      }
    }
    return results;
  } catch (e) {
    Logger.log("Error filtering " + sheetName + ": " + e.toString());
    return [];
  }
}

/**
 * อ่านข้อมูลจาก Sheet และแปลงเป็น Array of Objects
 */
function _getDataAsObjects(sheetName) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    
    const data = sheet.getDataRange().getDisplayValues();
    if (data.length < 2) return [];
    
    const headers = data[0].map(h => String(h || '').trim());
    const rows = data.slice(1);
    
    return rows.map(row => {
      let obj = {};
      headers.forEach((header, index) => {
        if (header) {
          obj[header] = index < row.length ? String(row[index] || '').trim() : ''; 
        }
      });
      return obj;
    });
  } catch (e) {
    Logger.log("Error reading " + sheetName + ": " + e.toString());
    return [];
  }
}

function _getCachedUsers() {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'USERS_DATA_V1';
  const cached = cache.get(cacheKey);
  if (cached) return JSON.parse(cached);
  const users = _getDataAsObjects(DB_CONFIG.SHEET_NAMES.USERS);
  if (users.length > 0) { try { cache.put(cacheKey, JSON.stringify(users), 600); } catch(e) {} }
  return users;
}

// --- API HANDLERS ---

function doGet(e) {
  return createJsonResponse({ 
    status: 'success', 
    message: 'PEA Mechanical API is running.' 
  });
}

function doPost(e) {
  try {
    const params = JSON.parse(e.postData.contents);
    const action = params.action;
    const result = handleRequest(action, params);
    return createJsonResponse(result);
  } catch (error) { 
    return createJsonResponse({ status: 'error', message: error.toString() }); 
  }
}

function handleRequest(action, params) {
  switch (action) {
    case 'login': return loginUser(params.username, params.pass);
    case 'getAllJobs': return getAllJobs();
    case 'getJobDetail': return getJobDetailWithRelations(params.jobId);
    case 'updateJobStatus': return updateJobStatus(params.jobId, params.status);
    case 'updateJobDetails': return updateJobDetails(params.jobId, params.data);
    case 'getAllUsers': return getAllUsers();
    case 'getFullSyncData': return getFullSyncData();
    case 'updateUser': return updateUser(params.userId, params.data);
    case 'createJob': return createNewJob(params.data);
    case 'saveOperation': return saveOperation(params.jobId, params.data);
    case 'deleteOperation': return deleteOperation(params.opId);
    case 'savePart': return savePart(params.jobId, params.data);
    case 'deletePart': return deletePart(params.partId);
    case 'uploadFile': return uploadFile(params.fileData, params.fileName, params.mimeType);
    default: return { status: 'error', message: 'Unknown action' };
  }
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// --- BUSINESS LOGIC ---

function loginUser(username, password) {
  const users = _getCachedUsers(); 
  const COLS = DB_CONFIG.COLUMNS.USERS;
  const foundUser = users.find(u => u[COLS.ID] === String(username) && u[COLS.PASS] === String(password));
  
  if (foundUser) {
    let systemRole = 'Staff';
    const level = String(foundUser[COLS.ROLE] || '').toLowerCase();
    const dept = foundUser[COLS.DEPT];
    if (level.includes('admin')) systemRole = 'Admin';
    else if (level.includes('manager') || level.includes('หัวหน้า')) systemRole = 'Approver';
    return { status: 'success', user: { id: foundUser[COLS.ID], name: foundUser[COLS.NAME], role: systemRole, dept, position: foundUser[COLS.POS], avatar: foundUser[COLS.IMG] } };
  }
  return { status: 'error', message: 'รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง' };
}

function getAllJobs() {
  const rawJobs = _getDataAsObjects(DB_CONFIG.SHEET_NAMES.JOBS);
  const rawUsers = _getCachedUsers();
  const COLS = DB_CONFIG.COLUMNS.JOBS;
  const USER_COLS = DB_CONFIG.COLUMNS.USERS;
  
  const userMap = {};
  rawUsers.forEach(u => { 
    userMap[u[USER_COLS.ID]] = { name: u[USER_COLS.NAME], avatar: u[USER_COLS.IMG] }; 
  });

  const jobs = rawJobs.filter(j => j[COLS.ID]).map(job => {
    const respId = String(job[COLS.RESPONSIBLE] || '').trim();
    return {
      id: job[COLS.ID], 
      desc: job[COLS.DESC], 
      jobType: job[COLS.JOB_TYPE],
      pendingType: job[COLS.PENDING_TYPE] || '-', 
      pendingDesc: job[COLS.PENDING_DESC] || '-',
      date: job[COLS.DATE_RECV], 
      duration: job[COLS.DURATION] || '0',
      sender: job[COLS.SENDER], 
      status: job[COLS.STATUS] || 'รอดำเนินการ',
      closeDate: job[COLS.CLOSE_DATE], 
      dept: job[COLS.DEPT],
      responsible: { id: respId, name: userMap[respId]?.name || respId || '-', avatar: userMap[respId]?.avatar }
    };
  });
  return { status: 'success', data: jobs.reverse() };
}

function getFullSyncData() {
  try {
    const jobsRes = getAllJobs();
    if (jobsRes.status !== 'success') return jobsRes;

    const rawUsers = _getCachedUsers();
    const USER_COLS = DB_CONFIG.COLUMNS.USERS;
    const userMap = {};
    rawUsers.forEach(u => { 
      userMap[String(u[USER_COLS.ID]).trim()] = { name: u[USER_COLS.NAME], avatar: u[USER_COLS.IMG] }; 
    });

    const OP_COLS = DB_CONFIG.COLUMNS.OPERATIONS;
    const allOpsRaw = _getDataAsObjects(DB_CONFIG.SHEET_NAMES.OPERATIONS);
    const opHeaders = allOpsRaw.length > 0 ? Object.keys(allOpsRaw[0]) : [];
    
    const opIdHeader = _findColumnIndex(opHeaders, [OP_COLS.ID, 'ID', 'id', 'Id', 'ปฏิบัติงาน_ID']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.ID, 'ID', 'id', 'Id', 'ปฏิบัติงาน_ID'])] : OP_COLS.ID;
    const opJobIdHeader = _findColumnIndex(opHeaders, [OP_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน'])] : OP_COLS.JOB_ID;
    const opSeqHeader = _findColumnIndex(opHeaders, [OP_COLS.SEQ, 'Seq', 'ครั้งที่']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.SEQ, 'Seq', 'ครั้งที่'])] : OP_COLS.SEQ;
    const opWorkerHeader = _findColumnIndex(opHeaders, [OP_COLS.WORKER, 'Worker', 'Workers', 'ผู้ออกปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.WORKER, 'Worker', 'Workers', 'ผู้ออกปฏิบัติงาน'])] : OP_COLS.WORKER;
    const opStartHeader = _findColumnIndex(opHeaders, [OP_COLS.START_DATE, 'StartDate', 'Start Date', 'วันที่ออกปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.START_DATE, 'StartDate', 'Start Date', 'วันที่ออกปฏิบัติงาน'])] : OP_COLS.START_DATE;
    const opEndHeader = _findColumnIndex(opHeaders, [OP_COLS.END_DATE, 'EndDate', 'End Date', 'วันที่กลับจากปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.END_DATE, 'EndDate', 'End Date', 'วันที่กลับจากปฏิบัติงาน'])] : OP_COLS.END_DATE;
    const opLocHeader = _findColumnIndex(opHeaders, [OP_COLS.LOCATION, 'Location', 'สถานที่ปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.LOCATION, 'Location', 'สถานที่ปฏิบัติงาน'])] : OP_COLS.LOCATION;
    const opRemarkHeader = _findColumnIndex(opHeaders, [OP_COLS.REMARK, 'Remark', 'หมายเหตุ']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.REMARK, 'Remark', 'หมายเหตุ'])] : OP_COLS.REMARK;

    const allOps = allOpsRaw.map(op => {
      const workerIds = (op[opWorkerHeader] || '').split(',').map(s => s.trim()).filter(s => s);
      const workers = workerIds.map(wid => ({ 
        id: wid, 
        name: userMap[wid]?.name || wid, 
        imgPath: userMap[wid]?.avatar || '' 
      }));
      return { 
        jobId: op[opJobIdHeader],
        id: op[opIdHeader], 
        seq: op[opSeqHeader], 
        startDate: op[opStartHeader], 
        endDate: op[opEndHeader], 
        workers: workers, 
        location: op[opLocHeader], 
        remark: op[opRemarkHeader] 
      };
    });

    const PART_COLS = DB_CONFIG.COLUMNS.PARTS;
    const allPartsRaw = _getDataAsObjects(DB_CONFIG.SHEET_NAMES.PARTS);
    const partHeaders = allPartsRaw.length > 0 ? Object.keys(allPartsRaw[0]) : [];
    
    const partIdHeader = _findColumnIndex(partHeaders, [PART_COLS.ID, 'ID', 'id', 'Id', 'อะไหล่_ID', 'Part_ID']) !== -1 ? partHeaders[_findColumnIndex(partHeaders, [PART_COLS.ID, 'ID', 'id', 'Id', 'อะไหล่_ID', 'Part_ID'])] : PART_COLS.ID;
    const partJobIdHeader = _findColumnIndex(partHeaders, [PART_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน']) !== -1 ? partHeaders[_findColumnIndex(partHeaders, [PART_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน'])] : PART_COLS.JOB_ID;

    const allParts = allPartsRaw.map(p => ({ 
      jobId: p[partJobIdHeader],
      id: p[partIdHeader], 
      seq: p[PART_COLS.SEQ],
      type: p[PART_COLS.TYPE],
      date: p[PART_COLS.DATE],
      vendor: p[PART_COLS.VENDOR],
      approveDate: p[PART_COLS.APPROVE_DATE],
      deliveryDate: p[PART_COLS.DELIVERY_DATE],
      invoiceNo: p[PART_COLS.INVOICE_NO],
      dueDate: p[PART_COLS.DUE_DATE],
      totalIncVat: parseFloat(p[PART_COLS.TOTAL_INC_VAT]) || 0,
      totalExcVat: parseFloat(p[PART_COLS.TOTAL_EXC_VAT]) || 0,
      itemCount: parseInt(p[PART_COLS.ITEM_COUNT]) || 0,
      attach: p[PART_COLS.ATTACH]
    }));

    return {
      status: 'success',
      data: {
        jobs: jobsRes.data,
        operations: allOps,
        parts: allParts
      }
    };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}

function getJobDetailWithRelations(jobId) {
  try {
    const targetId = String(jobId).trim();
    const rawJobs = _getDataAsObjects(DB_CONFIG.SHEET_NAMES.JOBS);
    const JOB_COLS = DB_CONFIG.COLUMNS.JOBS;
    const rawJob = rawJobs.find(j => String(j[JOB_COLS.ID]).trim() === targetId);
    
    if (!rawJob) return { status: 'error', message: 'ไม่พบข้อมูลงาน: ' + targetId };

    const rawUsers = _getCachedUsers();
    const USER_COLS = DB_CONFIG.COLUMNS.USERS;
    const userMap = {};
    rawUsers.forEach(u => { 
      userMap[String(u[USER_COLS.ID]).trim()] = { name: u[USER_COLS.NAME], avatar: u[USER_COLS.IMG] }; 
    });

    const respId = String(rawJob[JOB_COLS.RESPONSIBLE] || '').trim();

    const job = {
      id: rawJob[JOB_COLS.ID], 
      desc: rawJob[JOB_COLS.DESC], 
      jobType: rawJob[JOB_COLS.JOB_TYPE],
      pendingType: rawJob[JOB_COLS.PENDING_TYPE] || '-', 
      pendingDesc: rawJob[JOB_COLS.PENDING_DESC] || '-',
      date: rawJob[JOB_COLS.DATE_RECV], 
      duration: rawJob[JOB_COLS.DURATION] || '0',
      sender: rawJob[JOB_COLS.SENDER], 
      status: rawJob[JOB_COLS.STATUS] || 'รอดำเนินการ',
      closeDate: rawJob[JOB_COLS.CLOSE_DATE], 
      dept: rawJob[JOB_COLS.DEPT],
      responsible: { 
        id: respId, 
        name: userMap[respId]?.name || respId || '-', 
        avatar: userMap[respId]?.avatar 
      }
    };

    const OP_COLS = DB_CONFIG.COLUMNS.OPERATIONS;
    const opSheet = _getDb().getSheetByName(DB_CONFIG.SHEET_NAMES.OPERATIONS);
    const opHeaders = opSheet ? opSheet.getRange(1, 1, 1, opSheet.getLastColumn()).getValues()[0].map(h => h.trim()) : [];
    
    const opJobIdHeaderName = _findColumnIndex(opHeaders, [OP_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน'])] : OP_COLS.JOB_ID;
    const opIdHeaderName = _findColumnIndex(opHeaders, [OP_COLS.ID, 'ID', 'id', 'Id', 'ปฏิบัติงาน_ID']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.ID, 'ID', 'id', 'Id', 'ปฏิบัติงาน_ID'])] : OP_COLS.ID;
    const opSeqHeaderName = _findColumnIndex(opHeaders, [OP_COLS.SEQ, 'Seq', 'ครั้งที่']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.SEQ, 'Seq', 'ครั้งที่'])] : OP_COLS.SEQ;
    const opWorkerHeaderName = _findColumnIndex(opHeaders, [OP_COLS.WORKER, 'Worker', 'Workers', 'ผู้ออกปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.WORKER, 'Worker', 'Workers', 'ผู้ออกปฏิบัติงาน'])] : OP_COLS.WORKER;
    const opStartHeaderName = _findColumnIndex(opHeaders, [OP_COLS.START_DATE, 'StartDate', 'Start Date', 'วันที่ออกปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.START_DATE, 'StartDate', 'Start Date', 'วันที่ออกปฏิบัติงาน'])] : OP_COLS.START_DATE;
    const opEndHeaderName = _findColumnIndex(opHeaders, [OP_COLS.END_DATE, 'EndDate', 'End Date', 'วันที่กลับจากปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.END_DATE, 'EndDate', 'End Date', 'วันที่กลับจากปฏิบัติงาน'])] : OP_COLS.END_DATE;
    const opLocHeaderName = _findColumnIndex(opHeaders, [OP_COLS.LOCATION, 'Location', 'สถานที่ปฏิบัติงาน']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.LOCATION, 'Location', 'สถานที่ปฏิบัติงาน'])] : OP_COLS.LOCATION;
    const opRemarkHeaderName = _findColumnIndex(opHeaders, [OP_COLS.REMARK, 'Remark', 'หมายเหตุ']) !== -1 ? opHeaders[_findColumnIndex(opHeaders, [OP_COLS.REMARK, 'Remark', 'หมายเหตุ'])] : OP_COLS.REMARK;

    const filteredOps = _getFilteredData(DB_CONFIG.SHEET_NAMES.OPERATIONS, opJobIdHeaderName, targetId);
    const ops = filteredOps.map(op => {
      const workerIds = (op[opWorkerHeaderName] || '').split(',').map(s => s.trim()).filter(s => s);
      const workers = workerIds.map(wid => ({ 
        id: wid, 
        name: userMap[wid]?.name || wid, 
        imgPath: userMap[wid]?.avatar || '' 
      }));

      return { 
        id: op[opIdHeaderName], 
        seq: op[opSeqHeaderName], 
        startDate: op[opStartHeaderName], 
        endDate: op[opEndHeaderName], 
        workers: workers, 
        location: op[opLocHeaderName], 
        remark: op[opRemarkHeaderName] 
      };
    });

    const PART_COLS = DB_CONFIG.COLUMNS.PARTS;
    const partSheet = _getDb().getSheetByName(DB_CONFIG.SHEET_NAMES.PARTS);
    const partHeaders = partSheet ? partSheet.getRange(1, 1, 1, partSheet.getLastColumn()).getValues()[0].map(h => h.trim()) : [];
    const partIdHeaderName = _findColumnIndex(partHeaders, [PART_COLS.ID, 'ID', 'id', 'Id', 'อะไหล่_ID', 'Part_ID']) !== -1 ? partHeaders[_findColumnIndex(partHeaders, [PART_COLS.ID, 'ID', 'id', 'Id', 'อะไหล่_ID', 'Part_ID'])] : PART_COLS.ID;
    const partJobIdHeaderName = _findColumnIndex(partHeaders, [PART_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน']) !== -1 ? partHeaders[_findColumnIndex(partHeaders, [PART_COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน'])] : PART_COLS.JOB_ID;

    const filteredParts = _getFilteredData(DB_CONFIG.SHEET_NAMES.PARTS, partJobIdHeaderName, targetId);
    const parts = filteredParts.map(p => ({ 
      id: p[partIdHeaderName], 
      seq: p[PART_COLS.SEQ],
      type: p[PART_COLS.TYPE],
      date: p[PART_COLS.DATE],
      vendor: p[PART_COLS.VENDOR],
      approveDate: p[PART_COLS.APPROVE_DATE],
      deliveryDate: p[PART_COLS.DELIVERY_DATE],
      invoiceNo: p[PART_COLS.INVOICE_NO],
      dueDate: p[PART_COLS.DUE_DATE],
      totalIncVat: parseFloat(p[PART_COLS.TOTAL_INC_VAT]) || 0,
      totalExcVat: parseFloat(p[PART_COLS.TOTAL_EXC_VAT]) || 0,
      itemCount: parseInt(p[PART_COLS.ITEM_COUNT]) || 0,
      attach: p[PART_COLS.ATTACH]
    }));
    
    return { 
      status: 'success', 
      data: { ...job, operations: ops, parts: parts } 
    };
  } catch (e) { 
    return { status: 'error', message: e.toString() }; 
  }
}

function updateJobStatus(jobId, newStatus) {
  const ss = _getDb();
  const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.JOBS);
  const data = sheet.getDataRange().getDisplayValues();
  const headers = data[0].map(h => h.trim());
  const COLS = DB_CONFIG.COLUMNS.JOBS;
  const idCol = headers.indexOf(COLS.ID);
  const statusCol = headers.indexOf(COLS.STATUS);
  const closeCol = headers.indexOf(COLS.CLOSE_DATE);
  
  if (idCol === -1 || statusCol === -1) return { status: 'error', message: 'Config error' };
  for (let i = 1; i < data.length; i++) {
    if (data[i][idCol].trim() === String(jobId).trim()) {
      sheet.getRange(i + 1, statusCol + 1).setValue(newStatus);
      if ((newStatus === 'ปิดงาน' || newStatus === 'เสร็จสิ้น') && closeCol > -1) {
        sheet.getRange(i + 1, closeCol + 1).setValue(new Date());
      }
      return { status: 'success' };
    }
  }
  return { status: 'error', message: 'Job not found' };
}

function updateJobDetails(jobId, updatedData) {
  const ss = _getDb();
  const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.JOBS);
  const data = sheet.getDataRange().getDisplayValues();
  const headers = data[0].map(h => h.trim());
  const COLS = DB_CONFIG.COLUMNS.JOBS;
  const idCol = headers.indexOf(COLS.ID);
  
  let row = -1;
  for (let i = 1; i < data.length; i++) { 
    if (data[i][idCol].trim() === String(jobId).trim()) { 
      row = i + 1; 
      break; 
    } 
  }
  if (row === -1) return { status: 'error', message: 'Job not found' };
  
  const map = { 
    desc: COLS.DESC, 
    jobType: COLS.JOB_TYPE, 
    dept: COLS.DEPT, 
    sender: COLS.SENDER, 
    pendingType: COLS.PENDING_TYPE, 
    pendingDesc: COLS.PENDING_DESC,
    responsible: COLS.RESPONSIBLE 
  };

  for (const [key, colName] of Object.entries(map)) {
    if (updatedData[key] !== undefined) {
      const idx = headers.indexOf(colName);
      if (idx > -1) sheet.getRange(row, idx + 1).setValue(updatedData[key]);
    }
  }
  return { status: 'success' };
}

function getAllUsers() {
  const users = _getDataAsObjects(DB_CONFIG.SHEET_NAMES.USERS);
  const COLS = DB_CONFIG.COLUMNS.USERS;
  return { status: 'success', data: users.map(u => ({ id: u[COLS.ID], password: u[COLS.PASS], name: u[COLS.NAME], role: u[COLS.ROLE], dept: u[COLS.DEPT], position: u[COLS.POS], avatar: u[COLS.IMG] })) };
}

function updateUser(userId, updatedData) {
  const ss = _getDb();
  const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.USERS);
  const data = sheet.getDataRange().getDisplayValues();
  const headers = data[0].map(h => h.trim());
  const COLS = DB_CONFIG.COLUMNS.USERS;
  const idCol = headers.indexOf(COLS.ID);
  
  let row = -1;
  for (let i = 1; i < data.length; i++) { if (data[i][idCol].trim() === String(userId).trim()) { row = i + 1; break; } }
  if (row === -1) return { status: 'error', message: 'User not found' };
  
  const map = { name: COLS.NAME, role: COLS.ROLE, dept: COLS.DEPT, position: COLS.POS, password: COLS.PASS, img: COLS.IMG };
  for (const [key, colName] of Object.entries(map)) {
    if (updatedData[key] !== undefined) {
      const idx = headers.indexOf(colName);
      if (idx > -1) sheet.getRange(row, idx + 1).setValue(updatedData[key]);
    }
  }
  CacheService.getScriptCache().remove('USERS_DATA_V1');
  return { status: 'success' };
}

function createNewJob(formData) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.JOBS);
    const lastRow = sheet.getLastRow();
    const year = (new Date().getFullYear() + 543).toString().substr(2);
    const newId = `${year}/${(lastRow).toString().padStart(4, '0')}`;
    
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => h.trim());
    const COLS = DB_CONFIG.COLUMNS.JOBS;
    
    const newRow = headers.map(h => {
      if (h === COLS.ID) return newId;
      if (h === COLS.STATUS) return formData.status || 'ระหว่างดำเนินการ';
      if (h === COLS.DATE_RECV) return new Date(); 
      if (h === COLS.DEPT) return formData.dept || '';
      if (h === COLS.SENDER) return formData.sender || '';
      if (h === COLS.DESC) return formData.desc || '';
      if (h === COLS.JOB_TYPE) return formData.jobType || '';
      if (h === COLS.RESPONSIBLE) return formData.responsibleId || '';
      if (h === COLS.APPROVER) return formData.approverId || '';
      return ''; 
    });
    
    sheet.appendRow(newRow);
    return { status: 'success', newJobId: newId };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}

function saveOperation(jobId, data) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.OPERATIONS);
    const dataRange = sheet.getDataRange().getDisplayValues();
    const headers = dataRange[0].map(h => h.trim());
    const COLS = DB_CONFIG.COLUMNS.OPERATIONS;
    
    const idCol = _findColumnIndex(headers, [COLS.ID, 'ID', 'id', 'Id', 'ปฏิบัติงาน ID']);
    const jobIdCol = _findColumnIndex(headers, [COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน']);
    const seqCol = _findColumnIndex(headers, [COLS.SEQ, 'Seq', 'ครั้งที่']);
    const workerCol = _findColumnIndex(headers, [COLS.WORKER, 'Worker', 'Workers', 'ผู้ออกปฏิบัติงาน']);
    const startCol = _findColumnIndex(headers, [COLS.START_DATE, 'StartDate', 'Start Date', 'วันที่ออกปฏิบัติงาน']);
    const endCol = _findColumnIndex(headers, [COLS.END_DATE, 'EndDate', 'End Date', 'วันที่กลับจากปฏิบัติงาน']);
    const locCol = _findColumnIndex(headers, [COLS.LOCATION, 'Location', 'สถานที่ปฏิบัติงาน']);
    const remarkCol = _findColumnIndex(headers, [COLS.REMARK, 'Remark', 'หมายเหตุ']);

    let row = -1;
    if (data.id && idCol !== -1) {
      for (let i = 1; i < dataRange.length; i++) {
        if (dataRange[i][idCol].trim() === String(data.id).trim()) {
          row = i + 1;
          break;
        }
      }
    }

    // บันทึกเป็นรหัสพนักงาน คั่นด้วยคอมม่า ตามรูปแบบ AppSheet
    // ใส่ ' นำหน้าเพื่อบังคับให้ Google Sheets มองเป็นข้อความ (ป้องกันการใส่คอมม่าหลักพันอัตโนมัติ)
    const workerIds = "'" + (data.workers || []).map(w => w.id).join(',');
    const opId = data.id || ("OP-" + new Date().getTime());

    if (row === -1) {
      let seq = 1;
      if (jobIdCol !== -1) {
        for (let i = 1; i < dataRange.length; i++) {
          if (dataRange[i][jobIdCol].trim() === String(jobId).trim()) {
            seq++;
          }
        }
      }

      const newRow = headers.map((h, idx) => {
        if (idx === idCol) return opId;
        if (idx === jobIdCol) return jobId;
        if (idx === seqCol) return seq;
        if (idx === workerCol) return workerIds;
        if (idx === startCol) return data.startDate;
        if (idx === endCol) return data.endDate || data.startDate;
        if (idx === locCol) return data.location;
        if (idx === remarkCol) return data.remark;
        return '';
      });
      sheet.appendRow(newRow);
    } else {
      if (idCol > -1) sheet.getRange(row, idCol + 1).setValue(opId);
      if (jobIdCol > -1) sheet.getRange(row, jobIdCol + 1).setValue(jobId);
      if (workerCol > -1) sheet.getRange(row, workerCol + 1).setValue(workerIds);
      if (startCol > -1) sheet.getRange(row, startCol + 1).setValue(data.startDate);
      if (endCol > -1) sheet.getRange(row, endCol + 1).setValue(data.endDate || data.startDate);
      if (locCol > -1) sheet.getRange(row, locCol + 1).setValue(data.location);
      if (remarkCol > -1) sheet.getRange(row, remarkCol + 1).setValue(data.remark);
    }

    return { status: 'success', data: { id: opId } };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}

function deleteOperation(opId) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.OPERATIONS);
    const data = sheet.getDataRange().getDisplayValues();
    const headers = data[0].map(h => h.trim());
    const COLS = DB_CONFIG.COLUMNS.OPERATIONS;
    const idCol = _findColumnIndex(headers, [COLS.ID, 'ID', 'id', 'Id', 'ปฏิบัติงาน ID']);
    
    if (idCol === -1) return { status: 'error', message: 'ไม่พบคอลัมน์ ID ในแผ่นงาน Operations' };
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][idCol].trim() === String(opId).trim()) {
        sheet.deleteRow(i + 1);
        return { status: 'success' };
      }
    }
    return { status: 'error', message: 'ไม่พบข้อมูลการปฏิบัติงานที่ต้องการลบ (ID: ' + opId + ')' };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}

function savePart(jobId, data) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.PARTS);
    const dataRange = sheet.getDataRange().getDisplayValues();
    const headers = dataRange[0].map(h => h.trim());
    const COLS = DB_CONFIG.COLUMNS.PARTS;
    
    const idCol = _findColumnIndex(headers, [COLS.ID, 'ID', 'id', 'Id', 'อะไหล่_ID', 'Part_ID']);
    const jobIdCol = _findColumnIndex(headers, [COLS.JOB_ID, 'JobID', 'Job ID', 'เลขงาน']);
    
    let row = -1;
    if (data.id && idCol !== -1) {
      for (let i = 1; i < dataRange.length; i++) {
        if (dataRange[i][idCol].trim() === String(data.id).trim()) {
          row = i + 1;
          break;
        }
      }
    }

    const partId = data.id || ("PART-" + new Date().getTime());

    if (row === -1) {
      const newRow = headers.map((h, idx) => {
        if (idx === idCol) return partId;
        if (idx === jobIdCol) return jobId;
        if (h === COLS.SEQ) return data.seq;
        if (h === COLS.TYPE) return data.type;
        if (h === COLS.DATE) return data.date;
        if (h === COLS.VENDOR) return data.vendor;
        if (h === COLS.APPROVE_DATE) return data.approveDate;
        if (h === COLS.DELIVERY_DATE) return data.deliveryDate;
        if (h === COLS.INVOICE_NO) return data.invoiceNo;
        if (h === COLS.DUE_DATE) return data.dueDate;
        if (h === COLS.TOTAL_INC_VAT) return data.totalIncVat;
        if (h === COLS.TOTAL_EXC_VAT) return data.totalExcVat;
        if (h === COLS.ITEM_COUNT) return data.itemCount;
        if (h === COLS.ATTACH) return data.attach;
        return '';
      });
      sheet.appendRow(newRow);
    } else {
      const map = {
        [COLS.SEQ]: data.seq,
        [COLS.TYPE]: data.type,
        [COLS.DATE]: data.date,
        [COLS.VENDOR]: data.vendor,
        [COLS.APPROVE_DATE]: data.approveDate,
        [COLS.DELIVERY_DATE]: data.deliveryDate,
        [COLS.INVOICE_NO]: data.invoiceNo,
        [COLS.DUE_DATE]: data.dueDate,
        [COLS.TOTAL_INC_VAT]: data.totalIncVat,
        [COLS.TOTAL_EXC_VAT]: data.totalExcVat,
        [COLS.ITEM_COUNT]: data.itemCount,
        [COLS.ATTACH]: data.attach
      };
      for (const [colName, val] of Object.entries(map)) {
        const idx = headers.indexOf(colName);
        if (idx > -1) sheet.getRange(row, idx + 1).setValue(val);
      }
      if (idCol > -1) sheet.getRange(row, idCol + 1).setValue(partId);
      if (jobIdCol > -1) sheet.getRange(row, jobIdCol + 1).setValue(jobId);
    }

    return { status: 'success', data: { id: partId } };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}

function deletePart(partId) {
  try {
    const ss = _getDb();
    const sheet = ss.getSheetByName(DB_CONFIG.SHEET_NAMES.PARTS);
    const data = sheet.getDataRange().getDisplayValues();
    const headers = data[0].map(h => h.trim());
    const COLS = DB_CONFIG.COLUMNS.PARTS;
    const idCol = _findColumnIndex(headers, [COLS.ID, 'ID', 'id', 'Id', 'อะไหล่_ID', 'Part_ID']);
    
    if (idCol === -1) return { status: 'error', message: 'ไม่พบคอลัมน์ ID ในแผ่นงานเบิกอะไหล่' };
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][idCol].trim() === String(partId).trim()) {
        sheet.deleteRow(i + 1);
        return { status: 'success' };
      }
    }
    return { status: 'error', message: 'ไม่พบข้อมูลที่ต้องการลบ (ID: ' + partId + ')' };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}

function uploadFile(fileData, fileName, mimeType) {
  try {
    const folderName = "JobAttachments";
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const parentFolder = DriveApp.getFileById(ss.getId()).getParents().next();
    
    let folder;
    const folders = parentFolder.getFoldersByName(folderName);
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = parentFolder.createFolder(folderName);
    }
    
    const decodedData = Utilities.base64Decode(fileData);
    const blob = Utilities.newBlob(decodedData, mimeType, fileName);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return { 
      status: 'success', 
      data: { 
        url: file.getUrl(),
        id: file.getId()
      } 
    };
  } catch (e) {
    return { status: 'error', message: e.toString() };
  }
}
