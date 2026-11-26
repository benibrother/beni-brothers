/* Beni Brother's – Firebase cloud sync
   App phone me (IndexedDB) pehle save hota hai, phir yeh file wahi entry Firebase Firestore me bhejti hai.
   Net na ho to Firestore queue me rakhta hai aur net aate hi upload kar deta hai. */
const G = 'https://www.gstatic.com/firebasejs/10.14.1/';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let cfg = null;
try { cfg = (await import('./firebase-config.js')).firebaseConfig; } catch (e) { }
const configured = !!(cfg && cfg.apiKey && cfg.projectId && !/YAHAN|PASTE|XXXX/i.test(cfg.apiKey + cfg.projectId));

const S = { st: 'init', email: '', em: '', msg: '', sync: 'busy', pend: 0, fromCache: true, err: '' };
let uid = null, unsub = null, lastU = 0, needFull = false, lastMeta = '', justLogin = false, rt = null;
let auth, fs, F; // F = firestore functions

/* ---------- UI (More tab card) ---------- */
function ui() {
  if (!configured) return `<h3>Cloud Sync (Firebase)</h3><p class="mu">Setup baaki hai. <b>firebase-config.js</b> me apni Firebase keys daalo (README dekho). Tab tak data sirf is phone me save hoga.</p>`;
  if (S.st === 'init') return `<h3>Cloud Sync (Firebase)</h3><p class="mu">Connecting…</p>`;
  if (S.st === 'noidb') return `<h3>Cloud Sync (Firebase)</h3><p class="low">Is browser me phone-storage band hai, isliye cloud sync nahi chalega. Normal (non-private) window me kholo.</p>`;
  if (S.st === 'fail') return `<h3>Cloud Sync (Firebase)</h3><p class="low">Firebase load nahi hua (internet check karo). App phone me normal chalta rahega.</p>`;
  if (S.st === 'out') return `<h3>Cloud Sync (Firebase)</h3><p class="mu">Login karo, tab har entry online (Firebase) me bhi save hogi aur doosre phone par bhi dikhegi.</p>
   <label>Email</label><input id="cle" type="email" autocomplete="username" autocapitalize="off" value="${esc(S.em || '')}">
   <label>Password</label><input id="clp" type="password" autocomplete="current-password" onkeydown="if(event.key=='Enter')cloudLogin()">
   <button class="b p" style="width:100%" onclick="cloudLogin()">Login</button>${S.msg ? `<p class="low">${esc(S.msg)}</p>` : ''}`;
  const lab = { ok: ['● Online saved', 'ok'], busy: ['● syncing…', ''], off: ['● offline', 'mu'], err: ['● error', 'low'] }[S.sync];
  return `<h3>Cloud Sync (Firebase) <span class="${lab[1]}" style="font-size:12px;${lab[1] ? '' : 'color:var(--a)'}">${lab[0]}</span></h3>
   <p class="mu">Login: <b>${esc(S.email)}</b><br>Har entry phone me save hone ke baad Firebase me bhi jaati hai. Net na ho to phone me safe rehti hai, net aate hi upload ho jaati hai.</p>
   ${S.err ? `<p class="low">${esc(S.err)}</p>` : ''}
   <div class="row"><button class="b" onclick="cloudFull()">Full Sync</button><button class="b d" onclick="cloudLogout()">Logout</button></div>`;
}
function repaint() {
  const e = $('cloudbox'); if (!e) return;
  const a = document.activeElement;
  if (S.st === 'out' && a && e.contains(a) && /INPUT/.test(a.tagName)) return; // typing ke time rewrite mat karo
  e.innerHTML = ui();
}
function setSync() {
  S.sync = S.err ? 'err' : !navigator.onLine ? 'off' : (S.pend > 0 || S.fromCache) ? 'busy' : 'ok';
  repaint();
}
window.cloudUI = ui;
addEventListener('online', setSync); addEventListener('offline', setSync);

/* ---------- helpers on local data ---------- */
const metaJ = () => JSON.stringify({ seq: db.seq, shop: db.shop });
const dId = k => encodeURIComponent(k);
function localRec(k) {
  const i = k.indexOf('/'), c = k.slice(0, i), id = k.slice(i + 1);
  if (COL.includes(c)) return (db[c] || []).find(r => String(r.id) === id);
  if (MAPC.includes(c)) return (db[c] || {})[id];
}
function refresh() { // remote change aane par screen update (typing / billing ke beech me nahi)
  clearTimeout(rt);
  const a = document.activeElement, busy = $('modal').style.display === 'block' || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName));
  if (busy || tab === 'bill') { if (busy) rt = setTimeout(refresh, 3000); return; }
  render();
}

/* ---------- cloud -> phone ---------- */
async function applyRemote(list) {
  const put = [], del = []; let metaCh = false;
  for (const x of list) {
    const k = x.k;
    if (k === 'meta/main') {
      let r; try { r = JSON.parse(x.j); } catch (e) { continue; }
      if (typeof r.seq === 'number' && r.seq > (db.seq || 0)) { db.seq = r.seq; metaCh = true; }
      if (r.shop && JSON.stringify(r.shop) !== JSON.stringify(db.shop)) { db.shop = r.shop; metaCh = true; }
      if (metaJ() === x.j) lastMeta = x.j;
      continue;
    }
    const i = k.indexOf('/'), c = k.slice(0, i), id = k.slice(i + 1);
    if (!COL.includes(c) && !MAPC.includes(c)) continue;
    const cur = localRec(k), curJ = cur === undefined ? undefined : JSON.stringify(cur);
    if (curJ !== cache.get(k)) continue; // phone par abhi save na hui entry hai: local jeetega
    if (x.d) {
      if (cur === undefined) continue;
      if (COL.includes(c)) db[c] = db[c].filter(r => String(r.id) !== id); else delete db[c][id];
      del.push(k);
    } else {
      if (curJ === x.j) continue;
      let v; try { v = JSON.parse(x.j); } catch (e) { continue; }
      if (COL.includes(c)) { const a = db[c], ix = a.findIndex(r => String(r.id) === id); if (ix >= 0) a[ix] = v; else a.push(v); }
      else db[c][id] = v;
      put.push([k, v, JSON.stringify(v)]);
    }
  }
  if (!put.length && !del.length && !metaCh) return;
  ['bills', 'stk', 'pur', 'exp', 'adv', 'rates', 'cpay'].forEach(c => (db[c] || []).sort((a, b) => (a.ts || 0) - (b.ts || 0) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || (a.no || 0) - (b.no || 0)));
  put.forEach(([k, , j]) => cache.set(k, j)); del.forEach(k => cache.delete(k));
  try { if (idb && (put.length || del.length)) await recWrite(put.map(([k, v]) => [k, v]), del); } catch (e) { console.error(e); }
  if (metaCh) save();
  refresh();
}

/* ---------- phone -> cloud ---------- */
function send(ops) {
  for (let i = 0; i < ops.length; i += 400) {
    const b = F.writeBatch(fs);
    ops.slice(i, i + 400).forEach(([k, j, d]) => b.set(F.doc(fs, 'shops', uid, 'records', dId(k)), d ? { k, d: 1, u: F.serverTimestamp() } : { k, j, u: F.serverTimestamp() }));
    S.pend++; setSync();
    b.commit().then(() => { S.pend--; S.err = ''; setSync(); }).catch(e => { S.pend--; onErr(e); });
  }
}
window.cloudPush = (put, del) => {
  if (!uid || !fs) return;
  const ops = [];
  put.forEach(([k, , j]) => { if (k === 'meta/main') { const m = metaJ(); if (m === lastMeta) return; lastMeta = m; ops.push([k, m, 0]); } else ops.push([k, j, 0]); });
  del.forEach(k => { if (k !== 'meta/main') ops.push([k, '', 1]); });
  if (ops.length) send(ops);
};
function doFull(docs) { // pehli baar / Full Sync: jo entry cloud me nahi hai wo upload
  const have = new Set(); docs.forEach(d => { const x = d.data(); if (x && x.k) have.add(x.k); });
  const ops = [];
  recs(db).forEach((v, k) => { if (k !== 'meta/main' && !have.has(k)) ops.push([k, JSON.stringify(v), 0]); });
  if (!have.has('meta/main')) { lastMeta = metaJ(); ops.push(['meta/main', lastMeta, 0]); }
  if (ops.length) send(ops);
}

/* ---------- listener ---------- */
const uKey = () => 'beni_cu_' + uid;
function onErr(e) {
  console.error(e);
  S.err = e && e.code === 'permission-denied' ? 'Permission denied: firestore.rules publish karo aur sahi login use karo.' : ((e && (e.code || e.message)) || 'Error');
  setSync();
}
function onSnap(snap) {
  S.fromCache = snap.metadata.fromCache; S.err = '';
  const rem = []; let maxU = 0;
  snap.docChanges().forEach(c => {
    if (c.type === 'removed') return;
    const d = c.doc; if (d.metadata.hasPendingWrites) return;
    const x = d.data(); if (!x || !x.k) return;
    const u = x.u && x.u.toMillis ? x.u.toMillis() : 0; if (u > maxU) maxU = u;
    rem.push(x);
  });
  const done = () => {
    if (needFull && !snap.metadata.fromCache) { needFull = false; doFull(snap.docs); }
    if (!snap.metadata.fromCache && maxU > lastU) { lastU = maxU; try { localStorage.setItem(uKey(), String(lastU)); } catch (e) { } }
    setSync();
  };
  rem.length ? applyRemote(rem).then(done, done) : done();
}
function start() {
  stop();
  if (justLogin) { lastU = 0; justLogin = false; try { localStorage.removeItem(uKey()); } catch (e) { } }
  else lastU = +(localStorage.getItem(uKey()) || 0);
  needFull = lastU === 0;
  const q = F.query(F.collection(fs, 'shops', uid, 'records'), F.where('u', '>=', F.Timestamp.fromMillis(Math.max(0, lastU - 600000))));
  S.fromCache = true; S.err = ''; setSync();
  unsub = F.onSnapshot(q, { includeMetadataChanges: true }, onSnap, onErr);
}
function stop() { if (unsub) { unsub(); unsub = null; } }

/* ---------- buttons ---------- */
const AE = { 'auth/invalid-credential': 'Email ya password galat hai', 'auth/wrong-password': 'Password galat hai', 'auth/user-not-found': 'Is email ka user nahi mila', 'auth/invalid-email': 'Email sahi likho', 'auth/network-request-failed': 'Internet nahi hai', 'auth/too-many-requests': 'Bahut try ho gaye, thodi der baad try karo' };
window.cloudLogin = async () => {
  const e = ($('cle') || {}).value?.trim(), p = ($('clp') || {}).value;
  S.em = e || S.em; if (!e || !p) return toast('Email aur password daalo');
  S.msg = 'Login ho raha hai…'; document.activeElement && document.activeElement.blur(); repaint(); justLogin = true;
  try { await F.signInWithEmailAndPassword(auth, e, p); S.msg = ''; toast('Login ho gaya'); }
  catch (x) { justLogin = false; S.msg = AE[x.code] || x.code || 'Login nahi hua'; S.st = 'out'; repaint(); }
};
window.cloudLogout = async () => { if (!confirm('Logout karein? Phone ka data safe rahega, bas online sync band hoga.')) return; await F.signOut(auth); };
window.cloudFull = () => {
  if (!confirm('Poora data cloud se match karein?\n(Isme Firebase reads lagte hain, roz ke liye bar-bar mat karo.)')) return;
  justLogin = true; start(); toast('Full sync shuru');
};

/* ---------- boot ---------- */
await window.appReady;
if (configured) {
  if (!idb) { S.st = 'noidb'; }
  else try {
    const A = await import(G + 'firebase-app.js'), AU = await import(G + 'firebase-auth.js'), FS = await import(G + 'firebase-firestore.js');
    F = { ...AU, ...FS };
    const app = A.initializeApp(cfg);
    auth = AU.getAuth(app);
    try { fs = FS.initializeFirestore(app, { localCache: FS.persistentLocalCache({ tabManager: FS.persistentMultipleTabManager() }) }); }
    catch (e) { fs = FS.getFirestore(app); }
    AU.onAuthStateChanged(auth, u => {
      if (u) { uid = u.uid; S.st = 'in'; S.email = u.email || ''; start(); }
      else { uid = null; stop(); S.st = 'out'; S.email = ''; }
      repaint();
    });
  } catch (e) { console.error(e); S.st = 'fail'; }
}
repaint();
