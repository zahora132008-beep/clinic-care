/* ============================================================
   Clinic Care — data layer  (js/store.js)
   One module for every entity of the system: User, Patient,
   Doctor, Department, Appointment, MedicalRecord.
   Every page reads and writes only through window.DB.
   Storage: browser localStorage, so it runs from the file
   system (file://) and on GitHub Pages with no server.
   ============================================================ */
(function () {
  'use strict';

  var DB_KEY = 'cliniccare.db.v2';
  var SESSION_KEY = 'cliniccare.session.v1';
  var SCHEMA = 2;

  /* primary keys and id formats for every entity */
  var ENTITIES = {
    users:        { pk: 'user_id',        prefix: 'US-', pad: 2, start: 1 },
    patients:     { pk: 'patient_id',     prefix: 'PT-', pad: 4, start: 1001 },
    doctors:      { pk: 'doctor_id',      prefix: 'DR-', pad: 3, start: 1 },
    departments:  { pk: 'department_id',  prefix: 'DP-', pad: 2, start: 1 },
    appointments: { pk: 'appointment_id', prefix: 'AP-', pad: 4, start: 1001 },
    records:      { pk: 'record_id',      prefix: 'MR-', pad: 4, start: 1001 }
  };

  /* role permissions: which pages, and which actions per entity */
  var PERMS = {
    admin: {
      label: 'Administrator',
      pages: ['dashboard', 'patients', 'appointments', 'doctors', 'records'],
      patients:     ['read', 'create', 'update', 'delete'],
      doctors:      ['read', 'create', 'update', 'delete'],
      departments:  ['read', 'create', 'update', 'delete'],
      appointments: ['read', 'create', 'update', 'delete'],
      records:      ['read', 'create', 'update', 'delete']
    },
    doctor: {
      label: 'Doctor',
      pages: ['dashboard', 'patients', 'appointments', 'doctors', 'records'],
      patients:     ['read'],
      doctors:      ['read'],
      departments:  ['read'],
      appointments: ['read', 'update'],
      records:      ['read', 'create', 'update', 'delete']
    },
    receptionist: {
      label: 'Receptionist',
      pages: ['dashboard', 'patients', 'appointments', 'doctors'],
      patients:     ['read', 'create', 'update'],
      doctors:      ['read'],
      departments:  ['read'],
      appointments: ['read', 'create', 'update'],
      records:      []
    }
  };

  /* ---------- storage (with in-memory fallback) ---------- */
  var storageOk = true;
  var mem = {};
  function getItem(k) {
    if (storageOk) { try { return window.localStorage.getItem(k); } catch (e) { storageOk = false; } }
    return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
  }
  function setItem(k, v) {
    if (storageOk) { try { window.localStorage.setItem(k, v); return; } catch (e) { storageOk = false; } }
    mem[k] = v;
  }
  function removeItem(k) {
    if (storageOk) { try { window.localStorage.removeItem(k); return; } catch (e) { storageOk = false; } }
    delete mem[k];
  }

  /* ---------- seed data ---------- */
  function seed() {
    var users = [
      { user_id: 'US-01', username: 'admin', password: 'admin123', name: 'Dr. Sarah Ahmed', role: 'admin', doctor_id: 'DR-001' },
      { user_id: 'US-02', username: 'doctor', password: 'doctor123', name: 'Dr. Michael Chen', role: 'doctor', doctor_id: 'DR-002' },
      { user_id: 'US-03', username: 'reception', password: 'reception123', name: 'Nour Hassan', role: 'receptionist', doctor_id: null }
    ];

    var departments = [
      { department_id: 'DP-01', name: 'General Medicine', head: 'Dr. Sarah Ahmed', floor: 'Ground floor', phone: '+1 202 555 0101', description: 'Checkups, follow-ups and internal medicine.' },
      { department_id: 'DP-02', name: 'Dentistry', head: 'Dr. Michael Chen', floor: '1st floor', phone: '+1 202 555 0102', description: 'Dental care, cleaning and oral surgery.' },
      { department_id: 'DP-03', name: 'Dermatology', head: 'Dr. Emily Carter', floor: '1st floor', phone: '+1 202 555 0103', description: 'Skin, hair and allergy clinics.' },
      { department_id: 'DP-04', name: 'Cardiology', head: 'Dr. James Wilson', floor: '2nd floor', phone: '+1 202 555 0104', description: 'Heart screening and cardiology consults.' },
      { department_id: 'DP-05', name: 'Pediatrics', head: 'Dr. Layla Mansour', floor: '2nd floor', phone: '+1 202 555 0105', description: 'Child health, vaccination and growth checks.' }
    ];

    var doctors = [
      { doctor_id: 'DR-001', name: 'Dr. Sarah Ahmed', specialty: 'General Physician', department: 'General Medicine', phone: '+1 202 555 0110', email: 'sarah.ahmed@cliniccare.test', experience: 8, rating: 4.9, availability: 'Available', photo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=500&h=260&fit=crop&crop=faces' },
      { doctor_id: 'DR-002', name: 'Dr. Michael Chen', specialty: 'Dental Specialist', department: 'Dentistry', phone: '+1 202 555 0111', email: 'michael.chen@cliniccare.test', experience: 12, rating: 4.8, availability: 'Available', photo: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=500&h=260&fit=crop&crop=faces' },
      { doctor_id: 'DR-003', name: 'Dr. Emily Carter', specialty: 'Dermatologist', department: 'Dermatology', phone: '+1 202 555 0112', email: 'emily.carter@cliniccare.test', experience: 6, rating: 4.9, availability: 'In consultation', photo: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=500&h=260&fit=crop&crop=faces' },
      { doctor_id: 'DR-004', name: 'Dr. James Wilson', specialty: 'Cardiologist', department: 'Cardiology', phone: '+1 202 555 0113', email: 'james.wilson@cliniccare.test', experience: 10, rating: 4.7, availability: 'Available', photo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=500&h=260&fit=crop&crop=faces' },
      { doctor_id: 'DR-005', name: 'Dr. Layla Mansour', specialty: 'Pediatrician', department: 'Pediatrics', phone: '+1 202 555 0114', email: 'layla.mansour@cliniccare.test', experience: 7, rating: 4.9, availability: 'Available', photo: 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=500&h=260&fit=crop&crop=faces' },
      { doctor_id: 'DR-006', name: 'Dr. Omar Farouk', specialty: 'Orthopedic Surgeon', department: 'General Medicine', phone: '+1 202 555 0115', email: 'omar.farouk@cliniccare.test', experience: 14, rating: 4.6, availability: 'Off duty', photo: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=500&h=260&fit=crop&crop=faces' }
    ];

    var patients = [
      { patient_id: 'PT-1024', name: 'Olivia Rhye', gender: 'Female', age: 29, phone: '+1 202 555 0148', blood_type: 'O+', insurance: 'Blue Cross', status: 'Active', last_visit: '2026-12-16', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces', created_at: '2026-12-02' },
      { patient_id: 'PT-1023', name: 'Phoenix Baker', gender: 'Male', age: 34, phone: '+1 202 555 0192', blood_type: 'A-', insurance: 'AXA Health', status: 'Active', last_visit: '2026-12-15', photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces', created_at: '2026-11-19' },
      { patient_id: 'PT-1022', name: 'Lana Steiner', gender: 'Female', age: 41, phone: '+1 202 555 0163', blood_type: 'B+', insurance: 'Self-paying', status: 'Pending', last_visit: '2026-12-12', photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces', created_at: '2026-10-30' },
      { patient_id: 'PT-1021', name: 'Demi Wilkinson', gender: 'Female', age: 26, phone: '+1 202 555 0127', blood_type: 'AB+', insurance: 'MetLife', status: 'Active', last_visit: '2026-12-10', photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop&crop=faces', created_at: '2026-09-14' },
      { patient_id: 'PT-1020', name: 'Candice Wu', gender: 'Female', age: 37, phone: '+1 202 555 0134', blood_type: 'O-', insurance: 'Blue Cross', status: 'Active', last_visit: '2026-12-17', photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=faces', created_at: '2026-12-08' },
      { patient_id: 'PT-1019', name: 'Natali Craig', gender: 'Female', age: 52, phone: '+1 202 555 0177', blood_type: 'A+', insurance: 'Cigna', status: 'Active', last_visit: '2026-12-09', photo: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=100&h=100&fit=crop&crop=faces', created_at: '2026-08-22' },
      { patient_id: 'PT-1018', name: 'Drew Cano', gender: 'Male', age: 45, phone: '+1 202 555 0155', blood_type: 'B-', insurance: 'Self-paying', status: 'Inactive', last_visit: '2026-07-04', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces', created_at: '2026-05-11' },
      { patient_id: 'PT-1017', name: 'Orlando Diggs', gender: 'Male', age: 31, phone: '+1 202 555 0119', blood_type: 'O+', insurance: 'AXA Health', status: 'Active', last_visit: '2026-12-14', photo: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=100&h=100&fit=crop&crop=faces', created_at: '2026-12-01' },
      { patient_id: 'PT-1016', name: 'Andi Lane', gender: 'Female', age: 23, phone: '+1 202 555 0166', blood_type: 'A+', insurance: 'MetLife', status: 'Pending', last_visit: '2026-11-28', photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop&crop=faces', created_at: '2026-11-02' },
      { patient_id: 'PT-1015', name: 'Kate Morrison', gender: 'Female', age: 38, phone: '+1 202 555 0188', blood_type: 'AB-', insurance: 'Cigna', status: 'Active', last_visit: '2026-12-11', photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=100&h=100&fit=crop&crop=faces', created_at: '2026-06-19' }
    ];

    var appointments = [
      { appointment_id: 'AP-1014', patient_id: 'PT-1024', doctor_id: 'DR-001', date: '2026-12-18', time: '09:00', reason: 'General checkup', status: 'Confirmed' },
      { appointment_id: 'AP-1013', patient_id: 'PT-1023', doctor_id: 'DR-002', date: '2026-12-18', time: '10:30', reason: 'Dental care', status: 'Waiting' },
      { appointment_id: 'AP-1012', patient_id: 'PT-1022', doctor_id: 'DR-003', date: '2026-12-18', time: '11:15', reason: 'Consultation', status: 'Confirmed' },
      { appointment_id: 'AP-1011', patient_id: 'PT-1021', doctor_id: 'DR-001', date: '2026-12-18', time: '13:00', reason: 'Follow-up', status: 'Cancelled' },
      { appointment_id: 'AP-1010', patient_id: 'PT-1020', doctor_id: 'DR-004', date: '2026-12-18', time: '15:30', reason: 'Heart screening', status: 'Confirmed' },
      { appointment_id: 'AP-1009', patient_id: 'PT-1019', doctor_id: 'DR-003', date: '2026-12-19', time: '09:30', reason: 'Skin allergy', status: 'Confirmed' },
      { appointment_id: 'AP-1008', patient_id: 'PT-1017', doctor_id: 'DR-002', date: '2026-12-19', time: '11:00', reason: 'Tooth extraction', status: 'Confirmed' },
      { appointment_id: 'AP-1007', patient_id: 'PT-1016', doctor_id: 'DR-005', date: '2026-12-20', time: '10:00', reason: 'Vaccination', status: 'Waiting' },
      { appointment_id: 'AP-1006', patient_id: 'PT-1015', doctor_id: 'DR-001', date: '2026-12-20', time: '12:30', reason: 'Blood pressure review', status: 'Confirmed' },
      { appointment_id: 'AP-1005', patient_id: 'PT-1024', doctor_id: 'DR-004', date: '2026-12-16', time: '09:00', reason: 'Cardiology consult', status: 'Completed' },
      { appointment_id: 'AP-1004', patient_id: 'PT-1023', doctor_id: 'DR-001', date: '2026-12-15', time: '10:15', reason: 'Fever and sore throat', status: 'Completed' },
      { appointment_id: 'AP-1003', patient_id: 'PT-1020', doctor_id: 'DR-003', date: '2026-12-17', time: '14:00', reason: 'Acne treatment', status: 'Completed' },
      { appointment_id: 'AP-1002', patient_id: 'PT-1018', doctor_id: 'DR-006', date: '2026-12-21', time: '16:00', reason: 'Knee pain', status: 'Cancelled' },
      { appointment_id: 'AP-1001', patient_id: 'PT-1019', doctor_id: 'DR-005', date: '2026-12-22', time: '11:45', reason: 'Child growth check', status: 'Waiting' }
    ];

    var records = [
      { record_id: 'MR-1008', patient_id: 'PT-1024', doctor_id: 'DR-004', date: '2026-12-16', diagnosis: 'Mild hypertension', treatment: 'Low-sodium diet, 5 mg amlodipine once daily', notes: 'BP 138/88. Recheck in four weeks, keep a home log.', appointment_id: 'AP-1005' },
      { record_id: 'MR-1007', patient_id: 'PT-1023', doctor_id: 'DR-001', date: '2026-12-15', diagnosis: 'Acute pharyngitis', treatment: 'Paracetamol, warm fluids, rest for three days', notes: 'No antibiotics needed. Return if fever passes 39C.', appointment_id: 'AP-1004' },
      { record_id: 'MR-1006', patient_id: 'PT-1020', doctor_id: 'DR-003', date: '2026-12-17', diagnosis: 'Moderate acne vulgaris', treatment: 'Topical adapalene at night, SPF 50 every morning', notes: 'Review in six weeks. Avoid picking; scarring risk is low.', appointment_id: 'AP-1003' },
      { record_id: 'MR-1005', patient_id: 'PT-1022', doctor_id: 'DR-003', date: '2026-12-12', diagnosis: 'Contact dermatitis', treatment: 'Hydrocortisone 1% cream for seven days', notes: 'Likely reaction to a new detergent. Patch test if it repeats.', appointment_id: null },
      { record_id: 'MR-1004', patient_id: 'PT-1021', doctor_id: 'DR-001', date: '2026-12-10', diagnosis: 'Iron deficiency anaemia', treatment: 'Ferrous sulfate 200 mg daily with vitamin C', notes: 'Haemoglobin 10.4. Repeat blood count in eight weeks.', appointment_id: null },
      { record_id: 'MR-1003', patient_id: 'PT-1019', doctor_id: 'DR-005', date: '2026-12-09', diagnosis: 'Routine child vaccination', treatment: 'MMR booster administered', notes: 'No reaction in the clinic. Parent advised on mild fever.', appointment_id: null },
      { record_id: 'MR-1002', patient_id: 'PT-1017', doctor_id: 'DR-002', date: '2026-12-14', diagnosis: 'Dental caries, lower right molar', treatment: 'Composite filling, fluoride varnish', notes: 'Two more cavities to watch. Cleaning every six months.', appointment_id: null },
      { record_id: 'MR-1001', patient_id: 'PT-1015', doctor_id: 'DR-001', date: '2026-12-11', diagnosis: 'Migraine without aura', treatment: 'Sumatriptan at onset, trigger diary', notes: 'Two episodes a month. Follow up if frequency increases.', appointment_id: null }
    ];

    return { schema: SCHEMA, seeded_at: new Date().toISOString(), users: users, departments: departments, doctors: doctors, patients: patients, appointments: appointments, records: records };
  }

  /* ---------- state ---------- */
  var db = null;
  var listeners = [];

  var COLLECTIONS = ['users', 'departments', 'doctors', 'patients', 'appointments', 'records'];

  function isArr(x) { return Array.isArray(x); }

  /* A stored database is only trusted when every collection is a real array
     with something in it. Anything else (first visit, an older schema, a
     half-written or emptied store) is repaired from the seed instead of being
     rendered as an empty clinic. */
  function isEmptyStore(d) {
    return COLLECTIONS.every(function (c) { return isArr(d[c]) && d[c].length === 0; });
  }

  function load() {
    var parsed = null;
    var raw = getItem(DB_KEY);
    if (raw) {
      try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    }
    if (!parsed || typeof parsed !== 'object' || isArr(parsed) || isEmptyStore(parsed)) {
      db = seed();
      persist();
      return;
    }
    var fresh = null;
    COLLECTIONS.forEach(function (c) {
      if (!isArr(parsed[c])) { fresh = fresh || seed(); parsed[c] = fresh[c]; }
    });
    if (!isArr(parsed.users) || !parsed.users.length) { fresh = fresh || seed(); parsed.users = fresh.users; }
    parsed.schema = SCHEMA;
    db = parsed;
    persist();
  }
  function persist() { setItem(DB_KEY, JSON.stringify(db)); }
  function emit(what) {
    listeners.forEach(function (fn) { try { fn(what); } catch (e) { /* keep other listeners alive */ } });
    try { document.dispatchEvent(new CustomEvent('db:change', { detail: { what: what } })); } catch (e) {}
  }

  function rows(entity) {
    if (!db) load();
    if (!db[entity]) db[entity] = [];
    return db[entity];
  }

  function nextId(entity) {
    var meta = ENTITIES[entity];
    var list = rows(entity);
    var max = meta.start - 1;
    list.forEach(function (r) {
      var n = parseInt(String(r[meta.pk] || '').replace(/\D+/g, ''), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    var nxt = max + 1;
    var out = String(nxt);
    while (out.length < meta.pad) out = '0' + out;
    return meta.prefix + out;
  }

  /* ---------- public API ---------- */
  var DB = {
    ENTITIES: ENTITIES,
    PERMS: PERMS,
    get storageOk() { return storageOk; },

    init: function () {
      try { if (!db) load(); } catch (e) { db = seed(); }
      if (!db) db = seed();
      return DB;
    },

    all: function (entity) { return rows(entity).slice(); },
    get: function (entity, id) {
      var meta = ENTITIES[entity];
      return rows(entity).filter(function (r) { return r[meta.pk] === id; })[0] || null;
    },
    id: function (entity) { return nextId(entity); },

    insert: function (entity, obj) {
      var meta = ENTITIES[entity];
      var row = Object.assign({}, obj);
      if (!row[meta.pk]) row[meta.pk] = nextId(entity);
      rows(entity).push(row);
      persist(); emit(entity + ':insert');
      return row;
    },
    update: function (entity, id, patch) {
      var meta = ENTITIES[entity];
      var row = DB.get(entity, id);
      if (!row) return null;
      Object.keys(patch).forEach(function (k) { if (k !== meta.pk) row[k] = patch[k]; });
      persist(); emit(entity + ':update');
      return row;
    },
    remove: function (entity, id) {
      var meta = ENTITIES[entity];
      var list = rows(entity);
      var i = list.map(function (r) { return r[meta.pk]; }).indexOf(id);
      if (i === -1) return false;
      list.splice(i, 1);
      persist(); emit(entity + ':delete');
      return true;
    },

    /* relations */
    patient: function (id) { return DB.get('patients', id); },
    doctor: function (id) { return DB.get('doctors', id); },
    department: function (id) { return DB.get('departments', id); },
    appointmentsFor: function (patientId) {
      return DB.all('appointments').filter(function (a) { return a.patient_id === patientId; })
        .sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
    },
    appointmentsForDoctor: function (doctorId) {
      return DB.all('appointments').filter(function (a) { return a.doctor_id === doctorId; })
        .sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    },
    recordsFor: function (patientId) {
      return DB.all('records').filter(function (r) { return r.patient_id === patientId; })
        .sort(function (a, b) { return b.date.localeCompare(a.date); });
    },
    recordsByDoctor: function (doctorId) {
      return DB.all('records').filter(function (r) { return r.doctor_id === doctorId; })
        .sort(function (a, b) { return b.date.localeCompare(a.date); });
    },

    /* session + permissions */
    currentUser: function () {
      var username = getItem(SESSION_KEY);
      if (!username) return null;
      var u = DB.all('users').filter(function (x) { return x.username === username; })[0];
      return u || null;
    },
    login: function (username, password) {
      var u = DB.all('users').filter(function (x) {
        return String(x.username).toLowerCase() === String(username || '').trim().toLowerCase();
      })[0];
      if (!u || u.password !== password) return null;
      setItem(SESSION_KEY, u.username);
      return u;
    },
    logout: function () { removeItem(SESSION_KEY); },
    can: function (entity, action) {
      var u = DB.currentUser();
      var role = u ? u.role : null;
      var p = role && PERMS[role] ? PERMS[role][entity] : null;
      return !!(p && p.indexOf(action) !== -1);
    },
    pagesFor: function (role) { return (PERMS[role] && PERMS[role].pages) || []; },
    roleLabel: function (role) { return (PERMS[role] && PERMS[role].label) || role; },

    /* events */
    onChange: function (fn) { listeners.push(fn); },

    /* demo helpers */
    reset: function () {
      db = seed();
      persist();
      emit('reset');
    },
    exportJSON: function () { return JSON.stringify(db, null, 2); }
  };

  window.DB = DB;
})();
