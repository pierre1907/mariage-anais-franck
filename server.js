// Serveur RSVP minimal (Node 18+, aucune dépendance).
// Sert le dossier public/ et enregistre les réponses dans DATA_DIR/rsvps.json
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const ADMIN_CODE = process.env.ADMIN_CODE || '';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUB = path.join(__dirname, 'public');
const FILE = path.join(DATA_DIR, 'rsvps.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
let rsvps = [];
try { rsvps = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { rsvps = []; }
const MEDIA = path.join(DATA_DIR, 'media');
fs.mkdirSync(MEDIA, { recursive: true });
const CFG_FILE = path.join(DATA_DIR, 'config.json');
let config = {};
try { config = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch { config = {}; }
// Champs texte modifiables depuis /admin (clé → longueur max)
const TEXT_FIELDS = { bride: 40, groom: 40, families: 80, dateISO: 30, dateLabel: 60, city: 60, intro: 600, quote: 200, quoteRef: 60,
  ev0hour: 10, ev0title: 40, ev0place: 100, ev0maps: 300, ev1hour: 10, ev1title: 40, ev1place: 100, ev1maps: 300,
  dressTitle: 60, dressText: 200, giftTitle: 80, giftText: 300, deadline: 60, contact: 160 };
const COLOR_KEYS = ['coverBg','coverText','env','heroBg','heroText','heroNames','motBg','motText','progBg','progText','dressBg','dressText','galBg','galText','rsvpBg','rsvpText','footBg','footText','accent','btn','btnText','petal','petal2'];
const BLOCKS = ['count', 'cta', 'mot', 'quote', 'programme', 'ev0', 'ev1', 'dress', 'gift', 'wishlist', 'galerie', 'rsvp', 'contact', 'livre'];
const MEDIA_URL = /^media\/[a-f0-9]{16}\.(jpg|png|webp|mp3)$/;
const UPLOAD = { 'image/jpeg': ['jpg', 8e6], 'image/png': ['png', 8e6], 'image/webp': ['webp', 8e6], 'audio/mpeg': ['mp3', 20e6], 'audio/mp3': ['mp3', 20e6] };
const cleanConfig = d => {
  const c = {};
  for (const [k, n] of Object.entries(TEXT_FIELDS)) if (typeof d[k] === 'string') c[k] = d[k].replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n);
  for (const k of ['ev0maps', 'ev1maps']) if (c[k] && !/^https:\/\//.test(c[k])) delete c[k];
  if (c.dateISO && isNaN(Date.parse(c.dateISO))) delete c.dateISO;
  for (const [k, max] of [['musicVol', 100], ['musicStart', 7200], ['musicEnd', 7200]]) { const n = Number(d[k]); if (d[k] !== '' && d[k] != null && isFinite(n)) c[k] = Math.round(Math.min(max, Math.max(0, n)) * (k === 'musicVol' ? 1 : 10)) / (k === 'musicVol' ? 1 : 10); }
  if (c.musicEnd && c.musicStart != null && c.musicEnd <= c.musicStart) c.musicEnd = 0;
  if (d.colors && typeof d.colors === 'object') { c.colors = {}; for (const k of COLOR_KEYS) if (/^#[0-9a-fA-F]{6}$/.test(d.colors[k] || '')) c.colors[k] = d.colors[k].toLowerCase(); }
  if (Array.isArray(d.hidden)) c.hidden = [...new Set(d.hidden.filter(k => BLOCKS.includes(k)))];
  if (Array.isArray(d.photoFocus)) c.photoFocus = d.photoFocus.slice(0, 24).map(f => (typeof f === 'string' && /^\d{1,3}% \d{1,3}%$/.test(f)) ? f : '50% 50%');
  if (typeof d.heroFocus === 'string' && /^\d{1,3}% \d{1,3}%$/.test(d.heroFocus)) c.heroFocus = d.heroFocus;
  if (d.heroPhoto !== '' && d.heroPhoto != null && isFinite(Number(d.heroPhoto))) c.heroPhoto = Math.round(Math.min(100, Math.max(0, Number(d.heroPhoto))));
  if (typeof d.music === 'string' && MEDIA_URL.test(d.music)) c.music = d.music; else if (d.music === null) c.music = null;
  if (typeof d.hero === 'string' && MEDIA_URL.test(d.hero)) c.hero = d.hero; else if (d.hero === null) c.hero = null;
  if (Array.isArray(d.photos)) c.photos = d.photos.filter(u => typeof u === 'string' && MEDIA_URL.test(u)).slice(0, 24);
  return c;
};
const saveConfig = () => {
  fs.writeFileSync(CFG_FILE + '.tmp', JSON.stringify(config, null, 1)); fs.renameSync(CFG_FILE + '.tmp', CFG_FILE);
  // supprime les fichiers envoyés qui ne sont plus utilisés
  const used = new Set([config.music, config.hero, ...(config.photos || [])].filter(Boolean).map(u => u.slice(6)));
  for (const f of fs.readdirSync(MEDIA)) if (!used.has(f) && Date.now() - fs.statSync(path.join(MEDIA, f)).mtimeMs > 3600e3) { fs.unlinkSync(path.join(MEDIA, f)); audit('media.cleanup', 'system', '-', { file: 'media/' + f }); }
};
let writing = Promise.resolve();
const save = () => (writing = writing.then(() => {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(rsvps, null, 1));
  fs.renameSync(tmp, FILE);
  fs.copyFileSync(FILE, path.join(DATA_DIR, 'rsvps.backup.json'));
}));
// ===== Livre d'or =====
const LIVRE_FILE = path.join(DATA_DIR, 'livre.json');
const LMEDIA = path.join(DATA_DIR, 'livre-media'); fs.mkdirSync(LMEDIA, { recursive: true });
const LUP = { 'image/jpeg': ['jpg', 8e6], 'image/png': ['png', 8e6], 'image/webp': ['webp', 8e6], 'video/mp4': ['mp4', 40e6], 'video/webm': ['webm', 40e6], 'video/quicktime': ['mov', 40e6] };
const LMEDIA_URL = /^livre-media\/[a-f0-9]{16}\.(jpg|png|webp|mp4|webm|mov)$/;
const isVideo = u => /\.(mp4|webm|mov)$/.test(u);
const rmMedia = list => { for (const m of list || []) try { fs.unlinkSync(path.join(LMEDIA, path.basename(m.url))); } catch {} };
let livre = [];
try { livre = JSON.parse(fs.readFileSync(LIVRE_FILE, 'utf8')); } catch { livre = []; }
// supprime les fichiers envoyés mais jamais rattachés à un mot (plus de 24 h)
const cleanLivreMedia = () => { const used = new Set(livre.flatMap(e => (e.medias || []).map(m => path.basename(m.url)))); try { for (const f of fs.readdirSync(LMEDIA)) if (!used.has(f) && Date.now() - fs.statSync(path.join(LMEDIA, f)).mtimeMs > 24 * 3600e3) fs.unlinkSync(path.join(LMEDIA, f)); } catch {} };
setTimeout(cleanLivreMedia, 5000); setInterval(cleanLivreMedia, 6 * 3600e3);
const saveLivre = () => { fs.writeFileSync(LIVRE_FILE + '.tmp', JSON.stringify(livre, null, 1)); fs.renameSync(LIVRE_FILE + '.tmp', LIVRE_FILE); };
// ===== Accueil à l'entrée : accès sans connexion, par lien secret =====
const KEY_FILE = path.join(DATA_DIR, 'accueil.key');
let ACCUEIL_KEY = process.env.ACCUEIL_KEY || '';
if (!ACCUEIL_KEY) { try { ACCUEIL_KEY = fs.readFileSync(KEY_FILE, 'utf8').trim(); } catch {} }
if (!ACCUEIL_KEY) { ACCUEIL_KEY = crypto.randomBytes(18).toString('base64url'); fs.writeFileSync(KEY_FILE, ACCUEIL_KEY, { mode: 0o600 }); }
const keyOk = req => { const k = String(req.headers['x-accueil'] || ''), a = Buffer.from(k), b = Buffer.from(ACCUEIL_KEY); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const guestView = r => ({ id: r.id, nom: r.nom, nombre: r.nombre, place: r.place || '', cote: r.cote || '', lien: r.lien || '', arrive: !!r.arrive, arriveA: r.arriveA || null, invite: r.invite || '' });
const latestPresent = () => { const m = new Map(); for (const r of rsvps) m.set((r.nom + '|' + r.tel).toLowerCase(), r); return [...m.values()].filter(r => r.presence === 'oui'); };
const COTES = ['anais', 'franck'], LIENS = ['famille', 'ami', 'collegue', 'autre'];
// ===== Plan de table : tables réglables, verrou, attribution automatique et dynamique =====
const TSET_FILE = path.join(DATA_DIR, 'tables.json');
let tset = { dynamic: false, capacity: 10, count: 0, tables: {} }; // tables : { "3": { name, capacity, manual } }
try { tset = Object.assign(tset, JSON.parse(fs.readFileSync(TSET_FILE, 'utf8'))); } catch {}
const saveTset = () => { fs.writeFileSync(TSET_FILE + '.tmp', JSON.stringify(tset, null, 1)); fs.renameSync(TSET_FILE + '.tmp', TSET_FILE); };
const tName = n => (tset.tables[n] && tset.tables[n].name) || 'Table ' + n;
const tCap = n => (tset.tables[n] && +tset.tables[n].capacity) || tset.capacity;
const tManual = n => !!(tset.tables[n] && tset.tables[n].manual); // table réservée : jamais remplie automatiquement
const normTel = t => { let d = String(t || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('225') && d.length > 10) d = d.slice(3); return d.length >= 6 ? d : ''; };
const normName = n => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// migration : « Table 4 » saisi avant l'arrivée des tables numérotées
for (const r of rsvps) if (r.table == null) { const m = /^Table (\d+)$/.exec(r.place || ''); r.table = m ? +m[1] : 0; }
const ORDRE_COTE = { anais: 0, franck: 1 }, ORDRE_LIEN = { famille: 0, ami: 1, collegue: 2, autre: 3 };
const catOf = r => (r.cote || '') + '|' + (r.lien || '');
const seated = r => r.presence === 'oui' && r.nombre > 0;
const isLocked = r => !!r.lock || (!r.table && !!r.place); // verrou posé, ou place saisie à la main (texte libre)
const setTable = (r, n) => { r.table = n || 0; r.place = n ? tName(n) : ''; };
// Choisit la table d'un foyer : même catégorie (côté + lien) d'abord, puis même côté, puis table vide, sinon une nouvelle
function assignOne(r, all) {
  const used = new Map(), cats = new Map();
  for (const g of all) if (g !== r && seated(g) && g.table) { used.set(g.table, (used.get(g.table) || 0) + g.nombre); const c = cats.get(g.table) || {}; c[catOf(g)] = (c[catOf(g)] || 0) + g.nombre; cats.set(g.table, c); }
  const known = new Set([...used.keys(), ...Object.keys(tset.tables).map(Number), ...Array.from({ length: tset.count || 0 }, (_, i) => i + 1)]);
  const top = (n, pick) => { const c = cats.get(n) || {}; let best = '', v = 0; for (const [k, x] of Object.entries(c)) if (pick(k) && x > v) { best = k; v = x; } return v; };
  const free = n => tCap(n) - (used.get(n) || 0), need = Math.min(r.nombre, 1e9);
  const open = [...known].filter(n => n > 0 && !tManual(n)).sort((x, y) => x - y);
  const fits = open.filter(n => free(n) >= need);
  const same = fits.filter(n => top(n, k => k === catOf(r)) > 0).sort((x, y) => free(x) - free(y) || x - y);
  const side = fits.filter(n => top(n, k => k.split('|')[0] === (r.cote || '')) > 0).sort((x, y) => free(x) - free(y) || x - y);
  const empty = fits.filter(n => !(used.get(n) > 0));
  let n = same[0] || side[0] || empty[0];
  if (!n) { n = 1; while (known.has(n)) n++; }
  setTable(r, n); return n;
}
// Attribution automatique : recalc = tout recalculer (sauf verrouillés), sinon on complète les foyers sans table
function runAuto(recalc) {
  const all = latestPresent(); let changed = 0;
  const before = new Map(all.map(r => [r.id, r.table + '|' + r.place]));
  if (recalc) for (const r of all) if (seated(r) && !isLocked(r)) setTable(r, 0);
  const todo = all.filter(r => seated(r) && !r.table && !isLocked(r));
  todo.sort((a, b) => (ORDRE_COTE[a.cote] ?? 9) - (ORDRE_COTE[b.cote] ?? 9) || (ORDRE_LIEN[a.lien] ?? 9) - (ORDRE_LIEN[b.lien] ?? 9) || b.nombre - a.nombre || a.nom.localeCompare(b.nom, 'fr'));
  for (const r of todo) assignOne(r, all);
  for (const r of all) if (before.get(r.id) !== r.table + '|' + r.place) changed++;
  return { changed, tables: new Set(all.filter(r => seated(r) && r.table).map(r => r.table)).size };
}
// Mode dynamique : appelé après chaque réponse ou modification
function dynamicTouch(r) {
  if (!tset.dynamic) return;
  if (!seated(r)) { if (r.table && !r.lock) setTable(r, 0); return; }
  if (!r.table && !isLocked(r)) assignOne(r, latestPresent());
}
// ===== Liste de cadeaux : magasins et cadeaux à réserver =====
const WISH_FILE = path.join(DATA_DIR, 'cadeaux.json');
let wish = { stores: [], items: [] };
try { wish = Object.assign(wish, JSON.parse(fs.readFileSync(WISH_FILE, 'utf8'))); } catch {}
const saveWish = () => { fs.writeFileSync(WISH_FILE + '.tmp', JSON.stringify(wish, null, 1)); fs.renameSync(WISH_FILE + '.tmp', WISH_FILE); };
const slugOf = s => normName(s).replace(/ /g, '-').slice(0, 40) || 'magasin';
const pubItem = i => ({ id: i.id, title: i.title, desc: i.desc || '', price: i.price || '', status: i.status === 'dispo' ? 'dispo' : 'reserve' });
const pubStore = st => ({ slug: st.slug, name: st.name, address: st.address || '', phone: st.phone || '', maps: st.maps || '', items: wish.items.filter(i => i.store === st.id).map(pubItem) });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.ico': 'image/x-icon', '.json': 'application/json' };
// ===== Comptes, sessions et journal d'audit =====
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.log');
const ROLES = { superadmin: 'Super administrateur (tout + journal)', admin: 'Administrateur (tout + comptes)', contenu: 'Contenu (textes, photos, musique)', suivi: 'Suivi (réponses des invités)' };
const CAN = { superadmin: ['rsvp', 'content', 'users', 'audit'], admin: ['rsvp', 'content', 'users'], contenu: ['content'], suivi: ['rsvp'] };
let users = [];
try { users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch { users = []; }
const saveUsers = () => { fs.writeFileSync(USERS_FILE + '.tmp', JSON.stringify(users, null, 1), { mode: 0o600 }); fs.renameSync(USERS_FILE + '.tmp', USERS_FILE); };
const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => ({ salt, hash: crypto.scryptSync(pw, salt, 32).toString('hex') });
const checkPw = (u, pw) => { const h = crypto.scryptSync(pw, u.salt, 32); return crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex')); };
const ID_RE = /^[a-z0-9._-]{3,30}$/;
const sessions = new Map(); // jeton → { id, role, exp }
const TTL = 12 * 3600e3;
// Journal : une ligne JSON par événement, dans la sortie du serveur (docker logs) ET dans data/audit.log
function audit(ev, who, ip, detail = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), ev, user: who || '-', ip: ip || '-', ...detail });
  console.log('[AUDIT] ' + line);
  try { fs.appendFileSync(AUDIT_FILE, line + '\n'); } catch (e) { console.error('audit: écriture impossible', e.message); }
}
// Migration : s'il n'y a pas de super admin, le compte « admin » (ou le plus ancien) le devient
if (users.length && !users.some(u => u.role === 'superadmin')) {
  const u = users.find(x => x.id === 'admin') || users[0]; u.role = 'superadmin'; saveUsers();
  audit('user.role', 'system', '-', { target: u.id, from: 'admin', to: 'superadmin', note: 'migration' });
}
// Premier démarrage : crée le compte « admin » avec ADMIN_CODE comme mot de passe (à changer ensuite dans /admin)
if (!users.length && ADMIN_CODE) {
  users.push({ id: 'admin', role: 'superadmin', created: new Date().toISOString(), ...hashPw(ADMIN_CODE) }); saveUsers();
  audit('user.bootstrap', 'system', '-', { id: 'admin', note: 'compte créé depuis ADMIN_CODE, changez le mot de passe' });
}
const authOf = req => { const t = req.headers['x-token']; const s = t && sessions.get(t); if (!s) return null; if (s.exp < Date.now()) { sessions.delete(t); return null; } return s; };
// renvoie la session si elle a le droit `need`, sinon répond 401/403 et renvoie null
function guard(req, res, ip, need) {
  const s = authOf(req);
  if (!s) { json(res, 401, { error: 'session' }); return null; }
  if (!CAN[s.role].includes(need)) { audit('access.denied', s.id, ip, { need, path: req.url, method: req.method }); json(res, 403, { error: 'droits' }); return null; }
  return s;
}
const readBody = (req, res, max, cb) => {
  let body = '', dead = false;
  req.on('data', c => { body += c; if (body.length > max && !dead) { dead = true; req.destroy(); } });
  req.on('end', () => { if (dead) return; let d; try { d = JSON.parse(body); } catch { return json(res, 400, { error: 'json' }); } cb(d); });
};
const pub = u => ({ id: u.id, role: u.role, created: u.created });
const hits = new Map();
const limited = ip => { const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 600000); h.push(now); hits.set(ip, h); return h.length > 20; };
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (url.pathname === '/api/rsvp' && req.method === 'POST') {
    if (limited(ip)) return json(res, 429, { error: 'trop de requêtes' });
    let body = '';
    req.on('data', c => { body += c; if (body.length > 10000) req.destroy(); });
    req.on('end', () => {
      let d; try { d = JSON.parse(body); } catch { return json(res, 400, { error: 'json' }); }
      const presence = d.presence === 'oui' ? 'oui' : d.presence === 'non' ? 'non' : null;
      const nom = str(d.nom, 80);
      if (!presence || nom.length < 2) return json(res, 400, { error: 'champs' });
      const r = {
        id: crypto.randomUUID(), date: new Date().toISOString(), nom, tel: str(d.tel, 30), presence,
        nombre: presence === 'oui' ? Math.min(10, Math.max(1, parseInt(d.nombre) || 1)) : 0,
        mairie: presence === 'oui' && !!d.mairie, reception: presence === 'oui' && !!d.reception,
        message: str(d.message, 500), invite: str(d.invite, 60), place: '',
        cote: COTES.includes(d.cote) ? d.cote : '', lien: LIENS.includes(d.lien) ? d.lien : ''
      };
      if (!r.cote || !r.lien) return json(res, 400, { error: 'champs' });
      const nt = normTel(r.tel), nn = normName(r.nom);
      // Un numéro de téléphone ne sert qu'une fois : même personne = mise à jour de sa réponse, autre nom = refus
      let prev = nt ? rsvps.find(x => normTel(x.tel) === nt) : null;
      if (prev && prev.source !== 'import' && normName(prev.nom) !== nn) { audit('rsvp.refuse', 'invité', ip, { nom: r.nom, why: 'téléphone déjà utilisé' }); return json(res, 409, { error: 'telephone' }); }
      if (!prev) prev = rsvps.find(x => x.source === 'import' && !normTel(x.tel) && normName(x.nom) === nn); // invité importé sans numéro
      let out = r;
      if (prev) { // on garde l'identifiant (donc le code QR), la table, le verrou et l'arrivée
        const keep = { id: prev.id, place: prev.place, table: prev.table || 0, lock: prev.lock, arrive: prev.arrive, arriveA: prev.arriveA, cote: prev.source === 'import' && !r.cote ? prev.cote : r.cote };
        const newMsg = r.message && r.message !== prev.message;
        Object.assign(prev, r, keep, { source: prev.source === 'import' ? 'import+rsvp' : prev.source });
        if (prev.presence === 'oui' && !prev.nombre) prev.nombre = 1;
        out = prev; r.id = prev.id;
        if (newMsg) { livre.push({ id: crypto.randomUUID(), date: prev.date, nom: prev.nom, message: prev.message, visible: true, rsvp: prev.id }); try { saveLivre(); } catch {} }
        if (prev.presence !== 'oui' && prev.table && !prev.lock) setTable(prev, 0);
        audit('rsvp.update', 'invité', ip, { id: prev.id, nom: prev.nom, presence: prev.presence });
      } else {
        if (r.message) { livre.push({ id: crypto.randomUUID(), date: r.date, nom: r.nom, message: r.message, visible: true, rsvp: r.id }); try { saveLivre(); } catch {} }
        r.table = 0; rsvps.push(r); audit('rsvp.create', 'invité', ip, { id: r.id, nom: r.nom, cote: r.cote, lien: r.lien, presence: r.presence, nombre: r.nombre });
      }
      dynamicTouch(out);
      save().then(() => json(res, 201, { ok: true, id: out.id }), () => json(res, 500, { error: 'écriture' }));
    });
    return;
  }
  if (url.pathname === '/api/login' && req.method === 'POST') {
    return readBody(req, res, 2000, d => {
      if (limited(ip + '|login') ) { audit('login.blocked', str(d.id, 30), ip, { why: 'trop de tentatives' }); return json(res, 429, { error: 'trop de tentatives, réessayez dans quelques minutes' }); }
      const id = str(d.id, 30).toLowerCase(), pw = String(d.password || '').slice(0, 200);
      const u = users.find(x => x.id === id);
      let ok = false; try { ok = !!u && checkPw(u, pw); } catch {}
      if (!ok) { audit('login.fail', id, ip, { ua: str(req.headers['user-agent'], 120) }); return json(res, 401, { error: 'identifiant ou mot de passe incorrect' }); }
      const token = crypto.randomBytes(24).toString('hex');
      sessions.set(token, { id: u.id, role: u.role, exp: Date.now() + TTL });
      audit('login.ok', u.id, ip, { role: u.role, ua: str(req.headers['user-agent'], 120) });
      json(res, 200, { token, id: u.id, role: u.role, can: CAN[u.role] });
    });
  }
  if (url.pathname === '/api/logout' && req.method === 'POST') {
    const s = authOf(req); if (s) { sessions.delete(req.headers['x-token']); audit('logout', s.id, ip); }
    return json(res, 200, { ok: true });
  }
  if (url.pathname === '/api/me' && req.method === 'GET') {
    const s = authOf(req); return s ? json(res, 200, { id: s.id, role: s.role, can: CAN[s.role] }) : json(res, 401, { error: 'session' });
  }
  if (url.pathname === '/api/users' && req.method === 'GET') {
    const s = guard(req, res, ip, 'users'); if (!s) return;
    const roles = Object.fromEntries(Object.entries(ROLES).filter(([k]) => s.role === 'superadmin' || k !== 'superadmin'));
    return json(res, 200, { users: users.map(pub), roles });
  }
  if (url.pathname === '/api/users' && req.method === 'POST') { // créer ou modifier (mot de passe / rôle)
    const s = guard(req, res, ip, 'users'); if (!s) return;
    return readBody(req, res, 2000, d => {
      const id = str(d.id, 30).toLowerCase(), pw = String(d.password || ''), role = d.role;
      if (s.role !== 'superadmin' && (role === 'superadmin' || users.find(x => x.id === id)?.role === 'superadmin')) { audit('access.denied', s.id, ip, { need: 'superadmin', target: id }); return json(res, 403, { error: 'réservé au super administrateur' }); }
      if (!ID_RE.test(id)) return json(res, 400, { error: 'identifiant : 3 à 30 caractères (lettres, chiffres, . _ -)' });
      let u = users.find(x => x.id === id);
      if (pw && (pw.length < 8 || pw.length > 200)) return json(res, 400, { error: 'mot de passe : 8 caractères minimum' });
      if (role && !ROLES[role]) return json(res, 400, { error: 'rôle inconnu' });
      if (!u) {
        if (!pw || !role) return json(res, 400, { error: 'mot de passe et rôle requis' });
        users.push({ id, role, created: new Date().toISOString(), ...hashPw(pw) }); saveUsers();
        audit('user.create', s.id, ip, { target: id, role }); return json(res, 201, { ok: true });
      }
      if (u.role === 'superadmin' && role && role !== 'superadmin' && users.filter(x => x.role === 'superadmin').length < 2) return json(res, 400, { error: 'il doit rester un super administrateur' });
      const changes = [];
      if (role && role !== u.role) { audit('user.role', s.id, ip, { target: id, from: u.role, to: role }); u.role = role; changes.push('rôle'); }
      if (pw) { Object.assign(u, hashPw(pw)); for (const [t, v] of sessions) if (v.id === id && t !== req.headers['x-token']) sessions.delete(t); audit('user.password', s.id, ip, { target: id }); changes.push('mot de passe'); }
      for (const v of sessions.values()) if (v.id === id) v.role = u.role;
      saveUsers(); json(res, 200, { ok: true, changes });
    });
  }
  if (url.pathname === '/api/users' && req.method === 'DELETE') {
    const s = guard(req, res, ip, 'users'); if (!s) return;
    const id = (url.searchParams.get('id') || '').toLowerCase(); const u = users.find(x => x.id === id);
    if (!u) return json(res, 404, { error: 'introuvable' });
    if (id === s.id) return json(res, 400, { error: 'vous ne pouvez pas supprimer votre propre compte' });
    if (u.role === 'superadmin' && s.role !== 'superadmin') { audit('access.denied', s.id, ip, { need: 'superadmin', target: id }); return json(res, 403, { error: 'réservé au super administrateur' }); }
    users = users.filter(x => x.id !== id); saveUsers();
    for (const [t, v] of sessions) if (v.id === id) sessions.delete(t);
    audit('user.delete', s.id, ip, { target: id, role: u.role }); return json(res, 200, { ok: true });
  }
  if (url.pathname === '/api/audit' && req.method === 'GET') {
    if (!guard(req, res, ip, 'audit')) return;
    let lines = []; try { lines = fs.readFileSync(AUDIT_FILE, 'utf8').trim().split('\n').slice(-200); } catch {}
    return json(res, 200, lines.map(l => { try { return JSON.parse(l); } catch { return { raw: l }; } }).reverse());
  }
  if (url.pathname === '/api/rsvp' && req.method === 'GET') {
    if (!guard(req, res, ip, 'rsvp')) return;
    return json(res, 200, rsvps);
  }
  if (url.pathname === '/api/billet' && req.method === 'GET') { // page publique du code QR : l'identifiant est un UUID non devinable
    if (limited(ip + '|billet')) return json(res, 429, { error: 'trop de requêtes' });
    const r = rsvps.find(x => x.id === url.searchParams.get('id'));
    if (!r || r.presence !== 'oui') return json(res, 404, { error: 'introuvable' });
    return json(res, 200, { nom: r.nom, nombre: r.nombre, place: r.place || '', arrive: !!r.arrive });
  }
  if (url.pathname.startsWith('/api/accueil/')) {
    if (url.pathname === '/api/accueil/cle' && req.method === 'GET') { // lien secret, pour les comptes autorisés à voir le suivi
      const s = guard(req, res, ip, 'rsvp'); if (!s) return; audit('accueil.cle', s.id, ip); return json(res, 200, { key: ACCUEIL_KEY });
    }
    if (!keyOk(req)) { if (limited(ip + '|accueil')) return json(res, 429, { error: 'trop de tentatives' }); audit('accueil.refuse', '-', ip, { path: url.pathname }); return json(res, 401, { error: 'lien invalide' }); }
    if (url.pathname === '/api/accueil/liste' && req.method === 'GET') return json(res, 200, latestPresent().map(guestView).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')));
    if (url.pathname === '/api/accueil/invite' && req.method === 'GET') {
      const r = rsvps.find(x => x.id === url.searchParams.get('id')); return r && r.presence === 'oui' ? json(res, 200, guestView(r)) : json(res, 404, { error: 'introuvable' });
    }
    if (url.pathname === '/api/accueil/arrive' && req.method === 'POST') return readBody(req, res, 1000, d => {
      const r = rsvps.find(x => x.id === d.id && x.presence === 'oui'); if (!r || typeof d.arrive !== 'boolean') return json(res, 404, { error: 'introuvable' });
      r.arrive = d.arrive; r.arriveA = d.arrive ? new Date().toISOString() : null; audit('accueil.arrive', 'accueil', ip, { id: r.id, nom: r.nom, arrive: r.arrive });
      save().then(() => json(res, 200, guestView(r)), () => json(res, 500, { error: 'écriture' }));
    });
    return json(res, 404, { error: 'introuvable' });
  }
  if (url.pathname === '/api/livre' && req.method === 'GET') { // public : seulement les mots visibles
    return json(res, 200, livre.filter(e => e.visible).map(e => ({ nom: e.nom, message: e.message, date: e.date, medias: e.medias || [] })).reverse());
  }
  if (url.pathname === '/api/livre' && req.method === 'POST') {
    if (limited(ip + '|livre')) return json(res, 429, { error: 'trop de requêtes' });
    return readBody(req, res, 4000, d => {
      const nom = str(d.nom, 80), message = str(d.message, 600);
      const medias = (Array.isArray(d.medias) ? d.medias : []).filter(u => typeof u === 'string' && LMEDIA_URL.test(u) && fs.existsSync(path.join(LMEDIA, path.basename(u)))).slice(0, 4).map(u => ({ type: isVideo(u) ? 'video' : 'image', url: u }));
      if (medias.filter(m => m.type === 'video').length > 1) return json(res, 400, { error: 'une seule vidéo' });
      if (nom.length < 2 || (message.length < 2 && !medias.length)) return json(res, 400, { error: 'champs' });
      livre.push({ id: crypto.randomUUID(), date: new Date().toISOString(), nom, message, medias, visible: true });
      audit('livre.create', 'invité', ip, { nom });
      try { saveLivre(); json(res, 201, { ok: true }); } catch { json(res, 500, { error: 'écriture' }); }
    });
  }
  if (url.pathname === '/api/livre/media' && req.method === 'POST') { // envoi public d'une photo ou d'une vidéo (octets bruts)
    if (limited(ip + '|lmedia')) return json(res, 429, { error: 'trop d\'envois, réessayez dans quelques minutes' });
    const mime = (req.headers['content-type'] || '').split(';')[0].trim(), t = LUP[mime];
    if (!t) return json(res, 415, { error: 'format non accepté (photo JPG, PNG, WebP ou vidéo MP4, WebM, MOV)' });
    if (+req.headers['content-length'] > t[1]) return json(res, 413, { error: 'fichier trop lourd' });
    const name = crypto.randomBytes(8).toString('hex') + '.' + t[0], dest = path.join(LMEDIA, name);
    const out = fs.createWriteStream(dest); let size = 0, aborted = false;
    req.on('data', c => { size += c.length; if (size > t[1] && !aborted) { aborted = true; out.destroy(); fs.rm(dest, () => {}); json(res, 413, { error: 'fichier trop lourd' }); req.destroy(); } });
    req.pipe(out);
    out.on('finish', () => { if (!aborted) { audit('livre.media', 'invité', ip, { file: 'livre-media/' + name, mime, bytes: size }); json(res, 201, { url: 'livre-media/' + name }); } });
    return;
  }
  if (url.pathname === '/api/livre/all' && req.method === 'GET') {
    if (!guard(req, res, ip, 'rsvp')) return;
    return json(res, 200, livre.slice().reverse());
  }
  if (url.pathname === '/api/livre' && req.method === 'PATCH') { // masquer / afficher
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    return readBody(req, res, 1000, d => {
      const e = livre.find(x => x.id === d.id); if (!e || typeof d.visible !== 'boolean') return json(res, 404, { error: 'introuvable' });
      e.visible = d.visible; audit('livre.update', s.id, ip, { id: e.id, nom: e.nom, visible: e.visible });
      try { saveLivre(); json(res, 200, { ok: true }); } catch { json(res, 500, { error: 'écriture' }); }
    });
  }
  if (url.pathname === '/api/livre' && req.method === 'DELETE') {
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    const e = livre.find(x => x.id === url.searchParams.get('id')); if (!e) return json(res, 404, { error: 'introuvable' });
    livre = livre.filter(x => x !== e); rmMedia(e.medias); audit('livre.delete', s.id, ip, { deleted: e });
    try { saveLivre(); json(res, 200, { ok: true }); } catch { json(res, 500, { error: 'écriture' }); }
    return;
  }
  if (url.pathname === '/api/cadeaux' && req.method === 'GET') return json(res, 200, { stores: wish.stores.map(pubStore) });
  if (url.pathname === '/api/cadeaux/reserver' && req.method === 'POST') {
    if (limited(ip + '|gift')) return json(res, 429, { error: 'trop de requêtes' });
    return readBody(req, res, 1000, d => {
      const it = wish.items.find(i => i.id === d.id), nom = str(d.nom, 80); if (!it) return json(res, 404, { error: 'introuvable' });
      if (nom.length < 2) return json(res, 400, { error: 'nom' });
      if (it.status !== 'dispo') return json(res, 409, { error: 'deja' });
      it.status = 'reserve'; it.by = nom; it.at = new Date().toISOString(); it.code = crypto.randomBytes(3).toString('hex').toUpperCase();
      audit('cadeau.reserve', 'invité', ip, { id: it.id, title: it.title, nom });
      try { saveWish(); json(res, 201, { ok: true, code: it.code }); } catch { it.status = 'dispo'; json(res, 500, { error: 'écriture' }); }
    });
  }
  if (url.pathname === '/api/cadeaux/annuler' && req.method === 'POST') {
    if (limited(ip + '|gift')) return json(res, 429, { error: 'trop de requêtes' });
    return readBody(req, res, 1000, d => {
      const it = wish.items.find(i => i.id === d.id); if (!it || it.status !== 'reserve' || !d.code || String(d.code).toUpperCase() !== it.code) return json(res, 404, { error: 'introuvable' });
      audit('cadeau.annule', 'invité', ip, { id: it.id, title: it.title, nom: it.by }); it.status = 'dispo'; delete it.by; delete it.code; delete it.at;
      try { saveWish(); json(res, 200, { ok: true }); } catch { json(res, 500, { error: 'écriture' }); }
    });
  }
  if (url.pathname === '/api/cadeaux/admin' && req.method === 'GET') {
    if (!guard(req, res, ip, 'rsvp')) return;
    return json(res, 200, wish);
  }
  if (url.pathname === '/api/cadeaux/admin' && req.method === 'POST') { // magasins et cadeaux : ajout, statut, suppression
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    return readBody(req, res, 4000, d => {
      let note = '';
      if (d.op === 'addStore') {
        const name = str(d.name, 60); if (name.length < 2) return json(res, 400, { error: 'nom du magasin' });
        let slug = slugOf(name), k = 2; while (wish.stores.some(x => x.slug === slug)) slug = slugOf(name) + '-' + k++;
        const maps = str(d.maps, 300); wish.stores.push({ id: crypto.randomUUID(), slug, name, address: str(d.address, 120), phone: str(d.phone, 30), maps: /^https:\/\//.test(maps) ? maps : '' }); note = name;
      } else if (d.op === 'delStore') {
        const st = wish.stores.find(x => x.id === d.id); if (!st) return json(res, 404, { error: 'introuvable' });
        wish.stores = wish.stores.filter(x => x !== st); wish.items = wish.items.filter(i => i.store !== st.id); note = st.name;
      } else if (d.op === 'addItem') {
        const st = wish.stores.find(x => x.id === d.store), title = str(d.title, 80); if (!st || title.length < 2) return json(res, 400, { error: 'champs' });
        const n = Math.min(20, Math.max(1, parseInt(d.qty) || 1));
        for (let i = 0; i < n; i++) wish.items.push({ id: crypto.randomUUID(), store: st.id, title, desc: str(d.desc, 200), price: str(d.price, 30), status: 'dispo' }); note = title + (n > 1 ? ' ×' + n : '');
      } else if (d.op === 'setStatus') {
        const it = wish.items.find(x => x.id === d.id); if (!it || !['dispo', 'reserve', 'achete'].includes(d.status)) return json(res, 404, { error: 'introuvable' });
        it.status = d.status; if (d.status === 'dispo') { delete it.by; delete it.code; delete it.at; } note = it.title + ' → ' + d.status;
      } else if (d.op === 'delItem') {
        const it = wish.items.find(x => x.id === d.id); if (!it) return json(res, 404, { error: 'introuvable' }); wish.items = wish.items.filter(x => x !== it); note = it.title;
      } else return json(res, 400, { error: 'op' });
      audit('cadeau.admin', s.id, ip, { op: d.op, note });
      try { saveWish(); json(res, 200, wish); } catch { json(res, 500, { error: 'écriture' }); }
    });
  }
  if (url.pathname === '/api/tables' && req.method === 'GET') {
    if (!guard(req, res, ip, 'rsvp')) return;
    return json(res, 200, tset);
  }
  if (url.pathname === '/api/tables' && req.method === 'PUT') { // réglages : mode dynamique, capacité par défaut, nom / capacité / réservation de chaque table
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    return readBody(req, res, 20000, d => {
      const next = { dynamic: !!d.dynamic, capacity: Math.min(50, Math.max(1, parseInt(d.capacity) || 10)), count: Math.min(200, Math.max(0, parseInt(d.count) || 0)), tables: {} };
      for (const [k, v] of Object.entries(d.tables || {})) { const n = +k; if (!Number.isInteger(n) || n < 1 || n > 999 || !v || typeof v !== 'object') continue;
        const t = {}; const nm = str(v.name, 40); if (nm && nm !== 'Table ' + n) t.name = nm; const c = parseInt(v.capacity); if (c >= 1 && c <= 50 && c !== next.capacity) t.capacity = c; if (v.manual) t.manual = true; if (Object.keys(t).length) next.tables[n] = t; }
      const old = tset; tset = next;
      for (const r of rsvps) if (r.table) r.place = tName(r.table); // renommage : les places suivent
      audit('tables.settings', s.id, ip, { dynamic: tset.dynamic, capacity: tset.capacity, tables: Object.keys(tset.tables).length });
      try { saveTset(); } catch { tset = old; return json(res, 500, { error: 'écriture' }); }
      if (tset.dynamic) runAuto(false);
      save().then(() => json(res, 200, tset), () => json(res, 500, { error: 'écriture' }));
    });
  }
  if (url.pathname === '/api/tables/auto' && req.method === 'POST') { // attribution automatique des tables
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    return readBody(req, res, 1000, d => {
      if (d.capacity != null) { tset.capacity = Math.min(50, Math.max(1, parseInt(d.capacity) || tset.capacity)); try { saveTset(); } catch {} }
      const recalc = !!d.recalc, out = runAuto(recalc);
      audit('tables.auto', s.id, ip, { capacity: tset.capacity, recalc, changed: out.changed, tables: out.tables });
      save().then(() => json(res, 200, Object.assign({ ok: true }, out)), () => json(res, 500, { error: 'écriture' }));
    });
  }
  if (url.pathname === '/api/guests/import' && req.method === 'POST') { // import d'une liste d'invités (avec ou sans réponse) pour le plan de table
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    return readBody(req, res, 300000, d => {
      const rows = Array.isArray(d.rows) ? d.rows.slice(0, 1000) : []; let added = 0, skipped = [];
      for (const x of rows) {
        const nom = str(x.nom, 80), tel = str(x.tel, 30), nt = normTel(tel);
        if (nom.length < 2) { skipped.push({ nom, why: 'nom manquant' }); continue; }
        if (rsvps.some(r => (nt && normTel(r.tel) === nt) || (!nt && normName(r.nom) === normName(nom)))) { skipped.push({ nom, why: 'déjà dans la liste' }); continue; }
        const r = { id: crypto.randomUUID(), date: new Date().toISOString(), nom, tel, presence: 'oui', nombre: Math.min(30, Math.max(1, parseInt(x.nombre) || 1)), mairie: true, reception: true, message: '', invite: '', place: '', table: 0,
          cote: COTES.includes(x.cote) ? x.cote : '', lien: LIENS.includes(x.lien) ? x.lien : '', source: 'import' };
        rsvps.push(r); added++;
        if (typeof x.table === 'string' && x.table.trim()) { const m = /^(?:table\s*)?(\d+)$/i.exec(x.table.trim()); if (m) { setTable(r, +m[1]); r.lock = true; } else { r.place = str(x.table, 60); r.lock = true; } }
      }
      for (const r of rsvps) if (r.source === 'import' && !r.table && !r.place) dynamicTouch(r);
      audit('guests.import', s.id, ip, { added, skipped: skipped.length });
      save().then(() => json(res, 200, { ok: true, added, skipped }), () => json(res, 500, { error: 'écriture' }));
    });
  }
  if (url.pathname === '/api/rsvp' && req.method === 'PATCH') { // place attribuée / arrivée à l'entrée
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    return readBody(req, res, 2000, d => {
      const r = rsvps.find(x => x.id === d.id); if (!r) return json(res, 404, { error: 'introuvable' });
      const ch = {};
      if (d.table != null && Number.isInteger(+d.table) && +d.table >= 0 && +d.table <= 999) { ch.table = [r.table || 0, +d.table]; setTable(r, +d.table); if (+d.table) r.lock = true; } // déplacé à la main : verrouillé
      else if (typeof d.place === 'string') { const m = /^Table (\d+)$/i.exec(d.place.trim()); const old = r.place || ''; if (m) setTable(r, +m[1]); else { r.table = 0; r.place = str(d.place, 60); } ch.place = [old, r.place]; r.lock = !!r.place; }
      if (typeof d.lock === 'boolean') { ch.lock = [!!r.lock, r.lock = d.lock]; }
      if (typeof d.arrive === 'boolean') { ch.arrive = [!!r.arrive, r.arrive = d.arrive]; r.arriveA = d.arrive ? new Date().toISOString() : null; }
      audit('rsvp.update', s.id, ip, { id: r.id, nom: r.nom, changes: ch });
      save().then(() => json(res, 200, { ok: true }), () => json(res, 500, { error: 'écriture' }));
    });
  }
  if (url.pathname === '/api/rsvp' && req.method === 'DELETE') {
    const s = guard(req, res, ip, 'rsvp'); if (!s) return;
    const id = url.searchParams.get('id'); const old = rsvps.find(r => r.id === id);
    if (!old) return json(res, 404, { error: 'introuvable' });
    rsvps = rsvps.filter(r => r.id !== id);
    audit('rsvp.delete', s.id, ip, { deleted: old });
    return save().then(() => json(res, 200, { ok: true }));
  }
  if (url.pathname === '/api/config' && req.method === 'GET') return json(res, 200, config);
  if (url.pathname === '/api/config' && req.method === 'PUT') {
    const s = guard(req, res, ip, 'content'); if (!s) return;
    return readBody(req, res, 50000, d => {
      const before = config; config = cleanConfig(d);
      const diff = {}; for (const k of new Set([...Object.keys(before), ...Object.keys(config)])) if (JSON.stringify(before[k]) !== JSON.stringify(config[k])) diff[k] = { avant: before[k] ?? null, apres: config[k] ?? null };
      try { saveConfig(); audit('config.update', s.id, ip, { changes: diff }); json(res, 200, config); } catch { config = before; json(res, 500, { error: 'écriture' }); }
    });
  }
  if (url.pathname === '/api/upload' && req.method === 'POST') {
    const s = guard(req, res, ip, 'content'); if (!s) return;
    const mime = (req.headers['content-type'] || '').split(';')[0].trim(), t = UPLOAD[mime];
    if (!t) return json(res, 415, { error: 'format non accepté (JPG, PNG, WebP ou MP3)' });
    const name = crypto.randomBytes(8).toString('hex') + '.' + t[0], dest = path.join(MEDIA, name);
    const out = fs.createWriteStream(dest); let size = 0, aborted = false;
    req.on('data', c => { size += c.length; if (size > t[1] && !aborted) { aborted = true; out.destroy(); fs.rm(dest, () => {}); audit('upload.refused', s.id, ip, { mime, why: 'trop lourd' }); json(res, 413, { error: 'fichier trop lourd' }); req.destroy(); } });
    req.pipe(out);
    out.on('finish', () => { if (!aborted) { audit('upload', s.id, ip, { file: 'media/' + name, mime, bytes: size }); json(res, 201, { url: 'media/' + name }); } });
    return;
  }
  if (url.pathname.startsWith('/livre-media/')) {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'");
    return sendFile(req, res, path.join(LMEDIA, path.basename(url.pathname)), 'public, max-age=31536000, immutable');
  }
  if (url.pathname.startsWith('/media/')) {
    const f = path.join(MEDIA, path.basename(url.pathname));
    return sendFile(req, res, f, 'public, max-age=31536000, immutable');
  }
  // fichiers statiques
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/suivi') p = '/suivi.html';
  if (p === '/billet') p = '/billet.html';
  if (p === '/accueil') p = '/accueil.html';
  if (p === '/album') p = '/album.html';
  if (p === '/cadeaux' || p.startsWith('/cadeaux/')) p = '/cadeaux.html';
  if (p === '/livre-numerique') p = '/livre-numerique.html';
  if (p === '/livre-d-or') p = '/livre.html';
  if (p === '/admin') p = '/admin.html';
  const f = path.join(PUB, path.normalize(p).replace(/^(\.\.[\/\\])+/, ''));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  sendFile(req, res, f, /\.(html|js)$/.test(f) && !/vendor/.test(f) ? 'no-cache' : 'public, max-age=86400');
}).listen(PORT, () => console.log('Invitation en ligne sur le port', PORT));

function sendFile(req, res, f, cache) {
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Introuvable'); }
    const type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range && /^(audio|video)\//.test(type)) {
      const [s, e2] = range.replace('bytes=', '').split('-'); const start = +s, end = e2 ? +e2 : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return fs.createReadStream(f, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': cache, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(f).pipe(res);
  });
}
