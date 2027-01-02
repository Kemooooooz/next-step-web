// NEXT STEP — admin edit/delete for registration_requests.
// Admin-only: buttons appear only after the admin list loads with a Supabase
// Auth session, and every write goes to Supabase where RLS
// (admin_register_manage: public.is_admin()) decides. Visitors can only
// INSERT a request (public_register_insert); they cannot update or delete.
(function () {
  'use strict';
  var SB = 'https://eoxtvxbrqsrrsgoggegx.supabase.co';
  var KEY = 'sb_publishable_82Zucq5ps8T8YD3jntVIQw_fR4PvaQ4';
  var ROLE_LABELS = { trainer: 'مدرب', trainee: 'متدرب', marketer: 'مسوق' };
  var lastAuth = '';
  var rows = [];
  var fetching = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clean(v) { var t = String(v == null ? '' : v).trim(); return t ? t : null; }
  function normalizePhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (!d) return null;
    if (d.indexOf('00') === 0) d = d.slice(2);
    else if (d.charAt(0) === '0') d = '20' + d.slice(1);
    return d;
  }
  function toast(msg, ok) {
    var old = document.getElementById('ns-reg-toast'); if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'ns-reg-toast'; el.dir = 'rtl'; el.textContent = msg;
    el.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:100001;' +
      'background:' + (ok === false ? '#b42318' : '#067647') + ';color:#fff;padding:12px 20px;' +
      'border-radius:12px;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:90vw;text-align:center';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 5000);
  }
  async function rest(method, path, body) {
    if (!lastAuth) throw new Error('جلسة المسؤول غير متاحة. سجّل الدخول كمسؤول ثم حاول مرة أخرى.');
    var r = await fetch(SB + '/rest/v1/' + path, {
      method: method,
      headers: {
        apikey: KEY, Authorization: lastAuth, 'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: body ? JSON.stringify(body) : undefined
    });
    var t = await r.text(); var data = null;
    try { data = t ? JSON.parse(t) : null; } catch (e) { /* ignore */ }
    if (!r.ok) throw new Error((data && (data.message || data.hint)) || ('HTTP ' + r.status));
    return data;
  }

  // Capture the admin session + the rows the admin list itself loaded.
  var origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    var headers = (init && init.headers) || (input && input.headers);
    try {
      var auth = '';
      if (headers) {
        if (typeof headers.get === 'function') auth = headers.get('Authorization') || '';
        else auth = headers.Authorization || headers.authorization || '';
      }
      if (url.indexOf(SB) === 0 && auth && auth.indexOf(KEY) < 0) lastAuth = auth;
    } catch (e) { /* ignore */ }
    var res = await origFetch(input, init);
    try {
      if (method === 'GET' && /\/rest\/v1\/registration_requests(\?|$)/.test(url) && res.ok) {
        var data = await res.clone().json();
        if (Array.isArray(data)) { rows = data; setTimeout(enhance, 60); }
      }
    } catch (e) { /* ignore */ }
    return res;
  };

  async function ensureRows() {
    if (rows.length || fetching || !lastAuth) return;
    fetching = true;
    try {
      var data = await rest('GET', 'registration_requests?select=*&order=created_at.desc');
      if (Array.isArray(data)) rows = data;
    } catch (e) { /* list itself will surface errors */ }
    fetching = false;
    enhance();
  }

  function matchRow(tr, used) {
    var text = tr.textContent || '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (used[r.id]) continue;
      if (text.indexOf(r.full_name) < 0) continue;
      var contactOk = (!r.phone || text.indexOf(r.phone) >= 0) &&
                      (!r.email || text.indexOf(r.email) >= 0);
      if (contactOk) return r;
    }
    return null;
  }

  function enhance() {
    var heads = document.querySelectorAll('h1,h2');
    var onPage = false;
    heads.forEach(function (h) {
      if ((h.textContent || '').indexOf('طلبات الانضمام من الرابط العام') >= 0) onPage = true;
    });
    if (!onPage || !lastAuth) return;
    if (!rows.length) { ensureRows(); return; }
    var used = {};
    document.querySelectorAll('tr[data-ns-reg-id]').forEach(function (tr) {
      used[tr.getAttribute('data-ns-reg-id')] = true;
    });
    document.querySelectorAll('tbody tr').forEach(function (tr) {
      if (tr.querySelector('.ns-reg-actions')) return;
      var row = matchRow(tr, used);
      if (!row) return;
      used[row.id] = true;
      tr.setAttribute('data-ns-reg-id', String(row.id));
      var cells = tr.querySelectorAll('td');
      if (!cells.length) return;
      var box = document.createElement('div');
      box.className = 'ns-reg-actions';
      box.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap';
      var editBtn = document.createElement('button');
      editBtn.type = 'button'; editBtn.textContent = 'تعديل';
      editBtn.setAttribute('aria-label', 'تعديل طلب ' + row.full_name);
      editBtn.style.cssText = 'background:#175cd3;color:#fff;border:0;border-radius:8px;padding:6px 14px;font-weight:700;cursor:pointer';
      editBtn.onclick = function () { openEdit(row, tr); };
      var delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.textContent = 'حذف';
      delBtn.setAttribute('aria-label', 'حذف طلب ' + row.full_name);
      delBtn.style.cssText = 'background:#b42318;color:#fff;border:0;border-radius:8px;padding:6px 14px;font-weight:700;cursor:pointer';
      delBtn.onclick = function () { openDelete(row, tr); };
      box.appendChild(editBtn); box.appendChild(delBtn);
      cells[cells.length - 1].appendChild(box);
    });
  }

  function overlay(inner) {
    var old = document.getElementById('ns-reg-overlay'); if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'ns-reg-overlay'; el.dir = 'rtl';
    el.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,20,35,.55);' +
      'overflow:auto;padding:24px 14px;font-family:inherit;color:#14202b';
    el.innerHTML = '<div style="max-width:640px;margin:0 auto;background:#fff;border-radius:18px;' +
      'padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.3)">' + inner + '</div>';
    document.body.appendChild(el);
    return el;
  }
  var inputCss = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cfd8e3;border-radius:10px;margin:4px 0 14px;font:inherit';
  function field(label, id, value, type) {
    return '<label style="font-weight:700;display:block">' + label +
      '<input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') +
      '" style="' + inputCss + '"></label>';
  }
  function area(label, id, value) {
    return '<label style="font-weight:700;display:block">' + label +
      '<textarea id="' + id + '" rows="2" style="' + inputCss + '">' + esc(value || '') + '</textarea></label>';
  }

  function openEdit(row, tr) {
    var roles = Array.isArray(row.selected_roles_json) ? row.selected_roles_json : [];
    var roleBoxes = Object.keys(ROLE_LABELS).map(function (code) {
      return '<label style="display:inline-flex;gap:6px;align-items:center;margin:0 0 8px 16px;font-weight:700">' +
        '<input type="checkbox" class="ns-reg-role" value="' + code + '"' +
        (roles.indexOf(code) >= 0 ? ' checked' : '') + '> ' + ROLE_LABELS[code] + '</label>';
    }).join('');
    var el = overlay(
      '<h2 style="margin:0 0 6px">تعديل طلب الانضمام</h2>' +
      '<p style="margin:0 0 18px;color:#52606d">طلب: <strong>' + esc(row.full_name) + '</strong></p>' +
      field('الاسم *', 'ns-reg-name', row.full_name) +
      field('الهاتف', 'ns-reg-phone', row.phone, 'tel') +
      field('الإيميل', 'ns-reg-email', row.email, 'email') +
      field('المدينة', 'ns-reg-city', row.city) +
      field('دعوة من', 'ns-reg-referred', row.referred_by_name) +
      '<div style="font-weight:700;margin-bottom:6px">الأدوار المطلوبة *</div><div>' + roleBoxes + '</div>' +
      area('تفاصيل المدرب — التخصص', 'ns-reg-trainer-specialty', row.trainer_specialty) +
      area('تفاصيل المدرب — الموضوعات', 'ns-reg-trainer-topics', row.trainer_topics) +
      area('تفاصيل المتدرب — يريد أن يتعلم', 'ns-reg-trainee-wants', row.trainee_wants) +
      area('تفاصيل المسوق — كيف سيسوّق', 'ns-reg-marketer-how', row.marketer_how) +
      '<p id="ns-reg-error" style="color:#b42318;font-weight:700;min-height:1.2em"></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button id="ns-reg-save" type="button" style="background:#067647;color:#fff;border:0;border-radius:10px;padding:11px 22px;font-weight:800;cursor:pointer">حفظ التعديلات</button>' +
      '<button id="ns-reg-cancel" type="button" style="background:#eef2f6;color:#14202b;border:0;border-radius:10px;padding:11px 22px;font-weight:700;cursor:pointer">إلغاء</button></div>'
    );
    el.querySelector('#ns-reg-cancel').onclick = function () { el.remove(); };
    el.querySelector('#ns-reg-save').onclick = async function () {
      var err = el.querySelector('#ns-reg-error');
      var name = el.querySelector('#ns-reg-name').value.trim();
      var phone = clean(el.querySelector('#ns-reg-phone').value);
      var email = clean(el.querySelector('#ns-reg-email').value);
      var selected = Array.prototype.map.call(
        el.querySelectorAll('.ns-reg-role:checked'), function (c) { return c.value; });
      if (name.length < 2) { err.textContent = 'الاسم مطلوب (حرفان على الأقل).'; return; }
      if (!selected.length) { err.textContent = 'اختر دورًا واحدًا على الأقل من الأدوار المطلوبة.'; return; }
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        err.textContent = 'الإيميل غير صحيح.'; return;
      }
      var btn = this; btn.disabled = true; btn.textContent = 'جاري الحفظ…';
      try {
        var data = await rest('PATCH', 'registration_requests?id=eq.' + encodeURIComponent(row.id), {
          full_name: name, phone: phone, phone_normalized: normalizePhone(phone),
          email: email, city: clean(el.querySelector('#ns-reg-city').value),
          referred_by_name: clean(el.querySelector('#ns-reg-referred').value),
          selected_roles_json: selected,
          trainer_specialty: clean(el.querySelector('#ns-reg-trainer-specialty').value),
          trainer_topics: clean(el.querySelector('#ns-reg-trainer-topics').value),
          trainee_wants: clean(el.querySelector('#ns-reg-trainee-wants').value),
          marketer_how: clean(el.querySelector('#ns-reg-marketer-how').value)
        });
        if (!Array.isArray(data) || !data.length) {
          throw new Error('لم يُحفظ التعديل: الصلاحيات لا تسمح أو الطلب لم يعد موجودًا.');
        }
        var saved = data[0];
        rows = rows.map(function (r) { return r.id === saved.id ? saved : r; });
        updateRow(tr, saved);
        el.remove();
        toast('تم حفظ تعديلات طلب «' + saved.full_name + '» في Supabase.');
      } catch (e) {
        err.textContent = 'تعذر الحفظ: ' + e.message;
        btn.disabled = false; btn.textContent = 'حفظ التعديلات';
      }
    };
  }

  function updateRow(tr, r) {
    var cells = tr.querySelectorAll('td');
    if (cells.length < 4) return;
    cells[0].textContent = r.full_name + (r.referred_by_name ? ' — دعوة من: ' + r.referred_by_name : '');
    cells[1].textContent = (r.phone || 'بدون هاتف') + ' ' + (r.email || 'بدون إيميل');
    var roles = Array.isArray(r.selected_roles_json) ? r.selected_roles_json : [];
    cells[2].textContent = roles.map(function (c) { return ROLE_LABELS[c] || c; }).join(' ');
    var details = [];
    if (r.trainer_specialty || r.trainer_topics) {
      details.push('مدرب: ' + [r.trainer_specialty, r.trainer_topics].filter(Boolean).join(' — '));
    }
    if (r.trainee_wants) details.push('متدرب: ' + r.trainee_wants);
    if (r.marketer_how) details.push('مسوق: ' + r.marketer_how);
    cells[3].textContent = details.join(' | ');
  }

  function openDelete(row, tr) {
    var el = overlay(
      '<h2 style="margin:0 0 12px;color:#b42318">تأكيد حذف طلب الانضمام</h2>' +
      '<p style="font-size:1.05em;line-height:1.9">هل أنت متأكد من حذف طلب <strong>«' +
      esc(row.full_name) + '»</strong> نهائيًا؟<br>سيُحذف هذا الطلب فقط من قاعدة البيانات، ولا يمكن التراجع عن الحذف.</p>' +
      '<p id="ns-reg-error" style="color:#b42318;font-weight:700;min-height:1.2em"></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<button id="ns-reg-confirm-delete" type="button" style="background:#b42318;color:#fff;border:0;border-radius:10px;padding:11px 22px;font-weight:800;cursor:pointer">تأكيد حذف طلب ' + esc(row.full_name) + '</button>' +
      '<button id="ns-reg-cancel" type="button" style="background:#eef2f6;color:#14202b;border:0;border-radius:10px;padding:11px 22px;font-weight:700;cursor:pointer">إلغاء</button></div>'
    );
    el.querySelector('#ns-reg-cancel').onclick = function () { el.remove(); };
    el.querySelector('#ns-reg-confirm-delete').onclick = async function () {
      var btn = this; btn.disabled = true; btn.textContent = 'جاري الحذف…';
      try {
        var data = await rest('DELETE', 'registration_requests?id=eq.' + encodeURIComponent(row.id));
        if (!Array.isArray(data) || !data.length) {
          throw new Error('لم يُحذف الطلب: الصلاحيات لا تسمح أو الطلب لم يعد موجودًا.');
        }
        rows = rows.filter(function (r) { return r.id !== row.id; });
        var wasPending = row.status === 'pending';
        tr.remove();
        if (wasPending) {
          document.querySelectorAll('h2').forEach(function (h) {
            h.textContent = h.textContent.replace(/(\d+)(\s*قيد المراجعة)/, function (m, n, s) {
              return Math.max(0, parseInt(n, 10) - 1) + s;
            });
          });
        }
        el.remove();
        toast('تم حذف طلب «' + row.full_name + '» نهائيًا.');
      } catch (e) {
        el.querySelector('#ns-reg-error').textContent = 'تعذر الحذف: ' + e.message;
        btn.disabled = false; btn.textContent = 'تأكيد الحذف';
      }
    };
  }

  var observer = new MutationObserver(function () { enhance(); });
  function start() {
    if (document.body) observer.observe(document.body, { childList: true, subtree: true });
    enhance();
    setInterval(enhance, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
