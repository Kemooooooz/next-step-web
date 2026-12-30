// NEXT STEP — private member profile (token link) + admin approval notice.
(function(){
'use strict';
var SB='https://eoxtvxbrqsrrsgoggegx.supabase.co';
var KEY='sb_publishable_82Zucq5ps8T8YD3jntVIQw_fR4PvaQ4';
var lastAuth='';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function profileUrl(token){return location.origin+location.pathname+'#/public/member/'+encodeURIComponent(token);}
function waPhone(p){var d=String(p||'').replace(/\D/g,'');if(d.indexOf('00')===0)d=d.slice(2);if(d.charAt(0)==='0')d='20'+d.slice(1);return d;}
function fmtDate(v){if(!v)return '';var d=new Date(v);return isNaN(d)?String(v):d.toLocaleDateString('ar-EG');}
async function rpc(name,body,auth){
 var h={'apikey':KEY,'Content-Type':'application/json'};
 h['Authorization']=auth||('Bearer '+KEY);
 var r=await fetch(SB+'/rest/v1/rpc/'+name,{method:'POST',headers:h,body:JSON.stringify(body||{})});
 var t=await r.text(); var data=null; try{data=t?JSON.parse(t):null;}catch(e){}
 if(!r.ok)throw new Error((data&&(data.message||data.hint))||('HTTP '+r.status));
 return data;
}
function overlay(html){
 var old=document.getElementById('ns-member-profile'); if(old)old.remove();
 var el=document.createElement('div'); el.id='ns-member-profile'; el.dir='rtl';
 el.style.cssText='position:fixed;inset:0;z-index:99999;overflow:auto;background:#f4f6f8;font-family:inherit;padding:24px 14px;color:#14202b';
 el.innerHTML='<div style="max-width:860px;margin:0 auto">'+html+'</div>';
 document.body.appendChild(el); return el;
}
function card(inner){return '<section style="background:#fff;border:1px solid #dfe6ec;border-radius:18px;padding:22px;margin:16px 0;box-shadow:0 8px 28px rgba(20,40,60,.07)">'+inner+'</section>';}
async function renderProfile(token){
 overlay(card('<h1 style="margin:0 0 8px">الملف الشخصي — NEXT STEP</h1><p>جاري تحميل ملفك الشخصي…</p>'));
 try{
  var p=await rpc('get_member_profile',{p_token:token});
  if(!p){overlay(card('<h1>الرابط غير صالح</h1><p>هذا الرابط الخاص غير صحيح أو تم إلغاؤه. تواصل مع إدارة NEXT STEP للحصول على رابط جديد.</p><p><a href="#/public">العودة إلى الصفحة العامة</a></p>'));return;}
  var roles=(p.roles&&p.roles.length)?p.roles.map(function(r){return '<span style="display:inline-block;background:#e8f2ff;border-radius:999px;padding:5px 12px;margin:3px">'+esc(r)+'</span>';}).join(''):'عضو';
  var events=(p.events&&p.events.length)?p.events.map(function(e){return '<li style="margin:10px 0"><strong>'+esc(e.title)+'</strong> — '+esc(e.registration_kind||'')+'<br><small>'+esc(fmtDate(e.event_date))+(e.event_time?' • '+esc(e.event_time):'')+(e.location?' • '+esc(e.location):'')+(e.event_type?' • '+esc(e.event_type):'')+'</small></li>';}).join(''):'<li>لا توجد فعاليات مسجل فيها بعد.</li>';
  var training=(p.training_requests&&p.training_requests.length)?p.training_requests.map(function(t){return '<li style="margin:10px 0"><strong>'+esc(t.title)+'</strong>'+(t.requested_role?' — '+esc(t.requested_role):'')+'<br><small>الحالة: '+esc(t.status||'')+' • '+esc(fmtDate(t.created_at))+'</small></li>';}).join(''):'<li>لا توجد طلبات تدريب مسجلة.</li>';
  overlay(
   card('<div style="color:#2874c6;font-weight:700">NEXT STEP</div><h1 style="margin:8px 0">'+esc(p.full_name)+'</h1><p>الحالة: <strong>'+esc(p.membership_status||'عضو معتمد')+'</strong>'+(p.member_since?' • عضو منذ '+esc(fmtDate(p.member_since)):'')+'</p><div>الدور / الأدوار: '+roles+'</div><p style="color:#5b6b78">هذه مساحتك الخاصة؛ الرابط شخصي فلا تشاركه مع آخرين.</p>')+
   card('<h2 style="margin-top:0">الفعاليات المسجل فيها</h2><ul>'+events+'</ul>')+
   card('<h2 style="margin-top:0">طلبات التدريب</h2><ul>'+training+'</ul>')+
   '<p style="text-align:center"><a href="#/public">الصفحة العامة لـ NEXT STEP</a></p>'
  );
 }catch(err){overlay(card('<h1>تعذر تحميل الملف</h1><p>'+esc(err.message)+'</p>'));}
}
function route(){
 var m=location.hash.match(/^#\/(?:public\/)?member\/([A-Za-z0-9_-]{32,})/);
 if(m){renderProfile(decodeURIComponent(m[1]));}
 else{var el=document.getElementById('ns-member-profile'); if(el)el.remove();}
}
window.addEventListener('hashchange',route);
function showApprovalNotice(info){
 var url=profileUrl(info.token);
 var text='تم قبول طلبك في NEXT STEP 🎉\nأهلًا '+(info.full_name||'')+'، أصبح لك ملف شخصي خاص بك:\n'+url+'\nاحتفظ بهذا الرابط ولا تشاركه مع آخرين.';
 var phone=waPhone(info.phone);
 var wa=phone?('https://wa.me/'+phone+'?text='+encodeURIComponent(text)):('https://wa.me/?text='+encodeURIComponent(text));
 var el=overlay(card('<h1 style="margin-top:0">تم قبول طلبك</h1><p>تم إنشاء الملف الشخصي للعضو <strong>'+esc(info.full_name||'')+'</strong>. أرسل له هذا الإشعار:</p><textarea id="ns-approval-text" readonly style="width:100%;min-height:130px;padding:12px;border:1px solid #ccd6df;border-radius:12px;font:inherit">'+esc(text)+'</textarea><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a target="_blank" rel="noopener" href="'+wa+'" style="background:#1faa55;color:#fff;padding:11px 18px;border-radius:12px;text-decoration:none;font-weight:700">فتح واتساب للإرسال</a><button id="ns-copy-approval" style="padding:11px 18px;border-radius:12px;border:1px solid #b9c7d4;background:#fff;font:inherit;cursor:pointer">نسخ الإشعار والرابط</button><a target="_blank" rel="noopener" href="'+url+'" style="padding:11px 18px;border-radius:12px;border:1px solid #b9c7d4;color:#14202b;text-decoration:none">فتح الملف الشخصي</a><button id="ns-close-approval" style="padding:11px 18px;border-radius:12px;border:0;background:#eef2f5;font:inherit;cursor:pointer">إغلاق</button></div>'+(phone?'':'<p style="color:#8a5a00">لا يوجد رقم هاتف مسجل؛ استخدم النسخ للإرسال بأي وسيلة.</p>')));
 el.querySelector('#ns-copy-approval').onclick=async function(){try{await navigator.clipboard.writeText(text);this.textContent='تم النسخ ✓';}catch(e){el.querySelector('#ns-approval-text').select();document.execCommand('copy');}};
 el.querySelector('#ns-close-approval').onclick=function(){el.remove();};
}
async function issueAndShow(body,auth){
 var id=null;
 if(body&&typeof body==='object'){id=body.p_registration_request_id||body.registration_request_id||body.p_request_id||body.request_id||body.id||body.p_id||null;}
 if(id==null)return;
 try{var info=await rpc('admin_issue_member_profile_link',{p_registration_request_id:Number(id)},auth); if(info&&info.token)showApprovalNotice(info); return;}
 catch(e){}
 try{var info2=await rpc('admin_issue_member_profile_link',{p_member_id:Number(id)},auth); if(info2&&info2.token)showApprovalNotice(info2);}catch(e){}
}
var origFetch=window.fetch.bind(window);
window.fetch=async function(input,init){
 var url=typeof input==='string'?input:(input&&input.url)||'';
 var method=((init&&init.method)||(input&&input.method)||'GET').toUpperCase();
 var headers=(init&&init.headers)||(input&&input.headers);
 var auth='';
 try{
  if(headers){ if(typeof headers.get==='function')auth=headers.get('Authorization')||headers.get('authorization')||''; else auth=headers.Authorization||headers.authorization||''; }
 }catch(e){}
 if(url.indexOf(SB)===0&&auth&&auth.indexOf(KEY)<0)lastAuth=auth;
 var body=null;
 try{ if(init&&typeof init.body==='string')body=JSON.parse(init.body); }catch(e){}
 var res=await origFetch(input,init);
 try{
  var isApprove=/\/rest\/v1\/rpc\/approve/.test(url)||(method==='PATCH'&&/registration_requests/.test(url)&&body&&/approved|accepted|مقبول/i.test(String(body.status||'')));
  if(isApprove&&res.ok){var a=auth||lastAuth; setTimeout(function(){issueAndShow(body,a);},600);}
 }catch(e){}
 return res;
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',route);else route();
})();
