/* ============================================================
   Clinic Care — UI layer (js/app.js)
   Every page is rendered from the data layer (js/store.js):
   no hard-coded rows, no per-page storage keys.
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {
  var DB = window.DB;
  if (!DB) {
    console.error('Clinic Care: js/store.js did not load, so the data layer is missing.');
    var stuck = document.getElementById('pageLoader');
    if (stuck) stuck.classList.add('hide');
    return;
  }
  try { DB.init(); } catch (e) { console.error('Clinic Care: data layer failed to start', e); }

  var page = document.body.dataset.page || '';
  var user = DB.currentUser();
  var loader = document.getElementById('pageLoader');

  /* ---------------- helpers ---------------- */
  function $(id) { return document.getElementById(id); }
  function setText(id, v) { var n = $(id); if (n) n.textContent = v; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO() { return isoDate(new Date()); }
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function fmtDate(v) {
    if (!v) return '—';
    var p = String(v).split('-');
    if (p.length < 3) return String(v);
    return MONTHS[parseInt(p[1], 10) - 1] + ' ' + parseInt(p[2], 10) + ', ' + p[0];
  }
  function fmtTime(t) {
    if (!t) return '—';
    var p = String(t).split(':');
    var h = parseInt(p[0], 10), m = p[1] || '00';
    var ap = h >= 12 ? 'PM' : 'AM';
    var hh = h % 12; if (hh === 0) hh = 12;
    return pad2(hh) + ':' + m + ' ' + ap;
  }
  function longDate(d) {
    return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
  }
  function shortDoctor(name) { return 'Dr. ' + String(name || '').replace(/^Dr\.?\s*/, '').split(' ')[0]; }
  function roleLabel(role) { return DB.roleLabel(role); }
  function firstName(n) { return String(n || '').replace(/^Dr\.?\s*/, '').split(' ')[0]; }

  var toastTimer;
  function toast(msg, bad) {
    var t = $('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast' + (bad ? ' bad' : ''); }, 2600);
  }

  function openModal(id) { var m = $(id); if (m) m.classList.add('show'); }
  function closeModal(id) { var m = $(id); if (m) m.classList.remove('show'); }
  function hideLoader() { setTimeout(function () { if (loader) loader.classList.add('hide'); }, 380); }

  function statusClass(s) {
    var v = String(s || '').toLowerCase();
    if (v === 'active' || v === 'confirmed' || v === 'available') return 'confirmed';
    if (v === 'pending' || v === 'waiting' || v === 'in consultation') return 'waiting';
    if (v === 'inactive' || v === 'cancelled' || v === 'off duty') return 'cancelled';
    return 'confirmed';
  }
  function pill(s) { return '<span class="status ' + statusClass(s) + '">' + esc(s) + '</span>'; }
  function avatar(p, cls) {
    if (p && p.photo) return '<img src="' + esc(p.photo) + '" alt="">';
    return '<span class="avatar-placeholder">♙</span>';
  }
  function emptyRow(cols, msg) { return '<tr class="empty-row"><td colspan="' + cols + '">' + esc(msg) + '</td></tr>'; }
  function fillSelect(sel, items, valueKey, labelFn, selected) {
    if (!sel) return;
    sel.innerHTML = items.map(function (it) {
      var v = valueKey ? it[valueKey] : it;
      var l = labelFn ? labelFn(it) : it;
      return '<option value="' + esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }

  /* ---------------- login page ---------------- */
  if (page === 'login') {
    var lf = $('loginForm');
    if (lf) {
      lf.addEventListener('submit', function (e) {
        e.preventDefault();
        var data = new FormData(lf);
        var u = DB.login(data.get('username'), data.get('password'));
        var err = $('loginError');
        if (!u) {
          if (err) { err.textContent = 'Wrong username or password. Try one of the demo accounts below.'; err.classList.add('show'); }
          return;
        }
        if (err) err.classList.remove('show');
        if (loader) loader.classList.remove('hide');
        location.href = 'index.html';
      });
    }
    var resetBtn = $('resetDemo');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      DB.reset(); DB.logout();
      toast('Demo data restored.');
    });
    if (user) location.replace('index.html');
    hideLoader();
    return;
  }

  /* ---------------- session + role gates ---------------- */
  if (!user && DB.storageOk) { location.replace('login.html'); return; }
  if (!user) user = { name: 'Demo user', role: 'admin', doctor_id: null }; /* storage blocked: stay usable */
  if (DB.pagesFor(user.role).indexOf(page) === -1) { location.replace('index.html'); return; }

  /* ---------------- shared chrome ---------------- */
  try { (function chrome() {
    setText('userName', user.name);
    setText('userRole', roleLabel(user.role));
    setText('userFirstName', firstName(user.name));
    setText('topDate', longDate(new Date()));
    var eb = $('todayEyebrow');
    if (eb) eb.textContent = longDate(new Date()).toUpperCase();

    var navMap = { index: 'dashboard', patients: 'patients', appointments: 'appointments', doctors: 'doctors', records: 'records' };
    document.querySelectorAll('.nav a').forEach(function (a) {
      var key = String(a.getAttribute('href') || '').replace('.html', '').split('?')[0];
      var p = navMap[key];
      if (p && DB.pagesFor(user.role).indexOf(p) === -1) a.style.display = 'none';
    });
    document.querySelectorAll('[data-perm]').forEach(function (n) {
      var bits = n.dataset.perm.split(':');
      if (!DB.can(bits[0], bits[1])) n.style.display = 'none';
    });

    var out = $('signOut');
    if (out) out.addEventListener('click', function () { DB.logout(); location.replace('login.html'); });

    document.querySelectorAll('.modal-backdrop').forEach(function (bd) {
      bd.addEventListener('click', function (e) { if (e.target === bd) bd.classList.remove('show'); });
      var btn = bd.querySelector('.modal-close');
      if (btn) btn.addEventListener('click', function () { bd.classList.remove('show'); });
    });

    var menu = $('mobileMenu');
    if (menu) menu.addEventListener('click', function () { var s = document.querySelector('.sidebar'); if (s) s.classList.toggle('open'); });

    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var href = a.getAttribute('href');
        if (href && !href.startsWith('#')) {
          e.preventDefault();
          if (loader) loader.classList.remove('hide');
          setTimeout(function () { location.href = href; }, 160);
        }
      });
    });

    var gs = $('globalSearch');
    if (gs) {
      gs.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var raw = gs.value.trim();
        if (!raw) return;
        var q = raw.toLowerCase();
        var hitP = DB.all('patients').filter(function (p) { return (p.name + ' ' + p.patient_id + ' ' + p.phone).toLowerCase().indexOf(q) !== -1; })[0];
        if (hitP) { location.href = 'patients.html?q=' + encodeURIComponent(raw); return; }
        var hitD = DB.all('doctors').filter(function (d) { return (d.name + ' ' + d.specialty + ' ' + d.department).toLowerCase().indexOf(q) !== -1; })[0];
        if (hitD) { location.href = 'doctors.html?q=' + encodeURIComponent(raw); return; }
        var hitA = DB.all('appointments').filter(function (a) { return String(a.reason || '').toLowerCase().indexOf(q) !== -1; })[0];
        if (hitA) { location.href = 'appointments.html?q=' + encodeURIComponent(raw); return; }
        toast('No match for "' + raw + '".', true);
      });
      document.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); gs.focus(); }
      });
    }
  })(); } catch (chromeErr) { console.error('Clinic Care: shell setup failed', chromeErr); }

  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }
  function scopedAppointments() {
    var all = DB.all('appointments');
    if (user.role === 'doctor' && user.doctor_id) return all.filter(function (a) { return a.doctor_id === user.doctor_id; });
    return all;
  }
  function sortByDateTime(list) {
    return list.slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
  }

  /* ============================================================
     DASHBOARD
     ============================================================ */
  function initDashboard() {
    var patients = DB.all('patients');
    var doctors = DB.all('doctors');
    var appts = scopedAppointments();
    var today = todayISO();
    var thisMonth = today.slice(0, 7);

    setText('totalPatients', patients.length.toLocaleString());
    var todays = sortByDateTime(appts.filter(function (a) { return a.date === today && a.status !== 'Cancelled'; }));
    setText('todayAppointments', todays.length);
    var avail = doctors.filter(function (d) { return d.availability === 'Available'; });
    setText('availableDoctors', pad2(avail.length));
    setText('onlineDoctors', avail.length + ' online right now');

    var newThisMonth = patients.filter(function (p) { return String(p.created_at || '').slice(0, 7) === thisMonth; }).length;
    var trend = $('patientTrend'), trendLabel = $('patientTrendLabel');
    if (trend) trend.textContent = '↗ ' + newThisMonth + ' new';
    if (trendLabel) trendLabel.textContent = 'registered this month';

    var list = $('todayList');
    if (list) {
      if (!todays.length) {
        list.innerHTML = '<div class="mini-item"><span class="grow">No appointments left today.</span></div>';
      } else {
        list.innerHTML = todays.slice(0, 5).map(function (a) {
          var p = DB.patient(a.patient_id), d = DB.doctor(a.doctor_id);
          var t = String(a.time || '00:00').split(':');
          return '<div class="appointment-row"><div class="time">' + esc(t[0] + ':' + (t[1] || '00')) +
            ' <small>' + (parseInt(t[0], 10) >= 12 ? 'PM' : 'AM') + '</small></div>' +
            avatar(p) +
            '<div class="person"><b>' + esc(p ? p.name : 'Unknown patient') + '</b><small>' + esc(a.reason) + ' · ' + esc(shortDoctor(d ? d.name : '')) + '</small></div>' +
            pill(a.status) + '</div>';
        }).join('');
      }
    }

    var specialists = $('specialistList');
    if (specialists) {
      specialists.innerHTML = doctors.slice(0, 3).map(function (d) {
        return '<div class="doctor-mini"><img src="' + esc(d.photo || '') + '" alt="">' +
          '<div><b>' + esc(d.name) + '</b><small>' + esc(d.specialty) + '</small>' +
          '<span class="' + (d.availability === 'Available' ? 'online' : 'offline') + '">● ' + esc(d.availability) + '</span></div></div>';
      }).join('');
    }

    var quick = {
      admin: [
        ['patients.html', 'blue', '＋', 'Add new patient', 'Create a patient profile'],
        ['appointments.html', 'mint', '▣', 'Book appointment', 'Schedule a new visit'],
        ['records.html', 'peach', '▤', 'Medical records', 'Diagnosis and treatment notes'],
        ['doctors.html', 'violet', '⚕', 'View doctors', 'Manage your specialists']
      ],
      doctor: [
        ['appointments.html', 'mint', '▣', 'My schedule', 'Your visits for today'],
        ['records.html', 'peach', '▤', 'Medical records', 'Record a diagnosis'],
        ['patients.html', 'blue', '♙', 'Patient records', 'Look up a patient']
      ],
      receptionist: [
        ['patients.html', 'blue', '＋', 'Add new patient', 'Create a patient profile'],
        ['appointments.html', 'mint', '▣', 'Book appointment', 'Schedule a new visit'],
        ['doctors.html', 'violet', '⚕', 'View doctors', 'Manage your specialists']
      ]
    }[user.role] || [];
    var qa = $('quickActions');
    if (qa) {
      if (quick.length === 4) qa.classList.add('four');
      qa.innerHTML = quick.map(function (q) {
        return '<a href="' + q[0] + '"><span class="quick-icon ' + q[1] + '">' + q[2] + '</span><b>' + esc(q[3]) +
          '</b><small>' + esc(q[4]) + '</small><span class="arrow">↗</span></a>';
      }).join('');
    }
  }

  /* ============================================================
     PATIENTS
     ============================================================ */
  function initPatients() {
    var state = { q: qs('q'), filter: 'all', page: 1, per: 8 };
    var searchInput = $('patientSearch');
    var filterSel = $('patientFilter');
    if (searchInput) searchInput.value = state.q;

    function filtered() {
      var q = state.q.trim().toLowerCase();
      return DB.all('patients').filter(function (p) {
        var text = [p.name, p.patient_id, p.phone, p.insurance, p.blood_type, p.gender].join(' ').toLowerCase();
        if (q && text.indexOf(q) === -1) return false;
        if (state.filter !== 'all' && String(p.status) !== state.filter) return false;
        return true;
      }).sort(function (a, b) { return String(b.patient_id).localeCompare(String(a.patient_id)); });
    }

    function renderStats() {
      var all = DB.all('patients');
      var month = todayISO().slice(0, 7);
      setText('patientTotal', all.length.toLocaleString());
      setText('patientNew', all.filter(function (p) { return String(p.created_at || '').slice(0, 7) === month; }).length);
      setText('patientActive', all.filter(function (p) { return p.status === 'Active'; }).length);
    }

    function render() {
      renderStats();
      var list = filtered();
      var pages = Math.max(1, Math.ceil(list.length / state.per));
      if (state.page > pages) state.page = pages;
      var start = (state.page - 1) * state.per;
      var slice = list.slice(start, start + state.per);
      var body = $('patientRows');
      if (!body) return;
      if (!slice.length) {
        body.innerHTML = emptyRow(6, 'No patients match this search.');
      } else {
        body.innerHTML = slice.map(function (p) {
          return '<tr>' +
            '<td class="patient-cell">' + avatar(p) + '<b>' + esc(p.name) + '</b></td>' +
            '<td>#' + esc(p.patient_id) + '</td>' +
            '<td>' + esc(p.phone) + '</td>' +
            '<td>' + esc(fmtDate(p.last_visit)) + '</td>' +
            '<td>' + pill(p.status) + '</td>' +
            '<td><div class="row-actions">' +
            '<button data-act="view" data-id="' + esc(p.patient_id) + '" title="Open profile">↗</button>' +
            (DB.can('patients', 'update') ? '<button data-act="edit" data-id="' + esc(p.patient_id) + '" title="Edit">✎</button>' : '') +
            (DB.can('patients', 'delete') ? '<button class="danger" data-act="delete" data-id="' + esc(p.patient_id) + '" title="Delete">✕</button>' : '') +
            '</div></td></tr>';
        }).join('');
      }
      setText('patientCountLabel', 'Showing ' + slice.length + ' of ' + list.length + ' patients');
      var pager = $('patientPager');
      if (pager) {
        pager.innerHTML = '<button class="pager-btn" data-p="prev"' + (state.page === 1 ? ' disabled' : '') + '>‹</button> ' +
          '<span>Page ' + state.page + ' of ' + pages + '</span> ' +
          '<button class="pager-btn" data-p="next"' + (state.page === pages ? ' disabled' : '') + '>›</button>';
      }
    }

    function openForm(patient) {
      var form = $('patientForm');
      if (!form) return;
      form.reset();
      setText('patientFormTitle', patient ? 'Edit patient' : 'Add a patient');
      setText('patientFormEyebrow', patient ? 'UPDATE PROFILE' : 'NEW PROFILE');
      form.elements.patient_id.value = patient ? patient.patient_id : '';
      if (patient) {
        form.elements.name.value = patient.name || '';
        form.elements.gender.value = patient.gender || 'Female';
        form.elements.age.value = patient.age || '';
        form.elements.phone.value = patient.phone || '';
        form.elements.blood_type.value = patient.blood_type || 'O+';
        form.elements.insurance.value = patient.insurance || '';
        form.elements.status.value = patient.status || 'Active';
        form.elements.last_visit.value = patient.last_visit || '';
      }
      openModal('patientModal');
    }

    function openDetail(id) {
      var p = DB.patient(id);
      if (!p) return;
      var appts = DB.appointmentsFor(id);
      var recs = DB.recordsFor(id);
      var body = $('patientDetailBody');
      if (!body) return;
      body.innerHTML =
        '<div class="eyebrow">PATIENT PROFILE · #' + esc(p.patient_id) + '</div><h2>' + esc(p.name) + '</h2>' +
        '<p>' + esc(p.gender) + ' · ' + esc(p.age) + ' years old · ' + esc(p.phone) + '</p>' +
        '<div class="detail-grid">' +
        '<div><span>BLOOD TYPE</span><b>' + esc(p.blood_type || '—') + '</b></div>' +
        '<div><span>INSURANCE</span><b>' + esc(p.insurance || '—') + '</b></div>' +
        '<div><span>STATUS</span><b>' + pill(p.status) + '</b></div>' +
        '<div><span>LAST VISIT</span><b>' + esc(fmtDate(p.last_visit)) + '</b></div>' +
        '<div><span>PHONE</span><b>' + esc(p.phone) + '</b></div>' +
        '<div><span>REGISTERED</span><b>' + esc(fmtDate(p.created_at)) + '</b></div>' +
        '</div>' +
        '<div class="detail-section"><h3>Appointments <span class="tag">' + appts.length + '</span></h3>' +
        (appts.length ? appts.slice(0, 6).map(function (a) {
          var d = DB.doctor(a.doctor_id);
          return '<div class="mini-item"><b>' + esc(fmtDate(a.date)) + '</b><span class="grow">' + esc(fmtTime(a.time)) + ' · ' + esc(a.reason) +
            '<span class="muted">' + esc(d ? d.name : '—') + '</span></span>' + pill(a.status) + '</div>';
        }).join('') : '<div class="mini-item">No appointments yet.</div>') + '</div>' +
        '<div class="detail-section"><h3>Medical records <span class="tag">' + recs.length + '</span></h3>' +
        (recs.length ? recs.slice(0, 6).map(function (r) {
          var d = DB.doctor(r.doctor_id);
          return '<div class="mini-item"><b>' + esc(fmtDate(r.date)) + '</b><span class="grow">' + esc(r.diagnosis) +
            '<span class="muted">' + esc(d ? d.name : '—') + '</span></span></div>';
        }).join('') : '<div class="mini-item">No medical records yet.</div>') + '</div>' +
        '<div class="detail-actions">' +
        (DB.can('patients', 'update') ? '<button class="btn btn-outline" data-detail-act="edit">✎ Edit patient</button>' : '') +
        (DB.can('records', 'create') ? '<button class="btn btn-ghost" data-detail-act="record">▤ Add medical record</button>' : '') +
        (DB.can('patients', 'delete') ? '<button class="btn btn-danger" data-detail-act="delete">✕ Delete patient</button>' : '') +
        '</div>';
      body.dataset.id = id;
      openModal('patientDetail');
    }

    if (searchInput) searchInput.addEventListener('input', function () { state.q = searchInput.value; state.page = 1; render(); });
    if (filterSel) filterSel.addEventListener('change', function () { state.filter = filterSel.value; state.page = 1; render(); });

    var addBtn = $('addPatient');
    if (addBtn) addBtn.addEventListener('click', function () { openForm(null); });

    var form = $('patientForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = Object.fromEntries(new FormData(form));
      data.age = data.age ? parseInt(data.age, 10) : null;
      var existing = data.patient_id;
      delete data.patient_id;
      if (existing) {
        DB.update('patients', existing, data);
        toast('Patient updated.');
      } else {
        data.created_at = todayISO();
        DB.insert('patients', data);
        toast('Patient added.');
      }
      closeModal('patientModal');
      render();
    });

    var rows = $('patientRows');
    if (rows) rows.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.dataset.id;
      if (btn.dataset.act === 'view') return openDetail(id);
      if (btn.dataset.act === 'edit') return openForm(DB.patient(id));
      if (btn.dataset.act === 'delete') {
        var p = DB.patient(id);
        if (!confirm('Delete ' + p.name + '? Their appointments and medical records are removed too.')) return;
        DB.appointmentsFor(id).forEach(function (a) { DB.remove('appointments', a.appointment_id); });
        DB.recordsFor(id).forEach(function (r) { DB.remove('records', r.record_id); });
        DB.remove('patients', id);
        toast('Patient deleted.');
        render();
      }
    });

    var detail = $('patientDetailBody');
    if (detail) detail.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-detail-act]');
      if (!btn) return;
      var id = detail.dataset.id;
      if (btn.dataset.detailAct === 'edit') { closeModal('patientDetail'); openForm(DB.patient(id)); }
      if (btn.dataset.detailAct === 'record') { location.href = 'records.html?patient=' + encodeURIComponent(id) + '&new=1'; }
      if (btn.dataset.detailAct === 'delete') {
        var p = DB.patient(id);
        if (!confirm('Delete ' + p.name + '? Their appointments and medical records are removed too.')) return;
        DB.appointmentsFor(id).forEach(function (a) { DB.remove('appointments', a.appointment_id); });
        DB.recordsFor(id).forEach(function (r) { DB.remove('records', r.record_id); });
        DB.remove('patients', id);
        closeModal('patientDetail');
        toast('Patient deleted.');
        render();
      }
    });

    var pager = $('patientPager');
    if (pager) pager.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-p]');
      if (!b || b.disabled) return;
      state.page += (b.dataset.p === 'next' ? 1 : -1);
      render();
    });

    render();
  }

  /* ============================================================
     DOCTORS + DEPARTMENTS
     ============================================================ */
  function initDoctors() {
    var state = { q: qs('q'), dept: 'all' };
    var search = $('doctorSearch');
    if (search) search.value = state.q;

    function render() {
      var q = state.q.trim().toLowerCase();
      var docs = DB.all('doctors').filter(function (d) {
        var text = [d.name, d.specialty, d.department, d.email].join(' ').toLowerCase();
        if (q && text.indexOf(q) === -1) return false;
        if (state.dept !== 'all' && d.department !== state.dept) return false;
        return true;
      });
      var grid = $('doctorGrid');
      if (grid) {
        grid.innerHTML = docs.length ? docs.map(function (d) {
          return '<article class="doctor-card">' +
            '<img class="doctor-cover" src="' + esc(d.photo || '') + '" alt="' + esc(d.name) + '">' +
            '<span class="' + (d.availability === 'Available' ? 'doctor-availability' : 'doctor-busy') + '">● ' + esc(d.availability) + '</span>' +
            '<div class="doctor-info"><h3>' + esc(d.name) + '</h3><p>' + esc(d.specialty) + ' · ' + esc(d.department) + '</p>' +
            '<div class="doctor-meta"><span>✚ ' + esc(d.experience) + ' years experience</span><span>★ ' + esc(d.rating) + '</span></div>' +
            '<a href="appointments.html?doctor=' + encodeURIComponent(d.doctor_id) + '" class="btn btn-outline full-btn">Book a visit</a>' +
            '<div class="row-actions card-actions">' +
            '<button data-act="view" data-id="' + esc(d.doctor_id) + '" title="Open profile">↗</button>' +
            (DB.can('doctors', 'update') ? '<button data-act="edit" data-id="' + esc(d.doctor_id) + '" title="Edit">✎</button>' : '') +
            (DB.can('doctors', 'delete') ? '<button class="danger" data-act="delete" data-id="' + esc(d.doctor_id) + '" title="Delete">✕</button>' : '') +
            '</div></div></article>';
        }).join('') : '<div class="panel" style="grid-column:1/-1">No doctors match this search.</div>';
      }
      setText('teamCount', pad2(docs.length) + ' SPECIALISTS');

      var deptSel = $('departmentFilter');
      if (deptSel) {
        var current = deptSel.value;
        deptSel.innerHTML = '<option value="all">All departments</option>' + DB.all('departments').map(function (dp) {
          return '<option value="' + esc(dp.name) + '">' + esc(dp.name) + '</option>';
        }).join('');
        deptSel.value = current && current !== '' ? current : 'all';
      }
      renderDepartments();
    }

    function renderDepartments() {
      var body = $('departmentRows');
      if (!body) return;
      var list = DB.all('departments');
      body.innerHTML = list.length ? list.map(function (dp) {
        var count = DB.all('doctors').filter(function (d) { return d.department === dp.name; }).length;
        return '<tr><td><b>' + esc(dp.name) + '</b></td><td>' + esc(dp.head) + '</td><td>' + esc(dp.floor) +
          '<td>' + esc(dp.phone) + '</td><td>' + count + ' doctor' + (count === 1 ? '' : 's') + '</td>' +
          '<td><div class="row-actions">' +
          (DB.can('departments', 'update') ? '<button data-dept="edit" data-id="' + esc(dp.department_id) + '" title="Edit">✎</button>' : '') +
          (DB.can('departments', 'delete') ? '<button class="danger" data-dept="delete" data-id="' + esc(dp.department_id) + '" title="Delete">✕</button>' : '') +
          '</div></td></tr>';
      }).join('') : emptyRow(6, 'No departments yet.');
    }

    function openDoctorForm(d) {
      var form = $('doctorForm');
      if (!form) return;
      form.reset();
      setText('doctorFormTitle', d ? 'Edit doctor' : 'Add a doctor');
      setText('doctorFormEyebrow', d ? 'UPDATE PROFILE' : 'NEW SPECIALIST');
      form.elements.doctor_id.value = d ? d.doctor_id : '';
      fillSelect(form.elements.department, DB.all('departments'), 'name', function (x) { return x.name; }, d ? d.department : '');
      if (d) {
        form.elements.name.value = d.name || '';
        form.elements.specialty.value = d.specialty || '';
        form.elements.phone.value = d.phone || '';
        form.elements.email.value = d.email || '';
        form.elements.experience.value = d.experience || '';
        form.elements.rating.value = d.rating || '';
        form.elements.availability.value = d.availability || 'Available';
        form.elements.photo.value = d.photo || '';
      }
      openModal('doctorModal');
    }

    function openDoctorDetail(id) {
      var d = DB.doctor(id);
      if (!d) return;
      var appts = DB.appointmentsForDoctor(id).filter(function (a) { return a.status !== 'Completed' && a.status !== 'Cancelled'; });
      var recs = DB.recordsByDoctor(id);
      var body = $('doctorDetailBody');
      if (!body) return;
      body.innerHTML =
        '<div class="eyebrow">DOCTOR PROFILE · ' + esc(d.doctor_id) + '</div><h2>' + esc(d.name) + '</h2>' +
        '<p>' + esc(d.specialty) + ' · ' + esc(d.department) + '</p>' +
        '<div class="detail-grid">' +
        '<div><span>PHONE</span><b>' + esc(d.phone) + '</b></div>' +
        '<div><span>EMAIL</span><b>' + esc(d.email) + '</b></div>' +
        '<div><span>AVAILABILITY</span><b>' + pill(d.availability) + '</b></div>' +
        '<div><span>EXPERIENCE</span><b>' + esc(d.experience) + ' years</b></div>' +
        '<div><span>RATING</span><b>★ ' + esc(d.rating) + '</b></div>' +
        '<div><span>DEPARTMENT</span><b>' + esc(d.department) + '</b></div>' +
        '</div>' +
        '<div class="detail-section"><h3>Upcoming appointments <span class="tag">' + appts.length + '</span></h3>' +
        (appts.length ? appts.slice(0, 6).map(function (a) {
          var p = DB.patient(a.patient_id);
          return '<div class="mini-item"><b>' + esc(fmtDate(a.date)) + '</b><span class="grow">' + esc(fmtTime(a.time)) + ' · ' + esc(p ? p.name : '—') +
            '<span class="muted">' + esc(a.reason) + '</span></span>' + pill(a.status) + '</div>';
        }).join('') : '<div class="mini-item">No upcoming appointments.</div>') + '</div>' +
        '<div class="detail-section"><h3>Records written <span class="tag">' + recs.length + '</span></h3>' +
        (recs.length ? recs.slice(0, 6).map(function (r) {
          var p = DB.patient(r.patient_id);
          return '<div class="mini-item"><b>' + esc(fmtDate(r.date)) + '</b><span class="grow">' + esc(r.diagnosis) +
            '<span class="muted">' + esc(p ? p.name : '—') + '</span></span></div>';
        }).join('') : '<div class="mini-item">No records yet.</div>') + '</div>' +
        '<div class="detail-actions">' +
        (DB.can('doctors', 'update') ? '<button class="btn btn-outline" data-detail-act="edit">✎ Edit doctor</button>' : '') +
        (DB.can('doctors', 'delete') ? '<button class="btn btn-danger" data-detail-act="delete">✕ Delete doctor</button>' : '') +
        '</div>';
      body.dataset.id = id;
      openModal('doctorDetail');
    }

    if (search) search.addEventListener('input', function () { state.q = search.value; render(); });
    var deptSel2 = $('departmentFilter');
    if (deptSel2) deptSel2.addEventListener('change', function () { state.dept = deptSel2.value; render(); });

    var addBtn = $('addDoctor');
    if (addBtn) addBtn.addEventListener('click', function () { openDoctorForm(null); });

    var form = $('doctorForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = Object.fromEntries(new FormData(form));
      data.experience = data.experience ? parseInt(data.experience, 10) : 0;
      data.rating = data.rating ? parseFloat(data.rating) : 0;
      var existing = data.doctor_id;
      delete data.doctor_id;
      if (existing) { DB.update('doctors', existing, data); toast('Doctor updated.'); }
      else { DB.insert('doctors', data); toast('Doctor added.'); }
      closeModal('doctorModal');
      render();
    });

    var grid = $('doctorGrid');
    if (grid) grid.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.dataset.id;
      if (btn.dataset.act === 'view') return openDoctorDetail(id);
      if (btn.dataset.act === 'edit') return openDoctorForm(DB.doctor(id));
      if (btn.dataset.act === 'delete') {
        var d = DB.doctor(id);
        var linked = DB.appointmentsForDoctor(id).length;
        if (!confirm('Delete ' + d.name + '?' + (linked ? ' Their ' + linked + ' appointment(s) stay but lose the doctor link.' : ''))) return;
        DB.remove('doctors', id);
        toast('Doctor deleted.');
        render();
      }
    });

    var dDetail = $('doctorDetailBody');
    if (dDetail) dDetail.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-detail-act]');
      if (!btn) return;
      var id = dDetail.dataset.id;
      if (btn.dataset.detailAct === 'edit') { closeModal('doctorDetail'); openDoctorForm(DB.doctor(id)); }
      if (btn.dataset.detailAct === 'delete') {
        var d = DB.doctor(id);
        if (!confirm('Delete ' + d.name + '?')) return;
        DB.remove('doctors', id);
        closeModal('doctorDetail');
        toast('Doctor deleted.');
        render();
      }
    });

    /* departments */
    var deptForm = $('departmentForm');
    function openDeptForm(dp) {
      if (!deptForm) return;
      deptForm.reset();
      setText('deptFormTitle', dp ? 'Edit department' : 'Add a department');
      deptForm.elements.department_id.value = dp ? dp.department_id : '';
      if (dp) {
        deptForm.elements.name.value = dp.name || '';
        deptForm.elements.head.value = dp.head || '';
        deptForm.elements.floor.value = dp.floor || '';
        deptForm.elements.phone.value = dp.phone || '';
        deptForm.elements.description.value = dp.description || '';
      }
      openModal('departmentModal');
    }
    var addDept = $('addDepartment');
    if (addDept) addDept.addEventListener('click', function () { openDeptForm(null); });
    if (deptForm) deptForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = Object.fromEntries(new FormData(deptForm));
      var existing = data.department_id;
      delete data.department_id;
      if (existing) { DB.update('departments', existing, data); toast('Department updated.'); }
      else { DB.insert('departments', data); toast('Department added.'); }
      closeModal('departmentModal');
      render();
    });
    var deptRows = $('departmentRows');
    if (deptRows) deptRows.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-dept]');
      if (!btn) return;
      var id = btn.dataset.id;
      if (btn.dataset.dept === 'edit') return openDeptForm(DB.department(id));
      if (btn.dataset.dept === 'delete') {
        var dp = DB.department(id);
        var used = DB.all('doctors').filter(function (d) { return d.department === dp.name; }).length;
        if (used) { toast('Move its ' + used + ' doctor(s) to another department first.', true); return; }
        if (!confirm('Delete the ' + dp.name + ' department?')) return;
        DB.remove('departments', id);
        toast('Department deleted.');
        render();
      }
    });

    render();
  }

  /* ============================================================
     APPOINTMENTS
     ============================================================ */
  function initAppointments() {
    var state = { q: qs('q'), status: 'all', doctor: 'all', date: 'all' };
    var search = $('appointmentSearch');
    if (search) search.value = state.q;

    function render() {
      var q = state.q.trim().toLowerCase();
      var all = scopedAppointments();
      var list = sortByDateTime(all.filter(function (a) {
        var p = DB.patient(a.patient_id), d = DB.doctor(a.doctor_id);
        var text = [p ? p.name : '', d ? d.name : '', a.reason, a.status, a.appointment_id].join(' ').toLowerCase();
        if (q && text.indexOf(q) === -1) return false;
        if (state.status !== 'all' && a.status !== state.status) return false;
        if (state.doctor !== 'all' && a.doctor_id !== state.doctor) return false;
        if (state.date === 'today' && a.date !== todayISO()) return false;
        if (state.date === 'upcoming' && a.date < todayISO()) return false;
        return true;
      }));

      var today = todayISO();
      setText('appointmentTotal', all.filter(function (a) { return a.date === today && a.status !== 'Cancelled'; }).length);
      setText('appointmentConfirmed', all.filter(function (a) { return a.date === today && a.status === 'Confirmed'; }).length);
      setText('appointmentWaiting', all.filter(function (a) { return a.date === today && a.status === 'Waiting'; }).length);

      var body = $('appointmentRows');
      if (!body) return;
      body.innerHTML = list.length ? list.map(function (a) {
        var p = DB.patient(a.patient_id), d = DB.doctor(a.doctor_id);
        return '<tr>' +
          '<td class="patient-cell">' + avatar(p) + '<b>' + esc(p ? p.name : 'Unknown') + '</b></td>' +
          '<td>' + esc(fmtDate(a.date)) + ' · ' + esc(fmtTime(a.time)) + '</td>' +
          '<td>' + esc(d ? d.name : '—') + '</td>' +
          '<td>' + esc(a.reason) + '</td>' +
          '<td>' + pill(a.status) + '</td>' +
          '<td><div class="row-actions">' +
          '<button data-act="view" data-id="' + esc(a.appointment_id) + '" title="Open visit">↗</button>' +
          (DB.can('appointments', 'update') ? '<button data-act="edit" data-id="' + esc(a.appointment_id) + '" title="Edit">✎</button>' : '') +
          (DB.can('appointments', 'delete') ? '<button class="danger" data-act="delete" data-id="' + esc(a.appointment_id) + '" title="Delete">✕</button>' : '') +
          '</div></td></tr>';
      }).join('') : emptyRow(6, 'No appointments match this filter.');
      setText('appointmentCountLabel', 'Showing ' + list.length + ' of ' + all.length + ' appointments');
    }

    function openForm(a) {
      var form = $('appointmentForm');
      if (!form) return;
      form.reset();
      setText('appointmentFormTitle', a ? 'Edit appointment' : 'Book an appointment');
      setText('appointmentFormEyebrow', a ? 'UPDATE VISIT' : 'NEW VISIT');
      form.elements.appointment_id.value = a ? a.appointment_id : '';
      fillSelect(form.elements.patient_id, DB.all('patients').slice().sort(function (x, y) { return x.name.localeCompare(y.name); }), 'patient_id', function (p) { return p.name + ' (#' + p.patient_id + ')'; }, a ? a.patient_id : '');
      fillSelect(form.elements.doctor_id, DB.all('doctors'), 'doctor_id', function (d) { return d.name + ' · ' + d.specialty; }, a ? a.doctor_id : (user.doctor_id || ''));
      if (a) {
        form.elements.date.value = a.date;
        form.elements.time.value = a.time;
        form.elements.reason.value = a.reason || '';
        form.elements.status.value = a.status || 'Confirmed';
      } else {
        form.elements.date.value = todayISO();
        form.elements.time.value = '09:00';
        form.elements.status.value = 'Confirmed';
      }
      openModal('appointmentModal');
    }

    function openDetail(id) {
      var a = DB.get('appointments', id);
      if (!a) return;
      var p = DB.patient(a.patient_id), d = DB.doctor(a.doctor_id);
      var recs = DB.recordsFor(a.patient_id);
      var body = $('appointmentDetailBody');
      if (!body) return;
      body.innerHTML =
        '<div class="eyebrow">VISIT · ' + esc(a.appointment_id) + '</div><h2>' + esc(p ? p.name : 'Unknown patient') + '</h2>' +
        '<p>' + esc(fmtDate(a.date)) + ' at ' + esc(fmtTime(a.time)) + ' · ' + esc(d ? d.name : '—') + '</p>' +
        '<div class="detail-grid">' +
        '<div><span>REASON</span><b>' + esc(a.reason) + '</b></div>' +
        '<div><span>STATUS</span><b>' + pill(a.status) + '</b></div>' +
        '<div><span>DEPARTMENT</span><b>' + esc(d ? d.department : '—') + '</b></div>' +
        '<div><span>PATIENT ID</span><b>#' + esc(a.patient_id) + '</b></div>' +
        '<div><span>PHONE</span><b>' + esc(p ? p.phone : '—') + '</b></div>' +
        '<div><span>BLOOD TYPE</span><b>' + esc(p ? p.blood_type : '—') + '</b></div>' +
        '</div>' +
        '<div class="detail-section"><h3>Medical records for this patient <span class="tag">' + recs.length + '</span></h3>' +
        (recs.length ? recs.slice(0, 4).map(function (r) {
          return '<div class="mini-item"><b>' + esc(fmtDate(r.date)) + '</b><span class="grow">' + esc(r.diagnosis) +
            '<span class="muted">' + esc(r.treatment) + '</span></span></div>';
        }).join('') : '<div class="mini-item">No records yet.</div>') + '</div>' +
        '<div class="detail-actions">' +
        (DB.can('appointments', 'update') && a.status !== 'Completed' && a.status !== 'Cancelled' ? '<button class="btn btn-outline" data-detail-act="complete">✓ Mark completed</button>' : '') +
        (DB.can('records', 'create') ? '<button class="btn btn-ghost" data-detail-act="record">▤ Add medical record</button>' : '') +
        (DB.can('appointments', 'update') ? '<button class="btn btn-ghost" data-detail-act="edit">✎ Edit</button>' : '') +
        (DB.can('appointments', 'delete') ? '<button class="btn btn-danger" data-detail-act="delete">✕ Delete</button>' : '') +
        '</div>';
      body.dataset.id = id;
      openModal('appointmentDetail');
    }

    if (search) search.addEventListener('input', function () { state.q = search.value; render(); });
    var f = $('appointmentFilter');
    if (f) f.addEventListener('change', function () { state.status = f.value; render(); });
    var df = $('appointmentDoctorFilter');
    if (df) {
      fillSelect(df, DB.all('doctors'), 'doctor_id', function (d) { return d.name; }, 'all');
      df.insertAdjacentHTML('afterbegin', '<option value="all">All doctors</option>');
      df.value = 'all';
      df.addEventListener('change', function () { state.doctor = df.value; render(); });
    }
    var dater = $('appointmentDateFilter');
    if (dater) dater.addEventListener('change', function () { state.date = dater.value; render(); });

    var addBtn = $('addAppointment');
    if (addBtn) addBtn.addEventListener('click', function () {
      openForm(null);
      var pre = qs('doctor');
      if (pre) { var form = $('appointmentForm'); if (form) form.elements.doctor_id.value = pre; }
    });

    var form = $('appointmentForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = Object.fromEntries(new FormData(form));
      var existing = data.appointment_id;
      delete data.appointment_id;
      if (existing) { DB.update('appointments', existing, data); toast('Appointment updated.'); }
      else { DB.insert('appointments', data); toast('Appointment booked.'); }
      closeModal('appointmentModal');
      render();
    });

    var body = $('appointmentRows');
    if (body) body.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.dataset.id;
      if (btn.dataset.act === 'view') return openDetail(id);
      if (btn.dataset.act === 'edit') return openForm(DB.get('appointments', id));
      if (btn.dataset.act === 'delete') {
        if (!confirm('Delete this appointment?')) return;
        DB.remove('appointments', id);
        toast('Appointment deleted.');
        render();
      }
    });

    var detail = $('appointmentDetailBody');
    if (detail) detail.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-detail-act]');
      if (!btn) return;
      var id = detail.dataset.id;
      var a = DB.get('appointments', id);
      if (btn.dataset.detailAct === 'edit') { closeModal('appointmentDetail'); openForm(a); }
      if (btn.dataset.detailAct === 'complete') {
        DB.update('appointments', id, { status: 'Completed' });
        if (a.patient_id) DB.update('patients', a.patient_id, { last_visit: a.date });
        closeModal('appointmentDetail');
        toast('Visit marked completed.');
        render();
      }
      if (btn.dataset.detailAct === 'record') {
        closeModal('appointmentDetail');
        location.href = 'records.html?patient=' + encodeURIComponent(a.patient_id) + '&doctor=' + encodeURIComponent(a.doctor_id) + '&new=1';
      }
      if (btn.dataset.detailAct === 'delete') {
        if (!confirm('Delete this appointment?')) return;
        DB.remove('appointments', id);
        closeModal('appointmentDetail');
        toast('Appointment deleted.');
        render();
      }
    });

    render();
  }

  /* ============================================================
     MEDICAL RECORDS
     ============================================================ */
  function initRecords() {
    var state = { q: qs('q'), doctor: 'all' };
    var search = $('recordSearch');
    if (search) search.value = state.q;

    function canEditRecord(r) {
      if (!DB.can('records', 'update')) return false;
      if (user.role === 'doctor') return r.doctor_id === user.doctor_id;
      return true;
    }
    function canDeleteRecord(r) {
      if (!DB.can('records', 'delete')) return false;
      if (user.role === 'doctor') return r.doctor_id === user.doctor_id;
      return true;
    }

    function render() {
      var q = state.q.trim().toLowerCase();
      var all = DB.all('records');
      var list = all.filter(function (r) {
        var p = DB.patient(r.patient_id), d = DB.doctor(r.doctor_id);
        var text = [p ? p.name : '', d ? d.name : '', r.diagnosis, r.treatment, r.notes, r.record_id].join(' ').toLowerCase();
        if (q && text.indexOf(q) === -1) return false;
        if (state.doctor !== 'all' && r.doctor_id !== state.doctor) return false;
        return true;
      }).sort(function (a, b) { return b.date.localeCompare(a.date); });

      var month = todayISO().slice(0, 7);
      setText('recordTotal', all.length);
      setText('recordMonth', all.filter(function (r) { return String(r.date).slice(0, 7) === month; }).length);
      var seen = {};
      all.forEach(function (r) { seen[r.patient_id] = 1; });
      setText('recordPatients', Object.keys(seen).length);

      var body = $('recordRows');
      if (!body) return;
      body.innerHTML = list.length ? list.map(function (r) {
        var p = DB.patient(r.patient_id), d = DB.doctor(r.doctor_id);
        return '<tr>' +
          '<td class="patient-cell">' + avatar(p) + '<b>' + esc(p ? p.name : 'Unknown') + '</b></td>' +
          '<td>' + esc(d ? d.name : '—') + '</td>' +
          '<td>' + esc(fmtDate(r.date)) + '</td>' +
          '<td><b>' + esc(r.diagnosis) + '</b></td>' +
          '<td>' + esc(String(r.treatment || '').slice(0, 44)) + (String(r.treatment || '').length > 44 ? '…' : '') + '</td>' +
          '<td><div class="row-actions">' +
          '<button data-act="view" data-id="' + esc(r.record_id) + '" title="Open record">↗</button>' +
          (canEditRecord(r) ? '<button data-act="edit" data-id="' + esc(r.record_id) + '" title="Edit">✎</button>' : '') +
          (canDeleteRecord(r) ? '<button class="danger" data-act="delete" data-id="' + esc(r.record_id) + '" title="Delete">✕</button>' : '') +
          '</div></td></tr>';
      }).join('') : emptyRow(6, 'No medical records match this filter.');
      setText('recordCountLabel', 'Showing ' + list.length + ' of ' + all.length + ' records');
    }

    function openForm(r, preset) {
      var form = $('recordForm');
      if (!form) return;
      form.reset();
      setText('recordFormTitle', r ? 'Edit medical record' : 'New medical record');
      setText('recordFormEyebrow', r ? 'UPDATE RECORD' : 'CLINICAL NOTE');
      form.elements.record_id.value = r ? r.record_id : '';
      fillSelect(form.elements.patient_id, DB.all('patients').slice().sort(function (x, y) { return x.name.localeCompare(y.name); }), 'patient_id', function (p) { return p.name + ' (#' + p.patient_id + ')'; }, r ? r.patient_id : (preset.patient || ''));
      fillSelect(form.elements.doctor_id, DB.all('doctors'), 'doctor_id', function (d) { return d.name; }, r ? r.doctor_id : (user.doctor_id || preset.doctor || ''));
      if (r) {
        form.elements.date.value = r.date;
        form.elements.diagnosis.value = r.diagnosis || '';
        form.elements.treatment.value = r.treatment || '';
        form.elements.notes.value = r.notes || '';
      } else {
        form.elements.date.value = todayISO();
      }
      var lock = $('recordDoctorLock');
      if (lock) lock.style.display = user.role === 'doctor' ? 'block' : 'none';
      openModal('recordModal');
    }

    function openDetail(id) {
      var r = DB.get('records', id);
      if (!r) return;
      var p = DB.patient(r.patient_id), d = DB.doctor(r.doctor_id);
      var body = $('recordDetailBody');
      if (!body) return;
      body.innerHTML =
        '<div class="eyebrow">MEDICAL RECORD · ' + esc(r.record_id) + '</div><h2>' + esc(p ? p.name : 'Unknown patient') + '</h2>' +
        '<p>' + esc(fmtDate(r.date)) + ' · ' + esc(d ? d.name : '—') + ' · ' + esc(d ? d.specialty : '') + '</p>' +
        '<div class="detail-grid">' +
        '<div><span>PATIENT ID</span><b>#' + esc(r.patient_id) + '</b></div>' +
        '<div><span>DOCTOR</span><b>' + esc(d ? d.name : '—') + '</b></div>' +
        '<div><span>DATE</span><b>' + esc(fmtDate(r.date)) + '</b></div>' +
        '</div>' +
        '<div class="detail-section"><h3>Diagnosis</h3><div class="mini-item"><span class="grow">' + esc(r.diagnosis) + '</span></div></div>' +
        '<div class="detail-section"><h3>Treatment</h3><div class="mini-item"><span class="grow">' + esc(r.treatment || '—') + '</span></div></div>' +
        '<div class="detail-section"><h3>Notes</h3><div class="mini-item"><span class="grow">' + esc(r.notes || '—') + '</span></div></div>' +
        '<div class="detail-actions">' +
        (canEditRecord(r) ? '<button class="btn btn-outline" data-detail-act="edit">✎ Edit record</button>' : '') +
        (canDeleteRecord(r) ? '<button class="btn btn-danger" data-detail-act="delete">✕ Delete record</button>' : '') +
        '</div>';
      body.dataset.id = id;
      openModal('recordDetail');
    }

    if (search) search.addEventListener('input', function () { state.q = search.value; render(); });
    var df = $('recordDoctorFilter');
    if (df) {
      fillSelect(df, DB.all('doctors'), 'doctor_id', function (d) { return d.name; }, 'all');
      df.insertAdjacentHTML('afterbegin', '<option value="all">All doctors</option>');
      df.value = 'all';
      df.addEventListener('change', function () { state.doctor = df.value; render(); });
    }

    var addBtn = $('addRecord');
    if (addBtn) addBtn.addEventListener('click', function () { openForm(null, {}); });

    var form = $('recordForm');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = Object.fromEntries(new FormData(form));
      if (user.role === 'doctor' && user.doctor_id) data.doctor_id = user.doctor_id;
      var existing = data.record_id;
      delete data.record_id;
      if (existing) { DB.update('records', existing, data); toast('Record updated.'); }
      else { DB.insert('records', data); toast('Record saved.'); }
      if (data.patient_id) DB.update('patients', data.patient_id, { last_visit: data.date });
      closeModal('recordModal');
      render();
    });

    var rows = $('recordRows');
    if (rows) rows.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.dataset.id;
      if (btn.dataset.act === 'view') return openDetail(id);
      if (btn.dataset.act === 'edit') return openForm(DB.get('records', id), {});
      if (btn.dataset.act === 'delete') {
        if (!confirm('Delete this medical record?')) return;
        DB.remove('records', id);
        toast('Record deleted.');
        render();
      }
    });

    var detail = $('recordDetailBody');
    if (detail) detail.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-detail-act]');
      if (!btn) return;
      var id = detail.dataset.id;
      if (btn.dataset.detailAct === 'edit') { closeModal('recordDetail'); openForm(DB.get('records', id), {}); }
      if (btn.dataset.detailAct === 'delete') {
        if (!confirm('Delete this medical record?')) return;
        DB.remove('records', id);
        closeModal('recordDetail');
        toast('Record deleted.');
        render();
      }
    });

    render();

    /* deep link from a patient or appointment: records.html?patient=..&new=1 */
    if (qs('new') === '1' && DB.can('records', 'create')) {
      openForm(null, { patient: qs('patient'), doctor: qs('doctor') });
    }
  }

  /* ---------------- boot ---------------- */
  try {
    if (page === 'dashboard') initDashboard();
    if (page === 'patients') initPatients();
    if (page === 'doctors') initDoctors();
    if (page === 'appointments') initAppointments();
    if (page === 'records') initRecords();
  } catch (err) {
    console.error('Clinic Care: page render failed', err);
    toast('Something went wrong rendering this page.', true);
  } finally {
    hideLoader();
  }
});
