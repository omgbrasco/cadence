// Studio kit: what every app needs and nobody should build twice. Fix it here and every app that loads it gets the fix.
//   import { kit } from '/kit/kit.js';
//   const K = kit({ id: 'my-app', name: 'My App' });       // at the top of app.js
//   menu.append(...K.rows(), K.version());                  // stats switch, Maker mode (hidden), Add to my phone, version line
//   K.begin({ first: true });                               // once the saved data is loaded
// It does: Maker mode with the notes button, the first-visit "add to your phone" screen, updates that swap in out of sight,
// the studio's 7 anonymous events, error reports, and asking the phone to keep saved data. How it works: starter/README.md.
const ROOT = 'projects/studio-ae9f7/databases/(default)/documents';
const API = `https://firestore.googleapis.com/v1/${ROOT}:commit?key=AIzaSyCrb8gj56cp19MRQNRKq7MdcQV0TQYDIPs`; // public identifier, not a secret
export const BUILD = '__BUILD__'; // replaced with the commit id on deploy
export const EVENTS = ['app_opened', 'onboarding_started', 'onboarding_completed', 'core_action', 'feature_used', 'error_shown', 'feedback_sent'];

const ua = navigator.userAgent, now = () => Date.now(), uid = () => now().toString(36) + Math.random().toString(36).slice(2, 10);
export const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const os = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : 'Computer';
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; e.append(...kids.filter(Boolean)); return e; };
const read = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// The menu rows sit in a CSS layer, so the app's own styles win there. The add-to-phone screen keeps its shape in every app. Colors: --kit-* on :root.
const CSS = `@layer kit{
.kit-row{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;min-height:56px;padding:8px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.kit-row small{display:block;font-size:14px;line-height:1.35;opacity:.75}
.kit-sw{flex:none;width:50px;height:30px;border-radius:15px;background:#8a8a92;position:relative;transition:background .15s}.kit-sw::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}
[aria-checked=true]>.kit-sw{background:var(--kit-act,#2447e6)}[aria-checked=true]>.kit-sw::after{left:23px}
.kit-ver{margin:0;padding:14px 0 0;font-size:14px;opacity:.75;touch-action:manipulation;-webkit-user-select:none;user-select:none}
}
.kit-row.kit-row{padding:10px 0}.kit-row[hidden]{display:none!important}
.kit-add.kit-add{box-sizing:border-box;width:min(380px,calc(100vw - 28px));height:fit-content;max-height:calc(100dvh - 40px);margin:auto;overflow:auto;border:0;padding:24px 20px 14px;border-radius:var(--kit-round,24px);background:var(--kit-bg,#fff);color:var(--kit-ink,#17181d);font:17px/1.4 var(--kit-font,system-ui,sans-serif)}
.kit-add[open]{display:block}.kit-add::backdrop{background:#000a}
.kit-add h2{margin:0 0 6px;font:700 24px/1.15 var(--kit-title,var(--kit-font,system-ui,sans-serif));text-wrap:balance}.kit-add h2:focus{outline:none}.kit-add p{margin:0;text-wrap:pretty}
.kit-add ol{margin:14px 0 6px;padding:0;list-style:none;counter-reset:k}.kit-add li{counter-increment:k;display:grid;grid-template-columns:32px 1fr;gap:12px;align-items:start;padding:9px 0}
.kit-add li::before{content:counter(k);width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:700;background:var(--kit-act,#2447e6);color:var(--kit-on,#fff)}
.kit-add li b{display:block;line-height:32px}.kit-add li small{display:block;font-size:15px;line-height:1.35;margin-top:-3px}
.kit-add button{display:block;width:100%;min-height:52px;margin-top:8px;border:0;border-radius:calc(var(--kit-round,24px)*.65);background:none;color:inherit;font:inherit;font-weight:600;text-align:center;cursor:pointer}.kit-add button.kit-main{background:var(--kit-act,#2447e6);color:var(--kit-on,#fff)}.kit-add button[hidden],.kit-add ol[hidden]{display:none}`;

// busy(): true while a reload would interrupt something. save(): put everything away before a reload. shape(): counts to send with
// every opening and closing; numbers and switches only. sw: false for an app that registers its own worker. stats: false sends nothing at all, for an app that says so.
// build: the version to show, for an app whose deploy stamps nothing.
export function kit({ id, name, busy = () => false, save = () => {}, shape = () => ({}), saved = 'What you do here is saved in the icon you open it from', sw = true, stats = true, build = BUILD }) {
  document.head.append(el('style', '', CSS));
  const KEY = id + '.kit', TRACK = id + '.track'; // TRACK is the key older apps already use, so nobody is counted twice
  const S = { maker: false, addSeen: false, ...read(KEY) }, T = { on: true, pid: '', queue: [], ...read(TRACK) };
  T.pid ||= uid(); if (!Array.isArray(T.queue)) T.queue = [];
  const keep = () => write(KEY, S), keepT = () => write(TRACK, T); keepT();

  // ---------- the 7 events: anonymous, no names, no text, no location. Never from a test or a local copy. ----------
  let sid = uid(), sending = false, timer = 0;
  const live = () => (location.hostname.endsWith('.web.app') && !navigator.webdriver) || window.TRACK_TEST === true;
  const day = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  function track(e, props = {}) {
    if (!stats || !T.on || !live() || !EVENTS.includes(e)) return;
    T.queue.push({ id: uid(), app: id, e, pid: T.pid, sid, day: day(), v: build.slice(0, 7), p: JSON.stringify(S.maker ? { maker: true, ...props } : props).slice(0, 1900) });
    T.queue = T.queue.slice(-150); keepT(); clearTimeout(timer); timer = setTimeout(flush, 4000);
  }
  const doc = ({ id: n, ...f }) => ({ update: { name: `${ROOT}/plays/${n}`, fields: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, { stringValue: v }])) }, currentDocument: { exists: false }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] });
  const post = list => fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: list.map(doc) }) });
  async function flush() { // waits for signal; what the server refuses for good is dropped, never retried forever
    if (sending || !T.queue.length || !live()) return;
    sending = true;
    try {
      while (T.on && T.queue.length) {
        const batch = T.queue.slice(0, 20), r = await post(batch);
        if (r.status === 429 || r.status >= 500) break;
        if (!r.ok && batch.length > 1) for (const one of batch) await post([one]);
        const sent = new Set(batch.map(b => b.id)); T.queue = T.queue.filter(q => !sent.has(q.id)); keepT();
      }
    } catch {} finally { sending = false; }
  }
  addEventListener('online', flush);
  addEventListener('error', e => track('error_shown', { where: 'script', kind: e.error?.name || '', file: String(e.filename || '').split('/').pop().slice(0, 40), line: e.lineno || 0 }));
  addEventListener('unhandledrejection', e => track('error_shown', { where: 'promise', kind: e.reason?.name || '' }));

  // ---------- Maker mode: the notes button on, this phone's use counted apart from everyone else's ----------
  const notes = () => window.StudioNotes?.show(S.maker);
  addEventListener('load', notes);
  function setMaker(on) { S.maker = !!on; keep(); notes(); track('feature_used', { feature: 'maker', maker: true }); }

  // ---------- add to the phone ----------
  let installer = null, dialog = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (dialog?.open) paintAdd(); });
  addEventListener('appinstalled', () => { installer = null; dialog?.close(); });
  const canAdd = () => !standalone && os !== 'Computer';
  function firstStep() {
    if (os === 'Android') return ['Tap the menu', 'The three dots in the corner of the browser.'];
    if (/Instagram|FBA[NV]|Snapchat|musical_ly|TikTok|GSA\//.test(ua)) return ['Open this page in Safari', 'Then tap Share there.'];
    if (/CriOS|FxiOS|EdgiOS/.test(ua)) return ['Tap Share', 'In or near the address bar.'];
    return ['Tap Share', os === 'iPad' ? 'At the top of Safari.' : 'At the bottom of Safari. Can’t see it? Tap the three dots first.'];
  }
  function paintAdd() { const [h, list, go] = ['h2', 'ol', '.kit-main'].map(q => dialog.querySelector(q)); list.hidden = go.hidden = false; installer ? list.hidden = true : go.hidden = true; return h; }
  function add() {
    if (!dialog) {
      const step = (b, s) => el('li', '', el('div', '', el('b', '', b), s && el('small', '', s))), h = el('h2', '', `Put ${name} on your phone`), go = el('button', 'kit-main', 'Add to my phone'), skip = el('button', '', 'Use it here for now');
      h.tabIndex = -1; h.id = 'kit-add-t'; h.autofocus = true;
      dialog = el('dialog', 'kit-add', h, el('p', '', `${saved}, so add it before you start.`), el('ol', '', step(...firstStep()), step('Tap Add to Home Screen', os === 'Android' ? 'It may say Install app.' : 'Scroll down to find it.'), step('Tap Add', `Then open ${name} from its new icon.`)), go, skip);
      dialog.setAttribute('aria-labelledby', h.id); skip.onclick = () => dialog.close();
      go.onclick = async () => { const p = installer; if (!p) return; installer = null; p.prompt(); const { outcome } = await p.userChoice; track('feature_used', { feature: 'add_' + outcome }); outcome === 'accepted' ? dialog.close() : paintAdd(); };
      dialog.addEventListener('close', () => { S.addSeen = true; keep(); }); document.body.append(dialog);
    }
    paintAdd(); dialog.showModal(); track('feature_used', { feature: 'add_shown' });
  }

  // ---------- rows for the app's own menu; row and knob are the app's own class names ----------
  function rows({ row = '', knob = '', share = 'Share anonymous use counts', shareNote = 'Which features get used, never what you type.' } = {}) {
    const sw = (label, note, get, set) => { const b = el('button', 'kit-row ' + row, el('span', '', label, note && el('small', '', note)), el('i', 'kit-sw ' + knob)), paint = () => b.setAttribute('aria-checked', get()); b.setAttribute('role', 'switch'); b.onclick = () => { set(!get()); paint(); }; paint(); return b; };
    const maker = sw('Maker mode', 'For Braedon: notes button on' + (stats ? ', counted apart from other people' : ''), () => S.maker, setMaker); maker.hidden = !S.maker; maker.dataset.kit = 'maker';
    const phone = el('button', 'kit-row ' + row, el('span', '', 'Add to my phone')); phone.hidden = !canAdd(); phone.onclick = () => { phone.closest('dialog')?.close(); add(); };
    return [...(stats ? [sw(share, shareNote, () => T.on, on => { T.on = on; if (!on) T.queue = []; keepT(); })] : []), maker, phone];
  }
  // Five taps here show the Maker mode switch, so nobody else finds it by accident. Put it in the same menu as rows().
  function version(cls = '') {
    const p = el('p', 'kit-ver ' + cls, `Made by Braedon Dev Studio. ${build.startsWith('__') ? 'Test copy' : 'Version ' + build.slice(0, 7)}.`); let taps = 0;
    p.onclick = () => { if (++taps >= 5) (p.closest('dialog') || document).querySelectorAll('[data-kit=maker]').forEach(m => { m.hidden = false; }); }; return p;
  }

  // ---------- updates: a new version swaps in only while the app is out of sight, with everything saved ----------
  let waiting = false, openedAt = now(), hiddenAt = 0, begun = false;
  async function swap() { if (waiting && document.hidden && !busy()) { await save(); if (document.hidden) location.reload(); } }
  if (sw && 'serviceWorker' in navigator && !navigator.webdriver) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => { const check = () => reg.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); setInterval(check, 30 * 60e3); }).catch(() => {});
    let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } waiting = true; swap(); });
  }
  const opened = () => track('app_opened', { os, standalone, w: innerWidth, h: innerHeight, ...shape() });
  document.addEventListener('visibilitychange', async () => {
    if (!begun) return;
    if (document.hidden) { hiddenAt = now(); track('feature_used', { feature: 'session_end', secs: Math.round((now() - openedAt) / 1000), ...shape() }); flush(); await save(); swap(); }
    else { openedAt = now(); if (now() - hiddenAt > 30 * 60e3) { sid = uid(); opened(); } }
  });

  // first: nobody has used the app here yet. maker: turn Maker mode on once, for an app where the notes button was already showing.
  function begin({ first = false, maker = false } = {}) {
    if (begun) return; begun = true; openedAt = now();
    if (maker && !('maker' in read(KEY))) { S.maker = true; keep(); }
    notes(); opened(); if (first) track('onboarding_started');
    navigator.storage?.persist?.().catch(() => {});
    if (first && canAdd() && !S.addSeen) add();
  }
  return { begin, track, flush, rows, version, add, maker: () => S.maker, sharing: () => T.on };
}
