// Studio notes button. One file, shared by every app: leave a note, point at the thing you mean, send.
// Source of truth: omgbrasco/studio-app public/notes.js. Other repos hold a copy; change it here, then copy it over.
// Use: <script src="notes.js" data-app="the-app-id" defer></script>  (add data-hidden to start without the button)
// Notes go to the owner-locked `feedback` collection. A signed-in app sends with its own account (setSender);
// everywhere else a notes code, typed once per app and checked by firestore.rules, proves whose note it is.
(function () {
  'use strict';
  var me = document.currentScript, APP = (me && me.dataset.app) || 'unknown', hidden = !!(me && 'hidden' in me.dataset);
  var ROOT = 'projects/studio-ae9f7/databases/(default)/documents';
  var API = 'https://firestore.googleapis.com/v1/' + ROOT + ':commit?key=AIzaSyCrb8gj56cp19MRQNRKq7MdcQV0TQYDIPs'; // public identifier, not a secret
  var STORE = 'studio-notes-' + APP;
  var S = { code: '', queue: [], draft: '', y: 0.45 };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) {}
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }

  var sender = null, target = null, about = null, badCode = false, sending = null;

  // ---------- sending ----------
  function day() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function device() {
    var u = navigator.userAgent, os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Other';
    return os + (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true ? ' app' : ' browser') + ' ' + innerWidth + 'x' + innerHeight;
  }
  function makeNote(text, app, t) {
    return { nid: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), text: String(text).slice(0, 3000), app: app || APP,
      screen: screenName(), target: t ? t.label : '', path: t ? t.path : '', device: device(), day: day() };
  }
  async function post(n) {
    var fields = { key: { stringValue: S.code } };
    Object.keys(n).forEach(function (k) { fields[k] = { stringValue: n[k] }; });
    var id = n.nid + Math.random().toString(36).slice(2, 8);
    var r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{
      update: { name: ROOT + '/feedback/' + id, fields: fields }, currentDocument: { exists: false },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }] }) });
    return r.ok ? 'sent' : r.status === 403 ? 'code' : 'later';
  }
  // Sends everything waiting, oldest first. Returns 'sent', 'code' (missing or wrong) or 'later' (no signal).
  function flush() {
    if (!sending) sending = (async function () {
      while (S.queue.length) {
        var n = S.queue[0], got;
        if (sender) { hand(n); got = 'sent'; }
        else if (!S.code) return 'code';
        else { try { got = await post(n); } catch (e) { got = 'later'; } }
        if (got === 'code') { S.code = ''; badCode = true; save(); }
        if (got !== 'sent') return got;
        S.queue = S.queue.filter(function (q) { return q.nid !== n.nid; }); save();
      }
      return 'sent';
    })().finally(function () { sending = null; paint(); });
    return sending;
  }
  // The signed-in app's database keeps the note on the phone until there's signal, so don't wait for it.
  function hand(n) { Promise.resolve().then(function () { return sender(n); }).catch(function () { S.queue.push(n); save(); paint(); }); }
  function send(text, app, t) { S.queue.push(makeNote(text, app, t)); save(); return flush(); }

  // ---------- what the note is about ----------
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 100); }
  function shown(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; }
  function screenName() {
    var top = document.querySelector('dialog[open]') || document, out = [];
    [top.querySelectorAll('[role=tab][aria-selected=true]'), top.querySelectorAll('h1,h2,h3')].forEach(function (list) {
      var hit = Array.prototype.find.call(list, shown); if (hit) out.push(clean(hit.textContent)); });
    if (location.hash) out.push(location.hash);
    return out.join(' / ').slice(0, 200);
  }
  function describe(e) {
    e = e.closest('button,a,label,[role=button],[role=tab],input,select,textarea,img') || e;
    var label = clean(e.getAttribute('aria-label') || e.getAttribute('alt') || e.innerText || e.getAttribute('placeholder') || e.getAttribute('title')) || e.tagName.toLowerCase();
    var path = [], n = e;
    while (n && n.nodeType === 1 && n !== document.body && path.length < 5) {
      if (n.id) { path.unshift('#' + n.id); break; }
      var c = Array.prototype.slice.call(n.classList, 0, 2).map(function (x) { return '.' + x; }).join('');
      var i = n.parentElement ? Array.prototype.indexOf.call(n.parentElement.children, n) + 1 : 1;
      path.unshift(n.tagName.toLowerCase() + c + ':nth-child(' + i + ')'); n = n.parentElement;
    }
    return { el: e, label: label, path: path.join(' > ').slice(0, 300) };
  }

  // ---------- the button and panel, in their own shadow so no app's styles reach them ----------
  var host = document.createElement('studio-notes'), root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' +
    ':host{all:initial;color-scheme:light dark;--bg:#fff;--ink:#17181d;--soft:#5d606b;--line:#d5d7de;--in:#f3f4f7;--act:#2447e6}' +
    '@media(prefers-color-scheme:dark){:host{--bg:#1d1f26;--ink:#f3f4f8;--soft:#b0b4c1;--line:#41444f;--in:#2a2d36;--act:#4a69ff}}' +
    '*{box-sizing:border-box;font:16px/1.4 system-ui,-apple-system,sans-serif}[hidden]{display:none!important}' +
    'button{border:0;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}:focus-visible{outline:3px solid var(--act);outline-offset:2px}' +
    '#tab{position:fixed;right:0;z-index:2147483646;width:44px;height:52px;padding:0;background:none;touch-action:none;display:grid;place-items:center end}' +
    '#tab span{display:grid;place-items:center;width:30px;height:44px;border-radius:14px 0 0 14px;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-right:0;box-shadow:0 2px 10px #0003;position:relative}' +
    '#tab svg{width:18px;height:18px}#dot{position:absolute;top:5px;left:4px;width:9px;height:9px;border-radius:50%;background:#e5482d}' +
    '#panel{position:fixed;z-index:2147483647;top:calc(env(safe-area-inset-top) + 10px);left:10px;right:10px;max-width:440px;margin:auto;max-height:calc(100% - 20px);overflow:auto;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:20px;padding:14px;box-shadow:0 12px 40px #0006}' +
    '.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}h2{margin:0;font-size:18px;font-weight:700}' +
    '#x{width:44px;height:44px;margin:-6px -8px -6px 0;background:none;font-size:24px}' +
    'textarea,input{width:100%;color:var(--ink);background:var(--in);border:1px solid var(--line);border-radius:12px;padding:11px 12px;display:block}textarea{height:96px;resize:none}::placeholder{color:var(--soft);opacity:1}' +
    'label{display:block;margin:10px 0 4px;font-size:14px;color:var(--soft)}' +
    '.row{display:flex;gap:8px;margin-top:10px}.row button{min-height:46px;border-radius:12px;font-weight:600;padding:0 14px}' +
    '#point{flex:1;min-width:0;background:var(--in);border:1px solid var(--line);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#go{background:var(--act);color:#fff;min-width:96px}#go:disabled{opacity:.6}' +
    '#msg{margin:10px 0 0;font-size:14px;color:var(--soft)}#msg:empty{display:none}' +
    '#hint{position:fixed;z-index:2147483647;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 10px);max-width:440px;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--act);color:#fff;border-radius:14px;padding:6px 6px 6px 14px;box-shadow:0 6px 24px #0005}#hint button{min-height:44px;padding:0 14px;border-radius:10px;background:#0003;color:#fff;font-weight:600}' +
    '#box{position:fixed;z-index:2147483645;pointer-events:none;border:3px solid var(--act);border-radius:8px}' +
    '</style>' +
    '<button id="tab" type="button" aria-label="Leave a note"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><i id="dot" hidden></i></span></button>' +
    '<div id="box" hidden></div>' +
    '<div id="hint" role="status" hidden><span>Tap the thing you mean</span><button id="stop" type="button">Cancel</button></div>' +
    '<form id="panel" role="dialog" aria-labelledby="ttl" hidden><div class="top"><h2 id="ttl">Leave a note</h2><button id="x" type="button" aria-label="Close">×</button></div>' +
    '<textarea id="text" maxlength="3000" aria-label="Your note" placeholder="What should change?"></textarea>' +
    '<div id="codeRow"><label for="code">Notes code (once per app)</label><input id="code" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></div>' +
    '<div class="row"><button id="point" type="button"></button><button id="go">Send</button></div><p id="msg" role="status"></p></form>';
  var $ = function (id) { return root.getElementById(id); };
  var tab = $('tab'), panel = $('panel'), text = $('text'), code = $('code'), msg = $('msg'), box = $('box'), hint = $('hint');

  function paint() {
    var n = S.queue.length;
    tab.hidden = hidden || !panel.hidden || !hint.hidden; tab.style.top = 'calc(' + S.y * 100 + '% - 26px)'; $('dot').hidden = !n;
    $('codeRow').hidden = !!(sender || S.code);
    $('ttl').textContent = about ? 'Note about ' + about.name : 'Leave a note';
    $('point').hidden = !!about; $('point').textContent = target ? 'About: ' + target.label : 'Point at something';
    var r = target && !panel.hidden && target.el.isConnected && target.el.getBoundingClientRect();
    box.hidden = !r; if (r) frame(r);
  }
  function frame(r) { box.style.cssText = 'left:' + (r.left - 4) + 'px;top:' + (r.top - 4) + 'px;width:' + (r.width + 8) + 'px;height:' + (r.height + 8) + 'px'; }
  function waiting() { return S.queue.length === 1 ? '1 note is' : S.queue.length + ' notes are'; }
  function open(app, name) {
    place(); // a dialog that just closed may still hold us, and nothing inside it shows
    about = app && app !== APP ? { app: app, name: name || app } : null; target = null; panel.hidden = false; text.value = S.draft;
    msg.textContent = S.queue.length ? waiting() + ' saved here, waiting to send.' : ''; paint(); text.focus({ preventScroll: true });
  }
  function close() { panel.hidden = true; target = null; paint(); place(); }

  text.oninput = function () { S.draft = text.value; save(); };
  $('x').onclick = close;
  panel.onkeydown = function (e) { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  panel.onsubmit = async function (e) {
    e.preventDefault();
    var t = text.value.trim(), c = (code.value.toLowerCase().match(/[a-z]+/g) || []).join('-');
    if (!t && !S.queue.length) { msg.textContent = 'Write something first.'; return; }
    if (c) { S.code = c; code.value = ''; badCode = false; }
    if (t) { S.queue.push(makeNote(t, about && about.app, target)); S.draft = text.value = ''; target = null; }
    save(); $('go').disabled = true; msg.textContent = 'Sending'; paint();
    var got = await flush(); $('go').disabled = false;
    if (got === 'sent') { msg.textContent = 'Sent. Thank you!'; setTimeout(function () { if (!panel.hidden && !text.value && msg.textContent.indexOf('Sent') === 0) close(); }, 1300); }
    else if (got === 'code') { msg.textContent = badCode ? 'That code didn’t work. Your note is saved, so try the code again.' : 'Your note is saved. Add the notes code to send it.'; code.focus(); }
    else msg.textContent = 'Saved on this device. It sends by itself when there’s a connection.';
  };

  // ---------- pointing: the next tap picks something instead of pressing it ----------
  var from = null, quietUntil = 0;
  function mine(e) { return e.composedPath().indexOf(host) >= 0; }
  function guard(e) {
    var picking = !hint.hidden, quiet = Date.now() < quietUntil;
    if (picking ? mine(e) : !quiet) return;
    if (!picking && e.type === 'pointerdown') { quietUntil = 0; return; } // a new tap
    if (!picking && e.type === 'click') quietUntil = 0;
    e.stopImmediatePropagation(); if (e.type === 'click' || e.type === 'mousedown') e.preventDefault();
    if (!picking) return;
    if (e.type === 'pointerdown') from = { x: e.clientX, y: e.clientY };
    if (e.type === 'pointerup' && from && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 10) {
      var el = document.elementFromPoint(e.clientX, e.clientY);
      quietUntil = Date.now() + 500; // swallow the click that follows this tap, which can land on the panel that just opened
      if (el && el !== document.documentElement && el !== document.body) target = describe(el);
      donePicking();
    }
  }
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'].forEach(function (t) { window.addEventListener(t, guard, { capture: true, passive: false }); });
  function donePicking() { hint.hidden = true; panel.hidden = false; paint(); }
  $('point').onclick = function () { target = null; from = null; panel.hidden = true; hint.hidden = false; paint(); };
  $('stop').onclick = donePicking;

  // ---------- the tab slides up and down so it never has to sit on something ----------
  var drag = null;
  tab.onpointerdown = function (e) { drag = { y: e.clientY, moved: false }; tab.setPointerCapture(e.pointerId); };
  tab.onpointermove = function (e) { if (!drag) return; if (Math.abs(e.clientY - drag.y) > 6) drag.moved = true; if (drag.moved) { S.y = Math.min(.92, Math.max(.1, e.clientY / innerHeight)); paint(); } };
  tab.onpointerup = tab.onpointercancel = function () { if (drag && drag.moved) save(); setTimeout(function () { drag = null; }, 0); };
  tab.onclick = function () { if (!(drag && drag.moved)) open(); };

  // The app underneath shouldn't react to taps and typing in here.
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchmove', 'touchend', 'keydown', 'keyup', 'keypress', 'input', 'change', 'submit', 'focusin', 'focusout'].forEach(function (t) { host.addEventListener(t, function (e) { e.stopPropagation(); }); });
  // A modal dialog blocks everything outside it, so move in while one is open.
  function place() {
    if (!panel.hidden && host.isConnected) return;
    var d = document.querySelectorAll('dialog[open]'), home = document.body;
    for (var i = d.length - 1; i >= 0; i--) if (d[i].matches(':modal')) { home = d[i]; break; }
    if (host.parentNode !== home) home.appendChild(host);
  }
  function start() {
    place(); paint();
    new MutationObserver(function () { if (!host.isConnected || host.parentNode !== document.body || document.querySelector('dialog[open]')) place(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    addEventListener('online', flush); addEventListener('scroll', function () { if (target) paint(); }, { passive: true, capture: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && S.queue.length) flush(); });
    if (S.queue.length) flush();
  }
  window.StudioNotes = {
    open: open, send: send,
    ready: function () { return !!(sender || S.code); },
    show: function (on) { hidden = !on; paint(); },
    setSender: function (fn) { sender = fn || null; paint(); if (sender && S.queue.length) flush(); }
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
