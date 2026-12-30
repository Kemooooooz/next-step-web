// NEXT STEP — event images + past events (public page) and image upload (admin).
// Data lives in Supabase: public.events_schedule.image_url (text, nullable).
(function () {
  'use strict';
  var SB = 'https://eoxtvxbrqsrrsgoggegx.supabase.co';
  var KEY = 'sb_publishable_82Zucq5ps8T8YD3jntVIQw_fR4PvaQ4';
  var cache = { at: 0, rows: null };
  function todayCairo() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(d) {
    if (!d) return '—';
    var dt = new Date(d + 'T12:00:00');
    return isNaN(dt) ? d : dt.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function headers(token) {
    var h = { apikey: KEY, 'Content-Type': 'application/json' }; if (token) h.Authorization = 'Bearer ' + token; return h;
  }
  function sessionToken() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('auth-token') > -1) {
          var v = JSON.parse(localStorage.getItem(k));
          if (v && v.access_token) return v.access_token;
          if (v && v.currentSession && v.currentSession.access_token) return v.currentSession.access_token;
        }
      }
    } catch (e) {}
    return null;
  }
  function fetchPublished() {
    if (cache.rows && Date.now() - cache.at < 30000) return Promise.resolve(cache.rows);
    var url = SB + '/rest/v1/events_schedule?select=id,title,event_type,event_date,event_time,location,public_description,image_url&is_published=eq.true&order=event_date.asc';
    return fetch(url, { headers: headers() }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (rows) { cache = { at: Date.now(), rows: rows }; return rows; });
  }
  function card(e, past) {
    var img = e.image_url
      ? '<img src="' + esc(e.image_url) + '" alt="بوستر ' + esc(e.title) + '" loading="lazy" style="width:100%;max-height:440px;object-fit:contain;background:#0b1220;border-radius:12px;margin-bottom:12px;display:block">'
      : '';
    var meta = [fmtDate(e.event_date), e.event_time ? String(e.event_time).slice(0, 5) : '', e.location || ''].filter(Boolean).join(' · ');
    return '<article style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:16px">'
      + img
      + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px">'
      + '<span style="font-size:12px;padding:3px 10px;border-radius:999px;background:rgba(16,185,129,.15);color:#34d399">' + esc(e.event_type || 'فعالية') + '</span>'
      + (past ? '<span style="font-size:12px;color:#94a3b8">انتهت</span>' : '')
      + '</div>'
      + '<h3 style="margin:0 0 8px;font-size:18px">' + esc(e.title) + '</h3>'
      + '<div style="color:#94a3b8;font-size:13px;margin-bottom:8px">' + esc(meta) + '</div>'
      + (e.public_description ? '<p style="margin:0;color:#cbd5e1;font-size:14px;line-height:1.8">' + esc(e.public_description) + '</p>' : '')
      + '</article>';
  }
  function sectionHtml(title, rows, past, emptyText) {
    return '<div style="display:flex;justify-content:space-between;align-items:center;margin:0 0 14px">'
      + '<h2 style="margin:0;font-size:20px">' + esc(title) + '</h2>'
      + '<span style="font-size:12px;color:#94a3b8">' + rows.length + ' فعالية</span></div>'
      + (rows.length
        ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">' + rows.map(function (e) { return card(e, past); }).join('') + '</div>'
        : '<p style="color:#94a3b8;margin:0">' + esc(emptyText) + '</p>');
  }
  function findHeading(text, prefix) {
    var hs = document.querySelectorAll('h1,h2,h3');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].closest('#ns-events-managed,#ns-event-image-panel')) continue; var t = hs[i].textContent.trim();
      if (prefix ? t.indexOf(text) === 0 : t === text) return hs[i];
    }
    return null;
  }
  function cardAncestor(heading, mustNotContain) {
    var best = heading.parentElement;
    var el = heading;
    for (var i = 0; i < 6 && el.parentElement; i++) {
      el = el.parentElement;
      var t = el.textContent || '';
      if (mustNotContain.some(function (s) { return t.indexOf(s) > -1; })) break;
      best = el;
    }
    return best;
  }
  function renderPublic() {
    var heading = findHeading('الفعاليات المعلنة', true);
    if (!heading || heading.closest('#ns-events-managed')) {
      var orig = document.querySelectorAll('h1,h2');
      heading = null;
      for (var i = 0; i < orig.length; i++) {
        if (orig[i].textContent.trim() === 'الفعاليات المعلنة' && !orig[i].closest('#ns-events-managed')) { heading = orig[i]; break; }
      }
      if (!heading && document.getElementById('ns-events-managed')) return;
      if (!heading) return;
    }
    fetchPublished().then(function (rows) {
      var today = todayCairo();
      var upcoming = rows.filter(function (e) { return !e.event_date || e.event_date >= today; });
      var past = rows.filter(function (e) { return e.event_date && e.event_date < today; })
        .sort(function (a, b) { return a.event_date < b.event_date ? 1 : -1; });
      var sig = today + '|' + rows.map(function (e) { return e.id + ':' + (e.image_url ? e.image_url.length : 0) + ':' + e.event_date; }).join(',');
      var existing = document.getElementById('ns-events-managed');
      var host = cardAncestor(heading, ['سجّل اهتمامك', 'لوحة الإدارة', 'مرحباً بك في', 'نبحث عن مدرب', 'نموذج الانضمام', 'ركن «الفعاليات السابقة»']);
      if (host && host.id !== 'ns-events-managed') host.style.display = 'none';
      if (existing && existing.getAttribute('data-sig') === sig) return;
      var wrap = existing || document.createElement('div');
      wrap.id = 'ns-events-managed';
      wrap.setAttribute('data-sig', sig);
      wrap.setAttribute('dir', 'rtl');
      wrap.innerHTML =
        '<section style="background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:20px;margin-bottom:20px">'
        + sectionHtml('الفعاليات المعلنة', upcoming, false, 'لا توجد فعاليات قادمة معلنة حالياً.') + '</section>'
        + '<section style="background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:20px;margin-bottom:20px">'
        + sectionHtml('ركن «الفعاليات السابقة»', past, true, 'لا توجد فعاليات سابقة منشورة بعد.') + '</section>';
      if (!existing && host && host.parentElement) host.parentElement.insertBefore(wrap, host.nextSibling);
      else if (!existing) heading.parentElement.appendChild(wrap);
    }).catch(function () {});
  }
  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        if (file.size <= 900000) return resolve(reader.result);
        var img = new Image();
        img.onerror = function () { resolve(reader.result); };
        img.onload = function () {
          var scale = Math.min(1, 1400 / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function renderAdmin() {
    if (document.getElementById('ns-event-image-panel')) return;
    var heading = findHeading('مواعيد الفعاليات', true);
    if (!heading) return;
    var token = sessionToken();
    if (!token) return;
    var panel = document.createElement('section');
    panel.id = 'ns-event-image-panel';
    panel.setAttribute('dir', 'rtl');
    panel.style.cssText = 'background:rgba(15,23,42,.55);border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:20px;margin:20px 0';
    panel.innerHTML = '<h2 style="margin:0 0 6px;font-size:18px">صورة / بوستر الفعالية</h2>'
      + '<p style="color:#94a3b8;font-size:13px;margin:0 0 14px">اختر فعالية وارفع صورتها لتظهر في بطاقتها بالرابط العام (وفي ركن الفعاليات السابقة بعد انتهائها).</p>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">'
      + '<select id="ns-event-select" style="min-width:260px;padding:10px;border-radius:10px;background:#0b1220;color:#e2e8f0;border:1px solid rgba(255,255,255,.15)"><option value="">جاري تحميل الفعاليات…</option></select>'
      + '<input id="ns-event-file" type="file" accept="image/*" style="color:#cbd5e1">'
      + '<button id="ns-event-upload" type="button" style="padding:10px 18px;border:0;border-radius:10px;background:#059669;color:#fff;cursor:pointer;font-weight:700">رفع صورة الفعالية</button>'
      + '</div>'
      + '<div id="ns-event-status" style="margin-top:10px;font-size:13px;color:#94a3b8"></div>'
      + '<img id="ns-event-preview" alt="معاينة صورة الفعالية" style="display:none;max-width:320px;width:100%;margin-top:12px;border-radius:12px">';
    var host = cardAncestor(heading, ['إضافة فعالية جديدة']);
    if (host && host.parentElement) host.parentElement.insertBefore(panel, host);
    else heading.parentElement.insertBefore(panel, heading);
    var select = panel.querySelector('#ns-event-select');
    var status = panel.querySelector('#ns-event-status');
    var preview = panel.querySelector('#ns-event-preview');
    function showPreview(rows) {
      var row = (rows || []).filter(function (e) { return String(e.id) === select.value; })[0];
      if (row && row.image_url) { preview.src = row.image_url; preview.style.display = 'block'; }
      else { preview.removeAttribute('src'); preview.style.display = 'none'; }
    }
    function loadEvents(keepId) {
      return fetch(SB + '/rest/v1/events_schedule?select=id,title,event_date,is_published,image_url&order=event_date.desc', { headers: headers(token) })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (rows) {
          select.innerHTML = rows.map(function (e) {
            return '<option value="' + esc(e.id) + '">' + esc(e.title) + ' — ' + esc(e.event_date || '') + (e.image_url ? ' (لها صورة)' : '') + '</option>';
          }).join('') || '<option value="">لا توجد فعاليات</option>';
          if (keepId) select.value = keepId;
          showPreview(rows);
          return rows;
        });
    }
    var lastRows = [];
    loadEvents().then(function (rows) { lastRows = rows; }).catch(function (err) { status.textContent = 'تعذّر تحميل الفعاليات: ' + err.message; });
    select.addEventListener('change', function () { showPreview(lastRows); });
    panel.querySelector('#ns-event-upload').addEventListener('click', function () {
      var fileInput = panel.querySelector('#ns-event-file');
      var id = select.value;
      if (!id) { status.textContent = 'اختر فعالية أولاً.'; return; }
      if (!fileInput.files || !fileInput.files[0]) { status.textContent = 'اختر ملف صورة أولاً.'; return; }
      status.textContent = 'جاري رفع الصورة…';
      fileToDataUrl(fileInput.files[0]).then(function (dataUrl) {
        return fetch(SB + '/rest/v1/events_schedule?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: Object.assign(headers(token), { Prefer: 'return=representation' }),
          body: JSON.stringify({ image_url: dataUrl })
        });
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 160)); });
        return r.json();
      }).then(function (rows) {
        if (!rows.length || !rows[0].image_url) throw new Error('لم يتم تأكيد حفظ الصورة');
        cache = { at: 0, rows: null };
        status.textContent = 'تم رفع صورة الفعالية وحفظها بنجاح ✅';
        return loadEvents(id).then(function (r2) { lastRows = r2; });
      }).catch(function (err) { status.textContent = 'فشل الرفع: ' + err.message; });
    });
  }
  var timer = null;
  function tick() {
    if (location.hash.indexOf('/public') > -1) renderPublic();
    else renderAdmin();
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(tick, 350); }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', schedule);
  schedule();
})();
