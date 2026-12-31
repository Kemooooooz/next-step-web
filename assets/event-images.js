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
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return h;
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
  function pastCard(e) {
    var img = e.image_url
      ? '<img src="' + esc(e.image_url) + '" alt="بوستر ' + esc(e.title) + '" loading="lazy" style="width:100%;max-height:440px;object-fit:contain;background:#0b1220;border-radius:12px;margin-bottom:12px;display:block">'
      : '';
    var meta = [fmtDate(e.event_date), e.event_time ? String(e.event_time).slice(0, 5) : '', e.location || ''].filter(Boolean).join(' · ');
    return '<article style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:16px;color:#0f172a">'
      + img
      + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px">'
      + '<span style="font-size:12px;padding:3px 10px;border-radius:999px;background:#dcfce7;color:#15803d">' + esc(e.event_type || 'فعالية') + '</span>'
      + '<span style="font-size:12px;color:#64748b">انتهت</span></div>'
      + '<h3 style="margin:0 0 8px;font-size:18px">' + esc(e.title) + '</h3>'
      + '<div style="color:#64748b;font-size:13px;margin-bottom:8px">' + esc(meta) + '</div>'
      + (e.public_description ? '<p style="margin:0;color:#334155;font-size:14px;line-height:1.8">' + esc(e.public_description) + '</p>' : '')
      + '</article>';
  }
  function findHeading(text) {
    var hs = document.querySelectorAll('h1,h2,h3');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].closest('#ns-past-events,#ns-event-image-panel')) continue;
      if (hs[i].textContent.trim().indexOf(text) === 0) return hs[i];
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
    var heading = findHeading('الفعاليات المعلنة');
    if (!heading) return;
    fetchPublished().then(function (rows) {
      var today = todayCairo();
      var upcoming = rows.filter(function (e) { return !e.event_date || e.event_date >= today; });
      var past = rows.filter(function (e) { return e.event_date && e.event_date < today; })
        .sort(function (a, b) { return a.event_date < b.event_date ? 1 : -1; });
      var host = cardAncestor(heading, ['سجّل اهتمامك', 'لوحة الإدارة', 'مرحباً بك في', 'نبحث عن مدرب', 'نموذج الانضمام', 'ركن «الفعاليات السابقة»']);
      if (!host) return;
      var wanted = 'الفعاليات المعلنة (' + upcoming.length + ')'; upcoming.forEach(function (row) { if (!row.image_url || host.querySelector('img.ns-event-poster[data-event-id="' + row.id + '"]')) return; var pimg = document.createElement('img'); pimg.className = 'ns-event-poster'; pimg.setAttribute('data-event-id', row.id); pimg.src = row.image_url; pimg.alt = 'بوستر ' + row.title; pimg.loading = 'lazy'; pimg.style.cssText = 'width:100%;max-height:520px;object-fit:contain;background:#0b1220;border-radius:12px;margin:12px 0;display:block'; var anchor = heading; while (anchor.parentElement && anchor.parentElement !== host) anchor = anchor.parentElement; host.insertBefore(pimg, anchor.nextSibling); });
      if (heading.textContent.trim() !== wanted) heading.textContent = wanted;
      var used = {};
      var titles = Array.prototype.filter.call(host.querySelectorAll('h3,h4,div,span,p'), function (el) { var t = el.textContent.trim(); return t && t.length < 90 && el.children.length <= 3; });
      for (var i = 0; i < titles.length; i++) {
        var title = titles[i].textContent.trim();
        var row = null;
        for (var j = 0; j < rows.length; j++) {
          if (!used[rows[j].id] && String(rows[j].title).trim() === title) { row = rows[j]; break; }
        }
        if (!row) continue;
        used[row.id] = true;
        var cardEl = titles[i].closest('article'); if (!cardEl) { var up = titles[i]; for (var k = 0; k < 6 && up.parentElement; k++) { up = up.parentElement; if ((up.textContent || '').indexOf('الفعاليات المعلنة') > -1) break; cardEl = up; if (up.querySelector('button')) break; } }
        if (!cardEl) continue;
        if (row.event_date && row.event_date < today) {
          if (cardEl.style.display !== 'none') cardEl.style.display = 'none';
        } else if (false) {
          var img = document.createElement('img');
          img.className = 'ns-event-poster';
          img.src = row.image_url;
          img.alt = 'بوستر ' + row.title;
          img.loading = 'lazy';
          img.style.cssText = 'width:100%;max-height:520px;object-fit:contain;background:#0b1220;border-radius:12px;margin-bottom:12px;display:block';
          cardEl.insertBefore(img, cardEl.firstChild);
        }
      }
      var sig = today + '|' + past.map(function (e) { return e.id + ':' + (e.image_url ? e.image_url.length : 0) + ':' + e.event_date; }).join(',');
      var existing = document.getElementById('ns-past-events');
      if (existing && existing.getAttribute('data-sig') === sig) return;
      var wrap = existing || document.createElement('section');
      wrap.id = 'ns-past-events';
      wrap.setAttribute('data-sig', sig);
      wrap.setAttribute('dir', 'rtl');
      wrap.style.cssText = 'background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:20px;margin-top:20px;color:#0f172a';
      wrap.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin:0 0 14px">'
        + '<h2 style="margin:0;font-size:20px">ركن «الفعاليات السابقة»</h2>'
        + '<span style="font-size:12px;color:#64748b">' + past.length + ' فعالية</span></div>'
        + (past.length
          ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">' + past.map(pastCard).join('') + '</div>'
          : '<p style="color:#64748b;margin:0">لا توجد فعاليات سابقة منشورة بعد.</p>');
      if (!existing && host.parentElement) host.parentElement.insertBefore(wrap, host.nextSibling);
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
    var heading = findHeading('مواعيد الفعاليات');
    if (!heading) return;
    var token = sessionToken();
    if (!token) return;
    var panel = document.createElement('section');
    panel.id = 'ns-event-image-panel';
    panel.setAttribute('dir', 'rtl');
    panel.style.cssText = 'background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;padding:20px;margin:20px 0;color:#0f172a';
    panel.innerHTML = '<h2 style="margin:0 0 6px;font-size:18px">صورة / بوستر الفعالية</h2>'
      + '<p style="color:#64748b;font-size:13px;margin:0 0 14px">اختر فعالية وارفع صورتها لتظهر في بطاقتها بالرابط العام (وفي ركن الفعاليات السابقة بعد انتهائها).</p>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">'
      + '<select id="ns-event-select" style="min-width:260px;padding:10px;border-radius:10px;background:#ffffff;color:#0f172a;border:1px solid #cbd5e1"><option value="">جاري تحميل الفعاليات…</option></select>'
      + '<input id="ns-event-file" type="file" accept="image/*" style="color:#334155">'
      + '<button id="ns-event-upload" type="button" style="padding:10px 18px;border:0;border-radius:10px;background:#059669;color:#fff;cursor:pointer;font-weight:700">رفع صورة الفعالية</button>'
      + '</div>'
      + '<div id="ns-event-status" style="margin-top:10px;font-size:13px;color:#64748b"></div>'
      + '<img id="ns-event-preview" alt="معاينة صورة الفعالية" style="display:none;max-width:320px;width:100%;margin-top:12px;border-radius:12px">';
    var host = cardAncestor(heading, ['إضافة فعالية', 'لوحة التحكم']);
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

/* Past events: horizontal slider (drag + arrows) instead of a crowded grid. */
(function () {
  function enhance() {
    var box = document.getElementById('ns-past-events');
    if (!box || box.querySelector('#ns-past-controls')) return;
    box.dataset.nsSlider = '1';
    var track = null;
    var divs = box.querySelectorAll('div');
    for (var i = 0; i < divs.length; i++) {
      if ((divs[i].getAttribute('style') || '').indexOf('grid') > -1) { track = divs[i]; break; }
    }
    if (!track) {
      track = document.createElement('div');
      var msg = box.querySelector('p');
      if (msg) { box.insertBefore(track, msg); track.appendChild(msg); }
      else box.appendChild(track);
    }
    track.id = 'ns-past-track';
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', 'الفعاليات السابقة - مرّر أفقيًا أو اسحب');
    track.style.display = 'flex';
    track.style.gap = '14px';
    track.style.overflowX = 'auto';
    track.style.overflowY = 'hidden';
    track.style.scrollSnapType = 'x mandatory';
    track.style.scrollBehavior = 'smooth';
    track.style.cursor = 'grab';
    track.style.padding = '4px 2px 12px';
    track.style.webkitOverflowScrolling = 'touch';
    Array.prototype.forEach.call(track.children, function (card) {
      card.style.flex = '0 0 min(320px, 85%)';
      card.style.scrollSnapAlign = 'start';
    });
    var controls = document.createElement('div');
    controls.id = 'ns-past-controls';
    controls.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin:0 0 8px';
    function arrow(label, text, dir) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.style.cssText = 'width:40px;height:40px;border-radius:50%;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:22px;line-height:1;cursor:pointer';
      b.addEventListener('click', function () {
        track.scrollBy({ left: dir * Math.max(280, track.clientWidth * 0.8), behavior: 'smooth' });
      });
      return b;
    }
    controls.appendChild(arrow('تمرير الفعاليات السابقة إلى اليمين', '\u203A', 1));
    controls.appendChild(arrow('تمرير الفعاليات السابقة إلى اليسار', '\u2039', -1));
    box.insertBefore(controls, track);
    var hint = document.createElement('div');
    hint.textContent = 'اسحب يمينًا وشمالًا أو استخدم الأسهم لتصفح الفعاليات السابقة';
    hint.style.cssText = 'font-size:12px;color:#64748b;margin:0 0 6px';
    box.insertBefore(hint, track);
    var down = false, startX = 0, startScroll = 0;
    track.addEventListener('pointerdown', function (e) {
      down = true; startX = e.clientX; startScroll = track.scrollLeft;
      track.style.cursor = 'grabbing'; track.style.scrollBehavior = 'auto';
      if (track.setPointerCapture) { try { track.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    track.addEventListener('pointermove', function (e) {
      if (!down) return;
      track.scrollLeft = startScroll - (e.clientX - startX);
    });
    function endDrag() { down = false; track.style.cursor = 'grab'; track.style.scrollBehavior = 'smooth'; }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
  }
  new MutationObserver(enhance).observe(document.documentElement, { childList: true, subtree: true });
  enhance();
})();

/* Past events belong only in the past-events slider, not in announced. */
(function () {
  function hidePastFromAnnounced() {
    var track = document.getElementById('ns-past-track');
    if (!track) return;
    var titles = Array.prototype.map.call(track.querySelectorAll('h3'), function (h) { return h.textContent.trim(); });
    if (!titles.length) return;
    var buttons = Array.prototype.filter.call(document.querySelectorAll('button'), function (b) {
      return b.textContent.indexOf('تسجيل ضيف') > -1;
    });
    buttons.forEach(function (btn) {
      var node = btn, card = null;
      for (var i = 0; i < 8 && node.parentElement; i++) {
        node = node.parentElement;
        var regs = Array.prototype.filter.call(node.querySelectorAll('button'), function (b) {
          return b.textContent.indexOf('تسجيل ضيف') > -1;
        });
        if (regs.length !== 1) break;
        if (node.querySelector('#ns-past-track')) break; if ((node.textContent || '').indexOf('الفعاليات المعلنة') > -1) break; if (node.querySelectorAll('strong').length !== 1) break;
        card = node;
      }
      var own = card && card.querySelector('strong'); if (own && titles.indexOf(own.textContent.trim()) > -1) {
        card.style.display = 'none';
      }
    });
  }
  new MutationObserver(hidePastFromAnnounced).observe(document.documentElement, { childList: true, subtree: true });
  hidePastFromAnnounced();
})();

/* First-paint correction: a past event must never appear under «الفعاليات المعلنة».
   The poster query above returns ~1.5 MB of base64 images and can take 10-20 s on a
   phone, so the date check reads the rendered dates instead of waiting for it. */
(function () {
  'use strict';
  function todayCairo() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  function eventDate(card) {
    var els = card.querySelectorAll('span,div');
    for (var i = 0; i < els.length; i++) {
      var t = els[i].textContent || '';
      if (t.indexOf('\uD83D\uDCC5') === -1) continue;
      var m = t.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (m) return m[1] + '-' + m[2] + '-' + m[3];
    }
    return null;
  }
  function findHeading() {
    var hs = document.querySelectorAll('h1,h2,h3');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].closest('#ns-past-events,#ns-event-image-panel')) continue;
      if (hs[i].textContent.trim().indexOf('الفعاليات المعلنة') === 0) return hs[i];
    }
    return null;
  }
  function sync() {
    var heading = findHeading();
    if (!heading || heading.textContent.indexOf('\u2026') > -1) return;
    var panel = heading.parentElement; if (panel && panel.style.display === 'none') panel.style.display = '';
    if (!panel) return;
    var list = null;
    for (var i = 0; i < panel.children.length; i++) {
      var ch = panel.children[i];
      if (ch !== heading && (ch.getAttribute('style') || '').indexOf('column') > -1) { list = ch; break; }
    }
    if (!list) return;
    var today = todayCairo(), upcoming = 0, cards = list.children;
    for (var k = 0; k < cards.length; k++) {
      var d = eventDate(cards[k]);
      if (d && d < today) {
        if (cards[k].style.display !== 'none') cards[k].style.display = 'none';
      } else {
        if (cards[k].style.display === 'none') cards[k].style.display = '';
        upcoming++;
      }
    }
    var want = 'الفعاليات المعلنة (' + upcoming + ')';
    if (heading.textContent.trim() === want) return;
    for (var n = heading.childNodes.length - 1; n >= 0; n--) {
      var node = heading.childNodes[n];
      if (node.nodeType === 3 && /[\d\u2026]/.test(node.nodeValue)) { node.nodeValue = String(upcoming); return; }
    }
    heading.textContent = want;
  }
  new MutationObserver(sync).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', sync);
  window.addEventListener('load', sync);
  sync();
  setTimeout(sync, 300);
  setTimeout(sync, 1200);
  setTimeout(sync, 3000);
})();
