/* App state, scoring, views and events. Loaded last. */
{
/* ---------- state ---------- */
const ui = Object.assign({formation: '4-2-3-1', slotRoles: {}, fam: true, kw: 3, pw: 1, ew: 1, out: [], edits: {}, impVer: DEFAULT_VERSION, impKind: 'squad', tags: [], short: {}, scout: null, youth: null}, store.get('ui', {}));
const saveUI = () => store.set('ui', ui);
const S = {tab: 'xi', sel: null, q: '', grp: 'ALL', sort: {k: 'fit', d: -1}, cmp: [], base: null, mgrp: 'MC', mnat: true, msort: null, redit: 'BPD', slot: null, all: false, arm: null, scq: '', scgrp: 'ALL', scup: false, scs: {k: 'now', d: -1}, scall: {}, scage: '', uslot: null, upos: 'ALL', uq: '', uteam: 'ALL', ust: 'ALL', us: {k: 'slot', d: -1}, wwho: 'squad', wf: 'all', wsort: {k: 'diff', d: -1},
  snaps: [...sampleSnaps(), ...store.get('snaps', [])], cur: store.get('cur', 'sample-mid')};
const saveSnaps = () => store.set('snaps', S.snaps.filter(s => !s.sample));
let DATA = null, SCOUT = null, YOUTH = null, VER = DEFAULT_VERSION, ROLES = [], RB = {}, PHASED = false;
const FC = new Map(), BC = new Map(), SQ = new Map(), SCQ = new Map();
const clearCache = () => { FC.clear(); BC.clear(); };
const isGKRole = r => r.pos.includes('GK');
const roleSetKey = () => VERSIONS[VER].roleSet;

function loadRoles(ver) {
  VER = VERSIONS[ver] ? ver : DEFAULT_VERSION;
  const set = roleSetKey(), ed = ui.edits[set] || {};
  const words = s => s ? s.split(' ') : [];
  ROLES = (ROLESETS[set] || ROLESETS.classic).map(([id, name, pos, key, pref, phase, conf]) => {
    const r = {id, name, pos: words(pos), dk: words(key), dp: words(pref), phase: phase || null, low: conf === 'low', ab: phase === 'oop' ? id.slice(1) : id};
    r.full = phase ? `${name} (${phase === 'ip' ? 'in possession' : 'out of possession'})` : name;
    r.key = ed[id] ? [...ed[id].key] : [...r.dk];
    r.pref = ed[id] ? [...ed[id].pref] : [...r.dp];
    return r;
  });
  RB = Object.fromEntries(ROLES.map(r => [r.id, r]));
  PHASED = ROLES.some(r => r.phase);
  if (!RB[S.redit]) S.redit = ROLES[0].id;
  clearCache();
}
/* Phases a slot has roles for: FM26 has in and out of possession, older games one role */
const phases = () => PHASED ? ['ip', 'oop'] : [null];
const PHASE_LABEL = {ip: 'In possession', oop: 'Out of possession'};
const formKey = () => roleSetKey() + ':' + ui.formation;
const defaultIds = (f, i) => PHASED ? (FORM_FM26[f]?.[i] || []) : [FORM[f][i][3]];
/* Roles for each slot of the current formation: an array per slot, one role per phase */
const slotRoles = () => FORM[ui.formation].map((s, i) => {
  const ids = ui.slotRoles[formKey()]?.[i] || defaultIds(ui.formation, i);
  return phases().map((ph, k) => {
    const r = RB[ids[k]];
    return r && r.phase === ph && r.pos.includes(s[0]) ? r : ROLES.find(x => x.phase === ph && x.pos.includes(s[0]));
  });
});
const roleLabel = rs => rs.map(r => r.ab).join(' / ');
const roleNames = rs => rs.map(r => r.name.toLowerCase()).join(' / ');
/* The same role name in both phases is written once */
const namesOnce = rs => [...new Set(rs.map(r => r.name))].join(' / ');
/* Role codes and names that open the role guide, with what the role does as their tooltip */
const guideOf = r => GUIDE[roleSetKey()]?.[r.id];
const roleTip = r => `${r.full}${guideOf(r) ? ': ' + guideOf(r).s : ''}`;
const roleLink = (r, code) => `<button class="rlk" data-role="${r.id}" title="${esc(roleTip(r))}">${code ? r.ab : esc(r.name)}</button>`;
const roleCodes = rs => rs.map(r => roleLink(r, true)).join(' / ');
/* Row of headline numbers at the top of a view: [label, value, detail, 'warn' | 'bad'] */
const tiles = (sel, L) => { $(sel).innerHTML = L.filter(Boolean).map(([k, v, d, c]) => `<div class="tile${c ? ' ' + c : ''}"><span>${esc(k)}</span><b>${esc(v)}</b>${d ? `<small>${d}</small>` : ''}</div>`).join(''); };
const emptyBox = (title, text, btn = '') => `<div class="empty"><b>${title}</b><p>${text}</p>${btn}</div>`;
const IMPORT_BTN = '<a class="btn pri" href="#import">Go to Import</a>';
/* A player's score in a slot: average role fit, times position familiarity */
const slotScore = (p, code, rs) => slotFit(p, rs) * (ui.fam ? fam(p, code) : (code === 'GK') === p.gk ? 1 : .3);
const slotFit = (p, rs) => { const v = rs.map(r => fit(p, r) ?? 0); return v.reduce((a, b) => a + b, 0) / v.length; };

/* ---------- scoring ---------- */
function fitA(at, r) {
  let s = 0, w = 0;
  for (const a of r.key) { const v = at[a]; if (v != null) { s += v * ui.kw; w += ui.kw; } }
  for (const a of r.pref) { const v = at[a]; if (v != null) { s += v * ui.pw; w += ui.pw; } }
  // match-engine weighting: physical attributes that move results for this position, on top of the role's own
  if (ui.ew > 0 && w) for (const [a, ew] of Object.entries(ENGINE[engineGroup(r.pos[0])].w)) { const v = at[a]; if (v != null) { s += engineValue(a, v) * ew * ui.ew; w += ew * ui.ew; } }
  return w ? s / w * 5 : null;
}
function fit(p, r) {
  const k = p.id + '|' + r.id;
  if (FC.has(k)) return FC.get(k);
  const o = fitA(p.a, r);
  FC.set(k, o);
  return o;
}
const roleFam = (p, r) => Math.max(...r.pos.map(c => fam(p, c)));
/* Roles in positions the player already plays, best first. phase defaults to in possession for FM26. */
const ofPhase = (r, phase) => r.phase === (phase === undefined ? phases()[0] : phase);
function rolesFor(p, phase) {
  const k = p.id + '|' + phase;
  if (BC.has(k)) return BC.get(k);
  let rs = ROLES.filter(r => ofPhase(r, phase) && isGKRole(r) === p.gk && (p.gk || !p.pos.size || r.pos.some(c => p.pos.has(c))));
  if (!rs.length) rs = ROLES.filter(r => ofPhase(r, phase) && isGKRole(r) === p.gk);
  const l = rs.map(r => ({r, v: fit(p, r)})).filter(o => o.v != null).sort((a, b) => b.v - a.v);
  BC.set(k, l);
  return l;
}
const allRoles = (p, phase) => ROLES.filter(r => ofPhase(r, phase) && isGKRole(r) === p.gk).map(r => ({r, v: fit(p, r)})).filter(o => o.v != null).sort((a, b) => b.v - a.v);
const fc = v => v == null ? 'a0' : v >= 75 ? 'a4' : v >= 65 ? 'a3' : v >= 55 ? 'a2' : 'a1';
const ac = v => v == null ? 'a0' : v >= 16 ? 'a4' : v >= 11 ? 'a3' : v >= 6 ? 'a2' : 'a1';
const barW = v => Math.max(3, Math.min(100, (v - 30) / 60 * 100));
/* Lower case without accents, so a search for "cop" finds Čop and "dikic" finds Đikić */
const fold = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đð]/g, 'd').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/þ/g, 'th');
const short = n => { if (n.startsWith('#')) return n; const w = n.split(' '); return w.length > 1 ? w.slice(1).join(' ') : n; };
const stars = v => v == null ? '–' : v > 5 ? String(v) : `${v} ★`;
const available = () => DATA.players.filter(p => !ui.out.includes(p.name));
const squadOf = s => { if (!SQ.has(s.id)) SQ.set(s.id, buildSquad(s.headers, s.rows)); return SQ.get(s.id); };

function setData(id) {
  const s = S.snaps.find(x => x.id === id) || S.snaps.find(x => x.id === 'sample-mid');
  const d = squadOf(s);
  if (d.error && s.id !== 'sample-mid') return setData('sample-mid');
  S.cur = s.id; store.set('cur', s.id);
  DATA = d;
  loadRoles(s.ver || DEFAULT_VERSION);
  pickScout(); pickYouth(); pickOpp();
  if (S.boot) { S.boot = false; applyRoute(); }
  if (!findP(S.sel)) S.sel = null;
  S.cmp = S.cmp.filter(n => findP(n));
  render();
  syncURL(false);
}

/* ---------- best XI ---------- */
/* Centre-backs and central midfielders in pairs or threes get a side, as in FM: DCL, DC, DCR */
const SIDED = new Set(['DC', 'MC']);
function slotLab(f, i) {
  const c = f[i][0];
  if (!SIDED.has(c) || f.filter(s => s[0] === c).length < 2) return c;
  return f[i][1] < 45 ? c + 'L' : f[i][1] > 55 ? c + 'R' : c;
}
const sideOfLab = l => /^(DC|MC)[LR]$/.test(l) ? l.slice(-1) : null;
/* +1 when his stronger foot matches the side, -1 when it is the other one, 0 for either foot or no data */
const footFit = (p, side) => { if (!p || !side) return 0; const f = footOf(p); return f ? (f[0] === side ? 1 : -1) : 0; };
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r]));
/* Picks the best XI for slots f ([position, x, y, …]); roles[i] is the slot's roles (one per phase).
   ps is the pool of players (default: the available squad).
   score(p, i) can replace the default "average role fit × position familiarity" for slot i. */
function computeXI(f = FORM[ui.formation], roles = slotRoles(), score = null, ps = available()) {
  const base = (p, i) => slotScore(p, f[i][0], roles[i]);
  // a keeper never fills an outfield slot, nor the other way round: such a slot stays empty
  const SC = f.map((s, i) => ps.map(p => p.gk === (s[0] === 'GK') ? (score || base)(p, i) : -1));
  const n = f.length, m = ps.length, asg = new Array(n).fill(-1), used = new Set(), pairs = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) pairs.push([SC[i][j], i, j]);
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [v, i, j] of pairs) if (v >= 0 && asg[i] < 0 && !used.has(j)) { asg[i] = j; used.add(j); }
  // improve the greedy pick: swap two starters, or bring in a bench player, while the total rises
  for (let it = 0, ch = true; ch && it < 60; it++) {
    ch = false;
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
      const a = asg[i], b = asg[k];
      if (a < 0 || b < 0 || SC[i][b] < 0 || SC[k][a] < 0) continue;
      if (SC[i][b] + SC[k][a] > SC[i][a] + SC[k][b] + 1e-6) { asg[i] = b; asg[k] = a; ch = true; }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      if (used.has(j) || SC[i][j] < 0) continue;
      if (asg[i] < 0 || SC[i][j] > SC[i][asg[i]] + 1e-6) { if (asg[i] >= 0) used.delete(asg[i]); asg[i] = j; used.add(j); ch = true; }
    }
  }
  // left-footed centre-backs and midfielders to the left, right-footed to the right: worth 2 fit points each
  const labs = f.map((s, i) => slotLab(f, i));
  for (const c of SIDED) {
    const ix = f.map((s, i) => i).filter(i => f[i][0] === c && asg[i] >= 0);
    if (ix.length < 2) continue;
    let best = null;
    for (const pm of perms(ix.map(i => asg[i]))) {
      const v = ix.reduce((a, i, k) => a + SC[i][pm[k]] + 2 * footFit(ps[pm[k]], sideOfLab(labs[i])), 0);
      if (!best || v > best.v + 1e-9) best = {v, pm};
    }
    ix.forEach((i, k) => { asg[i] = best.pm[k]; });
  }
  const slots = f.map((s, i) => {
    const j = asg[i], p = j >= 0 ? ps[j] : null;
    const rank = ps.map((q, jj) => ({p: q, s: SC[i][jj], start: used.has(jj) && jj !== j ? labs[asg.indexOf(jj)] : null, me: jj === j})).filter(o => o.s >= 0).sort((a, b) => b.s - a.s);
    return {i, code: s[0], lab: labs[i], side: sideOfLab(labs[i]), x: s[1], y: s[2], role: roles[i], p, s: p ? SC[i][j] : null, fam: p ? fam(p, s[0]) : 1, rank, back: rank.filter(o => !o.me && !o.start).slice(0, 2)};
  });
  const fl = slots.filter(s => s.p);
  return {slots, avg: fl.length ? fl.reduce((a, s) => a + s.s, 0) / fl.length : 0};
}
const PITCH = '<svg viewBox="0 0 68 100" preserveAspectRatio="none" aria-hidden="true"><rect x="3" y="2" width="62" height="96"/><line x1="3" y1="50" x2="65" y2="50"/><circle cx="34" cy="50" r="8.5"/><rect x="16" y="2" width="36" height="15"/><rect x="25" y="2" width="18" height="5.5"/><rect x="16" y="83" width="36" height="15"/><rect x="25" y="92.5" width="18" height="5.5"/></svg>';

/* ---------- team shape: where each player goes in a phase, from his role and the roles around him ---------- */
/* Pitch coordinates: x 0 (left touchline) to 100 (right), y 0 (opponent goal) to 100 (own goal). Movement is
   an estimate of where FM26 roles take players, not a match-engine trace. */
function shapeOf(slots, ph, push = true) {
  const k = ph === 'oop' ? 1 : 0, ip = k === 0, lift = push ? (ip ? -6 : 5) : 0;
  const P = slots.map(s => ({code: s.code, x: s.x, y: s.y, bx: s.x, by: s.y, r: (s.role[k] || s.role[0])?.id || ''}));
  const sd = p => p.bx < 42 ? -1 : p.bx > 58 ? 1 : 0;                   // -1 left, 0 centre, +1 right
  const out = (p, d) => { const s = sd(p) || (p.bx < 50 ? -1 : p.bx > 50 ? 1 : 0); p.x += s * d; };   // + towards the touchline, - inside
  const touch = (p, f = 1) => { const t = sd(p) < 0 ? 5 : 95; p.x += (t - p.x) * f; };
  const isFB = p => /^(D|WB)[LR]$/.test(p.code), isWide = p => /^A?M[LR]$/.test(p.code);
  const ahead = p => P.find(q => q !== p && isWide(q) && sd(q) === sd(p));     // the wide player in front of a full-back
  const behind = p => P.find(q => q !== p && isFB(q) && sd(q) === sd(p));     // the full-back behind a wide player
  const cbs = P.filter(p => p.code === 'DC'), cbY = (cbs.length ? cbs.reduce((a, p) => a + p.by, 0) / cbs.length : 74) + lift;
  const spread = d => { for (const c of cbs) if (c.bx !== 50) out(c, d); };
  const has = (...ids) => P.some(q => ids.includes(q.r));
  const STAY_WIDE = ['W', 'WM', 'PW'], GO_IN = ['IF', 'IW', 'WF'], FB_IN = ['IFB', 'IWB', 'PLWB'];
  const ST_DROP = ['DLF', 'F9'];
  for (const p of P) {
    if (p.code !== 'GK') p.y += lift;      // the side with the ball pushes up, the other drops into a block
    if (ip) switch (p.r) {
      case 'BPGK': p.y -= 2; break;
      case 'WCB': out(p, 7); p.y -= 6; break;
      case 'OCB': out(p, 12); p.y -= 20; break;
      case 'BPCB': p.y -= 2; break;
      case 'NNCB': p.y += 2; break;
      case 'FB': case 'WB': case 'AWB': {
        // how far he goes depends on the man in front: a winger who stays wide leaves him less room, one who goes inside frees the flank
        const a = ahead(p), wide = a && STAY_WIDE.includes(a.r), inside = a && GO_IN.includes(a.r);
        const base = {FB: 14, WB: 24, AWB: 32}[p.r];
        p.y -= wide ? base * .55 : inside ? base * 1.2 : base;
        if (!wide && p.r !== 'FB') touch(p, .8); else if (!wide) touch(p, .4);
        break;
      }
      case 'IFB': out(p, -9); p.y -= 2; break;
      case 'IWB': out(p, -24); p.y -= 20; break;
      case 'PLWB': out(p, -14); p.y -= 20; break;
      case 'DM': p.y -= 4; break;
      case 'DLP': p.y -= 2; break;
      case 'HB': p.x = 50; p.y = cbY + 1; spread(11); break;   // drops between the centre-backs, who split wide
      case 'BBM': p.y -= 22; break;
      case 'BBP': p.y -= 18; break;
      case 'CM': p.y -= 10; break;
      case 'MP': p.y -= 12; break;
      case 'WCM': out(p, 14); p.y -= 12; break;
      case 'CHM': out(p, 12); p.y -= p.code === 'MC' ? 22 : 12; break;
      case 'AM': p.y -= p.code === 'MC' ? 18 : 8; break;
      case 'AP': p.y -= p.code === 'MC' ? 12 : 4; break;
      case 'FR': p.y -= 6; break;
      case 'SS': p.y -= 18; break;
      case 'WM': p.y -= 12; break;
      case 'W': p.y -= 16; touch(p, .7); break;
      case 'IW': case 'PW': case 'IF': case 'WF': {
        // a full-back who tucks inside means someone must hold the width, so he comes inside less
        const b = behind(p), fbIn = b && FB_IN.includes(b.r), over = b && ['WB', 'AWB'].includes(b.r);
        const d = {IW: 14, PW: 10, IF: 18, WF: 10}[p.r] * (fbIn ? .45 : over ? 1.15 : 1);
        out(p, -d); p.y -= {IW: 12, PW: 10, IF: 16, WF: 24}[p.r];
        break;
      }
      case 'CF': p.y -= 3; break;
      case 'P': p.y -= 5; break;
      case 'TF': p.y -= 1; break;
      case 'CHF': { const dir = p.bx < 50 ? -1 : p.bx > 50 ? 1 : (P.some(q => isWide(q) && sd(q) < 0 && GO_IN.includes(q.r)) ? -1 : 1); p.x += dir * 12; p.y -= 3; break; }
      case 'DLF': p.y += 10; break;
      case 'F9': p.y += 16; break;
    }
    else switch (p.r) {
      case 'oSK': p.y -= 4; break;
      case 'oLHK': p.y += 1; break;
      case 'oSCB': p.y -= 6; break;
      case 'oCCB': p.y += 4; break;
      case 'oWCB': out(p, 4); break;
      case 'oSWCB': out(p, 4); p.y -= 6; break;
      case 'oCWCB': out(p, 4); p.y += 4; break;
      case 'oPFB': { const a = ahead(p), tracks = a && ['oTW', 'oTWM'].includes(a.r); p.y -= tracks ? 6 : 10; break; }
      case 'oHFB': p.y += 3; out(p, -4); break;
      case 'oWB': p.y = cbY + 3; break;                   // drops into a back five
      case 'oPWB': p.y = cbY - 10; break;
      case 'oHWB': p.y = cbY + 4; out(p, -3); break;
      case 'oDDM': p.x = 50; p.y = cbY + 4; spread(9); break;   // drops between the centre-backs
      case 'oSDM': p.y += 4; break;
      case 'oWCDM': case 'oWCCM': {
        // covers the flank where the wide player in front does not track back
        const open = P.find(q => isWide(q) && ['oIOW', 'oWOW', 'oWOWM', 'oW'].includes(q.r));
        if (open && sd(p) === 0) p.x += sd(open) * 14; else out(p, open && sd(open) === sd(p) ? 18 : 12);
        if (p.r === 'oWCDM') p.y += 2;
        break;
      }
      case 'oPDM': p.y -= 10; break;
      case 'oPCM': p.y -= 10; break;
      case 'oSCM': p.y += 6; break;
      case 'oWM': p.y += 4; break;
      case 'oTWM': p.y += 10; break;
      case 'oWOWM': p.y -= 12; out(p, 4); break;
      case 'oAM': p.y += 8; break;
      case 'oTAM': p.y += 14; break;
      case 'oCOAM': p.y -= 4; break;
      case 'oSOAM': out(p, 16); p.y -= 2; break;
      case 'oW': p.y += 12; break;
      case 'oTW': p.y += 22; break;
      case 'oIOW': p.y -= 4; out(p, -10); break;
      case 'oWOW': p.y -= 4; out(p, 4); break;
      case 'oCF': p.y += 6; break;
      case 'oTCF': p.y += 14; break;
      case 'oCOCF': p.y -= 2; break;
      case 'oSOCF': p.x += (p.bx < 50 ? -1 : 1) * 14; p.y -= 2; break;
    }
  }
  if (ip) {
    // a forward who drops leaves space that runners from behind attack
    if (P.some(q => q.code === 'ST' && ST_DROP.includes(q.r))) for (const q of P) {
      if (q.code === 'AMC' && ['SS', 'AM', 'CHM'].includes(q.r)) q.y -= 6;
      if (isWide(q) && ['IF', 'WF'].includes(q.r)) { q.y -= 4; out(q, -4); }
    }
    // with a half back in the back line, full-backs are free to push on
    if (has('HB')) for (const q of P) if (isFB(q) && ['FB', 'WB', 'AWB'].includes(q.r)) q.y -= 6;
    // both full-backs inside and no wide player: the back line holds a three
    if (P.filter(q => isFB(q) && FB_IN.includes(q.r)).length === 1 && cbs.length === 2 && !has('HB')) {
      const other = P.find(q => isFB(q) && !FB_IN.includes(q.r)); if (other) other.y -= 4;
    }
  }
  // keep players from landing on top of each other (distance measured on the 68 x 100 pitch)
  for (let it = 0; it < 30; it++) {
    let moved = false;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j], dx = (b.x - a.x) * .68, dy = b.y - a.y, d = Math.hypot(dx, dy), min = 8;
      if (d >= min || a.code === 'GK' || b.code === 'GK') continue;
      const push = (min - d) / 2, ux = d ? dx / d : (i % 2 ? 1 : -1), uy = d ? dy / d : 0;
      a.x -= ux * push / .68 * .8; b.x += ux * push / .68 * .8; a.y -= uy * push * .6; b.y += uy * push * .6; moved = true;
    }
    if (!moved) break;
  }
  // nobody stands on the goal line: runs past the edge of their box ease off
  for (const p of P) { if (p.y < 20) p.y = 20 - (20 - p.y) * .5; p.x = Math.max(5, Math.min(95, p.x)); p.y = Math.max(8, Math.min(93, p.y)); }
  return P;
}
const SHAPES = [['base', 'Formation'], ['ip', 'In possession'], ['oop', 'Out of possession']];
const shapeNow = () => PHASED && ['ip', 'oop'].includes(ui.shape) ? ui.shape : 'base';
const shapeSeg = id => PHASED ? `<div class="seg shapeseg" role="group" aria-label="Team shape" data-for="${id}">${SHAPES.map(([k, l]) => `<button data-shape="${k}" aria-pressed="${shapeNow() === k}">${l}</button>`).join('')}</div>` : '';
/* Lines from each player's formation spot to where his role takes him */
function moveLines(xi, P) {
  if (!P) return '';
  return `<svg class="mv" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${P.map(p => Math.hypot(p.x - p.bx, p.y - p.by) > 2 ? `<line x1="${p.bx}" y1="${p.by}" x2="${p.x}" y2="${p.y}"/>` : '').join('')}</svg>` +
    P.map(p => Math.hypot(p.x - p.bx, p.y - p.by) > 2 ? `<i class="ghost" style="left:${p.bx}%;top:${p.by}%"></i>` : '').join('');
}
/* Pitches drawn with a shape toggle remember their line-up, so the toggle can move the markers in place */
const PXM = new Map(); let pxN = 0;
const pxReg = xi => { PXM.set(++pxN, xi); if (PXM.size > 40) PXM.delete(PXM.keys().next().value); return pxN; };
const slotRole = (s, ph) => ph === 'base' ? roleLabel(s.role) : (s.role[ph === 'oop' ? 1 : 0] || s.role[0]).ab;
/* Move the markers of a pitch already on screen, so the change animates */
function reshape(el) {
  const xi = PXM.get(+el.querySelector('[data-px]')?.dataset.px); if (!xi) return;
  const ph = shapeNow(), P = ph === 'base' ? null : shapeOf(xi.slots, ph);
  el.querySelectorAll('.slot').forEach((n, i) => {
    const s = xi.slots[i]; if (!s) return;
    n.style.left = (P ? P[i].x : s.x) + '%'; n.style.top = (P ? P[i].y : s.y) + '%';
    const rl = n.querySelector('.rl'); if (rl) rl.textContent = slotRole(s, ph) + (s.fam < 1 ? ' · out of pos.' : '');
  });
  el.querySelectorAll('.mv,.ghost').forEach(n => n.remove());
  el.querySelector('svg').insertAdjacentHTML('afterend', moveLines(xi, P));
}

/* Pitch with a player marker per slot; sel is the highlighted slot, weak a Set of slot indexes */
function pitchHTML(xi, weak = new Set(), sel = -1, clickable = true, shaped = false) {
  const ph = shaped ? shapeNow() : 'base', P = ph === 'base' ? null : shapeOf(xi.slots, ph);
  return PITCH + (shaped ? `<i hidden data-px="${pxReg(xi)}"></i>` + moveLines(xi, P) : '') + xi.slots.map((s, j) => `<${clickable ? 'button' : 'div'} class="slot${s.p?.scout ? ' new' : ''}${weak.has(s.i) ? ' weak' : ''}${s.i === sel ? ' sel' : ''}" style="left:${P ? P[j].x : s.x}%;top:${P ? P[j].y : s.y}%"${clickable ? ` data-slot="${s.i}"` : ''} title="${esc(`${s.lab || s.code}: ${s.role.map(r => r.full).join(' / ')}`)}" aria-label="${s.lab || s.code} ${esc(namesOnce(s.role))}: ${esc(s.p?.name || 'empty')}">
    <span class="dot ${fc(s.s)}">${s.p ? Math.round(s.s) : '–'}</span><span class="nm">${esc(s.p ? short(s.p.name) : 'Nobody')}</span><span class="rl${s.fam < 1 ? ' oop' : ''}">${slotRole(s, ph)}${s.fam < 1 ? ' · out of pos.' : ''}</span></${clickable ? 'button' : 'div'}>`).join('');
}

function renderXI() {
  $('#xi-f').innerHTML = Object.keys(FORM).map(f => `<option${f === ui.formation ? ' selected' : ''}>${f}</option>`).join('');
  $('#xi-fam').checked = ui.fam;
  const xi = computeXI(), fl = xi.slots.filter(s => s.p);
  const weak = [...fl].sort((a, b) => a.s - b.s).slice(0, 3), wk = new Set(weak.map(s => s.i));
  if (S.slot == null || S.slot >= xi.slots.length) S.slot = weak[0]?.i ?? 0;
  const oop = fl.filter(s => s.fam < 1);
  tiles('#xi-tiles', [
    ['Average role fit', fl.length ? Math.round(xi.avg) : '–', 'out of 100, across the eleven'],
    weak[0] && ['Weakest spot', `${weak[0].lab || weak[0].code}: ${short(weak[0].p.name)}`, `fit ${Math.round(weak[0].s)} as ${esc(namesOnce(weak[0].role).toLowerCase())}`, 'warn'],
    ['Out of position', oop.length, oop.length ? oop.map(s => `${esc(short(s.p.name))} at ${s.lab || s.code}`).join(', ') : 'everyone plays where they are used to', oop.length ? 'warn' : ''],
    ['Without a back-up', xi.slots.filter(s => !s.back[0] || (s.p && s.back[0].s < s.s - 8)).length, 'slots where the next player is 8 or more points lower']
  ]);

  $('#pitch').innerHTML = pitchHTML(xi, wk, S.slot, true, true); $('#xi-shape').innerHTML = shapeSeg();
  const sl = xi.slots[S.slot];
  const sel = (r, k) => `<label for="xi-role-${k}">${PHASED ? PHASE_LABEL[r.phase] : 'Role'} <select id="xi-role-${k}">${ROLES.filter(x => x.phase === r.phase && x.pos.includes(sl.code)).map(x => `<option value="${x.id}"${x.id === r.id ? ' selected' : ''}>${esc(x.name)} (${x.ab})</option>`).join('')}</select></label>`;
  $('#xi-insp').innerHTML = `<h3>${sl.lab || sl.code}: ${esc(namesOnce(sl.role))}</h3>
    ${sl.role.map((r, k) => `${sel(r, k)}<p class="rsum">${esc(guideOf(r)?.s || '')} <a href="#guide/${r.id}">More on this role</a></p>`).join('')}
    <ol class="cand">${sl.rank.slice(0, 8).map(o => `<li><span><button class="lnk" data-p="${esc(o.p.name)}">${esc(o.p.name)}</button><small>${esc(o.p.posStr || '')}${o.me ? ' · picked here' : o.start ? ` · starting at ${o.start}` : ''}${fam(o.p, sl.code) < 1 ? ' · out of position' : ''}</small></span><div class="trk"><i style="width:${barW(o.s)}%"></i></div><span class="fit ${fc(o.s)}">${Math.round(o.s)}</span></li>`).join('')}</ol>`;
  const cell = o => o ? `<button class="lnk" data-p="${esc(o.p.name)}">${esc(short(o.p.name))}</button> <span class="fit ${fc(o.s)}">${Math.round(o.s)}</span>` : '<span class="mut">–</span>';
  $('#xi-depth').innerHTML = `<thead><tr><th>Slot</th><th>Starter</th><th>Option 2</th><th>Option 3</th></tr></thead><tbody>${xi.slots.map(s => `<tr data-slot="${s.i}"${s.i === S.slot ? ' class="selrow"' : ''}><td><b>${s.lab || s.code}</b> <span class="mut">${roleCodes(s.role)}</span></td><td>${s.p ? cell({p: s.p, s: s.s}) : '–'}</td><td>${cell(s.back[0])}</td><td>${cell(s.back[1])}</td></tr>`).join('')}</tbody>`;
}

/* ---------- squad ---------- */
const GRP = {GK: p => p.gk, DEF: p => !p.gk && ['DL','DC','DR','WBL','WBR'].some(c => p.pos.has(c)), MID: p => ['DM','ML','MC','MR'].some(c => p.pos.has(c)), ATT: p => ['AML','AMC','AMR','ST'].some(c => p.pos.has(c))};
const posOrder = p => { const i = CODES.findIndex(c => c === 'GK' ? p.gk : p.pos.has(c)); return i < 0 ? 99 : i; };
function bars(items, hot) {
  const max = Math.max(1, ...items.map(i => i[1]));
  return items.map(([l, n, t]) => `<div class="br${hot(l, n) ? ' hot' : ''}" title="${esc(t)}"><span>${esc(l)}</span><div class="trk"><i style="width:${n / max * 100}%"></i></div><b>${n}</b></div>`).join('');
}
function renderSquad() {
  const P = DATA.players, mi = DATA.info.meta;
  const ages = P.map(p => p.ageN).filter(a => a != null);
  const bands = [['Under 21', a => a < 21], ['21 to 24', a => a >= 21 && a <= 24], ['25 to 28', a => a >= 25 && a <= 28], ['29 to 31', a => a >= 29 && a <= 31], ['32 and over', a => a >= 32]];
  $('#sq-age').innerHTML = ages.length ? bars(bands.map(([l, f]) => { const ps = P.filter(p => p.ageN != null && f(p.ageN)); return [l, ps.length, ps.map(p => p.name).join(', ')]; }), () => false) : '<p class="note">No age column in this export.</p>';
  const ys = {};
  P.forEach(p => { if (p.expY) (ys[p.expY] ??= []).push(p.name); });
  const yk = Object.keys(ys).sort();
  $('#sq-con').innerHTML = yk.length ? bars(yk.map(y => [y, ys[y].length, ys[y].join(', ')]), l => l === yk[0]) : '<p class="note">No contract column in this export.</p>';
  const dep = CODES.map(c => { const ps = P.filter(p => c === 'GK' ? p.gk : p.pos.has(c)); return [c, ps.length, ps.map(p => p.name).join(', ')]; });
  $('#sq-dep').innerHTML = bars(dep, (l, n) => n <= 1);
  const thin = dep.filter(d => d[1] <= 1).map(d => d[0]);
  const best = [...P].map(p => ({p, v: rolesFor(p)[0]?.v ?? 0})).sort((a, b) => b.v - a.v)[0];
  tiles('#sq-tiles', [
    ['Players', P.length, `${P.filter(p => ui.out.includes(p.name)).length} left out of the Best XI`],
    ages.length && ['Average age', (ages.reduce((a, b) => a + b) / ages.length).toFixed(1), `${ages.filter(a => a < 21).length} under 21, ${ages.filter(a => a >= 32).length} aged 32 or more`],
    yk.length && [`Contracts ending ${yk[0]}`, ys[yk[0]].length, ys[yk[0]].slice(0, 3).map(n => esc(short(n))).join(', ') + (ys[yk[0]].length > 3 ? ' and more' : ''), 'warn'],
    ['Thin positions', thin.length || 'None', thin.length ? `${thin.join(', ')}: one natural player or none` : 'two or more everywhere', thin.length ? 'warn' : ''],
    best && ['Best role fit', Math.round(best.v), `${esc(best.p.name)}, ${esc(rolesFor(best.p)[0].r.name.toLowerCase())}`]
  ]);

  $('#sq-q').value = S.q; $('#sq-grp').value = S.grp;
  const q = fold(S.q.trim());
  const L = P.filter(p => (!q || [p.name, p.posStr, p.nation, p.club].some(v => fold(v).includes(q))) && (S.grp === 'ALL' || GRP[S.grp](p)));
  const K = {name: p => p.name.toLowerCase(), pos: posOrder, age: p => p.ageN, fit: p => rolesFor(p)[0]?.v, ab: p => p.ab, pt: p => p.pt, value: p => p.valueN, wage: p => p.wageN, exp: p => p.expK};
  const k = K[S.sort.k] || K.fit, d = S.sort.d;
  L.sort((a, b) => { const x = k(a), y = k(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * d; });
  const cols = [['', 'Avail.'], ['name', 'Player'], ['pos', 'Position'], ['age', 'Age'], ['fit', 'Best role'], ['', 'Also suits'], ['ab', 'Ability', 'ability'], ['pt', 'Potential', 'potential'], ['value', 'Value', 'value'], ['wage', 'Wage', 'wage'], ['exp', 'Expires', 'expires']].filter(c => !c[2] || mi.has(c[2]));
  const shown = S.all ? L : L.slice(0, 300);
  const cellOf = (c, p) => {
    const rl = rolesFor(p);
    switch (c) {
      case 'Avail.': return `<input type="checkbox" data-out="${esc(p.name)}"${ui.out.includes(p.name) ? '' : ' checked'} aria-label="${esc(p.name)} available">`;
      case 'Player': return `<button class="lnk" data-p="${esc(p.name)}">${esc(p.name)}</button>`;
      case 'Position': return esc(p.posStr || '');
      case 'Age': return esc(p.age || '');
      case 'Best role': return rl[0] ? `<span class="fit ${fc(rl[0].v)}">${Math.round(rl[0].v)}</span> ${roleLink(rl[0].r)}` : '–';
      case 'Also suits': {
        const o2 = PHASED ? rolesFor(p, 'oop')[0] : null;
        return `<span class="mut">${[...rl.slice(1, PHASED ? 2 : 3).map(o => `${roleLink(o.r, true)} ${Math.round(o.v)}`), ...(o2 ? [`without the ball ${roleLink(o2.r, true)} ${Math.round(o2.v)}`] : [])].join(' · ')}</span>`;
      }
      case 'Ability': return stars(p.ab);
      case 'Potential': return stars(p.pt);
      case 'Value': return esc(p.value || '');
      case 'Wage': return esc(p.wage || '');
      case 'Expires': return esc(p.expires || '');
    }
  };
  $('#sq-t').innerHTML = `<thead><tr>${cols.map(([k, l]) => `<th>${k ? `<button data-sort="${k}"${S.sort.k === k ? ` aria-sort="${d > 0 ? 'ascending' : 'descending'}"` : ''}>${l}${S.sort.k === k ? (d > 0 ? ' ▲' : ' ▼') : ''}</button>` : l}</th>`).join('')}</tr></thead><tbody>${shown.map(p => `<tr${ui.out.includes(p.name) ? ' class="off"' : ''}>${cols.map(c => `<td>${cellOf(c[1], p)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  $('#sq-more').innerHTML = L.length > shown.length ? `<p><button id="sq-all">Show all ${L.length} players</button></p>` : (L.length ? '' : '<p class="note">No players match.</p>');
}

/* ---------- radar ---------- */
const OUT_AX = [['Defending',['Tck','Mar','Pos','Ant']],['Aerial',['Hea','Jum','Bra']],['Physical',['Str','Sta','Bal','Nat']],['Speed',['Acc','Pac','Agi']],['Passing',['Pas','Vis','Tec','Fir']],['Dribbling',['Dri','Fla','Agi','Fir']],['Attacking',['Fin','OtB','Cmp','Lon']],['Mentality',['Dec','Det','Tea','Wor','Cnt']]];
const GK_AX = [['Shot stopping',['Ref','1v1','Han']],['Aerial',['Aer','Cmd','Jum']],['Distribution',['Kic','Thr','Pas']],['Sweeping',['TRO','Acc','Ant']],['Organising',['Com','Cmd','Lea']],['Mental',['Cmp','Cnt','Dec','Pos']]];
const axv = (p, ks) => { const v = ks.map(k => p.a[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b) / v.length : 0; };
function radar(ps, cols) {
  const ax = ps.every(p => p.gk) ? GK_AX : OUT_AX, n = ax.length, W = 480, H = 320, cx = 240, cy = 160, R = 112;
  const pt = (i, v) => { const t = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(t) * R * v / 20, cy + Math.sin(t) * R * v / 20]; };
  const poly = f => ax.map((a, i) => pt(i, f(a)).map(x => x.toFixed(1)).join(',')).join(' ');
  const one = ps.length === 1;
  return `<svg class="radar" viewBox="0 0 ${W} ${H}" role="img" aria-label="Attribute radar">
  ${[5, 10, 15, 20].map(r => `<polygon class="ring" points="${poly(() => r)}"/>`).join('')}
  ${ax.map((a, i) => { const [x, y] = pt(i, 20); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)"/>`; }).join('')}
  ${ps.map((p, k) => `<polygon class="poly" points="${poly(a => axv(p, a[1]))}" style="fill:${cols[k]};stroke:${cols[k]}"/>`).join('')}
  ${ax.map((a, i) => { const [x, y] = pt(i, 23.5), an = x < cx - 8 ? 'end' : x > cx + 8 ? 'start' : 'middle'; return `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="${an}">${a[0]}${one ? `<tspan class="v"> ${axv(ps[0], a[1]).toFixed(1)}</tspan>` : ''}</text>`; }).join('')}
  </svg>`;
}

/* ---------- player ---------- */
/* Scroll a horizontal strip so its current item is visible (narrow screens) */
const showCur = (strip, cur) => { const t = $(strip), b = t?.querySelector(cur); if (t && b && t.scrollWidth > t.clientWidth) t.scrollLeft = b.offsetLeft - t.offsetLeft - 24; };
const PLTABS = [['overview', 'Overview'], ['positions', 'Positions'], ['attributes', 'Attributes'], ['traits', 'Traits'], ['development', 'Development']];
/* Stable player ids for the URL: the export's UID when it has one, else the name; scouted and youth players get a prefix */
const slug = t => fold(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'player';
let PIDX = null;
function pidIndex() {
  if (PIDX && PIDX.d === DATA && PIDX.y === YOUTH && PIDX.s === SCOUT && PIDX.o === OPPS) return PIDX;
  const byId = new Map(), byP = new Map();
  const add = (ps, pre) => { for (const p of ps || []) { const u = xcol(p, /^(uid|unique id|player id)$/i); let id = pre + (u ? slug(u) : slug(p.name)), n = 2; while (byId.has(id)) id = `${pre}${slug(p.name)}-${n++}`; byId.set(id, p); byP.set(p, id); } };
  add(DATA?.players, ''); add(YOUTH?.players, 'y-'); add(SCOUT?.players, 's-'); add(OPPS?.players, 'o-');
  return PIDX = {d: DATA, y: YOUTH, s: SCOUT, o: OPPS, byId, byP};
}
const pid = p => pidIndex().byP.get(p);
/* The URL holds the view, and on the Player view the player and section: #player/toni-fruk/traits */
const routeHash = () => { if (S.tab === 'guide') return '#guide' + (RB[S.gr] ? '/' + S.gr : ''); const p = S.tab === 'player' ? findP(S.sel) : null; return p ? `#player/${pid(p)}${S.plTab && S.plTab !== 'overview' ? '/' + S.plTab : ''}` : '#' + S.tab; };
let LASTH = null;
function syncURL(push) { const h = routeHash(); if (location.hash !== h) { try { history[push ? 'pushState' : 'replaceState'](null, '', h); } catch (e) {} } LASTH = location.hash; }
function applyRoute() {
  const [t, id, sub] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!TABS.includes(t)) return false;
  S.tab = t;
  if (t === 'guide') S.gr = RB[id] ? id : null;
  if (t === 'player' && id) { const p = pidIndex().byId.get(id); if (p) S.sel = pk(p); S.plTab = PLTABS.some(([k]) => k === sub) ? sub : 'overview'; }
  return true;
}
function stepPlayer(d) {
  const v = [...$('#pl-sel').options].map(o => o.value).filter(Boolean), i = v.indexOf(S.sel);
  if (!v.length) return;
  S.sel = v[(i + d + v.length) % v.length]; renderPlayer(); syncURL(true);
}
function showPlTab(k, focus) {
  S.plTab = k;
  document.querySelectorAll('.ptabs [role=tab]').forEach(b => { const on = b.dataset.pltab === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  document.querySelectorAll('.ptab').forEach(el => { el.hidden = el.id !== 'pt-' + k; });
  showCur('.ptabs', '[aria-selected=true]');
  syncURL(false);
}
function renderPlayer() {
  const P = DATA.players;
  if (!findP(S.sel)) S.sel = [...P].sort((a, b) => (rolesFor(b)[0]?.v ?? 0) - (rolesFor(a)[0]?.v ?? 0))[0]?.name;
  $('#pl-sel').innerHTML = playerOptions(S.sel);
  const p = findP(S.sel);
  if (!p) { $('#pl-body').innerHTML = ''; return; }
  $('#pl-av').checked = !ui.out.includes(p.name);
  $('#pl-avl').hidden = !!(p.scout || p.youth || p.opp);
  const fits = slotFits(p, computeXI()).slice(0, 3), stand = p.scout || p.youth || p.opp ? null : standing(computeXI())(p);
  const rl = rolesFor(p), top = rl[0], nat = new Set(rl.map(o => o.r.id));
  const ideas = p.pos.size && top && !KNOWLEDGE_VERSIONS.includes(VER) ? allRoles(p).filter(o => !nat.has(o.r.id) && o.v >= top.v - 3).slice(0, 3) : [];
  const keys = new Set(top?.r.key || []);
  const meta = [p.posStr, p.age && `${p.age} years old`, p.nation, p.club, p.interest && `Interest: ${p.interest.toLowerCase()}`, p.foot && (/foot/i.test(p.foot) ? p.foot : `${p.foot} foot`), p.personality, p.height].filter(Boolean);
  const facts = [['Ability', p.ab != null && stars(p.ab)], ['Potential', p.pt != null && stars(p.pt)], ['Value', p.value], ['Wage', p.wage], ['Contract to', p.expires]].filter(f => f[1]);
  const row = (o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span><b class="rcd">${o.r.ab}</b> ${roleLink(o.r)}</span><div class="trk"><i style="width:${barW(o.v)}%"></i></div><b>${p.rg ? fitTxt(p, o.r) : Math.round(o.v)}</b></div>`;
  const oop = PHASED ? rolesFor(p, 'oop') : [];
  const ex = Object.entries(p.x);
  const adv = adviceHTML(p, top?.r, oop[0]?.r), dv = devHTML(p);
  if (!PLTABS.some(([k]) => k === S.plTab)) S.plTab = 'overview';
  const fitsCard = fits.length ? `<div class="card"><h3>${stand ? 'Where he fits your Best XI' : 'How he would fit your Best XI'}${p.scout ? ` <span class="verdict v-${scoutVerdict(fits[0], p)[1]}">${scoutVerdict(fits[0], p)[0]}</span>` : ''}</h3>${fits.map((o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${slotTag(o.s)}<small class="mut" style="display:block;font-size:13px"><span class="${gainCls(o.gain)}">${signed(o.gain)}</span> against ${o.s.p ? `${esc(o.s.p.name)} (${Math.round(o.s.s)})` : 'nobody'}</small></span><div class="trk"><i style="width:${barW(o.v)}%"></i></div><b>${Math.round(o.v)}</b></div>`).join('')}<p class="note" style="margin-top:10px">${p.scout ? 'Scouted player. ' : p.youth ? 'Youth team player. ' : ''}Best three slots in your ${ui.formation}, against the player who starts there.</p></div>` : '';
  const panel = (k, html) => `<div class="ptab" role="tabpanel" id="pt-${k}" aria-labelledby="ptb-${k}"${S.plTab === k ? '' : ' hidden'}>${html}</div>`;
  $('#pl-body').innerHTML = `<div class="ph"><div><h2>${esc(p.name)}${p.scout ? ' <span class="verdict v-N">Scouted</span>' : p.youth ? ' <span class="verdict v-N">Youth team</span>' : p.opp ? ` <span class="verdict v-P">Opponent</span>` : ''}</h2><p class="mut">${meta.map(esc).join(' · ')}</p></div>
    <div class="facts">${facts.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div></div>
    <div class="ptabs" role="tablist" aria-label="Player sections">${PLTABS.map(([k, t]) => `<button role="tab" id="ptb-${k}" aria-controls="pt-${k}" aria-selected="${S.plTab === k}" tabindex="${S.plTab === k ? 0 : -1}" data-pltab="${k}">${t}</button>`).join('')}</div>
    ${panel('overview', `<div class="two"><div class="col"><div class="card"><h3>Profile</h3>${radar([p], ['var(--c1)'])}</div>${fitsCard}</div>
    <div class="card"><h3>${PHASED ? 'Best roles in possession' : 'Best roles'}</h3>${rl.slice(0, PHASED ? 5 : 8).map(row).join('')}
    ${oop.length ? `<h3>Best roles out of possession</h3>${oop.slice(0, 4).map(row).join('')}` : ''}
    ${ideas.length ? `<h3>Worth retraining for</h3><p class="note">Roles in positions they don't play yet, within 3 points of their best.</p>${ideas.map((o, i) => row(o, i + 1)).join('')}` : ''}</div></div>`)}
    ${panel('positions', `<div class="grid2 posgrid"><div class="card"><h3>Positions</h3><div class="pitch ppitch" id="pl-pos-pitch">${posPitchHTML(p)}</div>
      <div class="plegend"><span><i class="lr nat"></i>Plays there</span><span><i class="lr could"></i>Fits, needs retraining</span><span><i class="lr weak"></i>Weaker</span></div>
      <p class="note">The number is his best role fit at each position. Click a position to see all its roles.</p></div>
      <div class="card" id="pl-pos-roles">${posRolesHTML(p)}</div></div>`)}
    ${panel('attributes', `<div class="attrs">${groupsFor(p.gk).map(([g, L]) => `<div class="card"><h3>${g}</h3>${L.map(a => `<div class="at${keys.has(a) ? ' key' : ''}"><span>${FULL[a]}</span><b class="${ac(p.a[a])}">${p.rg?.[a] ? p.rg[a].join('–') : r1(p.a[a])}</b></div>`).join('')}</div>`).join('')}</div>
    ${top ? `<p class="note" style="margin-top:10px">Dot marks a key attribute for ${esc(top.r.name.toLowerCase())}.${p.rg ? ' A range such as 11–15 is what your scouts know so far; role scores use its middle, and show the whole range.' : ''}</p>` : ''}
    ${ex.length ? `<div class="card"><h3>Other columns in the export</h3><dl class="x">${ex.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>` : ''}`)}
    ${panel('traits', adv.tr || '<p class="note">Trait advice is available for FM26 and FM24.</p>')}
    ${panel('development', `<div class="isl">${dv ? `<div class="s2">${dv}</div>` : ''}${adv.re}</div>`)}`;
  showCur('.ptabs', '[aria-selected=true]');
}

/* ---------- trait and retraining advice ---------- */
const srcLinks = ids => ids.filter(id => SOURCES[id]).map(id => `<a href="${esc(SOURCES[id][1])}" target="_blank" rel="noopener">${esc(SOURCES[id][0])}</a>`).join(' · ');
const confTag = c => c ? `<span class="conf c-${c}">${c} confidence</span>` : '';
/* Which flank a player plays, for traits that name a side */
function sideOf(p, role) {
  const L = ['DL', 'WBL', 'ML', 'AML'].some(c => p.pos.has(c)), R = ['DR', 'WBR', 'MR', 'AMR'].some(c => p.pos.has(c));
  if (L !== R) return L ? 'Left' : 'Right';
  const f = /left/i.test(p.foot || '') ? 'Left' : /right/i.test(p.foot || '') ? 'Right' : null;
  if (!f) return null;
  return role === 'IF' ? (f === 'Left' ? 'Right' : 'Left') : f; // inside forwards play on the side of their weaker foot
}
function fillTrait(t, p, role) {
  const side = sideOf(p, role), foot = /left/i.test(p.foot || '') ? 'Left' : /right/i.test(p.foot || '') ? 'Right' : null;
  if (t.includes('{side}') && !side) return t.replace('{side}', 'his side');
  if (t.includes('{foot}') && !foot) return t.replace('{foot}', 'his stronger');
  return t.replace('{side}', side).replace('{foot}', foot);
}
/* Traits from an export column such as "Player Traits", or null when there is none */
function playerTraits(p) {
  const k = Object.keys(p.x).find(h => /trait|preferred moves|ppm/i.test(h));
  return k ? new Set(String(p.x[k]).split(/[,;|\n]+/).map(x => norm(x.trim())).filter(Boolean)) : null;
}
/* Each of a trait's attribute needs, checked against the player: ok is null when the export lacks it */
function traitCheck(p, k) {
  return (k.need || []).map(([a, n]) => { const v = p.a[a], max = n < 0, m = Math.abs(n); return {a, n: m, max, v, ok: v == null ? null : max ? v <= m : v >= m, gap: v == null ? 0 : max ? v - m : m - v}; });
}
const footOf = p => /left/i.test(p.foot || '') ? 'Left' : /right/i.test(p.foot || '') ? 'Right' : null;
const GRP_NAME = {GK: 'goalkeeper', CB: 'centre-back', FB: 'full-back', MID: 'midfielder', W: 'wide player', AM: 'attacking midfielder', ST: 'striker'};
const needTxt = c => `${FULL[c.a]} ${c.v}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const needBars = chk => chk.length ? `<div class="nbs">${chk.map(c => { const need = c.max ? `${c.n} or less` : `${c.n}+`;
  return `<div class="nb ${c.ok ? 'ok' : 'no'}" role="img" aria-label="${FULL[c.a]} ${c.v}, needs ${need}${c.ok ? '' : ', not met'}"><div class="nb-h"><span>${FULL[c.a]}</span><span><b>${c.ok ? '✓' : '✗'} ${c.v}</b> <span class="mut">/ ${need}</span></span></div><div class="nb-t${c.max ? ' max' : ''}"><i style="width:${c.v / 20 * 100}%"></i><b style="left:${c.n / 20 * 100}%"></b></div></div>`; }).join('')}</div>` : '';
const missTxt = c => `${FULL[c.a].toLowerCase()} reaches ${c.max ? `${c.n} or less` : c.n} (now ${c.v})`;
function traitAdvice(p, ip, oop) {
  const grp = p.gk ? 'GK' : ip ? engineGroup(ip.pos[0]) : null, roles = [ip, oop].filter(Boolean);
  const side = sideOf(p, ip?.id), foot = footOf(p), rows = [];
  for (const k of TRAITS) {
    if (!!k.gk !== !!p.gk) continue;
    const role = roles.find(r => k.roles?.includes(r.id)), rel = role ? 2 : k.pos?.includes(grp) ? 1 : 0;
    if (!rel) continue;
    if (k.oneFoot && !foot) continue;
    if (k.wide && side && foot && (k.wide === 'inside') !== (side !== foot)) continue; // cut inside only onto the stronger foot
    const chk = traitCheck(p, k).filter(c => c.ok != null), miss = chk.filter(c => !c.ok);
    const margin = chk.length ? chk.reduce((s, c) => s + Math.min(c.max ? 1 : 3, -c.gap), 0) / chk.length : 0;
    rows.push({k, trait: fillTrait(k.t, p, ip?.id), role, rel, chk, miss, ready: !miss.length, close: miss.length === 1 && !miss[0].max && miss[0].gap <= 2, score: rel * 2 + (k.pri || 0) + margin});
  }
  rows.sort((a, b) => b.score - a.score);
  const clash = new Set(), good = [];
  for (const r of rows) {
    if (!r.ready || clash.has(r.k.t) || good.length >= 6) continue;
    const rival = rows.find(x => x !== r && (r.k.not || []).includes(x.k.t));
    good.push({...r, fit: r.role ? `Suits ${r.role.name.toLowerCase()}` : `Useful for a ${GRP_NAME[grp]}`, desc: cap(r.k.why) + '.', rival: rival?.trait, src: r.k.src, conf: r.k.conf});
    (r.k.not || []).forEach(x => clash.add(x));
  }
  const close = rows.filter(r => !r.ready && r.close && r.rel === 2 && !clash.has(r.k.t)).slice(0, 2)
    .map(r => ({...r, fit: `Would suit ${r.role.name.toLowerCase()} once his ${missTxt(r.miss[0])}`, desc: cap(r.k.why) + '.', src: r.k.src, conf: r.k.conf}));
  const named = new Set(good.map(g => g.trait));
  const GK_AVOID = ['Argues With Officials', 'Tries To Play Way Out Of Trouble'], CONF = {high: 0, medium: 1, low: 2};
  const avoid = TRAITS_AVOID.filter(k => !named.has(k.trait) && (!p.gk || GK_AVOID.includes(k.trait)) && k.when(p, ip))
    .sort((a, b) => CONF[a.conf] - CONF[b.conf]).slice(0, 6);
  return {good, close, avoid, rows, grp};
}
/* How his attributes choose between similar traits, family by family */
function traitStylesHTML(t) {
  const fams = Object.keys(TRAIT_FAMS).map(f => [f, t.rows.filter(r => r.k.fam === f)]).filter(([, rs]) => rs.length >= 2);
  if (!fams.length) return '';
  const pick = new Set(t.good.map(g => g.k.t));
  const tag = r => pick.has(r.k.t) ? '<span class="conf c-high">suggested</span>' : r.ready ? '<span class="conf c-medium">ready</span>' : r.close ? '<span class="conf c-medium">close</span>' : r.miss.some(c => c.max) ? '<span class="conf c-low">does not suit him</span>' : '<span class="conf c-low">not yet</span>';
  const row = r => `<div class="tc mini ${pick.has(r.k.t) ? 'good' : r.ready ? 'ok' : r.close ? 'near' : 'off'}"><div class="tc-h"><b>${esc(r.trait)}</b>${tag(r)}</div>${needBars(r.chk)}</div>`;
  return `<details class="styles"><summary>How his attributes choose between similar traits</summary>${fams.map(([f, rs]) => `<h4>${TRAIT_FAMS[f]}</h4><div class="tlist">${rs.map(row).join('')}</div>`).join('')}
    <p class="note">Each bar runs from 1 to 20 and the line marks what the trait needs. Ready means his attributes reach the level the trait relies on; close means one attribute is up to 2 short. Clashing traits, such as Places Shots and Shoots With Power, cannot both be learned, so only the better fit is suggested.</p></details>`;
}
/* Rough distance between positions: 1 neighbouring, 2 one step further, 3 far */
function posDistance(a, b) {
  if (a === b) return 0;
  if (NEAR[a]?.includes(b)) return 1;
  if (NEAR[a]?.some(c => NEAR[c]?.includes(b))) return 2;
  return 3;
}
const PRO = /professional|perfectionist|model citizen|driven|determined|resolute/i;
function retrainOptions(p, top) {
  if (p.gk || !p.pos.size || !top) return [];
  const out = [];
  for (const code of CODES) {
    if (code === 'GK' || p.pos.has(code)) continue;
    const best = ROLES.filter(r => ofPhase(r) && r.pos.includes(code)).map(r => ({r, v: fit(p, r)})).filter(o => o.v != null).sort((a, b) => b.v - a.v)[0];
    if (!best || best.v < top.v - 4) continue;
    const dist = Math.min(...[...p.pos].map(c => posDistance(c, code)));
    let score = 0;
    const pros = [], cons = [];
    if (dist === 1) { score += 1; pros.push('next to a position he plays'); }
    else if (dist === 3) { score -= 2; cons.push('far from his current positions'); }
    if (p.ageN != null) {
      if (p.ageN <= 19) { score += 2; pros.push(`${p.ageN} years old`); }
      else if (p.ageN <= 21) { score += 1; pros.push(`${p.ageN} years old`); }
      else if (p.ageN > 25) { score -= 2; cons.push(`${p.ageN} years old, so slow to learn`); }
    }
    if (p.pt != null && p.ab != null) {
      if (p.pt - p.ab >= 1) { score += 1; pros.push('room to grow'); }
      else if (p.pt <= p.ab) { score -= 1; cons.push('at his potential, may barely learn it'); }
    }
    if (PRO.test(p.personality || '') || p.a.Det >= 15) { score += 1; pros.push('professional attitude'); }
    if (best.v >= top.v) pros.push('fits a role there as well as his current best');
    out.push({code, best, score, pros, cons, verdict: score >= 2 ? 'Good bet' : score >= 0 ? 'Possible' : 'Unlikely'});
  }
  return out.sort((a, b) => b.score - a.score || b.best.v - a.best.v).slice(0, 3);
}
function adviceHTML(p, ip, oop) {
  if (!KNOWLEDGE_VERSIONS.includes(VER)) return {tr: '', re: ''};
  const t = traitAdvice(p, ip, oop), rt = retrainOptions(p, ip ? {r: ip, v: fit(p, ip)} : null);
  const has = playerTraits(p), hasT = x => has && has.has(norm(x.trait));
  const card = (x, kind) => `<article class="tc ${kind}"><div class="tc-h"><b>${esc(x.trait)}</b><span class="tc-tags">${hasT(x) ? `<span class="conf ${kind === 'bad' ? 'c-low' : 'c-high'}">${kind === 'bad' ? 'he has this' : 'already has it'}</span> ` : ''}${confTag(x.conf)}</span></div>
    ${x.fit ? `<div class="tc-fit">${esc(x.fit)}</div>` : ''}<p class="tc-d">${esc(x.desc || cap(x.why) + '.')}</p>${x.rival ? `<p class="tc-r">A better fit for him than ${esc(x.rival)}</p>` : ''}${x.chk ? needBars(x.chk) : ''}</article>`;
  const avoid = has ? t.avoid.filter(hasT) : t.avoid;
  const tr = `<div class="grid2 traits">
    <section class="card tgood"><h3><span class="ti" aria-hidden="true">✓</span> Traits to train</h3>
      <p class="note">Traits his best roles use that his attributes already back up.</p>
      ${t.good.length ? `<div class="tlist">${t.good.map(x => card(x, 'good')).join('')}</div>` : '<p class="note">His attributes do not yet back up the traits his best roles use.</p>'}
      ${t.close.length ? `<h4 class="th">Nearly there</h4><div class="tlist">${t.close.map(x => card(x, 'near')).join('')}</div>` : ''}
      ${traitStylesHTML(t)}
      <p class="src">Sources: ${srcLinks([...new Set([...t.good, ...t.close].flatMap(x => x.src))])}</p></section>
    <section class="card tbad"><h3><span class="ti" aria-hidden="true">✗</span> ${has ? 'Traits to train out' : 'Traits to avoid'}</h3>
      <p class="note">${has ? 'Traits he has that work against him.' : 'Traits that would cost him the ball, cards or position. Train them out if he has them.'}</p>
      ${has && !avoid.length ? '<p class="note">None of his traits are on the usual list of harmful ones.</p>' : `<div class="tlist">${avoid.map(x => card(x, 'bad')).join('')}</div>`}
      ${has ? '' : '<p class="note">Add a traits column to your export to see which of these he actually has.</p>'}
      <details><summary>How trait training works</summary><ul>${TRAIT_NOTES.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>
      <p class="src">Sources: ${srcLinks([...new Set(t.avoid.flatMap(x => x.src))])}</p></section></div>`;
  const re = `<div class="card"><h3>Retraining options</h3>${rt.length ? rt.map(o => `<div class="rt"><div class="rr"><span><b>${o.lab || o.code}</b> ${esc(o.best.r.name)} <span class="verdict v-${o.verdict[0]}">${o.verdict}</span></span><div class="trk"><i style="width:${barW(o.best.v)}%"></i></div><b>${Math.round(o.best.v)}</b></div>
      <p class="note">${[...o.pros.map(x => '+ ' + x), ...o.cons.map(x => '− ' + x)].map(esc).join(' · ')}</p></div>`).join('') : '<p class="note">No other position where his attributes fit a role nearly as well as his current best.</p>'}
      <details><summary>What makes a retrain work</summary><ul>${RETRAIN.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>
      <p class="src">Sources: ${srcLinks(RETRAIN.src)}</p></div>`;
  return {tr, re};
}

/* ---------- tactics ---------- */
const TAGN = Object.fromEntries(STYLE_TAGS);
const styleRoles = st => st.slots.map(ids => ids.map(id => RB[id]).filter(Boolean));
/* Average of the side's weighted attributes, on the same 0-100 scale as role fit */
function attrScore(ps, w) {
  let s = 0, n = 0;
  for (const p of ps) for (const [a, k] of Object.entries(w)) if (p.a[a] != null) { s += p.a[a] * k; n += k; }
  return n ? s / n * 5 : null;
}
function styleEval(st) {
  const xi = computeXI(FORM[st.form], styleRoles(st));
  const out = xi.slots.filter(s => s.p && !s.p.gk).map(s => s.p), att = attrScore(out, st.attrs);
  const squad = att == null ? xi.avg : xi.avg * .7 + att * .3;
  const hit = ui.tags.length ? st.tags.filter(t => ui.tags.includes(t)).length : 0;
  const match = ui.tags.length ? hit / ui.tags.length * 100 : null;
  return {st, xi, att, squad, hit, rank: match == null ? squad : match * .6 + squad * .4};
}
function styleFans(st, xi) {
  const roles = styleRoles(st), f = FORM[st.form], inXI = new Set(xi.slots.map(s => s.p?.name));
  return available().filter(p => !p.gk).map(p => {
    const best = roles.map((rs, i) => ({i, v: slotFit(p, rs), nat: fam(p, f[i][0]) >= 1})).filter(o => (f[o.i][0] === 'GK') === p.gk).sort((a, b) => b.v - a.v)[0];
    if (!best) return null;
    const att = p.gk ? null : attrScore([p], st.attrs), v = att == null ? best.v : best.v * .7 + att * .3;
    return {p, v, best, inXI: inXI.has(p.name)};
  }).filter(Boolean).sort((a, b) => b.v - a.v);
}
function weakLinks(st, xi) {
  const f = FORM[st.form], roles = styleRoles(st);
  return [...xi.slots].filter(s => s.p).sort((a, b) => a.s - b.s).slice(0, 3).map(s => {
    const rs = roles[s.i];
    const retrain = available().filter(p => p.gk === (s.code === 'GK') && fam(p, s.code) < 1 && p.name !== s.p.name)
      .map(p => ({p, v: slotFit(p, rs)})).filter(o => o.v >= s.s + 5 && (o.p.ageN == null || o.p.ageN <= 24)).sort((a, b) => b.v - a.v).slice(0, 2);
    const keys = [...new Set(rs.flatMap(r => r.key))].sort((a, b) => (s.p.a[a] ?? 0) - (s.p.a[b] ?? 0)).slice(0, 4);
    return {s, rs, retrain, keys};
  });
}
const instrList = L => `<dl class="instr">${L.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
function renderTactics() {
  const on = KNOWLEDGE_VERSIONS.includes(VER) && PHASED;
  $('#tc-tags').innerHTML = STYLE_TAGS.map(([k, l]) => `<button class="chip" data-tag="${k}" aria-pressed="${ui.tags.includes(k)}">${esc(l)}</button>`).join('');
  if (!on) {
    $('#tc-list').innerHTML = '';
    $('#tc-opp').innerHTML = '';
    $('#tc-tags').innerHTML = '';
    $('#tc-body').innerHTML = emptyBox('Tactics advice is for ' + esc(KNOWLEDGE_VERSIONS.map(v => VERSIONS[v].short).join(', ')), `Set Game to ${esc(VERSIONS[KNOWLEDGE_VERSIONS[0]].short)} at the top to use it. The role guide covers ${esc(VERSIONS[VER].short)} too.`, '<a class="btn" href="#guide">Open the role guide</a>');
    return;
  }
  const ev = STYLES.map(styleEval).sort((a, b) => b.rank - a.rank);
  if (!ev.some(e => e.st.id === S.style)) S.style = ev[0].st.id;
  $('#tc-list').innerHTML = ev.map((e, i) => `<button class="style${e.st.id === S.style ? ' sel' : ''}" data-style="${e.st.id}" aria-pressed="${e.st.id === S.style}">
    <span class="sn">${i + 1}. ${esc(e.st.name)}</span>
    <span class="sm">${ui.tags.length ? `${e.hit} of ${ui.tags.length} tags · ` : ''}squad fit <b class="fit ${fc(e.squad)}">${Math.round(e.squad)}</b></span></button>`).join('');
  const e = ev.find(x => x.st.id === S.style), st = e.st, xi = e.xi;
  S.tcE = e;
  $('#tc-opp').innerHTML = oppHTML(e);
  const fans = styleFans(st, xi), weak = weakLinks(st, xi), wk = new Set(weak.map(w => w.s.i));
  const fanRow = (o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span><button class="lnk" data-p="${esc(o.p.name)}">${esc(o.p.name)}</button> <small class="mut">${FORM[st.form][o.best.i][0]} ${roleCodes(styleRoles(st)[o.best.i])}${o.best.nat ? '' : ' · new position'}${o.inXI ? '' : ' · not in XI'}</small></span><div class="trk"><i style="width:${barW(o.v)}%"></i></div><b>${Math.round(o.v)}</b></div>`;
  $('#tc-body').innerHTML = `<div class="ph"><div><h2>${esc(st.name)} ${confTag(st.conf)}</h2><p>${esc(st.summary)}</p>
      <p class="mut">${st.tags.map(t => esc(TAGN[t])).join(' · ')}</p></div>
      <div class="facts"><div><span>Mentality</span><b>${esc(st.mentality)}</b></div><div><span>In possession</span><b>${st.form}</b></div><div><span>Out of possession</span><b>${esc(st.oop)}</b></div><div><span>Squad fit</span><b>${Math.round(e.squad)}</b></div></div></div>
    <div class="two">
      <div><div class="shapebar">${shapeSeg()}</div><div class="pitch">${pitchHTML(xi, wk, -1, false, true)}</div>
        <p class="note" style="text-align:center">Best XI for this setup: role fit ${Math.round(xi.avg)}${e.att != null ? `, style attributes ${Math.round(e.att)}` : ''}. Amber rings mark the weakest spots.</p>
        <p style="text-align:center"><button class="pri" data-usestyle="${st.id}">Use these roles in Best XI</button></p></div>
      <div class="card"><h3>Team instructions in possession</h3>${instrList(st.ip)}
        <h3>Out of possession</h3>${instrList(st.oopI)}
        <h3>Watch out for</h3><ul>${st.cautions.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        <p class="note">Settings left out stay on Standard. Labels follow the FM26 screens as closely as the sources agree; check them in game.</p></div>
      <div class="card"><h3>Outfield players who suit it best</h3><p class="note">Best role fit in this setup, blended with the attributes the style leans on (${Object.keys(st.attrs).map(a => FULL[a].toLowerCase()).join(', ')}).</p>${fans.slice(0, 10).map(fanRow).join('')}</div>
      <div class="card"><h3>Weak links</h3>${weak.map(w => `<div class="wl"><p><b>${w.s.lab || w.s.code} ${esc(roleNames(w.rs))}</b>: ${esc(w.s.p.name)} <span class="fit ${fc(w.s.s)}">${Math.round(w.s.s)}</span></p>
        <p class="note">His weakest key attributes for it: ${w.keys.map(a => `${FULL[a]} ${r1(w.s.p.a[a])}`).join(', ')}.</p>
        ${w.retrain.length ? `<p class="note">Retraining idea: ${w.retrain.map(o => `<button class="lnk" data-p="${esc(o.p.name)}">${esc(o.p.name)}</button> (${Math.round(o.v)}${o.p.ageN ? `, ${o.p.ageN}` : ''})`).join(', ')} would fit better once he learns ${w.s.lab || w.s.code}.</p>` : ''}</div>`).join('')}</div>
    </div><details class="card"><summary>Rules of thumb for FM26 tactics</summary><ul class="adv">${TACTIC_RULES.map(r => `<li>${esc(r.t)} ${confTag(r.conf)}</li>`).join('')}</ul>
      <p class="src">Sources: ${srcLinks([...new Set(TACTIC_RULES.flatMap(r => r.src))])}</p></details>
    <p class="src">Sources for this style: ${srcLinks(st.src)}</p>`;
}

/* ---------- opponent (Tactics tab, FM26) ---------- */
/* Where each role ends up in its phase: g keeper, d back line, m midfield, a last line; a trailing w means it stays wide */
const ZONE = {
  GK: 'g', BPGK: 'g', NNGK: 'g', CB: 'd', BPCB: 'd', NNCB: 'd', WCB: 'd', ACB: 'm', OCB: 'dw', FB: 'dw', IFB: 'd', WB: 'mw', AWB: 'aw', IWB: 'm', PLWB: 'm',
  DM: 'm', DLP: 'm', HB: 'd', BBM: 'm', BBP: 'm', CM: 'm', MP: 'm', WCM: 'mw', CHM: 'a', AM: 'm', AP: 'm', FR: 'm', SS: 'a',
  WM: 'mw', W: 'aw', IW: 'a', PW: 'mw', IF: 'a', WF: 'aw', CF: 'a', P: 'a', CHF: 'a', TF: 'a', DLF: 'm', F9: 'm',
  oGK: 'g', oSK: 'g', oLHK: 'g', oCB: 'd', oSCB: 'd', oCCB: 'd', oWCB: 'd', oSWCB: 'd', oCWCB: 'd', oFB: 'dw', oPFB: 'dw', oHFB: 'dw', oWB: 'dw', oPWB: 'dw', oHWB: 'dw',
  oDM: 'm', oDDM: 'd', oSDM: 'm', oWCDM: 'm', oPDM: 'm', oCM: 'm', oPCM: 'm', oSCM: 'm', oWCCM: 'm', oWM: 'mw', oTWM: 'dw', oWOWM: 'aw',
  oAM: 'm', oTAM: 'm', oCOAM: 'a', oSOAM: 'a', oW: 'mw', oTW: 'dw', oIOW: 'a', oWOW: 'aw', oCF: 'a', oTCF: 'm', oCOCF: 'a', oSOCF: 'a'
};
const zoneOf = r => ZONE[r?.id] || (r?.pos.includes('GK') ? 'g' : r?.pos.includes('ST') ? 'a' : r?.pos.some(c => /^D[LRC]$|^WB/.test(c)) ? 'd' : 'm');
const laneOf = x => x < 35 ? 'L' : x > 65 ? 'R' : 'C';
const LANE = {L: 'left', R: 'right', C: 'centre'};
/* Their in-possession role: what kind of threat, your defender's attributes that answer it, his attributes that drive it, and what helps */
const THREAT = [
  [['W', 'WF', 'AWB', 'CHF', 'WB'], 'Pace in behind', ['Acc', 'Pac', 'Pos'], ['Acc', 'Pac', 'OtB'], 'Do not leave this defender one v one high up the pitch: a holding full-back or a covering centre-back next to him.'],
  [['IF', 'IW', 'SS', 'FR'], 'Comes inside between the lines', ['Agi', 'Tck', 'Ant', 'Pos'], ['Agi', 'Dri', 'Fir', 'OtB'], 'Screen the inside channel: a screening defensive midfielder and a full-back who holds position.'],
  [['TF', 'CF'], 'Target in the air', ['Jum', 'Hea', 'Str'], ['Jum', 'Hea', 'Str'], 'Put your best header on him; a stopping centre-back can attack the first ball early.'],
  [['P'], 'Lives on the last defender', ['Ant', 'Pos', 'Cnt', 'Acc'], ['Ant', 'OtB', 'Fin', 'Acc'], 'A covering centre-back and a deeper line take away the space he runs into.'],
  [['DLF', 'F9'], 'Drops off the line', ['Mar', 'Pos', 'Cnt', 'Dec'], ['Fir', 'Tec', 'Pas', 'Dec'], 'A stopping centre-back or a screening midfielder follows him, or he turns in space.'],
  [['DLP', 'MP', 'AP', 'BBP', 'PLWB', 'PW', 'ACB'], 'Dictates play', ['Tck', 'Wor', 'Sta', 'Ant'], ['Pas', 'Vis', 'Fir', 'Cmp'], 'Press him: a pressing midfielder or a tracking attacking midfielder on him.'],
  [['WM', 'OCB', 'WCM'], 'Crosses from wide', ['Pos', 'Tck', 'Acc'], ['Cro', 'Acc', 'Dri'], 'Show him down the line and make sure your back line wins headers.'],
  [['BBM', 'CHM', 'AM', 'CM'], 'Late runs from midfield', ['Tea', 'Wor', 'Ant', 'Mar'], ['OtB', 'Ant', 'Wor', 'Fin'], 'A screening or tracking midfielder has to pick up the runner.']
];
/* Their out-of-possession role: how it defends, your attacker's attributes that exploit it, his attributes that resist it, and how */
const DEFEND = [
  [['oSCB', 'oSWCB'], 'Steps out to meet the ball', ['OtB', 'Acc', 'Pac'], ['Acc', 'Pac', 'Pos'], 'He leaves space behind when he steps out: run in behind with a channel forward or wide forward.'],
  [['oCCB', 'oCWCB'], 'Drops off to cover', ['Fir', 'Tec', 'Lon'], ['Pos', 'Ant', 'Mar'], 'Space opens in front of him: receive to feet between the lines and shoot from range.'],
  [['oPFB', 'oPWB'], 'Presses high', ['Acc', 'Pac', 'OtB'], ['Acc', 'Pac', 'Pos'], 'Space behind him: a winger or wide forward running in behind, or an advanced wing-back.'],
  [['oHFB', 'oHWB'], 'Holds his position', ['Dri', 'Cro', 'Fla'], ['Tck', 'Agi', 'Pos'], 'He will not be dragged out: beat him one v one or overload him with a wing-back.'],
  [['oSDM', 'oDDM'], 'Screens in front of the back line', ['Pas', 'Vis', 'Lon'], ['Pos', 'Ant', 'Tck'], 'The middle is closed: switch play wide or shoot from range.'],
  [['oPDM', 'oPCM'], 'Presses forward', ['Fir', 'Pas', 'Cmp'], ['Tck', 'Wor', 'Acc'], 'Space opens behind him for a player between the lines (attacking midfielder, second striker, false nine).'],
  [['oCB', 'oWCB'], 'Holds the line', ['OtB', 'Acc', 'Hea'], ['Pos', 'Pac', 'Jum'], 'An even duel: win it with runs off the ball or in the air.'],
  [['oFB', 'oWB'], 'Defends his flank', ['Dri', 'Acc', 'Cro'], ['Tck', 'Acc', 'Pos'], '']
];
const kindOf = (L, r) => L.find(([ids]) => ids.includes(r?.id)) || [[], r ? r.name : 'Unknown role', ['Ant', 'Pos', 'Dec'], ['Ant', 'OtB', 'Dec'], ''];
const avgA = (p, ks) => { const v = ks.map(k => p?.a[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
/* Your player's attributes against his opponent's when you know the opponent, else against a mid-table level */
const duelVerdict = (mine, ks, theirs, ts) => {
  const m = avgA(mine, ks); if (m == null) return null;
  const t = theirs ? avgA(theirs, ts) : null, d = t == null ? (m - 12.75) * 1.2 : m - t;
  return d >= 1.5 ? ['Edge to you', 'G'] : d > -1.5 ? ['Even', 'P'] : ['Risk', 'U'];
};
/* An attribute as scouted: an exact value or the range your scouts give */
const av = (p, k) => p.rg?.[k] ? p.rg[k].join('–') : p.a[k] ?? '–';
const attrLine = (p, ks) => ks.map(k => `${FULL[k]} ${av(p, k)}`).join(' · ');
/* Role fit as [low, middle, high]: with attribute ranges, the fit at the bottom and the top of every range */
function fitR(p, r) {
  const m = fit(p, r);
  if (m == null || !p.rg) return [m, m, m];
  const k = p.id + '|' + r.id + '|rg';
  if (FC.has(k)) return FC.get(k);
  const lo = {...p.a}, hi = {...p.a};
  for (const [a, [l, h]] of Object.entries(p.rg)) { lo[a] = l; hi[a] = h; }
  const o = [fitA(lo, r), m, fitA(hi, r)];
  FC.set(k, o);
  return o;
}
const fitTxt = (p, r) => { const [l, m, h] = fitR(p, r); if (m == null) return '–'; const a = Math.round(l), b = Math.round(h); return b - a >= 2 ? `${a}–${b}` : String(Math.round(m)); };
const rateTag = (p, r) => r && p ? `<span class="rtg ${fc(fitR(p, r)[1])}">${fitTxt(p, r)}</span>` : '';

/* ---------- opponent squad ---------- */
const oppSnaps = () => S.snaps.filter(s => s.kind === 'opp');
let OPPS = null, OSNAP = null;
function pickOpp() {
  const L = oppSnaps(), s = ui.oppSnap === 'none' ? null : L.find(x => x.id === ui.oppSnap) || L[L.length - 1];
  const d = s && listOf(s);
  OPPS = d && !d.error ? d : null;
  OSNAP = OPPS ? s : null;
  return OSNAP;
}
/* FM's Picked column: the position a starter plays in their tactic (S1, S2… are substitutes) */
const pickedCode = p => { const v = String(xcol(p, /^picked$/i) || '').trim(); if (!v || /^s\d*$/i.test(v)) return null; const s = parsePos(v); return s.size === 1 ? [...s][0] : null; };
const oppOut = p => { const f = infOf(p); return f.has('inj') || f.has('ban') || f.has('sus'); };
const NEARPOS = {DL: 'WBL', WBL: 'DL', DR: 'WBR', WBR: 'DR', ML: 'AML', AML: 'ML', MR: 'AMR', AMR: 'MR', DM: 'MC', MC: 'DM', AMC: 'MC'};
/* The formation whose positions best match their picked starters */
function detectForm(codes) {
  let best = null;
  for (const [f, sl] of Object.entries(FORM)) {
    const left = [...codes], rest = [];
    let sc = 0;
    for (const s of sl) { const i = left.indexOf(s[0]); if (i >= 0) { left.splice(i, 1); sc += 1; } else rest.push(s[0]); }
    for (const c of rest) { const i = left.findIndex(x => NEARPOS[x] === c); if (i >= 0) { left.splice(i, 1); sc += .5; } }
    if (!best || sc > best.sc) best = {f, sc};
  }
  return best;
}

function oppState() {
  const o = ui.opp = Object.assign({form: '4-3-3', ph: 'they', side: 'xi', ip: [], oop: [], xi: [], det: null, auto: null}, ui.opp || {});
  if (OSNAP && o.det !== OSNAP.id) {
    o.det = OSNAP.id; o.xi = []; o.auto = null;
    const codes = OPPS.players.map(pickedCode).filter(Boolean);
    if (codes.length >= 10) { const b = detectForm(codes); if (b && b.sc >= 8) { if (b.f !== o.form) { o.form = b.f; o.ip = []; o.oop = []; } o.auto = b.f; } }
    saveUI();
  }
  if (!FORM[o.form]) o.form = '4-3-3';
  const f = FORM[o.form];
  for (const [k, n] of [['ip', 0], ['oop', 1]]) {
    if (!Array.isArray(o[k]) || o[k].length !== f.length) o[k] = f.map((s, i) => FORM_FM26[o.form]?.[i]?.[n]);
    o[k] = o[k].map((id, i) => { const ok = RB[id] && RB[id].phase === k && RB[id].pos.includes(f[i][0]); return ok ? id : (FORM_FM26[o.form]?.[i]?.[n] && RB[FORM_FM26[o.form][i][n]] ? FORM_FM26[o.form][i][n] : ROLES.find(r => r.phase === k && r.pos.includes(f[i][0]))?.id); });
  }
  if (!Array.isArray(o.xi) || o.xi.length !== f.length) o.xi = f.map(() => '');
  return o;
}
/* Their XI: players you chose, then their picked starters, then the best fit; injured and suspended players only if needed */
function oppXI(o) {
  if (!OPPS) return null;
  const f = FORM[o.form], roles = f.map((s, i) => [RB[o.ip[i]], RB[o.oop[i]]]);
  const fixed = o.xi.map(n => n && OPPS.byName.has(n) ? n : ''), fixedSet = new Set(fixed.filter(Boolean));
  const score = (p, i) => {
    if (fixed[i]) return p.name === fixed[i] ? 1e6 : -1e6;
    if (fixedSet.has(p.name)) return -1e6;
    const c = pickedCode(p);
    return slotScore(p, f[i][0], roles[i]) + (c === f[i][0] ? 400 : c ? 150 : 0) - (oppOut(p) ? 1000 : 0);
  };
  return computeXI(f, roles, score, OPPS.players);
}
/* Both teams in your pitch coordinates: you attack upwards, they attack downwards */
function oppTeams(e) {
  const o = oppState(), xi = o.side === 'style' && e ? e.xi : computeXI(), X = oppXI(o);
  // depth from own goal: the side with the ball pushes up, the other side drops into a compact block
  const t = y => Math.max(0, Math.min(1, (90 - y) / 78)), weAtt = o.ph === 'we';
  const depth = (y, att) => att ? 8 + 68 * t(y) ** .6 : 5 + 45 * t(y) ** .8;
  // each team takes the shape its roles make in that phase (see shapeOf), then the depth of attack or block
  const f = FORM[o.form], uP = PHASED ? shapeOf(xi.slots, weAtt ? 'ip' : 'oop', false) : null;
  const tP = PHASED ? shapeOf(f.map((s, i) => ({code: s[0], x: s[1], y: s[2], role: [RB[o.ip[i]], RB[o.oop[i]]]})), weAtt ? 'oop' : 'ip', false) : null;
  const us = xi.slots.map((s, j) => ({code: s.code, lab: s.lab, x: uP ? uP[j].x : s.x, y: 100 - depth(uP ? uP[j].y : s.y, weAtt), p: s.p, ip: s.role[0], oop: s.role[1] || s.role[0]}));
  const them = f.map((s, i) => ({code: s[0], lab: slotLab(f, i), x: 100 - (tP ? tP[i].x : s[1]), y: depth(tP ? tP[i].y : s[2], !weAtt), ip: RB[o.ip[i]], oop: RB[o.oop[i]], i, p: X?.slots[i].p || null}));
  // nudge markers that land on top of each other apart sideways (drawing only)
  for (const u of us) for (const v of them) if (Math.abs(u.x - v.x) < 7 && Math.abs(u.y - v.y) < 4) { u.dx = -4; v.dx = 4; }
  return {o, us, them, X, xiName: o.side === 'style' && e ? `${e.st.name} (${e.st.form})` : `your Best XI (${ui.formation})`};
}
function oppAnalysis(T) {
  const they = T.o.ph === 'they', A = they ? T.them : T.us, D = they ? T.us : T.them;
  const ra = s => s.ip, rd = s => s.oop;
  const za = s => zoneOf(ra(s)), zd = s => zoneOf(rd(s));
  const cnt = (L, f) => L.filter(f).length;
  const aLine = cnt(A, s => za(s)[0] === 'a'), dLine = cnt(D, s => zd(s)[0] === 'd');
  const aMid = cnt(A, s => za(s) === 'm'), dMid = cnt(D, s => zd(s) === 'm');
  const flank = l => [cnt(A, s => laneOf(s.x) === l && ['aw', 'mw'].includes(za(s))), cnt(D, s => laneOf(s.x) === l && ['dw', 'mw'].includes(zd(s)))];
  const [aL, dL] = flank('L'), [aR, dR] = flank('R');
  // you/them columns always show your numbers first
  const row = (label, you, them, good) => ({label, you, them, d: you - them, good});
  const rows = they
    ? [row('Their front line against your back line', dLine, aLine), row('Central midfield', dMid, aMid), row('Your left flank', dL, aL), row('Your right flank', dR, aR)]
    : [row('Your front line against their back line', aLine, dLine), row('Central midfield', aMid, dMid), row('Your left flank', aL, dL), row('Your right flank', aR, dR)];
  let rest = null;
  if (!they) { const keep = cnt(T.us, s => zoneOf(s.ip)[0] === 'd'), high = cnt(T.them, s => zoneOf(s.oop)[0] === 'a'); rest = {keep, high}; rows.push(row('Left back when you attack, against their players left high', keep, high)); }
  // duels: their runners against your defenders (or yours against theirs), matched by side of the pitch
  const att = A.filter(s => za(s)[0] === 'a' || ['DLF', 'F9', 'AM', 'AP', 'FR', 'DLP', 'MP'].includes(ra(s)?.id));
  const pool = D.filter(s => zd(s) !== 'g'), used = new Set(), duels = [];
  const pairs = [];
  for (const a of att) for (const d of pool) { const deep = za(a)[0] === 'a' ? zd(d)[0] === 'd' : zd(d)[0] === 'm'; pairs.push([Math.abs(a.x - d.x) + (deep ? 0 : 30) + Math.abs(a.y - d.y) * .3, a, d]); }
  pairs.sort((x, y) => x[0] - y[0]);
  const done = new Set();
  for (const [, a, d] of pairs) { if (done.has(a) || used.has(d)) continue; done.add(a); used.add(d); duels.push({a, d}); }
  for (const a of att) if (!done.has(a)) duels.push({a, d: null});
  duels.sort((x, y) => x.a.x - y.a.x);
  return {they, rows, duels, A, D, rest};
}
function oppAdvice(T, R) {
  const out = [], nm = id => RB[id]?.name.toLowerCase() || id, they = R.they;
  const slotOn = (L, f) => L.filter(f).map(s => s.p ? `${s.lab || s.code} (${short(s.p.name)})` : s.code);
  const [front, mid, left, right] = R.rows;
  if (they) {
    if (front.d < 0) out.push(['U', `They put ${front.them} on your last line against ${front.you} defenders. Get a spare man back: make a defensive midfielder a ${nm('oDDM')}, or keep a full-back as a ${nm('oHFB')}.`]);
    else if (front.d === 0) out.push(['N', `Their front line matches your back line ${front.them} v ${front.you}, so every defender is in a one-v-one with no spare man. A ${nm('oDDM')} or a ${nm('oHFB')} gives you one.`]);
    else out.push(['G', `Your back line has ${front.d} spare against their front line: room to push a full-back higher in possession.`]);
    if (mid.d < 0) out.push(['U', `Their midfield outnumbers yours ${mid.them} to ${mid.you}. Out of possession, drop your attacking midfielder in as a ${nm('oTAM')} or your striker as a ${nm('oTCF')}.`]);
    for (const [r, side] of [[left, 'left'], [right, 'right']]) if (r.d < 0) {
      const wing = slotOn(T.us, s => laneOf(s.x) === side[0].toUpperCase() && /^(AM|M)[LR]$/.test(s.code));
      out.push(['U', `On your ${side} they have ${r.them} wide players against your ${r.you}. ${wing.length ? `Make ${wing.join(', ')} a ${/^AM/.test(wing[0]) ? nm('oTW') : nm('oTWM')}` : `Use a ${nm('oWCDM')}`} so the full-back is not left alone.`]);
    }
    const tf = T.them.find(s => ['TF', 'CF'].includes(s.ip?.id));
    if (tf) { const cbs = T.us.filter(s => s.code === 'DC' && s.p).sort((a, b) => (b.p.a.Jum ?? 0) - (a.p.a.Jum ?? 0)); if (cbs[0]) out.push(['N', `Their ${tf.ip.name.toLowerCase()}${tf.p ? ` ${tf.p.name} (Jumping reach ${av(tf.p, 'Jum')}, Heading ${av(tf.p, 'Hea')})` : ''} attacks crosses: ${cbs[0].p.name} (Jumping reach ${cbs[0].p.a.Jum}, Heading ${cbs[0].p.a.Hea}) should mark him.`]); }
    if (T.them.some(s => ['DLF', 'F9'].includes(s.ip?.id)) && !T.us.some(s => ['oSDM', 'oDDM', 'oSCB'].includes(s.oop?.id))) out.push(['U', `Their forward drops into midfield and nobody follows him: use a ${nm('oSDM')} or a ${nm('oSCB')}.`]);
    const speed = p => avgA(p, ['Acc', 'Pac']);
    const pacey = R.duels.filter(x => x.d?.p && ['W', 'WF', 'AWB', 'CHF', 'IF', 'P'].includes(x.a.ip?.id) && (x.a.p ? speed(x.a.p) - speed(x.d.p) >= 2 : (x.d.p.a.Acc ?? 20) + (x.d.p.a.Pac ?? 20) < 24));
    for (const x of pacey) out.push(['U', `${x.d.p.name} (Acceleration ${x.d.p.a.Acc}, Pace ${x.d.p.a.Pac}) faces their ${x.a.ip.name.toLowerCase()}${x.a.p ? ` ${x.a.p.name} (Acceleration ${av(x.a.p, 'Acc')}, Pace ${av(x.a.p, 'Pac')})` : ''}: drop your defensive line a step or give him a ${nm('oCCB')} as cover.`]);
  } else {
    if (R.rest && R.rest.keep <= R.rest.high) out.push(['U', `They leave ${R.rest.high} players high to counter and you keep only ${R.rest.keep} back when you attack. Keep one full-back as a ${nm('FB')} or ${nm('IFB')}, or use a ${nm('HB')}.`]);
    else if (R.rest) out.push(['G', `Your rest defence (${R.rest.keep} at the back) covers the ${R.rest.high} they leave high.`]);
    if (mid.d < 0) out.push(['U', `Their midfield outnumbers yours ${mid.them} to ${mid.you}. An ${nm('IWB')} or a ${nm('F9')} adds a man in midfield.`]);
    for (const s of T.them.filter(s => ['oPFB', 'oPWB'].includes(s.oop?.id))) out.push(['G', `Their ${s.lab || s.code}${s.p ? ` ${s.p.name}` : ''} presses high and leaves space behind him on your ${LANE[laneOf(s.x)]}: a ${nm('WF')} or ${nm('CHF')} there runs into it.`]);
    if (T.them.filter(s => ['oCCB', 'oCWCB'].includes(s.oop?.id)).length) out.push(['G', `Their centre-backs drop off: a ${nm('DLF')} or ${nm('AM')} gets the ball in front of them, and long shots are on.`]);
    if (T.them.some(s => ['oSDM', 'oDDM'].includes(s.oop?.id))) out.push(['N', 'They screen the middle with a holding midfielder: attack down the wings, with wingers and wing-backs who cross well.']);
    if (T.them.some(s => ['oPDM', 'oPCM'].includes(s.oop?.id))) out.push(['G', `Their midfield presses forward: a player between the lines (${nm('AM')}, ${nm('SS')} or ${nm('F9')}) finds space behind it.`]);
    for (const [r, side] of [[left, 'left'], [right, 'right']]) if (r.d > 0) out.push(['G', `You have ${r.you} wide players against their ${r.them} on your ${side}: switch play to that side.`]);
    // their slowest defender in your duels
    const slow = R.duels.filter(x => x.d?.p && x.a.p && avgA(x.a.p, ['Acc', 'Pac']) - avgA(x.d.p, ['Acc', 'Pac']) >= 2);
    for (const x of slow) out.push(['G', `${x.a.p.name} (Acceleration ${x.a.p.a.Acc}, Pace ${x.a.p.a.Pac}) is quicker than their ${x.d.lab || x.d.code} ${x.d.p.name} (Acceleration ${av(x.d.p, 'Acc')}, Pace ${av(x.d.p, 'Pac')}): play balls in behind him.`]);
  }
  for (const s of T.them.filter(s => s.p && oppOut(s.p))) out.push(['N', `${s.p.name} is injured or suspended but still in their line-up: pick who replaces him under Their line-up.`]);
  return out;
}
function oppPitch(T) {
  const they = T.o.ph === 'they', mk = (s, team) => { const r = team === 'us' ? (they ? s.oop : s.ip) : (they ? s.ip : s.oop);
    return `<div class="om ${team}" style="left:${s.x + (s.dx || 0)}%;top:${s.y}%"><i>${esc(r?.ab || s.code)}</i><span>${esc(s.p ? short(s.p.name) : s.code)}</span></div>`; };
  return `<div class="pitch opitch" role="img" aria-label="Your team in ${they ? 'out-of-possession' : 'in-possession'} roles against theirs">${PITCH}${T.us.map(s => mk(s, 'us')).join('')}${T.them.map(s => mk(s, 'them')).join('')}</div>
    <div class="plegend"><span><i class="lr us"></i>You, attacking upwards</span><span><i class="lr them"></i>Opponent</span></div>`;
}
/* Their line-up: a player (with an opponent squad), and a role for each phase with his fit in it */
function oppLineup(T) {
  const o = T.o, f = FORM[o.form];
  const rsel = (i, ph) => { const rs = ROLES.filter(r => r.phase === ph && r.pos.includes(f[i][0])); return `<select data-oppslot="${i}" data-ph="${ph}" aria-label="Their ${f[i][0]} ${PHASE_LABEL[ph].toLowerCase()} role">${rs.map(r => `<option value="${r.id}"${r.id === o[ph][i] ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select>`; };
  const pl = OPPS ? [...OPPS.players].sort(byName) : [];
  const psel = (i, p) => `<select data-oppp="${i}" aria-label="Their ${f[i][0]} player"><option value="">${p && !o.xi[i] ? `${esc(p.name)} (auto)` : 'Auto'}</option>${pl.map(q => `<option value="${esc(q.name)}"${o.xi[i] === q.name ? ' selected' : ''}>${esc(q.name)} · ${esc(q.posStr || '')}</option>`).join('')}</select>`;
  const rows = T.them.map(s => {
    const p = s.p, oop = p && fam(p, s.code) < 1;
    return `<tr><td><b>${s.lab || s.code}</b></td>${OPPS ? `<td>${psel(s.i, p)}${p && oppOut(p) ? ' <span class="verdict v-U">Out</span>' : ''}${oop ? ' <small class="mut">out of position</small>' : ''}</td>` : ''}
      <td><div class="rsel">${rsel(s.i, 'ip')}${rateTag(p, s.ip)}</div></td><td><div class="rsel">${rsel(s.i, 'oop')}${rateTag(p, s.oop)}</div></td></tr>`;
  }).join('');
  const note = OPPS
    ? `From <b>${esc(OSNAP.label)}</b>.${o.auto ? ` Their formation was read from the Picked column: ${esc(o.auto)}.` : ''} Auto takes the players in their Picked column, then the best fit, and leaves out injured and suspended players. The number is the player's fit in that role (0–100); a range such as 58–66 means your scouts only know his attributes as ranges.`
    : 'Pick their roles. To set their players and see their ratings, import their squad export on the <a href="#import">Import</a> tab as "Next opponent".';
  return `<div class="card s2"><h3>Their line-up</h3><p class="note">${note}</p>
    <div class="scroll"><table class="olu"><thead><tr><th>Slot</th>${OPPS ? '<th>Player</th>' : ''}<th>In possession</th><th>Out of possession</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
/* Their whole squad with each player's best role in each phase */
function oppSquad(T) {
  if (!OPPS) return '';
  const inXI = new Set(T.them.map(s => s.p).filter(Boolean));
  const L = OPPS.players.map(p => ({p, ip: rolesFor(p, 'ip')[0], oop: rolesFor(p, 'oop')[0]})).sort((a, b) => (b.ip?.v ?? 0) - (a.ip?.v ?? 0));
  const cell = o => o ? `<b>${esc(o.r.ab)}</b> ${rateTag(o.p, o.r)}` : '–';
  return `<div class="card"><h3>Their squad</h3><p class="note">Each player's best role in the positions he plays, best first. XI marks their line-up above.</p>
    <div class="scroll"><table class="osq"><thead><tr><th>Player</th><th>In poss.</th><th>Out of poss.</th></tr></thead><tbody>${L.map(({p, ip, oop}) => `<tr><td>${plink(p)}${inXI.has(p) ? ' <span class="verdict v-N">XI</span>' : ''}${oppOut(p) ? ' <span class="verdict v-U">Out</span>' : ''}<br><small class="mut">${esc([p.ageN, p.posStr].filter(x => x != null && x !== '').join(' · '))}</small></td><td>${cell(ip && {...ip, p})}</td><td>${cell(oop && {...oop, p})}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function oppHTML(e) {
  const T = oppTeams(e), o = T.o, they = o.ph === 'they', R = oppAnalysis(T), adv = oppAdvice(T, R);
  const vtag = d => d > 0 ? `<span class="verdict v-G">+${d} you</span>` : d < 0 ? `<span class="verdict v-U">+${-d} them</span>` : '<span class="verdict v-P">Even</span>';
  const duel = x => {
    const [, lab, ks, ts, tip] = kindOf(they ? THREAT : DEFEND, they ? x.a.ip : x.d?.oop);
    const mine = (they ? x.d : x.a)?.p, theirs = (they ? x.a : x.d)?.p, v = x.d ? duelVerdict(mine, ks, theirs, ts) : null;
    const role = they ? x.a.ip : x.d?.oop;
    const head = they ? `Their ${x.a.lab || x.a.code} ${theirs ? plink(theirs) : esc(x.a.ip?.name.toLowerCase() || '')}` : `Your ${x.a.lab || x.a.code} ${mine ? esc(mine.name) : ''}`;
    const vs = x.d ? (they ? `your ${x.d.lab || x.d.code} ${mine ? plink(mine) : ''}` : `their ${x.d.lab || x.d.code} ${theirs ? plink(theirs) : esc(x.d.oop?.name.toLowerCase() || '')}`) : '<b>nobody picks him up</b>';
    return `<article class="tc mini"><div class="tc-h"><span>${head} <span class="mut">v</span> ${vs}</span>${v ? `<span class="verdict v-${v[1]}">${v[0]}</span>` : x.d ? '' : '<span class="verdict v-U">Free man</span>'}</div>
      <div class="tc-fit">${esc(lab)}${theirs && role ? ` · ${esc(role.name.toLowerCase())}` : ''}</div>
      ${mine && x.d ? `<p class="tc-d"><b>${esc(short(mine.name))}</b> ${attrLine(mine, ks)}</p>` : ''}${theirs ? `<p class="tc-d"><b>${esc(short(theirs.name))}</b> ${attrLine(theirs, ts)}</p>` : ''}${tip && x.d ? `<p class="tc-r">${esc(tip)}</p>` : ''}</article>`;
  };
  const opts = `<option value="xi"${o.side === 'xi' ? ' selected' : ''}>Best XI (${ui.formation})</option>${e ? `<option value="style"${o.side === 'style' ? ' selected' : ''}>${esc(e.st.name)} (${e.st.form})</option>` : ''}`;
  const sq = oppSnaps().length ? `<label for="opp-sq">Their squad <select id="opp-sq"><option value="none"${OSNAP ? '' : ' selected'}>None, roles only</option>${oppSnaps().map(s => `<option value="${esc(s.id)}"${s.id === OSNAP?.id ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>` : '';
  return `<h2 style="margin-top:36px">Against an opponent</h2>
    <p class="note">Set their formation, players and roles to see where you are outnumbered, which duels decide the game and what to change. Switch the phase to see the game with and without the ball.</p>
    <div class="ctl">${sq}<label for="opp-f">Their formation <select id="opp-f">${Object.keys(FORM).map(f => `<option${f === o.form ? ' selected' : ''}>${f}</option>`).join('')}</select></label>
      <label for="opp-side">Your side <select id="opp-side">${opts}</select></label>
      <div class="seg" role="group" aria-label="Phase"><button data-oppph="they" aria-pressed="${they}">Opponent in possession</button><button data-oppph="we" aria-pressed="${!they}">Opponent out of possession</button></div></div>
    <div class="isl dense">
      <div class="card"><h3>${they ? 'They have the ball' : 'You have the ball'}</h3>${oppPitch(T)}</div>
      <div class="card"><h3>Numbers by zone</h3><p class="note">Who has more players in each zone in this phase, from where each role goes ${they ? 'with and without the ball' : 'when you attack and they defend'}: an inside wing-back counts in midfield, a dropping midfielder in the back line, an outlet stays high.</p>
        <table class="otab"><thead><tr><th>Zone</th><th>You</th><th>Them</th><th></th></tr></thead><tbody>${R.rows.map(r => `<tr><td>${esc(r.label)}</td><td>${r.you}</td><td>${r.them}</td><td>${vtag(r.d)}</td></tr>`).join('')}</tbody></table>
        <h3>Key duels</h3><p class="note">${they ? 'Their attackers and creators against the player of yours nearest to them, with the attributes that decide it.' : 'Your attackers against the defender nearest to them, and how his role can be beaten.'}${T.X ? ' Verdicts compare both players.' : ''}</p>
        <div class="tlist">${R.duels.map(duel).join('')}</div></div>
      <div class="card"><h3>What to change</h3><p class="note">Against ${esc(T.xiName)}. Role names follow FM26.</p>
        ${adv.length ? `<ul class="oadv">${adv.map(([k, t]) => `<li class="o-${k}"><span class="verdict v-${k}">${k === 'U' ? 'Fix' : k === 'G' ? 'Use' : 'Note'}</span> ${esc(t)}</li>`).join('')}</ul>` : '<p class="note">Nothing stands out: the numbers are even across the pitch.</p>'}
        <p class="note">Numbers come from where FM26 roles move in each phase, not from match data, so treat them as a starting point and watch the first 15 minutes.</p></div>
      ${oppLineup(T)}
      ${oppSquad(T)}
    </div>`;
}

/* ---------- opponent report: their strengths, where to attack them, and a counter plan ---------- */
const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
/* An attribute as [low, middle, high]: scouted ranges keep both ends */
const A3 = (p, k) => p.rg?.[k] ? [p.rg[k][0], p.a[k], p.rg[k][1]] : p.a[k] == null ? null : [p.a[k], p.a[k], p.a[k]];
/* Average of some attributes over some players, with the range it could lie in */
function grpA(ps, ks) {
  let lo = 0, m = 0, hi = 0, n = 0;
  for (const p of ps) for (const k of ks) { const v = A3(p, k); if (v) { lo += v[0]; m += v[1]; hi += v[2]; n++; } }
  return n ? {lo: lo / n, m: m / n, hi: hi / n} : null;
}
const gtxt = g => !g ? '–' : g.hi - g.lo >= 1 ? `${n1(g.lo)}–${n1(g.hi)}` : n1(g.m);
const UNIT = {GK: c => c === 'GK', CB: c => c === 'DC', FB: c => /^(D|WB)[LR]$/.test(c), MID: c => c === 'DM' || c === 'MC', WIDE: c => /^A?M[LR]$/.test(c), AM: c => c === 'AMC', ST: c => c === 'ST'};
const unitOf = (xi, ...ks) => xi.slots.filter(s => s.p && ks.some(k => UNIT[k](s.code))).map(s => s.p);
const sideSlots = (xi, side, ...ks) => xi.slots.filter(s => s.p && ks.some(k => UNIT[k](s.code)) && s.code.endsWith(side)).map(s => s.p);
const avgOf = (p, ks) => { const v = ks.map(k => p.a[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const pickBy = (ps, f, hi = true) => ps.filter(p => f(p) != null).sort((a, b) => hi ? f(b) - f(a) : f(a) - f(b))[0];
const atl = (p, ks) => ks.map(k => `${FULL[k]} ${av(p, k)}`).join(', ');
/* A player's score in a slot as [low, middle, high]: role fit with his attribute ranges, times familiarity */
function slotQ(p, code, rs) {
  if (!p) return null;
  const f = ui.fam ? fam(p, code) : 1, R = rs.filter(Boolean).map(r => fitR(p, r)).filter(x => x[1] != null);
  if (!R.length) return null;
  const m = i => R.reduce((a, x) => a + x[i], 0) / R.length * f;
  return [m(0), m(1), m(2)];
}
const qtxt = q => !q ? '–' : Math.round(q[2]) - Math.round(q[0]) >= 2 ? `${Math.round(q[0])}–${Math.round(q[2])}` : String(Math.round(q[1]));
/* Both teams for one phase, in your pitch coordinates (as on the Tactics tab) */
function teamsOf(xi, X, o, ph) {
  const t = y => Math.max(0, Math.min(1, (90 - y) / 78)), weAtt = ph === 'we';
  const depth = (y, att) => att ? 8 + 68 * t(y) ** .6 : 5 + 45 * t(y) ** .8;
  // each team takes the shape its roles make in that phase (see shapeOf), then the depth of attack or block
  const f = FORM[o.form], uP = PHASED ? shapeOf(xi.slots, weAtt ? 'ip' : 'oop', false) : null;
  const tP = PHASED ? shapeOf(f.map((s, i) => ({code: s[0], x: s[1], y: s[2], role: [RB[o.ip[i]], RB[o.oop[i]]]})), weAtt ? 'oop' : 'ip', false) : null;
  const us = xi.slots.map((s, j) => ({code: s.code, lab: s.lab, x: uP ? uP[j].x : s.x, y: 100 - depth(uP ? uP[j].y : s.y, weAtt), p: s.p, ip: s.role[0], oop: s.role[1] || s.role[0]}));
  const them = f.map((s, i) => ({code: s[0], lab: slotLab(f, i), x: 100 - (tP ? tP[i].x : s[1]), y: depth(tP ? tP[i].y : s[2], !weAtt), ip: RB[o.ip[i]], oop: RB[o.oop[i]], i, p: X?.slots[i].p || null}));
  return {o: {...o, ph}, us, them};
}
const defRoles = f => FORM[f].map((s, i) => phases().map((ph, k) => { const r = RB[(FORM_FM26[f]?.[i] || [])[k]]; return r && r.phase === ph && r.pos.includes(s[0]) ? r : ROLES.find(x => x.phase === ph && x.pos.includes(s[0])); }));

function scoutOpp() {
  const o = oppState(), X = oppXI(o), xi = computeXI();
  if (!X) return null;
  const F = FORM[o.form], they = X.slots.filter(s => s.p);
  // quality: their XI against yours, slot by slot and by unit
  const tq = X.slots.map((s, i) => ({s, q: slotQ(s.p, s.code, [RB[o.ip[i]], RB[o.oop[i]]])}));
  const oq = xi.slots.map(s => ({s, q: s.p ? [s.s, s.s, s.s] : null}));
  const avgQ = (L, f = () => true) => { const v = L.filter(x => x.q && f(x.s.code)); return v.length ? [0, 1, 2].map(i => v.reduce((a, x) => a + x.q[i], 0) / v.length) : null; };
  const units = [['Goalkeeper', c => UNIT.GK(c)], ['Defence', c => UNIT.CB(c) || UNIT.FB(c)], ['Midfield', c => UNIT.MID(c)], ['Attack', c => UNIT.WIDE(c) || UNIT.AM(c) || UNIT.ST(c)]]
    .map(([l, f]) => ({l, them: avgQ(tq, f), you: avgQ(oq, f)})).filter(u => u.them && u.you);
  const all = {them: avgQ(tq), you: avgQ(oq)}, diff = all.you[1] - all.them[1];
  const att = [], def = [], vote = (V, w) => { for (const [k, v] of Object.entries(V)) w[k] = (w[k] || 0) + v; };
  const add = (L, o2) => L.push(o2);
  // ---- where to attack them ----
  const tBack = unitOf(X, 'CB', 'FB'), tCB = unitOf(X, 'CB'), tMid = unitOf(X, 'MID'), tGK = unitOf(X, 'GK');
  const yFront = unitOf(xi, 'ST', 'WIDE').length ? unitOf(xi, 'ST', 'WIDE') : unitOf(xi, 'AM', 'ST');
  const ySt = unitOf(xi, 'ST').length ? unitOf(xi, 'ST') : unitOf(xi, 'AM');
  {
    const g1 = grpA(tBack, ['Acc', 'Pac']), g2 = grpA(yFront, ['Acc', 'Pac']), slow = pickBy(tCB.length ? tCB : tBack, p => avgOf(p, ['Acc', 'Pac']), false);
    if (g1 && g2 && g2.m - g1.m >= 1) add(att, {k: 'behind', sc: g2.m - g1.m, t: 'Run in behind them',
      d: `Their back line averages ${gtxt(g1)} for acceleration and pace, your front players ${gtxt(g2)}.${slow ? ` ${slow.name} is the slowest (${atl(slow, ['Acc', 'Pac'])}).` : ''}`,
      tip: 'Pass into space, a higher tempo and Counter-Attack in transition. A channel forward or poacher on the last defender, and wide forwards running beyond the full-backs.',
      v: {dcounter: 1, fluid: .8, gegen: .4, route: .3}, p: slow});
  }
  {
    const g1 = grpA(tCB, ['Jum', 'Hea', 'Str']), g2 = grpA(ySt, ['Jum', 'Hea', 'Str']), gk = grpA(tGK, ['Cmd', 'Aer']);
    const weakGK = gk && gk.m <= 11;
    const sc = (g1 && g2 ? g2.m - g1.m : 0) + (weakGK ? 1 : 0), best = pickBy(unitOf(xi, 'ST', 'AM', 'WIDE', 'CB'), p => avgOf(p, ['Jum', 'Hea']));
    if (g1 && g2 && sc >= 1) add(att, {k: 'air', sc, t: 'Beat them in the air',
      d: `Their centre-backs average ${gtxt(g1)} for jumping reach, heading and strength, your forwards ${gtxt(g2)}.${weakGK ? ` Their keeper is weak at claiming crosses (command of area and aerial reach ${gtxt(gk)}).` : ''}`,
      tip: `Cross the ball: wide players on Cross More Often, a target forward to win the first ball, and attack corners with ${best ? best.name : 'your best header'}.`,
      v: {route: 1, wing: .8}});
  }
  {
    const fl = ['L', 'R'].map(side => {
      const mine = side === 'L' ? 'R' : 'L'; // their left faces your right
      const D = sideSlots(X, side, 'FB', 'WIDE'), A = sideSlots(xi, mine, 'FB', 'WIDE');
      const g1 = grpA(D, ['Tck', 'Pos', 'Mar', 'Acc', 'Pac']), g2 = grpA(A, ['Dri', 'Acc', 'Pac', 'Cro', 'OtB']);
      return g1 && g2 ? {side, mine, g1, g2, d: g2.m - g1.m, D, A} : null;
    }).filter(Boolean).sort((a, b) => b.d - a.d)[0];
    if (fl && fl.d >= 1) {
      const fb = fl.D[0], w = pickBy(fl.A, p => avgOf(p, ['Dri', 'Acc', 'Cro']));
      add(att, {k: 'flank', side: fl.mine, sc: fl.d, t: `Attack down your ${fl.mine === 'L' ? 'left' : 'right'}`,
        d: `Their ${fl.side === 'L' ? 'left' : 'right'} side defends at ${gtxt(fl.g1)} (tackling, positioning, marking, pace); your ${fl.mine === 'L' ? 'left' : 'right'} side attacks at ${gtxt(fl.g2)}.${fb ? ` ${fb.name}: ${atl(fb, ['Tck', 'Pos', 'Pac'])}.` : ''}`,
        tip: `Focus Play Down the ${fl.mine === 'L' ? 'Left' : 'Right'}${w ? ` through ${w.name}` : ''}: a winger who takes his man on, an overlapping full-back, crosses from the byline.`,
        v: {wing: 1, balanced: .4}, p: fb});
    }
  }
  {
    const g1 = grpA(tMid, ['Fir', 'Pas', 'Cmp', 'Tec', 'Dec']), g2 = grpA(unitOf(xi, 'MID', 'AM', 'ST', 'WIDE'), ['Wor', 'Sta', 'Agg', 'Tea', 'Ant']);
    const bu = grpA(tCB, ['Pas', 'Fir', 'Cmp']);
    const sc = (g1 && g2 ? g2.m - g1.m : 0) + (bu && bu.m <= 10.5 ? 1 : 0);
    if (g1 && g2 && sc >= 1) add(att, {k: 'press', sc, t: 'Press them high',
      d: `Their midfield is ${gtxt(g1)} on the ball (first touch, passing, composure, technique, decisions); your pressers ${gtxt(g2)} for work rate, stamina, aggression and teamwork.${bu ? ` Their centre-backs pass at ${gtxt(bu)}.` : ''}`,
      tip: 'High line of engagement, Trigger Press More Often and Counter-Press when you lose it. Pressing roles in midfield, a pressing forward up top.',
      v: {gegen: 1, vtt: .3}});
    else if (g1 && g2 && g2.m - g1.m <= -1.5) add(def, {k: 'playout', sc: g1.m - g2.m, t: 'They play through a press',
      d: `Their midfield is ${gtxt(g1)} on the ball against your pressers' ${gtxt(g2)}.`,
      tip: 'A mid block is safer than a high press: stay compact and press in your own half.', v: {gegen: -.6, fluid: .5, bus: .3}});
  }
  {
    const dms = X.slots.filter(s => s.p && s.code === 'DM').map(s => s.p), mine = unitOf(xi, 'AM', 'ST');
    const g1 = grpA(dms.length ? dms : tMid, ['Pos', 'Ant', 'Tck', 'Mar', 'Cnt']), g2 = grpA(mine, ['Fir', 'Tec', 'OtB', 'Dec', 'Fla']);
    const sc = (g1 && g2 ? g2.m - g1.m : 0) + (dms.length ? 0 : 1);
    if (g1 && g2 && sc >= 1) add(att, {k: 'lines', sc, t: 'Play between their lines',
      d: `${dms.length ? `Their screen (${dms.map(p => p.name).join(', ')}) is ${gtxt(g1)}` : `They play without a defensive midfielder; their midfield screens at ${gtxt(g1)}`} for positioning, anticipation, tackling, marking and concentration, against your ${gtxt(g2)} between the lines.`,
      tip: 'An attacking midfielder, a second striker or a false nine to receive between midfield and defence; Play Through the Middle.',
      v: {vtt: 1, balanced: .5, tiki: .3}});
  }
  {
    const g1 = grpA(they.map(s => s.p).filter(p => !p.gk), ['Sta', 'Nat']), g2 = grpA(xi.slots.filter(s => s.p && !s.p.gk).map(s => s.p), ['Sta', 'Nat']);
    const tired = pickBy(they.map(s => s.p).filter(p => !p.gk), p => avgOf(p, ['Sta']), false);
    if (g1 && g2 && g2.m - g1.m >= 1.2) add(att, {k: 'legs', sc: (g2.m - g1.m) * .8, t: 'Win the last half hour',
      d: `Their outfield players average ${gtxt(g1)} for stamina and natural fitness, yours ${gtxt(g2)}.${tired ? ` ${tired.name} has stamina ${av(tired, 'Sta')}.` : ''}`,
      tip: 'Keep the tempo up after the hour and make your substitutions early; they will press less and leave gaps.', v: {gegen: .5, control: .5}});
  }
  {
    const g = grpA(tGK, ['Ref', 'Han', '1v1']), sh = unitOf(xi, 'MID', 'AM', 'WIDE', 'ST').filter(p => (p.a.Lon ?? 0) >= 14);
    if (g && g.m <= 11.5) add(att, {k: 'gk', sc: 12.5 - g.m, t: 'Test their keeper',
      d: `Their goalkeeper is ${gtxt(g)} for reflexes, handling and one-on-ones.${sh.length ? ` Your long-range shooters: ${sh.map(p => `${p.name} (${p.a.Lon})`).join(', ')}.` : ''}`,
      tip: 'Shoot on sight more often, and follow up for rebounds.', v: {}});
  }
  {
    const g1 = grpA(tBack, ['Cnt', 'Pos', 'Dec', 'Ant']), g2 = grpA(yFront, ['OtB', 'Ant', 'Dec']);
    if (g1 && g2 && g2.m - g1.m >= 1.5) add(att, {k: 'move', sc: (g2.m - g1.m) * .8, t: 'Movement beats their back line',
      d: `Their defenders read the game at ${gtxt(g1)} (concentration, positioning, decisions, anticipation), your attackers move at ${gtxt(g2)}.`,
      tip: 'Patient build-up with runs off the ball: roaming and third-man runs create the gaps.', v: {fluid: .5, control: .3, tiki: .3}});
  }
  // their weakest starter, relative to their own average
  const wl = tq.filter(x => x.q && !x.s.p.gk).sort((a, b) => a.q[1] - b.q[1])[0];
  if (wl && wl.q[1] <= all.them[1] - 5) add(att, {k: 'weak', sc: (all.them[1] - wl.q[1]) / 4, t: `Target their ${wl.s.lab || wl.s.code}`,
    d: `${wl.s.p.name} is their weakest starter for his roles (${qtxt(wl.q)} against their average of ${Math.round(all.them[1])}).`,
    tip: `Overload his side and run at him; whoever he marks should drift into his zone.`, v: {}, p: wl.s.p});
  // ---- their strengths ----
  const tFront = unitOf(X, 'ST', 'WIDE', 'AM'), yBack = unitOf(xi, 'CB', 'FB'), yCB = unitOf(xi, 'CB');
  {
    const g1 = grpA(tFront, ['Acc', 'Pac']), g2 = grpA(yBack, ['Acc', 'Pac']), fast = pickBy(tFront, p => avgOf(p, ['Acc', 'Pac']));
    if (g1 && g2 && g1.m - g2.m >= 1) add(def, {k: 'pace', sc: g1.m - g2.m, t: 'Pace up front',
      d: `Their attackers average ${gtxt(g1)} for acceleration and pace, your back line ${gtxt(g2)}.${fast ? ` Quickest: ${fast.name} (${atl(fast, ['Acc', 'Pac'])}).` : ''}`,
      tip: 'Do not play a high line: Standard or Lower defensive line, a covering centre-back, and only one full-back going forward at a time.', v: {bus: .6, control: .3, gegen: -.6}, p: fast});
  }
  {
    const st = unitOf(X, 'ST'), g1 = grpA(st, ['Jum', 'Hea', 'Str']), g2 = grpA(yCB, ['Jum', 'Hea', 'Str']), tall = pickBy(st, p => avgOf(p, ['Jum', 'Hea']));
    const best = pickBy(yCB, p => avgOf(p, ['Jum', 'Hea']));
    if (g1 && g2 && g1.m - g2.m >= .5) add(def, {k: 'airT', sc: g1.m - g2.m + .5, t: 'Aerial threat',
      d: `Their striker${st.length > 1 ? 's average' : ' has'} ${gtxt(g1)} for jumping reach, heading and strength, your centre-backs ${gtxt(g2)}.${tall ? ` ${tall.name}${heightCm(tall) ? `, ${heightCm(tall)} cm` : ''}: ${atl(tall, ['Jum', 'Hea'])}.` : ''}`,
      tip: `Stop the crosses at source: close down their wide players and full-backs. Put ${best ? best.name : 'your best header'} on him.`, v: {control: .3}, p: tall});
  }
  {
    const cr = pickBy(unitOf(X, 'MID', 'AM', 'FB'), p => avgOf(p, ['Vis', 'Pas', 'Tec']));
    if (cr && avgOf(cr, ['Vis', 'Pas', 'Tec']) >= 13.5) add(def, {k: 'creator', sc: avgOf(cr, ['Vis', 'Pas', 'Tec']) - 12.5, t: `Their playmaker: ${cr.name}`,
      d: `${atl(cr, ['Vis', 'Pas', 'Tec'])}. Most of their play goes through him.`,
      tip: 'Take him out of the game: a pressing or tracking midfielder in his zone, or a Tight Marking / Mark Specific Player instruction on him.', v: {gegen: .5}, p: cr});
  }
  {
    const dr = pickBy(tFront, p => avgOf(p, ['Dri', 'Agi', 'Fla']));
    if (dr && avgOf(dr, ['Dri', 'Agi', 'Fla']) >= 13.5) { const f = footOf(dr);
      add(def, {k: 'dribbler', sc: avgOf(dr, ['Dri', 'Agi', 'Fla']) - 12.5, t: `Their dribbler: ${dr.name}`,
        d: `${atl(dr, ['Dri', 'Agi', 'Fla'])}${f ? `, ${f.toLowerCase()}-footed` : ''}.`,
        tip: `Double up on him${f ? ` and show him onto his ${f === 'Left' ? 'right' : 'left'} foot` : ''}; the full-back on his side should not be left alone.`, v: {}, p: dr}); }
  }
  {
    const g1 = grpA(tMid, ['Str', 'Agg', 'Wor', 'Sta']), g2 = grpA(unitOf(xi, 'MID'), ['Str', 'Agg', 'Wor', 'Sta']);
    if (g1 && g2 && g1.m - g2.m >= 1) add(def, {k: 'phys', sc: g1.m - g2.m, t: 'They win the physical battle in midfield',
      d: `Their central midfield is ${gtxt(g1)} for strength, aggression, work rate and stamina, yours ${gtxt(g2)}.`,
      tip: 'Go around it rather than through it: play wider, quicker and more directly into the front line.', v: {wing: .6, dcounter: .4, tiki: -.4}});
  }
  {
    const tallT = they.map(s => s.p).filter(p => (p.a.Jum ?? 0) >= 14 && (p.a.Hea ?? 0) >= 13 && !p.gk);
    if (tallT.length >= 3) add(def, {k: 'setp', sc: tallT.length / 2, t: 'Set-piece threat',
      d: `${tallT.length} of their starters are strong in the air: ${tallT.map(p => p.name).join(', ')}.`,
      tip: 'Defend corners zonally with your best headers in the six-yard box, and give away as few free kicks around the box as you can.', v: {}});
  }
  {
    const g = grpA(tGK, ['Ref', 'Han', '1v1']);
    if (g && g.m >= 15) add(def, {k: 'gkT', sc: g.m - 14, t: 'Strong goalkeeper',
      d: `Their goalkeeper is ${gtxt(g)} for reflexes, handling and one-on-ones.`,
      tip: 'Work the ball into the box for clear chances instead of shooting from range.', v: {control: .3, tiki: .3}});
  }
  att.sort((a, b) => b.sc - a.sc); def.sort((a, b) => b.sc - a.sc);
  // ---- counter plan: playstyle ----
  const W = {};
  for (const f of [...att, ...def]) vote(Object.fromEntries(Object.entries(f.v).map(([k, v]) => [k, v * Math.min(2, f.sc)])), W);
  if (diff <= -3) vote({bus: 1.5, dcounter: 1.5, fluid: .8}, W); else if (diff >= 3) vote({control: 1, tiki: .8, gegen: .8}, W);
  const styles = STYLES.map(st => { const e = styleEval(st); const why = [...att, ...def].filter(f => (f.v[st.id] || 0) > 0).map(f => f.t);
    return {st, e, w: W[st.id] || 0, score: e.squad + 3 * (W[st.id] || 0), why}; }).sort((a, b) => b.score - a.score);
  // ---- counter plan: formation ----
  const flank = att.find(f => f.k === 'flank'), air = att.find(f => f.k === 'air'), lines = att.find(f => f.k === 'lines');
  const forms = Object.keys(FORM).filter(f => !PHASED || FORM_FM26[f]).map(f => {
    const rs = defRoles(f), myXI = computeXI(FORM[f], rs), R2 = ['they', 'we'].map(ph => oppAnalysis(teamsOf(myXI, X, o, ph)));
    let adv = 0; const plus = [], minus = [];
    R2.forEach((R, k) => R.rows.forEach(r => { adv += Math.max(-2, Math.min(2, r.d)); const lab = `${k === 0 ? 'Without the ball' : 'With the ball'}, ${r.label.charAt(0).toLowerCase() + r.label.slice(1)}: you ${r.you}, them ${r.them}`; if (r.d > 0) plus.push(lab); else if (r.d < 0) minus.push(lab); }));
    let bonus = 0; const codes = FORM[f].map(s => s[0]);
    if (flank && codes.some(c => /^A?M[LR]$/.test(c) && c.endsWith(flank.side))) { bonus += 1; plus.push(`a wide attacker on your ${flank.side === 'L' ? 'left' : 'right'}, where they are weak`); }
    if (air && codes.filter(c => c === 'ST').length >= 2) { bonus += 1; plus.push('two strikers to attack crosses'); }
    if (lines && codes.includes('AMC')) { bonus += 1; plus.push('an attacking midfielder between their lines'); }
    return {f, xi: myXI, adv, score: myXI.avg + 1.2 * adv + 1.5 * bonus, plus, minus};
  }).sort((a, b) => b.score - a.score);
  // ---- key players and scouting gaps ----
  const ranked = tq.filter(x => x.q).sort((a, b) => b.q[1] - a.q[1]);
  const ATTRS = Object.keys(FULL);
  const gap = p => { const r = Object.values(p.rg || {}); return r.length ? r.reduce((a, [l, h]) => a + h - l, 0) / Math.max(1, ATTRS.filter(k => p.a[k] != null).length) : 0; };
  const exact = they.reduce((a, s) => a + ATTRS.filter(k => s.p.a[k] != null && !s.p.rg?.[k]).length, 0), tot = they.reduce((a, s) => a + ATTRS.filter(k => s.p.a[k] != null).length, 0);
  const unknown = they.map(s => ({p: s.p, s, g: gap(s.p)})).filter(x => x.g >= 2.5).sort((a, b) => b.g - a.g);
  return {o, X, xi, units, all, diff, att, def, styles, forms, key: ranked.slice(0, 3), weak: ranked.slice(-2).reverse(), known: tot ? exact / tot : 1, unknown};
}

function renderOppReport() {
  const sel = oppSnaps().length ? `<label for="or-sq">Their squad <select id="or-sq">${oppSnaps().map(s => `<option value="${esc(s.id)}"${s.id === OSNAP?.id ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>` : '';
  $('#or-ctl').innerHTML = sel + (OPPS ? ' <a class="btn" href="#tactics">Change their line-up</a>' : '');
  if (!PHASED) { $('#or-sub').innerHTML = 'Where to attack your next opponent, and what to watch.'; $('#or-body').innerHTML = emptyBox('The opponent report uses FM26 roles', 'Set Game to FM26 at the top to see it.'); return; }
  if (!OPPS) { $('#or-sub').innerHTML = 'Where to attack your next opponent, and what to watch.'; $('#or-body').innerHTML = emptyBox('No opponent loaded', 'Export your next opponent\'s squad from FM with the same view and import it as "Next opponent". This page then reads their line-up, finds their strengths and weak spots, and suggests how to set up. No export? You can still set their formation by hand on the Tactics page.', IMPORT_BTN + ' <a class="btn" href="#tactics">Set it by hand</a>'); return; }
  const R = scoutOpp(), o = R.o;

  const tag = d => d >= 2 ? `<span class="verdict v-G">You +${Math.round(d)}</span>` : d <= -2 ? `<span class="verdict v-U">Them +${Math.round(-d)}</span>` : '<span class="verdict v-P">Even</span>';
  $('#or-sub').innerHTML = `<b>${esc(OSNAP.label)}</b>. Their ${esc(o.form)}${o.auto ? ' (read from their Picked column)' : ''} against your Best XI in ${esc(ui.formation)}. Role fit: theirs <b>${qtxt(R.all.them)}</b>, yours <b>${Math.round(R.all.you[1])}</b>. ${R.known < .9 ? `Your scouts know ${Math.round(R.known * 100)}% of their starters' attributes exactly; the rest are ranges, so their numbers are shown as ranges.` : ''}`;
  const find = (f, kind) => `<article class="tc mini"><div class="tc-h"><b>${esc(f.t)}</b></div><p class="tc-d">${esc(f.d)}</p><p class="tc-r"><b>${kind === 'att' ? 'How' : 'Answer'}:</b> ${esc(f.tip)}</p></article>`;
  const unitRow = u => { const d = u.you[1] - u.them[1]; return `<tr><td>${u.l}</td><td><span class="rtg ${fc(u.them[1])}">${qtxt(u.them)}</span></td><td><span class="rtg ${fc(u.you[1])}">${Math.round(u.you[1])}</span></td><td>${tag(d)}</td></tr>`; };
  const pl = x => `<div class="rr"><span>${plink(x.s.p)} <small class="mut">${esc(x.s.lab || x.s.code)} · ${esc(roleNames([RB[o.ip[x.s.i]], RB[o.oop[x.s.i]]].filter(Boolean)))}</small></span><b class="rtg ${fc(x.q[1])}">${qtxt(x.q)}</b></div>`;
  const st = R.styles.slice(0, 3), fm = R.forms.slice(0, 3);
  const instr = [...R.att.slice(0, 3).map(f => ['Attack', f.tip]), ...R.def.slice(0, 3).map(f => ['Defend', f.tip])];
  $('#or-body').innerHTML = `<div class="isl dense">
    <div class="card"><h3>Match-up</h3><p class="note">Average role fit of each unit: their line-up in their roles, your Best XI in yours. A range means their attributes are only partly scouted.</p>
      <table class="otab"><thead><tr><th>Unit</th><th>Them</th><th>You</th><th></th></tr></thead><tbody>${R.units.map(unitRow).join('')}
      <tr><td><b>Whole team</b></td><td><span class="rtg ${fc(R.all.them[1])}">${qtxt(R.all.them)}</span></td><td><span class="rtg ${fc(R.all.you[1])}">${Math.round(R.all.you[1])}</span></td><td>${tag(R.diff)}</td></tr></tbody></table>
      <h3>Key players</h3>${R.key.map(pl).join('')}
      <h3>Weakest starters</h3>${R.weak.map(pl).join('')}
      ${R.unknown.length ? `<h3>Scout before the match</h3><p class="note">Starters whose attributes are still wide ranges: ${R.unknown.slice(0, 5).map(x => plink(x.p)).join(', ')}. A scout report narrows them and sharpens this page.</p>` : ''}</div>
    <div class="card s2"><h3>Where to attack them</h3><p class="note">Their weak spots against what your Best XI is good at, strongest first.</p>
      ${R.att.length ? `<div class="tlist">${R.att.map(f => find(f, 'att')).join('')}</div>` : '<p class="note">No clear weak spot: they match you across the pitch. Win it on quality and set pieces.</p>'}</div>
    <div class="card"><h3>Their strengths</h3><p class="note">Where they are better than your players, and how to blunt it.</p>
      ${R.def.length ? `<div class="tlist">${R.def.map(f => find(f, 'def')).join('')}</div>` : '<p class="note">Nothing stands out: none of their units is clearly better than the matching unit of yours.</p>'}</div>
    <div class="card s2"><h3>Counter plan</h3>
      <div class="cplan">
        <div><h4 class="th">Formation</h4><p class="note">Your Best XI in each formation with FM26 default roles, scored on its role fit and on who has more players in each zone against their ${esc(o.form)}, with and without the ball.</p>
          ${fm.map((x, i) => `<div class="cpo${i === 0 ? ' first' : ''}"><div class="tc-h"><b>${i + 1}. ${esc(x.f)}</b><span>Best XI <span class="rtg ${fc(x.xi.avg)}">${Math.round(x.xi.avg)}</span> <button class="lnk" data-useform="${esc(x.f)}">Use in Best XI</button></span></div>
            ${x.plus.length ? `<ul class="dpc-f">${x.plus.slice(0, 3).map(t => `<li class="f-high">${esc(t)}</li>`).join('')}${x.minus.slice(0, 1).map(t => `<li class="f-low">${esc(t)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>
        <div><h4 class="th">Playstyle</h4><p class="note">The Tactics styles ranked by how well your squad suits them and how well they answer this opponent.</p>
          ${st.map((x, i) => `<div class="cpo${i === 0 ? ' first' : ''}"><div class="tc-h"><b>${i + 1}. ${esc(x.st.name)}</b><span>squad fit <span class="rtg ${fc(x.e.squad)}">${Math.round(x.e.squad)}</span> <button class="lnk" data-gostyle="${x.st.id}">Open</button></span></div>
            <p class="tc-d">${x.why.length ? `Answers: ${x.why.slice(0, 4).map(esc).join('; ')}.` : 'Chosen on squad fit alone.'} ${esc(x.st.form)}, ${esc(x.st.mentality.split(' (')[0].toLowerCase())} mentality.</p></div>`).join('')}</div>
        <div><h4 class="th">Match instructions</h4><ul class="oadv">${instr.map(([k, t]) => `<li><span class="verdict v-${k === 'Attack' ? 'G' : 'N'}">${k}</span> ${esc(t)}</li>`).join('')}</ul></div>
      </div>
      <p class="note">Built from attributes, role fit and where FM26 roles move, not from match data. Their line-up and roles come from the Tactics tab; change them there if you know better.</p></div>
  </div>`;
}

/* ---------- role matrix ---------- */
const MXG = {GK: ['Goalkeepers', ['GK']], DC: ['Centre-backs', ['DC']], FB: ['Full-backs and wing-backs', ['DL','DR','WBL','WBR']], DM: ['Defensive midfield', ['DM']], MC: ['Central midfield', ['MC']], WIDE: ['Wide players', ['ML','MR','AML','AMR']], AMC: ['Attacking midfield', ['AMC']], ST: ['Strikers', ['ST']]};
function renderMatrix() {
  $('#mx-g').innerHTML = Object.entries(MXG).map(([k, [l]]) => `<option value="${k}"${k === S.mgrp ? ' selected' : ''}>${l}</option>`).join('');
  $('#mx-nat').checked = S.mnat;
  $('#mx-phl').hidden = !PHASED;
  if (PHASED && !['ip', 'oop'].includes(S.mph)) S.mph = 'ip';
  $('#mx-ph').value = S.mph || 'ip';
  const codes = MXG[S.mgrp][1], gk = S.mgrp === 'GK', rs = ROLES.filter(r => r.pos.some(c => codes.includes(c)) && (!PHASED || r.phase === S.mph));
  if (!rs.some(r => r.id === S.msort)) S.msort = null;
  let L = DATA.players.filter(p => p.gk === gk && (!S.mnat || gk || codes.some(c => p.pos.has(c))));
  const mx = p => Math.max(...rs.map(r => fit(p, r) ?? 0));
  L.sort((a, b) => S.msort ? (fit(b, RB[S.msort]) ?? 0) - (fit(a, RB[S.msort]) ?? 0) : mx(b) - mx(a));
  const cut = L.length > 150;
  L = L.slice(0, 150);
  $('#mx-t').innerHTML = `<thead><tr><th>Player</th><th>Position</th>${rs.map(r => `<th class="c"><button data-mxs="${r.id}" title="${esc(roleTip(r))}" aria-label="Sort by ${esc(r.name)}"${S.msort === r.id ? ' aria-sort="descending"' : ''}>${r.ab}${S.msort === r.id ? ' ▼' : ''}</button></th>`).join('')}</tr></thead><tbody>${L.length ? L.map(p => { const m = mx(p); return `<tr><td><button class="lnk" data-p="${esc(p.name)}">${esc(p.name)}</button></td><td class="mut">${esc(p.posStr || '')}</td>${rs.map(r => { const v = fit(p, r); return `<td class="c"><span class="fit ${fc(v)}${v != null && v === m ? ' top' : ''}">${r1(v)}</span></td>`; }).join('')}</tr>`; }).join('') : `<tr><td colspan="${rs.length + 2}" class="mut">No players play here. Untick the box above to see everyone.</td></tr>`}</tbody>` + (cut ? '<caption class="note" style="caption-side:bottom;text-align:left;padding:8px 16px">Showing the top 150.</caption>' : '');
  $('#mx-key').innerHTML = `<div class="keylist">${rs.map(r => `<div><b class="rcd">${r.ab}</b> ${roleLink(r)}</div>`).join('')}</div>`;
}

/* ---------- compare ---------- */
/* ---------- scouting report (Compare tab) ---------- */
/* Written from the numbers: profile per player, head to head by area, role by role, and a verdict */
const WORD = v => v >= 16 ? 'excellent' : v >= 13 ? 'good' : v >= 10 ? 'decent' : v >= 7 ? 'limited' : 'poor';
const SETP = ['Cor', 'Fre', 'Pen', 'LTh', 'Ecc', 'Pun', 'Thr'];
const GK_REL = ['Ant', 'Bra', 'Cmp', 'Cnt', 'Dec', 'Det', 'Lea', 'Pos', 'Tea', 'Wor', ...PHYS];
const relAttrs = p => [...new Set(p.gk ? [...GKG, ...GK_REL] : OUT)].filter(k => !SETP.includes(k) && p.a[k] != null);
const listAnd = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const art = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
const lc = s => s.toLowerCase();
const edge = d => d >= 3 ? 'clearly ahead' : d >= 1.5 ? 'ahead' : d >= .5 ? 'slightly ahead' : null;
const r1d = v => Math.round(v * 10) / 10;
const AXP = {Aerial: 'aerial duels', Attacking: 'attacking output', Physical: 'physical presence', Mental: 'mentality', Organising: 'organising the defence', Distribution: 'distribution', 'Shot stopping': 'shot stopping'};
const axWord = n => AXP[n] || lc(n);
const BADP = /temperamental|unambitious|slack|casual|low self-belief|spineless|mercenary|unsporting|low determination|fickle/i;

function profileHTML(p, xi) {
  const nm = esc(short(p.name)), rl = rolesFor(p), top = rl[0], oop = PHASED ? rolesFor(p, 'oop')[0] : null;
  const rel = relAttrs(p);
  const strong = [...rel].sort((a, b) => p.a[b] - p.a[a]).filter(k => p.a[k] >= 13).slice(0, 4);
  const keyWeak = top ? top.r.key.filter(k => p.a[k] != null && p.a[k] <= 9 && !SETP.includes(k)).sort((a, b) => p.a[a] - p.a[b]).slice(0, 3) : [];
  const weak = keyWeak.length ? keyWeak : [...rel].sort((a, b) => p.a[a] - p.a[b]).filter(k => p.a[k] <= 8).slice(0, 2);
  const at = k => `${lc(FULL[k])} (${r1(p.a[k])})`;
  const meta = [p.age && `${p.age}`, p.posStr, p.club, p.scout ? 'scouted' : p.youth ? 'youth team' : null].filter(Boolean).map(esc).join(', ');
  const s = [];
  s.push(`<b>${esc(p.name)}</b>${meta ? ` (${meta})` : ''}${top ? ` is best used as ${art(lc(esc(top.r.name)))} (${Math.round(top.v)})${oop ? `, and out of possession as ${art(lc(esc(oop.r.name)))} (${Math.round(oop.v)})` : ''}` : ''}.`);
  s.push(strong.length ? `Stand-out qualities: ${listAnd(strong.map(k => `${WORD(p.a[k])} ${at(k)}`))}.` : 'No attribute stands out above 12.');
  if (weak.length) s.push(keyWeak.length ? `For that role, ${listAnd(weak.map(at))} ${weak.length > 1 ? 'are concerns' : 'is a concern'}.` : `Weakest ${weak.length > 1 ? 'areas' : 'area'}: ${listAnd(weak.map(at))}.`);
  if (!p.gk && p.a.Acc != null && p.a.Pac != null && p.a.Acc <= 9 && p.a.Pac <= 9 && !weak.includes('Pac') && !weak.includes('Acc')) s.push('Lacks pace, so is better kept out of open races.');
  const ment = ['Det', 'Wor', 'Tea', 'Dec', 'Cmp'].map(k => p.a[k]).filter(v => v != null), mv = ment.length ? ment.reduce((a, b) => a + b) / ment.length : null;
  if (mv != null && mv >= 14) s.push('Mentally strong: determination, work rate, teamwork, decisions and composure are all high.');
  else if (mv != null && mv <= 9.5) s.push(`Mentality is a question mark (average ${r1d(mv)} across determination, work rate, teamwork, decisions and composure).`);
  if (p.personality && PRO.test(p.personality)) s.push(`${esc(p.personality)} personality, ${p.ageN != null && p.ageN > 23 ? 'a good influence on younger players' : 'which helps development'}.`);
  else if (p.personality && BADP.test(p.personality)) s.push(`${esc(p.personality)} personality is a warning sign for the dressing room and development.`);
  if (p.ageN != null && p.ageN <= 21) s.push('Still young enough to improve a lot with playing time and training.');
  else if (p.ageN != null && p.ageN >= 31 && !p.gk) s.push('At this age, expect pace and stamina to start falling.');
  if (p.ab != null) s.push(`Rated ${stars(p.ab)} now${p.pt != null ? ` with ${stars(p.pt)} potential` : ''}.`);
  const money = [p.value && `valued at ${esc(p.value)}`, p.wage && `earning ${esc(p.wage)}`, p.expires && `with a contract to ${esc(p.expires)}`].filter(Boolean);
  if (money.length) { const t = money.join(', '); s.push(t[0].toUpperCase() + t.slice(1) + '.'); }
  const here = xi.slots.find(x => x.p === p);
  if (here) s.push(`Starts in your Best XI at ${here.lab || here.code} (${Math.round(here.s)}).`);
  else if (!p.gk || xi.slots.some(x => x.code === 'GK')) {
    const o = slotFits(p, xi)[0];
    if (o) s.push(`${p.scout || p.youth ? 'Best slot in your Best XI' : 'Not in your Best XI; best option'}: ${o.s.lab || o.s.code} ${roleLabel(o.s.role)} (${Math.round(o.v)}, ${signed(o.gain)} against ${o.s.p ? esc(o.s.p.name) : 'nobody'}).`);
  }
  return `<p>${s.join(' ')}</p>`;
}

function reportHTML(ps) {
  const xi = computeXI(), nm = p => esc(short(p.name)), mix = ps.some(p => p.gk) && !ps.every(p => p.gk);
  const cand = [...new Set(ps.flatMap(p => rolesFor(p).slice(0, 3).map(o => o.r.id)))].map(id => RB[id]);
  const roleFits = cand.map(r => ({r, v: ps.map(p => fit(p, r) ?? 0)}));
  const common = [...roleFits].sort((a, b) => Math.min(...b.v) - Math.min(...a.v))[0];
  let lede = '', sec = '';
  if (mix) lede = 'A goalkeeper and outfield players cannot be compared like for like, so this report covers each player on their own.';
  else if (common) {
    const ord = ps.map((p, i) => ({p, v: common.v[i]})).sort((a, b) => b.v - a.v), d = ord[0].v - ord[1].v, rn = lc(esc(common.r.name));
    lede = d < 1.5 ? `${listAnd(ps.map(nm))} are closely matched as ${art(rn)} (${ord.map(o => `${nm(o.p)} ${Math.round(o.v)}`).join(', ')}), so the choice comes down to profile, age and cost.`
      : `As ${art(rn)}, ${nm(ord[0].p)} is the better fit now (${ord.map(o => `${nm(o.p)} ${Math.round(o.v)}`).join(', ')}).`;
    const lead = ord[0].p;
    if (ps.every(p => p.pt != null)) {
      const hi = [...ps].sort((a, b) => b.pt - a.pt || (a.ageN ?? 99) - (b.ageN ?? 99))[0];
      if (hi !== lead && hi.pt > lead.pt) lede += ` ${nm(hi)} has the higher ceiling (${stars(hi.pt)} potential against ${stars(lead.pt)}).`;
    } else {
      const young = ps.filter(p => p.ageN != null).sort((a, b) => a.ageN - b.ageN)[0];
      if (young && young !== lead && lead.ageN - young.ageN >= 4) lede += ` ${nm(young)} is ${lead.ageN - young.ageN} years younger, with more time to improve.`;
    }

    // head to head by area
    const AX = ps[0].gk ? GK_AX : OUT_AX;
    const h2h = AX.map(([name, ks]) => { const o = ps.map(p => ({p, v: axv(p, ks)})).sort((a, b) => b.v - a.v); return {name, o, d: o[0].v - o[1].v}; });
    sec += `<h4>Head to head</h4><ul class="adv">${h2h.map(h => { const e = edge(h.d); return `<li><b>${h.name}</b>: ${e ? `${nm(h.o[0].p)} ${e}` : 'level'} <span class="mut">(${h.o.map(x => `${nm(x.p)} ${r1d(x.v)}`).join(', ')})</span></li>`; }).join('')}</ul>`;
    const rel = relAttrs(ps[0]);
    const gaps = rel.map(k => { const v = ps.map(p => p.a[k]); return {k, v, g: Math.max(...v) - Math.min(...v)}; }).filter(x => x.v.every(v => v != null) && x.g >= 4).sort((a, b) => b.g - a.g).slice(0, 5);
    if (gaps.length) sec += `<p><b>Biggest gaps:</b> ${gaps.map(x => `${lc(FULL[x.k])} <span class="mut">(${ps.map((p, i) => `${nm(p)} ${x.v[i]}`).join(', ')})</span>`).join('; ')}.</p>`;

    // role by role
    const byLead = new Map(), level = [];
    roleFits.sort((a, b) => Math.max(...b.v) - Math.max(...a.v)).slice(0, 5).forEach(rf => {
      const o = ps.map((p, i) => ({p, v: rf.v[i]})).sort((a, b) => b.v - a.v);
      if (o[0].v - o[1].v < 1.5) level.push(lc(esc(rf.r.name)));
      else byLead.set(o[0].p, [...(byLead.get(o[0].p) || []), lc(esc(rf.r.name))]);
    });
    const rr = [...byLead].map(([p, rs]) => `${nm(p)} is the better ${listAnd(rs)}`);
    if (level.length) rr.push(`they are level as ${listAnd(level.map(art))}`);
    if (rr.length) { const t = rr.join('; '); sec += `<p><b>Role by role:</b> ${t[0].toUpperCase() + t.slice(1)}.</p>`; }

    // verdict
    const v = [], pick = new Map();
    h2h.filter(h => h.d >= 1).forEach(h => pick.set(h.o[0].p, [...(pick.get(h.o[0].p) || []), axWord(h.name)]));
    [...pick].forEach(([p, as]) => v.push(as.length >= AX.length - 2 ? `${nm(p)} is the stronger player in ${as.length} of ${AX.length} areas.` : `Choose ${nm(p)} for ${listAnd(as)}.`));
    if (ps.every(p => p.valueN != null)) {
      const cheap = [...ps].sort((a, b) => a.valueN - b.valueN)[0], i = ps.indexOf(cheap), il = ps.indexOf(lead);
      if (cheap !== lead && common.v[il] - common.v[i] <= 3 && lead.valueN >= cheap.valueN * 1.5) v.push(`${nm(cheap)} gives nearly the same fit for a much lower transfer value (${esc(cheap.value)} against ${esc(lead.value)}).`);
    }
    const exp = ps.filter(p => p.expK != null).sort((a, b) => a.expK - b.expK);
    if (exp.length >= 2 && exp[0].expK < exp[1].expK) v.push(`${nm(exp[0])}'s contract ends first (${esc(exp[0].expires)}).`);
    if (v.length) sec += `<h4>Verdict</h4><ul class="adv">${v.map(x => `<li>${x}</li>`).join('')}</ul>`;
  }
  return `<div class="card report" id="cmp-report"><div class="rhead"><h3>Scouting report</h3><span><button id="cmp-copy">Copy report</button> <span id="cmp-copy-ok" class="note" role="status"></span></span></div>
    <p class="lede">${lede}</p>${ps.map(p => profileHTML(p, xi)).join('')}${sec}
    <p class="note">Written from the exported attributes and your Best XI. It cannot see hidden attributes such as consistency or injury proneness.</p></div>`;
}

const CC = ['var(--c1)', 'var(--c2)', 'var(--c3)'];
function renderCompare() {
  const P = DATA.players;
  if (!S.cmp.filter(Boolean).length) { const mc = P.filter(p => p.pos.has('MC')); S.cmp = (mc.length >= 2 ? mc : P).slice(0, 2).map(p => p.name); }
  [0, 1, 2].forEach(i => { $('#cmp' + i).innerHTML = playerOptions(S.cmp[i], `<option value="">${i < 2 ? 'Pick a player' : 'Optional third player'}</option>`); });
  const sl = [0, 1, 2].map(i => findP(S.cmp[i])).map((p, i) => p && {p, c: CC[i]}).filter(Boolean);
  if (sl.length < 2) { $('#cmp-body').innerHTML = emptyBox('Pick at least two players', 'Choose them above, or use "Add to compare" on a player\'s page.'); return; }
  const ps = sl.map(o => o.p), gk = ps.every(p => p.gk);
  const rids = [...new Set(ps.flatMap(p => rolesFor(p).slice(0, 3).map(o => o.r.id)))].map(id => RB[id]);
  const head = `<thead><tr><th></th>${sl.map(o => `<th><span class="sw" style="background:${o.c}"></span> ${esc(short(o.p.name))}${o.p.scout ? ' <small class="mut">scouted</small>' : o.p.youth ? ' <small class="mut">youth</small>' : ''}</th>`).join('')}</tr></thead>`;
  const rowOf = (label, vals, cls) => { const mx = Math.max(...vals.map(v => v ?? -1)); return `<tr><td>${label}</td>${vals.map(v => `<td><span class="fit ${cls(v)}${vals.filter(x => x === mx).length < vals.length && v === mx ? ' top' : ''}">${r1(v)}</span></td>`).join('')}</tr>`; };
  const axes = ps.every(p => p.gk) ? GK_AX : OUT_AX;
  $('#cmp-body').innerHTML = `<div class="two"><div class="card"><h3>By area</h3>${radar(ps, sl.map(o => o.c))}
      <div class="scroll"><table>${head}<tbody>${axes.map(([l, ks]) => rowOf(l, ps.map(p => axv(p, ks)), ac)).join('')}</tbody></table></div></div>
    <div class="card"><h3>Role fit</h3><div class="scroll"><table>${head}<tbody>${rids.map(r => rowOf(`<b class="rcd">${r.ab}</b> ${roleLink(r)}`, ps.map(p => fit(p, r)), fc)).join('')}</tbody></table></div>
    <p class="note" style="margin-top:10px">Each player's top three roles. Outline marks the best.</p></div></div>
    ${reportHTML(ps)}
    <div class="attrs">${groupsFor(gk).map(([g, L]) => `<div class="card"><h3>${g}</h3><div class="scroll"><table>${head}<tbody>${L.map(a => rowOf(FULL[a], ps.map(p => p.a[a]), ac)).join('')}</tbody></table></div></div>`).join('')}</div>`;
}

/* ---------- scouting lists and shared helpers ---------- */
/* Snapshots: the senior squad (no kind), a youth team (kind 'youth') or a scouting list (kind 'scout') */
const isScout = s => s.kind === 'scout';
const squadSnaps = () => S.snaps.filter(s => !s.kind);
const scoutSnaps = () => S.snaps.filter(isScout);
/* Youth teams go with the squad they belong to: the sample youth team with the sample squad, yours with yours */
const youthSnaps = () => { const cur = S.snaps.find(s => s.id === S.cur); return S.snaps.filter(s => s.kind === 'youth' && !s.sample === !cur?.sample); };
/* Scouted and youth players get their own ids (fit caches are keyed by id) and are addressed as "scout:Name" and "youth:Name" */
const pk = p => p.scout ? 'scout:' + p.name : p.youth ? 'youth:' + p.name : p.opp ? 'opp:' + p.name : p.name;
const findP = k => k == null || k === '' ? null : k.startsWith('scout:') ? SCOUT?.byName.get(k.slice(6)) || null : k.startsWith('youth:') ? YOUTH?.byName.get(k.slice(6)) || null : k.startsWith('opp:') ? OPPS?.byName.get(k.slice(4)) || null : DATA.byName.get(k) || null;
const atClub = n => DATA.byName.has(n) || !!YOUTH?.byName.has(n);
function listOf(s) {
  if (!SCQ.has(s.id)) {
    const d = buildSquad(s.headers, s.rows), k = s.kind === 'youth' ? 'youth' : s.kind === 'opp' ? 'opp' : 'scout';
    if (!d.error) d.players.forEach((p, i) => { p.id = k[0] + s.id + ':' + i; p[k] = true; });
    SCQ.set(s.id, d);
  }
  return SCQ.get(s.id);
}
/* The scouting list in use: the one picked, else the newest you imported, else the sample */
function pickScout() {
  const L = scoutSnaps();
  const s = L.find(x => x.id === ui.scout) || [...L].reverse().find(x => !x.sample) || L[0];
  ui.scout = s?.id ?? null;
  const d = s && listOf(s);
  SCOUT = d && !d.error ? d : null;
  return s;
}
let YSNAP = null;
function pickYouth() {
  const L = youthSnaps(), s = L.find(x => x.id === ui.youth) || L[L.length - 1];
  const d = s && listOf(s);
  YOUTH = d && !d.error ? d : null;
  YSNAP = YOUTH ? s : null;
  return YSNAP;
}
/* The youth export imported before this one, to measure development */
function youthBase(yt) {
  if (!yt) return null;
  const L = youthSnaps(), i = L.indexOf(yt);
  return i > 0 ? L[i - 1] : null;
}
const shortlist = () => (ui.short[ui.scout] ||= []);
const byName = (a, b) => a.name.localeCompare(b.name);
/* Options for player pickers: the squad, then the scouting list (only shortlisted players if the list is long) */
function playerOptions(sel, blank = '') {
  const opt = p => `<option value="${esc(pk(p))}"${pk(p) === sel ? ' selected' : ''}>${esc(p.name)}</option>`;
  const list = ps => [...ps].sort(byName).map(opt).join('');
  let sc = SCOUT ? SCOUT.players : [];
  if (sc.length > 400) { const keep = new Set(shortlist()); sc = sc.filter(p => keep.has(p.name) || pk(p) === sel || S.cmp.includes(pk(p))); }
  const yp = YOUTH ? YOUTH.players : [], op = OPPS ? OPPS.players : [];
  if (!sc.length && !yp.length && !op.length) return blank + list(DATA.players);
  const grp = (label, ps) => ps.length ? `<optgroup label="${label}">${list(ps)}</optgroup>` : '';
  return blank + grp('Your squad', DATA.players) + grp('Youth team', yp) + grp('Scouting list', sc) + grp(`Opponent: ${esc(OSNAP?.label || '')}`, op);
}

/* Where a player would fit the Best XI: their score in each slot against the player who starts there */
function slotFits(p, xi) {
  return xi.slots.map(s => {
    const v = slotScore(p, s.code, s.role), mine = s.p === p;
    const other = mine ? s.back[0] : null, cur = mine ? (other?.s ?? 0) : (s.s ?? 0);
    const bk = (s.back.find(o => o.p !== p)?.s) ?? 0;
    return {s, v, gain: v - cur, depth: v - bk, mine};
  }).sort((a, b) => b.gain - a.gain);
}
function scoutVerdict(o, p) {
  if (p && atClub(p.name)) return ['Already at your club', 'N'];
  if (!o) return ['No data', 'N'];
  if (o.gain >= 2) return ['Upgrade', 'G'];
  if (o.gain >= -3) return ['Rivals the starter', 'P'];
  if (o.depth > 0) return ['Better than the backup', 'P'];
  return ['No upgrade', 'U'];
}
const signed = v => { const r = Math.round(v); return `${r > 0 ? '+' : r < 0 ? '−' : '±'}${Math.abs(r)}`; };
const gainCls = v => v >= 2 ? 'gain-up' : v <= -3 ? 'gain-dn' : 'mut';
const slotTag = s => `<b>${s.lab || s.code}</b> <span class="mut">${roleCodes(s.role)}</span>`;

/* The slots of the formation, with slots that share a position and roles taken together.
   Left and right centre-backs and central midfielders stay apart, split by preferred foot. */
function scoutGroups(xi) {
  // everyone else who plays there, with the right foot for the side; if there is nobody, the next best players
  const sideBack = s => { const L = s.rank.filter(o => !o.me && !o.start), ok = L.filter(o => footFit(o.p, s.side) >= 0 && (o.p.gk || o.p.pos.has(s.code))); return s.side && ok.length ? ok : [...s.back, ...ok]; };
  const G = [];
  for (const s of xi.slots) {
    const key = (s.side ? s.lab : s.code) + ':' + s.role.map(r => r.id).join('/');
    const g = G.find(x => x.key === key);
    if (g) g.slots.push(s); else G.push({key, code: s.code, side: s.side, role: s.role, slots: [s], rows: []});
  }
  for (const g of G) {
    g.lab = g.slots.map(s => s.lab || s.code).join(' and ');
    const st = g.slots.filter(s => s.p).map(s => ({p: s.p, v: s.s, tag: 'Starter'}));
    const bk = [...new Map(g.slots.flatMap(s => sideBack(s)).map(o => [o.p, o])).values()].sort((a, b) => b.s - a.s).map((o, i) => ({p: o.p, v: o.s, tag: 'Back-up', deep: i > g.slots.length}));
    // players who start in another slot but also play here, on the side of their stronger foot
    const other = xi.slots.filter(s => s.p && !g.slots.includes(s) && s.p.pos.has(g.code) && footFit(s.p, g.side) >= 0 && !bk.some(o => o.p === s.p)).map(s => ({p: s.p, v: slotScore(s.p, g.code, g.role), tag: s.code === g.code && s.side === g.side ? `Starter, other ${s.code}` : `Starter at ${s.lab}`}));
    g.own = [...st, ...bk, ...other];
    // the starter a new player would replace: the weaker one when two slots are taken together
    g.st = st.length === g.slots.length ? st.reduce((a, o) => o.v < a.v ? o : a) : null;
    g.bk = bk[0] || null;
  }
  return G;
}
/* Would he join? 1 interested, -1 uninterested, 0 when FM says Doubtful, None or nothing */
const keenOn = p => /uninterested|not interested/i.test(p.interest || '') ? -1 : /interested/i.test(p.interest || '') ? 1 : 0;
const SC_YEARS = [1, 3, 5];
/* Compared as shown, in whole points, so 79 against 78 reads +1 */
const beats = (a, b) => a != null && b != null && Math.round(a) > Math.round(b);
function renderScout() {
  const snap = pickScout(), L0 = scoutSnaps();
  $('#sc-list').innerHTML = L0.map(s => `<option value="${esc(s.id)}"${s.id === snap?.id ? ' selected' : ''}>${esc(s.label)}</option>`).join('');
  $('#sc-q').value = S.scq; $('#sc-up').checked = S.scup; $('#sc-age').value = S.scage; $('#sc-u19').checked = ui.scU19 !== false;
  if (!SCOUT) {
    $('#sc-note').innerHTML = 'Targets scored against your Best XI.'; tiles('#sc-tiles', []);
    $('#sc-ctl').hidden = $('#sc-key').hidden = $('#sc-xi').hidden = true;
    $('#sc-body').innerHTML = emptyBox('No scouting list loaded', `${snap ? esc(listOf(snap).error) + ' ' : ''}Export a Player Search or a shortlist from FM and import it as "A scouting list". Every player is then placed in the squad depth of your formation.`, IMPORT_BTN);
    return;
  }
  const xi = computeXI(), G = scoutGroups(xi);
  const sl = shortlist().filter(n => SCOUT.byName.has(n) && !atClub(n)), on = new Set(sl);
  ui.short[ui.scout] = sl;

  // now and in 1, 3 and 5 years, on the same growth curve as the Development tab of a player
  const grow = new Map(), growOf = p => { if (!grow.has(p)) grow.set(p, devFactors(p)); return grow.get(p); };
  const at = (o, t, k = 1) => !o || o.p.ageN == null ? null : devProject(o.v, o.p.ageN, t, growOf(o.p).m * k);
  const project = o => { o.y = SC_YEARS.map(t => at(o, t)); const sp = SPREAD(growOf(o.p).stars); o.range = SC_YEARS.map(t => o.p.ageN == null ? '' : `${Math.round(at(o, t, sp[0]))}–${Math.round(at(o, t, sp[1]))}`); return o; };
  for (const g of G) { g.own.forEach(project); g.sty = g.st ? g.st.y : SC_YEARS.map(() => null); }

  // a player goes in each slot he plays, on the side of his stronger foot where there is a left and a right one;
  // one who plays none of them goes where he fits best
  const placeOf = p => {
    const can = G.filter(g => (g.code === 'GK') === p.gk && footFit(p, g.side) >= 0), gs = can.filter(g => p.gk || p.pos.has(g.code)), score = g => slotFit(p, g.role) * fam(p, g.code);
    return gs.length ? {gs, moved: false} : {gs: can.sort((a, b) => score(b) - score(a)).slice(0, 1), moved: true};
  };
  // your under-19s, as on the U19 page: the youth team and seniors aged 19 or under
  const kids = [...(YOUTH ? YOUTH.players : []), ...DATA.players.filter(p => p.ageN != null && p.ageN <= U19_AGE)], isKid = new Set(kids), showKids = ui.scU19 !== false && kids.length > 0;
  if (showKids) {
    for (const p of kids) {
      const {gs, moved} = placeOf(p);
      for (const g of gs) if (!g.own.some(o => o.p === p)) g.own.push(project({p, v: slotScore(p, g.code, g.role), tag: p.youth ? 'Youth team' : 'Senior squad', moved}));
    }
    // the level to beat: the best under-19 in the slot, at each point in time
    for (const g of G) {
      const L = g.own.filter(o => isKid.has(o.p));
      if (!L.length) continue;
      const most = f => { const v = L.map(f).filter(x => x != null); return v.length ? Math.max(...v) : null; };
      g.kid = L.reduce((a, o) => (o.y[2] ?? o.v) > (a.y[2] ?? a.v) ? o : a).p;
      g.kids = {now: most(o => o.v), y: SC_YEARS.map((t, i) => most(o => o.y[i]))};
    }
  }
  // hidden under-19s stay only where they start or are among the first back-ups
  if (!showKids) for (const g of G) g.own = g.own.filter(o => !(o.deep && isKid.has(o.p)));
  const kidTxt = (g, o) => {
    if (!g.kids || o.own) return '';
    const now = beats(o.v, g.kids.now), i = o.y.findIndex((v, k) => beats(v, g.kids.y[k])), late = beats(o.y[2], g.kids.y[2]);
    return now ? (o.y[2] == null ? 'Beats your U19s now' : late ? 'Beats your U19s, now and later' : 'Beats your U19s now, not later') : i >= 0 ? `Beats your U19s in ${SC_YEARS[i]} year${SC_YEARS[i] > 1 ? 's' : ''}` : 'Not above your best U19';
  };

  // every scouted player
  const all = SCOUT.players.map(p => {
    const own = atClub(p.name), {gs, moved} = placeOf(p);
    const spots = gs.map(g => {
      const o = project({p, g, own, moved, v: slotScore(p, g.code, g.role)});
      o.gain = Math.round(o.v) - (g.st ? Math.round(g.st.v) : 0);
      const i = g.st ? o.y.findIndex((v, k) => beats(v, g.sty[k])) : -1;
      const now = scoutVerdict({gain: o.gain, depth: o.v - (g.bk ? g.bk.v : 0)}, p);
      o.pass = i;
      o.vd = own || o.gain >= -3 || i < 0 ? now : [`Passes starter in ${SC_YEARS[i]} year${SC_YEARS[i] > 1 ? 's' : ''}`, 'G'];
      g.rows.push(o);
      return o;
    });
    return {p, own, at: spots, best: spots.reduce((a, o) => !a || o.gain > a.gain ? o : a, null)};
  });
  const buy = all.filter(r => !r.own && r.best), ups = buy.filter(r => r.best.gain >= 2), later = buy.filter(r => r.best.gain < 2 && r.at.some(o => o.pass >= 0));
  const top = [...buy].sort((a, b) => b.best.gain - a.best.gain)[0], hi = r => Math.max(...r.at.map(o => o.y[2] ?? -1)), star = [...buy].sort((a, b) => hi(b) - hi(a))[0];
  const starAt = star && star.at.find(o => o.y[2] === hi(star));
  tiles('#sc-tiles', [
    ['Scouted players', all.length, esc(snap.label)],
    ['Upgrades now', ups.length, 'better than your starter today'],
    ['Ahead of your starter later', later.length, 'projected to pass him within 5 years'],
    top && ['Biggest gain now', `${short(top.p.name)} ${signed(top.best.gain)}`, `${top.best.g.lab}, against ${esc(top.best.g.st ? short(top.best.g.st.p.name) : 'nobody')}`],
    starAt && ['Highest in 5 years', `${short(star.p.name)} ${Math.round(starAt.y[2])}`, `${starAt.g.lab}, now ${Math.round(starAt.v)} at ${star.p.ageN}`]
  ]);
  $('#sc-note').innerHTML = (snap.sample ? '<b>This is a sample list of fictional players.</b> Import your own on the <a href="#import">Import</a> page. ' : '') +
    `Scouted players in the depth of your ${esc(ui.formation)}, slot by slot. Change the formation or roles on <a href="#xi">Best XI</a>.`;
  if (S.scgrp !== 'ALL' && !G.some(g => g.key === S.scgrp)) S.scgrp = 'ALL';
  $('#sc-grp').innerHTML = `<option value="ALL">All positions</option>${G.map(g => `<option value="${g.key}"${g.key === S.scgrp ? ' selected' : ''}>${g.lab}: ${esc(namesOnce(g.role).toLowerCase())}</option>`).join('')}`;
  $('#sc-ctl').hidden = $('#sc-key').hidden = false;
  $('#sc-u19l').hidden = !kids.length; $('#sc-u19k').hidden = !showKids;
  $('#sc-go').hidden = !sl.length; $('#sc-go').textContent = `See your Best XI with ${sl.length} shortlisted`;

  const hasInt = SCOUT.info.meta.has('interest'), want = hasInt ? ui.scInt || '' : '';
  $('#sc-intl').hidden = !hasInt; $('#sc-int').value = want;
  const q = fold(S.scq.trim()), filtered = !!q || S.scup || !!S.scage || !!want;
  const keep = o => (!want || keenOn(o.p) >= (want === 'yes' ? 1 : 0)) && (!q || [o.p.name, o.p.posStr, o.p.nation, o.p.club].some(v => fold(v).includes(q))) && (!S.scage || (o.p.ageN != null && o.p.ageN <= +S.scage)) && (!S.scup || o.gain >= -3 || o.pass >= 0);
  const K = {name: o => o.p.name.toLowerCase(), age: o => o.p.ageN, now: o => o.v, y1: o => o.y[0], y3: o => o.y[1], y5: o => o.y[2], gain: o => o.gain, value: o => o.p.valueN, wage: o => o.p.wageN, exp: o => o.p.expK};
  const k = K[S.scs.k] || K.now, d = S.scs.d;
  const order = (a, b) => { const x = k(a), y = k(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * d; };
  const has = c => SCOUT.info.meta.has(c), money = has('value') || has('wage'), exp = has('expires');
  const th = (k, l, c = '') => `<th${c ? ` class="${c}"` : ''}><button data-scs="${k}"${S.scs.k === k ? ` aria-sort="${d > 0 ? 'ascending' : 'descending'}"` : ''}>${l}${S.scs.k === k ? (d > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
  const head = `<colgroup><col class="w-n"><col class="w-a"><col class="w-g"><col class="w-g"><col class="w-g"><col class="w-g"><col class="w-d"><col class="w-v">${money ? '<col class="w-m">' : ''}${exp ? '<col class="w-e">' : ''}<col class="w-c"></colgroup>
    <thead><tr>${th('name', 'Player')}${th('age', 'Age')}${th('now', 'Now', 'c')}${th('y1', '1 year', 'c')}${th('y3', '3 years', 'c')}${th('y5', '5 years', 'c')}${th('gain', 'Gain now', 'c')}<th>Verdict</th>${money ? th('value', 'Value and wage') : ''}${exp ? th('exp', 'Expires') : ''}<th><span class="sr">Compare</span></th></tr></thead>`;
  const chip = (v, beat, tip) => `<td class="c">${v == null ? '<span class="mut">–</span>' : `<span class="fit ${fc(v)}${beat ? ' top' : ''}"${tip ? ` title="${tip}"` : ''}>${Math.round(v)}</span>`}</td>`;
  const row = (g, o) => {
    const p = o.p, mine = !!o.tag, kid = mine && showKids && isKid.has(p), tag = mine ? o.tag[0].toLowerCase() + o.tag.slice(1) : '', sub = mine ? (kid ? `U19 · ${tag}` : `Your ${tag}`) : [p.posStr, p.club].filter(Boolean).map(esc).join(' · ');
    const cmp = mine || !g.st ? '' : `<button data-scmp="${esc(JSON.stringify([...new Set([pk(p), pk(g.st.p), g.kid ? pk(g.kid) : g.bk?.p.name].filter(Boolean))]))}" aria-label="Compare ${esc(p.name)} with your players here">Compare</button>`;
    return `<tr${mine ? ` class="own${kid ? ' kid' : ''}"` : ''}><td><div class="sc-n">${mine || o.own ? '<i></i>' : `<input type="checkbox" data-sl="${esc(p.name)}" data-g="${g.key}"${on.has(p.name) ? ' checked' : ''} aria-label="Shortlist ${esc(p.name)}">`}<span><button class="lnk" data-p="${esc(pk(p))}">${esc(p.name)}</button>${sub ? `<small>${sub}</small>` : ''}${o.moved ? '<small class="sc-mv">would need retraining here</small>' : ''}</span></div></td>
      <td>${esc(p.age || '–')}</td>${chip(o.v, !mine && beats(o.v, g.st?.v))}${o.y.map((v, i) => chip(v, !mine && beats(v, g.sty[i]), v == null ? '' : `Range ${o.range[i]}`)).join('')}
      <td class="c">${mine ? '' : `<span class="${gainCls(o.gain)}">${signed(o.gain)}</span>`}</td><td>${mine ? '' : `<span class="verdict v-${o.vd[1]}">${o.vd[0]}</span>${kidTxt(g, o) ? `<small>${kidTxt(g, o)}</small>` : ''}${p.interest ? `<small>Interest: ${esc(p.interest.toLowerCase())}</small>` : ''}`}</td>
      ${money ? `<td>${esc(p.value || '')}${p.wage ? `<small>${esc(p.wage)}</small>` : ''}</td>` : ''}${exp ? `<td>${esc(p.expires || '')}</td>` : ''}<td>${cmp}</td></tr>`;
  };
  const CAP = 40, cols = 9 + money + exp;
  let hits = 0;
  $('#sc-body').innerHTML = G.filter(g => S.scgrp === 'ALL' || g.key === S.scgrp).map(g => {
    const L = g.rows.filter(keep).sort(order), shown = S.scall[g.key] ? L : L.slice(0, CAP), up = L.filter(o => !o.own && o.gain >= 2).length;
    if (filtered && !L.length) return '';
    hits += L.length;
    return `<section class="card sc-g"><header><div><h3>${g.lab}</h3><span>${g.role.filter((r, i) => !i || r.name !== g.role[0].name).map(r => roleLink(r)).join(' · ')}</span></div><span class="mut">${L.length} scouted${up ? ` · <b class="gain-up">${up} upgrade${up > 1 ? 's' : ''}</b>` : ''}</span></header>
      <div class="scroll frame"><table class="pin sc-t">${head}<tbody>${[...g.own, ...shown].sort(order).map(o => row(g, o)).join('')}${L.length ? '' : `<tr><td colspan="${cols}" class="mut">No scouted players for this position.</td></tr>`}</tbody></table></div>
      ${L.length > shown.length ? `<p><button data-scmore="${g.key}">Show all ${L.length} scouted players</button></p>` : ''}</section>`;
  }).join('') + (filtered && !hits ? emptyBox('No scouted players match', 'Try a higher age limit, another position, any interest or a shorter search.', '<button id="sc-reset">Clear filters</button>') : '');

  // the Best XI with the shortlisted players added to the squad
  $('#sc-xi').hidden = !sl.length;
  if (!sl.length) { $('#sc-pitch').innerHTML = $('#sc-short').innerHTML = ''; return; }
  const add = sl.map(n => SCOUT.byName.get(n)), xi2 = computeXI(undefined, undefined, null, [...available(), ...add]);
  $('#sc-pitch').innerHTML = pitchHTML(xi2, new Set(), -1, false);
  const ins = xi2.slots.filter(s => s.p?.scout), out = add.filter(p => !ins.some(s => s.p === p)), dv = xi2.avg - xi.avg;
  const now = new Set(xi2.slots.map(s => s.p)), drop = xi.slots.map(s => s.p).filter(p => p && !now.has(p));
  $('#sc-short').innerHTML = `<p>Average role fit <b>${Math.round(xi.avg)}</b> → <b>${Math.round(xi2.avg)}</b> <span class="${gainCls(dv)}">${signed(dv)}</span></p>
    ${ins.length ? `<ul class="adv">${ins.map(s => { const was = xi.slots[s.i]; return `<li>${slotTag(s)}: <button class="lnk" data-p="${esc(pk(s.p))}">${esc(s.p.name)}</button> <span class="fit ${fc(s.s)}">${Math.round(s.s)}</span> <span class="mut">in place of ${was.p ? `${esc(was.p.name)} (${Math.round(was.s)})` : 'nobody'}</span></li>`; }).join('')}</ul>` : '<p class="note">None of them would make the XI today.</p>'}
    ${drop.length ? `<p>Drop out of the XI: ${drop.map(p => `<button class="lnk" data-p="${esc(p.name)}">${esc(p.name)}</button>`).join(', ')}.</p>` : ''}
    ${out.length ? `<p class="note">Shortlisted but not in the XI: ${out.map(p => esc(p.name)).join(', ')}.</p>` : ''}
    <p class="note">Ringed players on the pitch are from the scouting list.</p>
    <p><button id="sc-clear">Clear shortlist</button></p>`;
}

/* ---------- youth development ---------- */
const devRate = age => DEV.curve[Math.max(15, Math.min(33, Math.floor(age)))] ?? 0;
/* Fit after t years from age a, starting at f, growing m times the usual rate (declines are not scaled) */
function devProject(f, a, t, m) {
  for (let s = 0; s < t - 1e-9; s += .5) { const g = devRate(a + s) / 2; f += g > 0 ? g * m * Math.max(0, Math.min(1, (100 - f) / 40)) : g; }
  return f;
}
function devFactors(p) {
  const f = [], per = p.personality || '';
  let m = 1;
  const hit = DEV.persona.find(([re]) => re.test(per));
  if (hit) { m *= hit[1]; f.push([hit[1] > 1, `${per} personality: grows ${hit[1] > 1 ? 'faster' : 'slower'} than usual`]); }
  if (p.a.Det != null) {
    if (p.a.Det >= 15) { m *= 1.1; f.push([true, `Determination ${p.a.Det}`]); }
    else if (p.a.Det <= 6) { m *= .9; f.push([false, `Determination ${p.a.Det}`]); }
  }
  let stars = false;
  if (p.ab != null && p.pt != null) {
    const h = p.pt > 5 ? (p.pt - p.ab) / 20 : p.pt - p.ab;
    stars = true; m *= Math.max(.35, Math.min(1.6, .4 + .5 * h));
    f.push([h >= 1, h <= 0 ? 'already at his potential' : `${r1(h)} star${h === 1 ? '' : 's'} of potential still to come`]);
  }
  if (p.ageN != null && p.ageN < DEV.peak) f.push([p.ageN <= 19, `${p.ageN} years old: about ${DEV.peak - p.ageN} years of growth left`]);
  const mins = minutesOf(p);
  if (p.ageN >= 18 && mins != null && mins < 450) f.push([false, `${mins} minutes this season: from 18, game time matters for development`]);
  return {m, f, stars};
}
const SPREAD = stars => stars ? [.75, 1.3] : [.55, 1.5];
function devOutlook(p, xi) {
  const a = p.ageN, top = rolesFor(p)[0];
  if (a == null || !top) return null;
  const {m, f, stars} = devFactors(p), sp = SPREAD(stars);
  const H = Math.max(3, Math.min(8, DEV.peak - a)), peakT = Math.max(0, DEV.peak - a), now = top.v;
  const pk = [devProject(now, a, peakT, m * sp[0]), devProject(now, a, peakT, m), devProject(now, a, peakT, m * sp[1])];
  // first-team slots he could fill: positions he plays, or next to them while he is young enough to retrain
  const cand = xi.slots.filter(s => (s.code === 'GK') === p.gk && (!p.pos.size || p.pos.has(s.code) || (a <= 20 && [...p.pos].some(c => posDistance(c, s.code) === 1))));
  let best = null;
  const key = o => [o.tS ?? 99, o.tR ?? 99, -o.v0];
  const less = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
  for (const s of cand) {
    const v0 = slotFit(p, s.role), mine = s.p === p, st = mine ? null : s.p, bk = s.back.find(o => o.p !== p);
    const tgtS = t => st ? devProject(s.s, st.ageN ?? 27, t, 1) : null, tgtB = t => bk ? devProject(bk.s, bk.p.ageN ?? 27, t, 1) : null;
    let tS = mine || !st ? 0 : null, tR = mine || !bk ? 0 : null;
    for (let t = 0; t <= H + 1e-9 && (tS == null || tR == null); t += .5) {
      const v = devProject(v0, a, t, m);
      if (tR == null && v >= tgtB(t)) tR = t;
      if (tS == null && v >= tgtS(t)) tS = t;
    }
    if (tS != null && (tR == null || tR > tS)) tR = tS;
    const o = {s, v0, mine, retrain: p.pos.size > 0 && !p.pos.has(s.code), st, bk, tS, tR, tgtS, tgtB};
    if (!best || less(key(o), key(best))) best = o;
  }
  const v = pk[1], avg = xi.avg;
  const verdict = v >= avg + 7 ? ['Future star', 'G'] : v >= avg - 1 ? ['Future starter', 'G'] : v >= avg - 7 ? ['Squad player', 'P'] : ['Below first-team level', 'U'];
  const loan = a >= 18 && best && !best.mine && (best.tR == null || best.tR >= 1.5);
  return {a, m, f, stars, sp, H, now, top, pk, peakAge: a + peakT, best, verdict, loan};
}
const halfAge = x => `${Math.floor(x)}${x % 1 ? '½' : ''}`;
const etaTxt = (t, a) => t == null ? 'Not before his peak' : t === 0 ? 'Now' : `${t === .5 ? 'Half a season' : `${Math.floor(t)}${t % 1 ? '½' : ''} season${t > 1 ? 's' : ''}`}`;
/* Roles to grow into: attributes projected to his peak, trainable ones growing most */
function devRoles(p, o) {
  const G = Math.max(0, (o.pk[1] - o.now) / 5), young = o.a <= 20, pa = {};
  for (const [k, v] of Object.entries(p.a)) pa[k] = v == null ? v : Math.min(20, v + G * (DEV.innate.includes(k) ? (young ? .5 : .15) : 1.15));
  const codes = new Set(p.pos.size ? [...p.pos] : CODES);
  if (o.a <= 21) for (const c of [...codes]) (NEAR[c] || []).forEach(x => codes.add(x));
  return ROLES.filter(r => ofPhase(r) && isGKRole(r) === p.gk && r.pos.some(c => codes.has(c)))
    .map(r => ({r, now: fit(p, r), peak: fitA(pa, r), plays: !p.pos.size || r.pos.some(c => p.pos.has(c))}))
    .filter(x => x.now != null && x.peak != null).sort((x, y) => (y.peak - (y.plays ? 0 : 1.5)) - (x.peak - (x.plays ? 0 : 1.5))).slice(0, 3)
    .map(x => ({...x, train: x.r.key.filter(k => !DEV.innate.includes(k) && p.a[k] != null).sort((u, w) => p.a[u] - p.a[w]).slice(0, 3),
      strong: [...new Set([...x.r.key, ...x.r.pref])].filter(k => DEV.innate.includes(k) && p.a[k] >= 14)}));
}
/* Projection chart: his rating in his best first-team slot, with the starter and back-up he has to pass */
let DVP = null;
function devChart(o, p) {
  const b = o.best, a = o.a, base = b ? b.v0 : o.now, P = [];
  for (let t = 0; t <= o.H + 1e-9; t += .5) P.push({t, v: devProject(base, a, t, o.m), lo: devProject(base, a, t, o.m * o.sp[0]), hi: devProject(base, a, t, o.m * o.sp[1]), s: b?.st ? b.tgtS(t) : null, k: b?.bk ? b.tgtB(t) : null});
  const vals = P.flatMap(q => [q.lo, q.hi, q.s, q.k]).filter(v => v != null);
  const y0 = Math.floor((Math.min(...vals) - 2) / 5) * 5, y1 = Math.ceil((Math.max(...vals) + 2) / 5) * 5;
  const W = 600, Hh = 240, L = 34, R = 130, T = 12, B = 30;
  const X = t => L + t / o.H * (W - L - R), Y = v => T + (y1 - v) / (y1 - y0) * (Hh - T - B), f1 = n => n.toFixed(1);
  const path = k => P.map((q, i) => `${i ? 'L' : 'M'}${f1(X(q.t))},${f1(Y(q[k]))}`).join('');
  const band = `M${P.map(q => `${f1(X(q.t))},${f1(Y(q.hi))}`).join('L')}L${[...P].reverse().map(q => `${f1(X(q.t))},${f1(Y(q.lo))}`).join('L')}Z`;
  let g = '';
  for (let v = y0; v <= y1; v += 5) g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text x="${L - 6}" y="${f1(Y(v) + 4)}" text-anchor="end">${v}</text>`;
  for (let t = 0; t <= o.H; t++) g += `<text x="${f1(X(t))}" y="${Hh - 10}" text-anchor="middle">${a + t}</text>`;
  const last = P[P.length - 1], labs = [[last.v, short(p.name), 'lbl'], ...(b?.st ? [[last.s, `Starter: ${short(b.st.name)}`, 'lbs']] : []), ...(b?.bk ? [[last.k, `Back-up: ${short(b.bk.p.name)}`, 'lbs']] : [])]
    .map(([v, txt, c]) => ({y: Y(v), txt, c})).sort((u, w) => u.y - w.y);
  for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 14) labs[i].y = labs[i - 1].y + 14;
  const mk = b && b.tS > 0 ? `<circle class="dvmk" cx="${f1(X(b.tS))}" cy="${f1(Y(devProject(base, a, b.tS, o.m)))}" r="5"><title>Passes the starter at ${halfAge(a + b.tS)}</title></circle>` : '';
  DVP = {P, X, Y, W, L, R, T, B, Hh, H: o.H, a, name: short(p.name), st: b?.st && short(b.st.name), bk: b?.bk && short(b.bk.p.name)};
  return `<div class="dvchart"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Projected rating by age, from ${Math.round(base)} now to ${Math.round(last.v)} at ${a + o.H}">${g}
    <path class="dvband" d="${band}"/>${b?.bk ? `<path class="dvbk" d="${path('k')}"/>` : ''}${b?.st ? `<path class="dvst" d="${path('s')}"/>` : ''}<path class="dvline" d="${path('v')}"/>${mk}
    ${labs.map(l => `<text class="${l.c}" x="${W - R + 8}" y="${f1(l.y + 4)}">${esc(l.txt)}</text>`).join('')}
    <line class="dvx" x1="0" x2="0" y1="${T}" y2="${Hh - B}" hidden/><rect class="dvhit" x="${L}" y="${T}" width="${W - L - R}" height="${Hh - T - B}"/></svg><div class="wtip" id="dv-tip" hidden></div></div>`;
}
function devHTML(p) {
  if (p.ageN == null || p.ageN > DEV.maxAge) return '';
  const xi = computeXI(), o = devOutlook(p, xi);
  if (!o) return '';
  const b = o.best, R = devRoles(p, o), sl = b ? `${b.s.lab || b.s.code} ${roleLabel(b.s.role)}` : '';
  const facts = [['Now', `${Math.round(o.now)}`, o.top.r.name], ['Projected peak', `${Math.round(o.pk[1])}`, `${Math.round(o.pk[0])}–${Math.round(o.pk[2])} at ${o.peakAge}`],
    ['Ready to rotate', etaTxt(b?.tR), b ? (b.tR == null ? `${sl}` : b.tR ? `at ${halfAge(o.a + b.tR)} · ${sl}` : `already · ${sl}`) : ''], ['Ready to start', etaTxt(b?.tS), b ? (b.tS == null ? `${sl}` : b.tS ? `at ${halfAge(o.a + b.tS)} · ${sl}` : b.mine ? `starts · ${sl}` : `already · ${sl}`) : '']];
  const chart = b ? devChart(o, p) : '';
  const tbl = chart && `<details><summary>Projection by age</summary><div class="scroll"><table><thead><tr><th>Age</th><th>Projected</th><th>Range</th>${b?.st ? '<th>Starter</th>' : ''}${b?.bk ? '<th>Back-up</th>' : ''}</tr></thead><tbody>${DVP.P.filter(q => q.t % 1 === 0).map(q => `<tr><td>${o.a + q.t}</td><td>${Math.round(q.v)}</td><td>${Math.round(q.lo)}–${Math.round(q.hi)}</td>${b?.st ? `<td>${Math.round(q.s)}</td>` : ''}${b?.bk ? `<td>${Math.round(q.k)}</td>` : ''}</tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="card dev"><h3>Development outlook <span class="verdict v-${o.verdict[1]}">${o.verdict[0]}</span></h3>
    <div class="facts dvfacts">${facts.map(([k, v, s]) => `<div><span>${k}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join('')}</div>
    ${chart ? `<p class="note">His rating in ${esc(sl)}, the first-team slot he is closest to${b.retrain ? ' (a position next to his, so he would need retraining)' : ''}, against the players he has to pass there. The shaded band runs from a slower to a faster path.</p>${chart}${tbl}` : ''}
    <div class="grid2 dvgrid">
      <div><h4 class="th">What drives the estimate</h4><ul class="dvf">${o.f.map(([up, t]) => `<li><span class="${up ? 'gain-up' : 'gain-dn'}" aria-hidden="true">${up ? '+' : '−'}</span> ${esc(t)}</li>`).join('')}</ul>
        ${o.loan ? '<p class="note"><b>Loan?</b> He is at least 18 and over a season from your first team; a loan with regular games would help him develop.</p>' : ''}</div>
      <div><h4 class="th">Develop him as</h4><div class="tlist">${R.map((x, i) => `<article class="tc mini"><div class="tc-h"><b>${esc(x.r.name)}</b><span class="conf ${x.plays ? 'c-high">plays there' : 'c-medium">needs retraining'}</span></div>
        <div class="tc-fit">${x.r.pos.join(', ')} · now ${Math.round(x.now)}, projected ${Math.round(x.peak)}${i === 0 ? ' · best long-term fit' : ''}</div>
        ${x.train.length ? `<p class="tc-d">Train: ${x.train.map(k => `${FULL[k]} ${p.a[k]}`).join(' · ')}</p>` : ''}${x.strong.length ? `<p class="tc-r">Natural strengths for it: ${x.strong.map(k => `${FULL[k]} ${p.a[k]}`).join(' · ')}</p>` : ''}</article>`).join('')}</div></div>
    </div>
    <details><summary>How the projection works</summary><ul>${DEV.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>
    <p class="src">Sources: ${srcLinks(DEV.src)}</p></div>`;
}
const dvTip = e => {
  const c = e.target.closest?.('.dvchart'), tip = $('#dv-tip');
  if (!tip) return;
  const svg = c?.querySelector('svg'), x = svg?.querySelector('.dvx');
  if (!c || !DVP) { tip.hidden = true; document.querySelectorAll('.dvx').forEach(l => l.setAttribute('hidden', '')); return; }
  const r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * DVP.W;
  const t = Math.max(0, Math.min(DVP.H, Math.round((vx - DVP.L) / (DVP.W - DVP.L - DVP.R) * DVP.H * 2) / 2)), q = DVP.P.find(z => z.t === t);
  if (!q) return;
  x.removeAttribute('hidden'); x.setAttribute('x1', DVP.X(t)); x.setAttribute('x2', DVP.X(t));
  tip.innerHTML = `<b>Age ${halfAge(DVP.a + t)}</b><span>${esc(DVP.name)}: ${Math.round(q.v)} <span class="mut">(${Math.round(q.lo)}–${Math.round(q.hi)})</span></span>${q.s != null ? `<span>Starter ${esc(DVP.st)}: ${Math.round(q.s)}</span>` : ''}${q.k != null ? `<span>Back-up ${esc(DVP.bk)}: ${Math.round(q.k)}</span>` : ''}`;
  tip.hidden = false;
  const px = DVP.X(t) / DVP.W * r.width;
  tip.style.left = `${Math.min(r.width - 190, Math.max(0, px + 12))}px`; tip.style.top = `${Math.max(0, DVP.T / DVP.Hh * r.height)}px`;
};
document.addEventListener('pointermove', dvTip);

/* ---------- positions on the player page ---------- */
const POSXY = {GK: [50, 90], DL: [14, 72], DC: [50, 75], DR: [86, 72], WBL: [12, 58], DM: [50, 60], WBR: [88, 58], ML: [12, 44], MC: [50, 45], MR: [88, 44], AML: [15, 28], AMC: [50, 30], AMR: [85, 28], ST: [50, 12]};
const POSNAME = {GK: 'Goalkeeper', DL: 'Left back', DC: 'Centre-back', DR: 'Right back', WBL: 'Left wing-back', WBR: 'Right wing-back', DM: 'Defensive midfield', ML: 'Left midfield', MC: 'Central midfield', MR: 'Right midfield', AML: 'Left attacking midfield', AMC: 'Attacking midfield', AMR: 'Right attacking midfield', ST: 'Striker'};
const posRoles = (p, code, phase) => ROLES.filter(r => ofPhase(r, phase) && r.pos.includes(code) && isGKRole(r) === p.gk).map(r => ({r, v: fit(p, r)})).filter(o => o.v != null).sort((a, b) => b.v - a.v);
const roleRow = (o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span><b class="rcd">${o.r.ab}</b> ${roleLink(o.r)}</span><div class="trk"><i style="width:${barW(o.v)}%"></i></div><b>${Math.round(o.v)}</b></div>`;
function posPitchHTML(p) {
  if (S.plPosFor !== p.id) { S.plPos = null; S.plPosFor = p.id; }
  const best = Object.fromEntries(CODES.map(c => [c, posRoles(p, c)[0]?.v ?? null]));
  const natTop = Math.max(0, ...CODES.filter(c => p.pos.has(c)).map(c => best[c] ?? 0));
  if (!S.plPos || best[S.plPos] == null) S.plPos = CODES.filter(c => best[c] != null).sort((x, y) => (p.pos.has(y) - p.pos.has(x)) || best[y] - best[x])[0];
  return PITCH + CODES.map(c => {
    const v = best[c], nat = p.pos.has(c), could = !nat && v != null && natTop > 0 && v >= natTop - 3;
    const cls = v == null ? 'off' : nat ? 'nat' : could ? 'could' : 'weak';
    return `<button class="pp ${cls}${c === S.plPos ? ' sel' : ''}" style="left:${POSXY[c][0]}%;top:${POSXY[c][1]}%" data-ppos="${c}"${v == null ? ' disabled' : ''} aria-pressed="${c === S.plPos}" aria-label="${POSNAME[c]}: best role fit ${v == null ? 'none' : Math.round(v)}${nat ? ', plays here' : could ? ', attributes fit, needs retraining' : ''}"><span class="dot ${fc(v)}">${v == null ? '–' : Math.round(v)}</span><span class="pc">${c}</span></button>`;
  }).join('');
}
function posRolesHTML(p) {
  const c = S.plPos;
  if (!c) return '<p class="note">No roles to show.</p>';
  const nat = p.pos.has(c), dist = p.pos.size ? Math.min(...[...p.pos].map(x => posDistance(x, c))) : 0;
  const ip = posRoles(p, c), oop = PHASED ? posRoles(p, c, 'oop') : [];
  return `<h3>${POSNAME[c]} <span class="mut">(${c})</span></h3><p class="note">${nat ? 'He plays here.' : dist === 1 ? 'He does not play here yet. It is next to a position he plays, so retraining is realistic.' : 'He does not play here, and it is far from his positions.'}</p>
    <h4 class="th">${PHASED ? 'In possession' : 'Roles'}</h4>${ip.map(roleRow).join('')}${oop.length ? `<h4 class="th">Out of possession</h4>${oop.map(roleRow).join('')}` : ''}`;
}

/* ---------- extra export columns: morale, happiness, hierarchy, squad status, match stats ---------- */
const xcol = (p, re) => { const k = Object.keys(p.x || {}).find(h => re.test(h.trim())); if (k == null) return null; const v = String(p.x[k]).trim(); return v === '' || v === '-' || /^n\/?a$/i.test(v) ? null : v; };
const xnum = (p, re) => { const v = xcol(p, re); if (v == null) return null; const n = parseFloat(v.replace(',', '.')); return isNaN(n) ? null : n; };
const hasCol = (ps, re) => ps.some(p => Object.keys(p.x || {}).some(h => re.test(h.trim())));
/* FM's Inf column: short status codes such as Inj (injured), Ban (suspended), Unh (unhappy), Wnt (wanted by other clubs) */
const infOf = p => new Set(String(p.inf || '').split(/[\s,\/]+/).map(c => c.toLowerCase()).filter(Boolean));
const INF = {inj: 'injured', ban: 'suspended', sus: 'suspended', yel: 'close to a ban for yellow cards', unh: 'unhappy', wnt: 'wanted by other clubs', lst: 'transfer listed', loa: 'listed for loan'};
/* Yearly salary raise clause: "10%" -> 0.1 */
const raiseOf = p => { const v = xcol(p, /yearly (salary|wage) (raise|rise)/i), n = v && parseFloat(v.replace(',', '.')); return n > 0 ? n / 100 : 0; };
const C_MOR = /^morale$/i, C_HAP = /playing time happiness|^happiness$/i, C_HIE = /^(hierarchy|squad hierarchy)$/i, C_APP = /^(appearances|apps)$/i, C_GLS = /^(goals|gls)$/i, C_AST = /^(assists|ast)$/i,
  C_RAT = /^(av(erage|g)?\.?\s*)?rat(ing)?$/i, C_POM = /^(player of the match|pom|potm)$/i, C_MIS = /games missed in a row/i, C_MIN = /^(minutes|mins|minutes played)$/i,
  C_SST = /^(squad status|playing time|agreed playing time)$/i, C_CON = /^(condition|fitness)$/i, C_SHP = /sharpness/i;
const MORALE = ['abysmal', 'extremely poor', 'very poor', 'poor', 'fairly poor', 'okay', 'fairly okay', 'fair', 'fairly good', 'quite good', 'good', 'really good', 'very good', 'extremely good', 'excellent', 'superb', 'perfect'];
const moraleOf = p => { const v = xcol(p, C_MOR); if (!v) return null; const i = MORALE.indexOf(v.toLowerCase()); return {t: v, i, g: i < 0 ? 'mid' : i <= 4 ? 'low' : i <= 7 ? 'mid' : 'high'}; };
const HAPPY = ['alienated', 'very unhappy', 'unhappy', 'disappointed', 'concerned', 'satisfied', 'happy', 'very happy', 'delighted'];
const happyOf = p => { const v = xcol(p, C_HAP); if (!v) return null; const i = HAPPY.indexOf(v.toLowerCase()); return {t: v, i, bad: i >= 0 && i <= 4}; };
const HIER = {'team leader': 3, 'highly influential player': 2, 'highly influential': 2, 'influential player': 1, 'influential': 1, 'others': 0, 'other': 0};
const hierOf = p => { const v = xcol(p, C_HIE); if (!v) return null; const i = HIER[v.toLowerCase()]; return i == null ? null : {t: v, i}; };
/* Squad status he was promised: 3 expects to start, 2 rotation, 1 a prospect, 0 not needed */
const statusOf = p => { const v = xcol(p, C_SST); if (!v) return null; const i = /star|key|first team|regular starter|important/i.test(v) ? 3 : /squad|rotation|impact|backup|back-up/i.test(v) ? 2 : /prospect|youngster|developing|emergency/i.test(v) ? 1 : /fringe|not needed|surplus/i.test(v) ? 0 : null; return i == null ? null : {t: v, i}; };
const appsOf = p => { const v = xcol(p, C_APP), m = v && v.match(/(\d+)(?:\s*\((\d+)\))?/); return m ? {st: +m[1], sub: +(m[2] || 0)} : null; };
const ratingOf = p => xnum(p, C_RAT), goalsOf = p => xnum(p, C_GLS), assistsOf = p => xnum(p, C_AST), potmOf = p => xnum(p, C_POM), missedOf = p => xnum(p, C_MIS);
const pctOf = (p, re) => { const v = xcol(p, re); if (!v) return null; const n = parseFloat(v); return isNaN(n) ? null : n; };
const heightCm = p => { const s = String(p.height || xcol(p, /^height$/i) || ''); let m = s.match(/(\d)[.,](\d{2})\s*m/); if (m) return +m[1] * 100 + +m[2]; m = s.match(/(\d{3})\s*cm/); if (m) return +m[1]; m = s.match(/(\d)\s*'\s*(\d{1,2})/); return m ? Math.round((+m[1] * 12 + +m[2]) * 2.54) : null; };
const BADPERS = DEV.persona[0][0], persMult = p => (DEV.persona.find(([re]) => re.test(p.personality || '')) || [0, 1])[1];
const plink = p => `<button class="lnk" data-p="${esc(pk(p))}">${esc(p.name)}</button>`;
const missingCols = names => `<p class="note">Your export has no ${listAnd(names)} column${names.length > 1 ? 's' : ''}. Add ${names.length > 1 ? 'them' : 'it'} to your FM view to see this.</p>`;

/* Each player's standing in the Best XI: starter, first or second back-up somewhere, or fringe */
function standing(xi) {
  const M = new Map(), rank = {starter: 0, backup: 1, backup2: 2};
  for (const s of xi.slots) {
    if (s.p) M.set(s.p, {k: 'starter', s, lab: `Starts at ${s.lab || s.code}`});
    s.back.forEach((b, i) => { const k = i ? 'backup2' : 'backup', cur = M.get(b.p); if (!cur || rank[k] < rank[cur.k]) M.set(b.p, {k, s, lab: `${i ? 'Second' : 'First'} back-up at ${s.lab || s.code}`}); });
  }
  return p => M.get(p) || {k: 'fringe', lab: 'Not in the top two anywhere'};
}
const STAND_TAG = {starter: ['Starter', 'G'], backup: ['Back-up', 'P'], backup2: ['Second back-up', 'N'], fringe: ['Fringe', 'U']};
/* The current season ends at the earliest contract end in the export (contracts run to the summer) */
function seasonEnd(ps) {
  const ks = ps.map(p => p.expK).filter(Boolean).sort((a, b) => a - b);
  if (!ks.length) return null;
  return Math.floor(ks[0] / 1e4) + (ks[0] % 1e4 > 700 ? 1 : 0);
}
const contractWhen = (p, end) => end == null || !p.expK ? null : p.expK <= end * 1e4 + 700 ? 0 : p.expK <= (end + 1) * 1e4 + 700 ? 1 : 2;

/* ---------- squad planning ---------- */
/* When a young player's projected fit in slot s passes the (also projected) starter */
function slotEta(p, s, a, m, H) {
  const v0 = slotFit(p, s.role);
  if (!v0) return {tS: null, v0: 0};
  if (!s.p || s.p === p) return {tS: 0, v0};
  for (let t = 0; t <= H + 1e-9; t += .5) if (devProject(v0, a, t, m) >= devProject(s.s, s.p.ageN ?? 27, t, 1)) return {tS: t, v0};
  return {tS: null, v0};
}
function successorFor(s, young) {
  let b = null;
  for (const q of young) {
    if (q === s.p || q.ageN == null || (s.code === 'GK') !== q.gk) continue;
    if (q.pos.size && !q.pos.has(s.code) && ![...q.pos].some(c => posDistance(c, s.code) === 1)) continue;
    const e = slotEta(q, s, q.ageN, devFactors(q).m, Math.max(3, Math.min(8, DEV.peak - q.ageN)));
    if (e.tS != null && (!b || e.tS < b.e.tS || (e.tS === b.e.tS && e.v0 > b.e.v0))) b = {q, e};
  }
  return b;
}
function buyProfile(s, xi) {
  const r = s.role[0], T = Math.max(12, Math.min(18, Math.ceil((xi.avg + 3) / 5)));
  const phys = Object.entries(ENGINE[engineGroup(r.pos[0])].w).filter(([a, w]) => w >= 2 && !r.key.includes(a)).map(([a]) => a);
  const parts = [...r.key.map(a => `${FULL[a]} ${T}+`), ...phys.map(a => `${FULL[a]} ${Math.max(12, T - 1)}+`)];
  return {r, T, txt: `${s.lab || s.code} · ${r.name} · ${parts.join(', ')} · age 26 or under`};
}
function contractAdvice(p, ctx) {
  const {st, end, wm, xi, medV} = ctx, sd = st(p), w = contractWhen(p, end), age = p.ageN ?? 26;
  const imp = sd.k === 'starter' || sd.k === 'backup';
  const dv = age <= DEV.maxAge ? devOutlook(p, xi) : null, prospect = dv && dv.verdict[1] === 'G';
  const fair = wm?.fair(p), basic = wm && p.wageN != null && p.wageN < wm.floor, ratio = fair && p.wageN && !basic ? p.wageN / fair : null;
  if (w === 0 || w === 1) {
    const when = w ? 'next season' : 'this season';
    if (imp && age >= 31) return ['Renew for a year', 'P', `important, but at ${age} keep it short; contract ends ${when}`];
    if (imp || prospect) return ['Renew now', 'G', `${prospect && !imp ? 'one of your best prospects' : 'a key player'}${ratio && ratio < 1 / 1.2 ? ' and underpaid, so renew before he asks for more' : ''}; contract ends ${when}`];
    if (age >= 28 || !(p.valueN > medV)) return ['Let him go', 'U', `not needed and little resale value; contract ends ${when}`];
    return ['Sell now', 'U', `not needed and his value falls as the contract runs down (ends ${when})`];
  }
  const rs = raiseOf(p), yrs = p.expY && end != null ? Math.max(0, p.expY - end) : 0, grow = rs && yrs ? ` and his ${Math.round(rs * 100)}% yearly raise takes it to ${r1d((1 + rs) ** yrs)}× by the end of his contract` : '';
  if (!imp && !prospect && ratio >= 1.5) return ['Sell or loan', 'U', `paid ${r1d(ratio)}× the fair wage for a ${sd.k === 'fringe' ? 'fringe' : 'back-up'} role${grow}`];
  if (!imp && !prospect && rs && ratio && ratio * (1 + rs) ** yrs >= 1.5) return ['Watch the wage', 'P', `not a regular, and his ${Math.round(rs * 100)}% yearly raise will make him ${r1d(ratio * (1 + rs) ** yrs)}× the fair wage by ${p.expY}`];
  if (sd.k === 'fringe' && age >= 23 && !prospect) return ['Surplus', 'P', 'not in your top two at any position'];
  return ['Keep', 'N', ''];
}
function renderPlan() {
  const P = DATA.players, xi = computeXI(), st = standing(xi), end = seasonEnd(P), u = wageUnit(P), wm = wageModel(P);
  const young = [...P.filter(p => p.ageN != null && p.ageN <= DEV.maxAge), ...(YOUTH ? YOUTH.players : [])];
  const vals = P.map(p => p.valueN).filter(v => v != null), medV = median(vals) ?? 0;
  const ctx = {st, end, wm, xi, medV};
  // depth and successors
  const cards = xi.slots.map(s => {
    const b0 = s.back[0], b1 = s.back[1], sc = successorFor(s, young), f = [];
    if (!s.p) f.push(['low', 'Nobody fits']);
    else if (!b0 || b0.s < s.s - 8) f.push(['low', b0 ? `Back-up is ${Math.round(s.s - b0.s)} points lower` : 'No back-up']);
    if (s.p?.ageN >= 30) f.push([s.p.ageN >= 32 ? 'low' : 'medium', `Starter is ${s.p.ageN}`]);
    const w = s.p ? contractWhen(s.p, end) : null;
    if (w === 0) f.push(['low', 'Starter\'s contract ends this season']); else if (w === 1) f.push(['medium', 'Starter\'s contract ends next season']);
    if (sc && sc.e.tS <= 2) f.push(['high', `Successor ready in ${sc.e.tS ? etaTxt(sc.e.tS).toLowerCase() : 'no time'}`]);
    if (s.side && footFit(s.p, s.side) < 0) f.push(['medium', `${footOf(s.p)}-footed on the ${s.side === 'L' ? 'left' : 'right'} side`]);
    const status = !s.p ? ['U', 'Nobody'] : !b0 || b0.s < s.s - 8 ? ['U', 'No cover'] : s.p.ageN >= 32 || w === 0 ? ['P', 'Plan ahead'] : ['G', 'Covered'];
    const row = (k, p, v) => `<div class="dpc-r"><span class="dpc-k">${k}</span>${p ? `<span class="dpc-n">${plink(p)}</span><span class="dpc-a" title="Age">${p.ageN ?? ''}</span><span class="fit ${fc(v)}">${Math.round(v)}</span>` : '<span class="dpc-n mut">Nobody</span>'}</div>`;
    return {s, f, html: `<article class="dpc"><header><div><b>${s.lab || s.code}</b><span>${s.role.filter((r, k) => !k || r.name !== s.role[0].name).map(r => roleLink(r)).join(' · ')}</span></div><span class="verdict v-${status[0]}">${status[1]}</span></header>
      <div class="dpc-rows">${row('Starter', s.p, s.s)}${row('Back-up', b0?.p, b0?.s)}${row('Next', b1?.p, b1?.s)}</div>
      <div class="dpc-s"><span class="dpc-k">Successor</span><span>${sc ? `${plink(sc.q)}<small>${sc.q.youth ? 'Youth team · ' : ''}${sc.q.ageN} · ${sc.e.tS ? `ready in ${etaTxt(sc.e.tS).toLowerCase()}` : 'ready now'}</small>` : '<span class="mut">None in sight</span>'}</span></div>
      ${f.length ? `<ul class="dpc-f">${f.map(([c, t]) => `<li class="f-${c}">${esc(t)}</li>`).join('')}</ul>` : ''}</article>`};
  });
  const nCover = cards.filter(c => c.f.some(x => /cover|back-up|Nobody/i.test(x[1]))).length, nOld = cards.filter(c => c.s.p?.ageN >= 30).length;
  // contracts
  const rows = P.map(p => ({p, sd: st(p), adv: contractAdvice(p, ctx), w: contractWhen(p, end), fair: wm?.fair(p)}));
  const ORD = {G: 0, P: 1, U: 2, N: 3};
  rows.sort((a, b) => (a.adv[0] === 'Keep') - (b.adv[0] === 'Keep') || (a.p.expK || 9e9) - (b.p.expK || 9e9) || ORD[a.adv[1]] - ORD[b.adv[1]]);
  const dec = rows.filter(r => r.adv[0] !== 'Keep');
  // committed wages after each summer
  const bill = [['Now', P.reduce((a, p) => a + (p.wageN || 0), 0)]];
  if (end != null) for (let y = end; y < end + 4; y++) bill.push([`After summer ${y}`, P.filter(p => p.expK && p.expK > y * 1e4 + 700).reduce((a, p) => a + (p.wageN || 0) * (1 + raiseOf(p)) ** (y - end + 1), 0)]);
  const bmax = Math.max(...bill.map(b => b[1]), 1);
  // selling and buying
  const sell = rows.filter(r => /Sell|Surplus|Let him go/.test(r.adv[0])).sort((a, b) => (b.p.valueN || 0) - (a.p.valueN || 0)).slice(0, 8);
  const weak = xi.slots.filter(s => !s.p || s.s < xi.avg - 3 || !s.back[0] || s.back[0].s < s.s - 8);
  const ending = rows.filter(r => r.w === 0).length;
  tiles('#plan-tiles', [
    ['No proper cover', nCover, `of ${xi.slots.length} positions in ${ui.formation}`, nCover ? 'warn' : ''],
    ['Starters aged 30 or more', nOld, 'plan their successors'],
    end && ['Contracts ending this season', ending, `summer ${end}`, ending ? 'warn' : ''],
    ['Contract decisions', dec.length, 'renew, sell or let go'],
    ['On the sell list', sell.length, 'surplus to your top two per slot']
  ]);
  $('#plan-body').innerHTML = `<h3 class="sech" style="margin-top:0">Depth and successors</h3><p class="note">Starter, the next two players and the young player (21 or under${YOUTH ? ', youth team included' : ''}) projected to pass the starter soonest. A back-up more than 8 points below the starter counts as no cover.</p>
    <div class="dpcgrid">${cards.map(c => c.html).join('')}</div>
    <div class="lead" style="margin-top:28px">
      <div class="col" style="order:2"><div class="card"><h3>Wage bill already committed</h3><p class="note">What you will still pay each season from contracts already signed, if nobody is renewed${P.some(p => raiseOf(p)) ? `, including yearly salary raises (${P.filter(p => raiseOf(p)).map(p => `${esc(p.name)} +${Math.round(raiseOf(p) * 100)}%`).join(', ')}), taken to apply each summer` : ''}.</p>
        ${bill.map(([l, v], i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${esc(l)}</span><div class="trk"><i style="width:${Math.max(2, v / bmax * 100)}%"></i></div><b>${fmtMoney(v * u.k, u)}</b></div>`).join('')}
        <p class="note">${u.lab === 'p/a' ? 'Per year.' : 'Per week.'}${end ? ` The current season is taken to end in summer ${end}, the earliest contract end in your export.` : ' Add Expires to your view to see this by season.'}</p></div>
      <div class="card"><h3>Sell list</h3>${sell.length ? sell.map((r, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${plink(r.p)}<small class="mut" style="display:block;font-size:13px">${r.p.ageN ?? ''} · ${esc(r.sd.lab)} · ${esc(r.adv[0].toLowerCase())}</small></span><b>${esc(r.p.value || '–')}</b></div>`).join('') : '<p class="note">Nobody stands out as surplus.</p>'}</div></div>
    <div class="card"><h3>What to look for in the transfer market</h3>${weak.length ? `<p class="note">Positions where the starter is more than 3 points below your Best XI average (${Math.round(xi.avg)}) or has no cover. Each line is a profile to enter in FM's Player Search; the attribute target is the level that would lift the position above your average.</p>
      <div class="tlist">${weak.map(s => { const b = buyProfile(s, xi); return `<article class="tc mini"><div class="tc-h"><b>${s.lab || s.code} ${esc(b.r.name)}</b><button class="lnk" data-copy="${esc(b.txt)}">Copy</button></div><p class="tc-d">${esc(b.txt)}</p><p class="tc-r">Now: ${s.p ? `${esc(s.p.name)} ${Math.round(s.s)}` : 'nobody'}${s.back[0] ? `, back-up ${esc(s.back[0].p.name)} ${Math.round(s.back[0].s)}` : ''}</p></article>`; }).join('')}</div>` : '<p class="note">Every position has a starter near your average and cover behind him.</p>'}</div></div>
    <h3 class="sech">Contracts</h3><p class="note">${dec.length} players need a decision. Renew: starters and first back-ups, and prospects heading for your first team. Sell or let go: players outside your top two whose contracts are running down. Fair wage comes from the Salaries tab.</p>
    <div class="scroll frame"><table class="stack pin"><thead><tr>${['Player', 'Age', 'Standing', 'Wage', 'Against fair', 'Value', 'Expires', 'Advice'].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>
    ${rows.filter(r => S.planAll || r.adv[0] !== 'Keep').map(r => { const ratio = r.fair && r.p.wageN && !(wm && r.p.wageN < wm.floor) ? r.p.wageN / r.fair : null, v = ratio ? wageVerdict(ratio) : null, t = STAND_TAG[r.sd.k];
      return `<tr${r.adv[0] === 'Keep' ? ' class="dim"' : ''}><td data-l="Player">${plink(r.p)}</td><td data-l="Age">${esc(r.p.age || '')}</td><td data-l="Standing"><span class="verdict v-${t[1]}">${t[0]}</span> <span class="mut">${r.sd.s ? r.sd.s.code : ''}</span></td>
      <td data-l="Wage">${esc(r.p.wage || '–')}${raiseOf(r.p) ? ` <span class="mut">+${Math.round(raiseOf(r.p) * 100)}% a year</span>` : ''}</td><td data-l="Against fair">${v ? `<span class="w-${WCLS[v[1]]}">${esc(v[0])}</span>` : '<span class="mut">–</span>'}</td><td data-l="Value">${esc(r.p.value || '–')}</td>
      <td data-l="Expires">${esc(r.p.expires || '–')}</td><td data-l="Advice"><span class="verdict v-${r.adv[1]}">${r.adv[0]}</span> <span class="mut">${esc(r.adv[2])}</span></td></tr>`; }).join('')}</tbody></table></div>
    ${rows.length > dec.length ? `<p style="margin-top:12px"><button id="plan-all">${S.planAll ? 'Show only players who need a decision' : `Also show the ${rows.length - dec.length} players to keep`}</button></p>` : ''}`;
}

/* ---------- dressing room ---------- */
function renderRoom() {
  const P = DATA.players, xi = computeXI(), st = standing(xi);
  const has = {m: hasCol(P, C_MOR), h: hasCol(P, C_HAP), hi: hasCol(P, C_HIE), s: hasCol(P, C_SST)};
  const mor = P.map(p => moraleOf(p)).filter(Boolean), hap = P.map(p => happyOf(p)).filter(Boolean);
  const imp = p => ({starter: 3, backup: 2, backup2: 1, fringe: 0})[st(p).k];
  // who needs attention
  const risks = [];
  for (const p of P) {
    const m = moraleOf(p), h = happyOf(p), hi = hierOf(p), ss = statusOf(p), sd = st(p), why = [];
    if (h?.bad) why.push(sd.k === 'starter' ? `${h.t} with his playing time although he starts in your Best XI: check he is actually getting those starts` : `${h.t} with his playing time: give him games, loan him or sell him`);
    if (ss && ss.i >= 3 && (sd.k === 'backup2' || sd.k === 'fringe')) why.push(`promised ${ss.t.toLowerCase()} status but ${sd.k === 'fringe' ? 'outside your top two' : 'only a second back-up'}: he will expect more`);
    if (m?.g === 'low') why.push(`${m.t.toLowerCase()} morale`);
    const inf = infOf(p);
    if (inf.has('unh') && !h?.bad) why.push('marked unhappy in FM: open his profile to see why');
    if (inf.has('wnt') && (sd.k === 'starter' || sd.k === 'backup')) why.push(`other clubs want him${p.expK && contractWhen(p, seasonEnd(P)) <= 1 ? ' and his contract is running out: renew or he may leave cheaply' : ''}`);
    if (!why.length) continue;
    if (hi?.i >= 1) why.push(`${hi.t.toLowerCase()}, so his mood spreads`);
    risks.push({p, why, score: imp(p) * 2 + (hi?.i || 0) * 2 + (h?.bad ? 2 : 0) + (m?.g === 'low' ? 1 : 0) + (infOf(p).has('wnt') ? 1 : 0)});
  }
  risks.sort((a, b) => b.score - a.score);
  // hierarchy
  const lead = P.map(p => ({p, h: hierOf(p)})).filter(x => x.h && x.h.i >= 1).sort((a, b) => b.h.i - a.h.i);
  // captain
  const cap = P.map(p => {
    const h = hierOf(p), sd = st(p), pm = persMult(p), pros = [];
    let s = (p.a.Lea ?? 10) * 2 + (p.a.Det ?? 10) + (h?.i || 0) * 3 + ((p.ageN ?? 0) >= 24 ? 2 : 0) + (sd.k === 'starter' ? 3 : sd.k === 'backup' ? 1 : -2) + (pm > 1 ? 2 : pm < 1 ? -6 : 0);
    if (p.a.Lea != null) pros.push(`Leadership ${p.a.Lea}`);
    if (p.a.Det != null) pros.push(`Determination ${p.a.Det}`);
    if (h) pros.push(h.t);
    pros.push(sd.k === 'starter' ? 'in your Best XI' : sd.k === 'backup' ? 'first back-up' : 'not a regular');
    if (p.personality) pros.push(p.personality);
    return {p, s, pros};
  }).sort((a, b) => b.s - a.s).slice(0, 3);
  // mentoring: young players with a senior of the same position group and good character
  const grp = p => p.gk ? 'GK' : engineGroup(rolesFor(p)[0]?.r.pos[0] || 'MC');
  const mentors = P.filter(p => (p.ageN ?? 0) >= 24 && !BADPERS.test(p.personality || '') && st(p).k !== 'fringe')
    .map(p => ({p, s: persMult(p) * 10 + (p.a.Det ?? 10) + (p.a.Lea ?? 10) * .5 + (hierOf(p)?.i || 0) * 2, kids: []})).sort((a, b) => b.s - a.s);
  const pkOf = new Map(P.filter(p => (p.ageN ?? 99) <= DEV.maxAge).map(p => [p, devOutlook(p, xi)?.pk[1] ?? 0]));
  const kids = [...pkOf.keys()].sort((a, b) => pkOf.get(b) - pkOf.get(a)).slice(0, 15);
  for (const k of kids) {
    const g = grp(k), near = {CB: ['FB', 'MID'], FB: ['CB', 'W'], MID: ['CB', 'AM'], W: ['AM', 'FB', 'ST'], AM: ['MID', 'W', 'ST'], ST: ['AM', 'W'], GK: []}[g] || [];
    const m = mentors.find(x => x.kids.length < 3 && grp(x.p) === g) || mentors.find(x => x.kids.length < 3 && near.includes(grp(x.p)));
    if (m) m.kids.push(k);
  }
  const groups = mentors.filter(x => x.kids.length);
  const avoidM = P.filter(p => BADPERS.test(p.personality || '') && (p.ageN ?? 0) >= 22);
  const cnt = g => mor.filter(m => m.g === g).length;
  const unh = hap.filter(h => h.bad).length;
  tiles('#room-tiles', [
    has.m && ['Good morale', cnt('high'), `of ${mor.length} players`],
    has.m && ['Low morale', cnt('low'), `${cnt('mid')} in between`, cnt('low') ? 'warn' : ''],
    has.h && ['Unhappy with minutes', unh, 'playing time', unh ? 'bad' : ''],
    ['Need attention', risks.length, 'listed below', risks.length ? 'warn' : ''],
    cap[0] && ['Best captain', short(cap[0].p.name), 'leadership, standing and personality']
  ]);
  const miss = [...(has.m ? [] : ['Morale']), ...(has.h ? [] : ['Playing Time Happiness']), ...(has.hi ? [] : ['Hierarchy'])];
  $('#room-body').innerHTML = `${miss.length ? missingCols(miss) : ''}
    <div class="two"><div class="card"><h3>Needs your attention</h3>${risks.length ? `<div class="tlist">${risks.slice(0, 10).map(r => `<article class="tc mini"><div class="tc-h"><b>${plink(r.p)}</b><span class="verdict v-${STAND_TAG[st(r.p).k][1]}">${STAND_TAG[st(r.p).k][0]}</span></div><p class="tc-d">${esc(cap1(r.why.join('; ')))}.</p></article>`).join('')}</div>` : '<p class="note">Nobody is unhappy or low on morale.</p>'}
</div>
      <div class="col"><div class="card"><h3>Captain</h3>
        ${cap.map((c, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${plink(c.p)}<small class="mut" style="display:block;font-size:13px">${esc(c.pros.join(' · '))}</small></span></div>`).join('')}
        </div><div class="card"><h3>Hierarchy</h3>${lead.length ? lead.map(x => { const m = moraleOf(x.p), h = happyOf(x.p); return `<div class="rr"><span>${plink(x.p)}<small class="mut" style="display:block;font-size:13px">${esc(x.h.t)}${m ? ` · morale ${esc(m.t.toLowerCase())}` : ''}${h ? ` · ${esc(h.t.toLowerCase())} with minutes` : ''}</small></span></div>`; }).join('') : '<p class="note">No hierarchy in this export.</p>'}</div></div></div>
    <div class="card" style="margin-top:20px"><h3>Mentoring groups</h3><p class="note">Young players pick up the personality of the experienced players they are grouped with. Each group pairs your best prospects (up to 15, aged 21 or under, by projected peak) with a regular aged 24 or more from the same area of the pitch and with a good personality, at most three per mentor.</p>
      ${groups.length ? `<div class="dpgrid">${groups.map(g => `<article class="dp"><div class="dp-h"><b>${plink(g.p)}</b> <span class="mut">${esc(g.p.personality || '')}${g.p.a.Det != null ? ` · Det ${g.p.a.Det}` : ''}</span></div><ul class="dvf">${g.kids.map(k => `<li>${plink(k)} <span class="mut">${k.ageN} · ${esc(k.posStr || '')}</span></li>`).join('')}</ul></article>`).join('')}</div>` : '<p class="note">No suitable mentors or no young players in the squad.</p>'}
      ${avoidM.length ? `<p class="note"><b>Keep away from young players:</b> ${avoidM.map(p => `${esc(p.name)} (${esc(p.personality)})`).join(', ')}.</p>` : ''}</div>`;
}
const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/* ---------- matches: form, set pieces, rotation ---------- */
const SETPIECE = [
  ['Corners', {Cor: 2, Cro: 1, Tec: 1}],
  ['Direct free kicks', {Fre: 2, Tec: 1, Lon: 1, Cmp: .5}],
  ['Penalties', {Pen: 2, Cmp: 1.5, Fin: .5}],
  ['Long throws', {LTh: 1}],
  ['Aerial targets in attack', {Jum: 1.5, Hea: 1.5, Str: 1, Bra: .5, OtB: .5}],
  ['Markers at defending set pieces', {Jum: 1, Hea: 1, Mar: 1, Str: 1, Pos: .5, Cnt: .5}]
];
function renderGames() {
  const P = DATA.players, xi = computeXI(), st = standing(xi), inXI = new Set(xi.slots.map(s => s.p).filter(Boolean));
  const has = {r: hasCol(P, C_RAT), min: hasCol(P, C_MIN), g: hasCol(P, C_GLS), mis: hasCol(P, C_MIS)};
  // form against quality
  const pts = P.map(p => ({p, x: rolesFor(p)[0]?.v, y: ratingOf(p), min: minutesOf(p)})).filter(o => o.x != null && o.y != null && o.min >= 270);
  let chart = '', above = [], below = [];
  if (pts.length >= 5) {
    const n = pts.length, mx = pts.reduce((a, o) => a + o.x, 0) / n, my = pts.reduce((a, o) => a + o.y, 0) / n;
    const sxx = pts.reduce((a, o) => a + (o.x - mx) ** 2, 0), b = sxx ? pts.reduce((a, o) => a + (o.x - mx) * (o.y - my), 0) / sxx : 0, a0 = my - b * mx;
    pts.forEach(o => { o.e = a0 + b * o.x; o.r = o.y - o.e; o.k = o.r >= .15 ? 'up' : o.r <= -.15 ? 'dn' : 'mid'; });
    above = pts.filter(o => o.k === 'up').sort((u, v) => v.r - u.r); below = pts.filter(o => o.k === 'dn').sort((u, v) => u.r - v.r);
    const W = 640, H = 400, m = {l: 46, r: 14, t: 12, b: 42}, x0 = Math.floor(Math.min(...pts.map(o => o.x)) / 5) * 5, x1 = Math.ceil(Math.max(...pts.map(o => o.x)) / 5) * 5;
    const y0 = Math.floor(Math.min(...pts.map(o => o.y)) * 5) / 5 - .1, y1 = Math.ceil(Math.max(...pts.map(o => o.y)) * 5) / 5 + .1;
    const X = v => m.l + (v - x0) / (x1 - x0 || 1) * (W - m.l - m.r), Y = v => m.t + (y1 - v) / (y1 - y0 || 1) * (H - m.t - m.b), f1 = v => v.toFixed(1);
    let g = '';
    for (let v = x0; v <= x1; v += 5) g += `<line class="gl" x1="${f1(X(v))}" x2="${f1(X(v))}" y1="${m.t}" y2="${H - m.b}"/><text x="${f1(X(v))}" y="${H - m.b + 16}" text-anchor="middle">${v}</text>`;
    for (let v = Math.ceil(y0 * 5) / 5; v <= y1 + 1e-9; v += .2) g += `<line class="gl" x1="${m.l}" x2="${W - m.r}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text x="${m.l - 6}" y="${f1(Y(v) + 4)}" text-anchor="end">${v.toFixed(1)}</text>`;
    const labs = new Set([...above.slice(0, 3), ...below.slice(0, 3)]);
    // each name goes right, left, above or below its dot: the first spot clear of dots and other names
    const taken = pts.map(o => [X(o.x) - 6, Y(o.y) - 6, X(o.x) + 6, Y(o.y) + 6]), names = [...labs].map(o => {
      const t = short(o.p.name), w = t.length * 6.6, x = X(o.x), y = Y(o.y);
      const spots = [[x + 10, y - 7], [x - 10 - w, y - 7], [x - w / 2, y - 23], [x - w / 2, y + 9]].map(([l, u]) => [l, u, l + w, u + 14]).filter(b => b[0] >= m.l && b[2] <= W && b[1] >= 0);
      const hits = b => taken.filter(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]).length;
      const best = spots.sort((p, q) => hits(p) - hits(q))[0]; taken.push(best);
      return `<text class="glab" x="${f1(best[0])}" y="${f1(best[1] + 11)}">${esc(t)}</text>`;
    }).join('');
    chart = `<div class="gchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average rating against best role fit for ${n} players">${g}
      <text x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle">Best role fit</text><text x="12" y="${(H - m.b) / 2}" text-anchor="middle" transform="rotate(-90 12 ${(H - m.b) / 2})">Average rating</text>
      <line class="gfit" x1="${f1(X(x0))}" y1="${f1(Y(a0 + b * x0))}" x2="${f1(X(x1))}" y2="${f1(Y(a0 + b * x1))}"/>
      ${pts.map(o => `<circle class="gd g-${o.k}" cx="${f1(X(o.x))}" cy="${f1(Y(o.y))}" r="6" tabindex="0" data-tip="${esc(`${o.p.name}|Rating ${o.y.toFixed(2)}, expected ${o.e.toFixed(2)}|Best role fit ${Math.round(o.x)} · ${o.min} minutes${has.g ? ` · ${goalsOf(o.p) || 0} goals, ${assistsOf(o.p) || 0} assists` : ''}`)}"/>`).join('')}
      ${names}</svg>
      <div class="wtip gtip" hidden></div></div>
      <div class="wlegend"><span><i class="wdot under"></i>Above what his attributes predict</span><span><i class="wdot fair"></i>As expected</span><span><i class="wdot over"></i>Below</span></div>`;
  }
  const fl = (L, up) => L.slice(0, 6).map((o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${plink(o.p)}<small class="mut" style="display:block;font-size:13px">${o.y.toFixed(2)}, expected ${o.e.toFixed(2)} · ${o.min} min</small></span><b class="${up ? 'gain-up' : 'gain-dn'}">${up ? '+' : '−'}${Math.abs(o.r).toFixed(2)}</b></div>`).join('');
  // set pieces
  const out = available().filter(p => !p.gk);
  const sp = SETPIECE.map(([t, w]) => {
    const ks = Object.keys(w);
    const L = out.filter(p => ks.every(k => p.a[k] != null)).map(p => { let s = 0, ws = 0; for (const k of ks) { s += p.a[k] * w[k]; ws += w[k]; } const hc = /Aerial|Markers/.test(t) ? heightCm(p) : null; return {p, v: s / ws + (hc ? (hc - 183) / 10 : 0) + (inXI.has(p) ? .4 : 0), hc}; }).sort((a, b) => b.v - a.v).slice(0, 3);
    return {t, ks, L};
  }).filter(x => x.L.length && !(x.t === 'Long throws' && x.L[0].p.a.LTh < 13));
  // rotation and load
  const mins = P.map(p => ({p, m: minutesOf(p)})).filter(o => o.m != null), maxM = Math.max(1, ...mins.map(o => o.m));
  const load = mins.filter(o => o.m >= maxM * .75).map(o => { const p = o.p, why = []; if (!p.gk && (p.a.Nat ?? 20) <= 12) why.push(`Natural fitness ${p.a.Nat}`); if (!p.gk && (p.a.Sta ?? 20) <= 12) why.push(`Stamina ${p.a.Sta}`); if ((p.ageN ?? 0) >= 31) why.push(`${p.ageN} years old`); const c = pctOf(p, C_CON); if (c != null && c < 85) why.push(`condition ${c}%`); return {...o, why}; }).sort((a, b) => b.why.length - a.why.length || b.m - a.m);
  const unav = P.map(p => ({p, c: [...infOf(p)].filter(c => INF[c] && ['inj', 'ban', 'sus', 'yel'].includes(c))})).filter(o => o.c.length);
  const missing = P.map(p => ({p, n: missedOf(p)})).filter(o => o.n >= 1 && (st(o.p).k === 'starter' || st(o.p).k === 'backup' || (minutesOf(o.p) ?? 0) >= 450)).sort((a, b) => b.n - a.n);
  const rest = xi.slots.filter(s => s.p && s.back[0] && s.s - s.back[0].s <= 4).map(s => ({s, d: s.s - s.back[0].s}));
  const miss = [...(has.r ? [] : ['Rating']), ...(has.min ? [] : ['Minutes']), ...(has.g ? [] : ['Goals', 'Assists'])];
  tiles('#games-tiles', pts.length >= 5 ? [
    ['Players judged', pts.length, '270 minutes or more'],
    ['Above expectations', above.length, above[0] ? `${esc(short(above[0].p.name))} most: +${above[0].r.toFixed(2)}` : 'nobody'],
    ['Below expectations', below.length, below[0] ? `${esc(short(below[0].p.name))} most: −${Math.abs(below[0].r).toFixed(2)}` : 'nobody', below.length ? 'warn' : ''],
    load[0] && ['Most minutes', Math.max(...load.map(o => o.m)).toLocaleString(), esc(short([...load].sort((a, b) => b.m - a.m)[0].p.name))],
    ['Easy to rotate', rest.length, 'starters with a back-up within 4 points']
  ] : []);
  $('#games-body').innerHTML = `${miss.length ? missingCols(miss) : ''}
    <div class="lead"><div class="card"><h3>Form against quality</h3>${chart ? `<p class="note">Each dot is a player's average rating against his best role fit. The line is what the squad's ratings predict for that fit, so players above it are doing more than their attributes suggest.</p>${chart}` : '<p class="note">Needs ratings and minutes for at least five players with 270 minutes or more.</p>'}</div>
    ${chart ? `<div class="col"><div class="card"><h3>Above expectations</h3><p class="note">Keep them in their role; if a player stands out for months, his attributes may be about to grow.</p>${above.length ? fl(above, true) : '<p class="note">Nobody.</p>'}</div>
      <div class="card"><h3>Below expectations</h3><p class="note">Worth checking his role, his morale or whether he needs a rest.</p>${below.length ? fl(below, false) : '<p class="note">Nobody.</p>'}</div></div>` : ''}</div>
    <h3 class="sech">Set pieces</h3><p class="note">From players available for selection, with a small bonus for those in your Best XI so the taker is on the pitch.${sp.some(x => /Aerial/.test(x.t)) && !P.some(p => heightCm(p)) ? ' Add Height to your view to weigh height for aerial threats.' : ''}</p>
    <div class="dpgrid">${sp.map(x => `<article class="dp"><div class="dp-h"><b>${x.t}</b></div><ol class="spl">${x.L.map(o => `<li>${plink(o.p)}${inXI.has(o.p) ? ' <span class="conf c-high">Best XI</span>' : ''}<small class="mut">${x.ks.map(k => `${lab(k)} ${o.p.a[k]}`).join(' · ')}${o.hc ? ` · ${o.hc} cm` : ''}</small></li>`).join('')}</ol></article>`).join('')}</div>
    <div class="two" style="margin-top:20px">
      <div class="card"><h3>Workload</h3>${load.length ? `<p class="note">Players with the most minutes (three quarters of the top figure or more). Rest the ones with low natural fitness or stamina, or over 30, in easier games.</p>${load.slice(0, 8).map((o, i) => `<div class="rr${i === 0 && o.why.length ? ' first' : ''}"><span>${plink(o.p)}<small class="mut" style="display:block;font-size:13px">${o.why.length ? esc(o.why.join(' · ')) : 'no warning signs'}</small></span><div class="trk"><i style="width:${o.m / maxM * 100}%"></i></div><b>${o.m}</b></div>`).join('')}` : missingCols(['Minutes'])}</div>
      <div class="col"><div class="card"><h3>Easy to rotate</h3>${rest.length ? `<p class="note">Best XI positions where the back-up is within 4 points, so the starter can rest at little cost.</p>${rest.map(r => `<div class="rr"><span><b>${r.s.lab || r.s.code}</b> ${plink(r.s.p)} → ${plink(r.s.back[0].p)}</span><b class="gain-dn">${Math.round(r.d) ? `−${Math.round(r.d)}` : '0'}</b></div>`).join('')}` : '<p class="note">No position has a back-up within 4 points of the starter.</p>'}</div>
      <div class="card"${unav.length || has.mis ? '' : ' hidden'}>${unav.length ? `<h3>Injuries and bans</h3><p class="note">From the Inf column. Untick Available on a player's page to leave him out of the Best XI while he is out.</p>${unav.map(o => `<div class="rr"><span>${plink(o.p)}<small class="mut" style="display:block;font-size:13px">${esc(cap1(o.c.map(c => INF[c]).join(', ')))}${inXI.has(o.p) ? ' · in your Best XI' : ''}</small></span></div>`).join('')}` : ''}
        ${has.mis ? `<h3${unav.length ? '' : ''}>Missing games</h3><p class="note">Starters, first back-ups and players with 450 minutes or more who have missed recent games, often through injury.</p>${missing.length ? missing.slice(0, 8).map(o => `<div class="rr"><span>${plink(o.p)}<small class="mut" style="display:block;font-size:13px">${o.n} game${o.n === 1 ? '' : 's'} in a row${inXI.has(o.p) ? ' · in your Best XI: untick Available on his page if he is injured' : ''}</small></span></div>`).join('') : '<p class="note">Nobody has missed recent games.</p>'}` : ''}</div>
    </div></div>`;
}
const gTip = e => {
  const d = e.target.closest?.('.gchart .gd'), tip = $('.gtip');
  if (!tip) return;
  if (!d) { if (!e.target.closest?.('.gchart')) tip.hidden = true; return; }
  const [a, b, c] = d.dataset.tip.split('|');
  tip.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span><span class="mut">${esc(c)}</span>`;
  const box = d.closest('.gchart').getBoundingClientRect(), r = d.getBoundingClientRect();
  tip.style.left = `${Math.min(box.width - 190, Math.max(0, r.left - box.left + 12))}px`; tip.style.top = `${Math.max(0, r.top - box.top - 70)}px`; tip.hidden = false;
};
['pointerover', 'focusin'].forEach(ev => document.addEventListener(ev, gTip));

/* ---------- under-19s ---------- */
const U19_AGE = 19;
const minutesOf = p => { const k = Object.keys(p.x).find(h => /^(minutes|mins|minutes played)$/i.test(h.trim())); if (!k) return null; const n = parseInt(String(p.x[k]).replace(/\D/g, ''), 10); return isNaN(n) ? null : n; };
/* Earlier exports of the squad to compare with, and the one picked (Development tab and U19 share it) */
/* Sample exports are only compared with each other, your own exports with yours */
const growthOthers = () => { const cur = S.snaps.find(s => s.id === S.cur); return squadSnaps().filter(s => s.id !== S.cur && !s.sample === !cur?.sample); };
function ensureBase(others) {
  if (!others.some(s => s.id === S.base)) S.base = (S.cur === 'sample-mid' && others.find(s => s.id === 'sample-pre')) ? 'sample-pre' : others[others.length - 1]?.id;
  return others.find(s => s.id === S.base);
}
function gainOf(p, q) {
  const ks = new Set(p.gk ? [...GKG, ...MENT, ...PHYS] : OUT), ch = [];
  let d = 0;
  for (const k of ks) { const a = p.a[k], b = q.a[k]; if (a != null && b != null && a !== b) { ch.push([k, a - b]); d += a - b; } }
  ch.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
  return {d: Math.round(d * 10) / 10, ch};
}
function u19Status(p, o, inXI) {
  if (inXI) return ['In your Best XI', 'G'];
  if (o && o.gain >= -5) return ['Close to the first team', 'P'];
  if (o && p.ageN >= 18 && o.gain <= -10) return ['Needs games: loan?', 'U'];
  return ['Developing', 'N'];
}
const plays = (p, code) => code === 'GK' ? p.gk : p.pos.has(code);
const U19_STATUS = {G: 'In your Best XI', P: 'Close to the first team', U: 'Needs games: loan?', N: 'Developing'};
function renderU19() {
  const yt = pickYouth(), L0 = youthSnaps();
  const sen = DATA.players.filter(p => p.ageN != null && p.ageN <= U19_AGE), yp = YOUTH ? YOUTH.players : [], Y = [...sen, ...yp];
  $('#u19-ctl').innerHTML = L0.length > 1 ? `<label for="u19-list">Youth team <select id="u19-list">${L0.map(s => `<option value="${esc(s.id)}"${s.id === yt?.id ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>` : '';
  const show = on => { for (const id of ['#u19-side', '#u19-flt', '#u19-leg']) $(id).hidden = !on; };
  show(true);
  if (!Y.length) {
    tiles('#u19-tiles', []); $('#u19-pitch').innerHTML = $('#u19-side').innerHTML = ''; show(false);
    $('#u19-body').innerHTML = emptyBox('No young players to show', (DATA.info.meta.has('age') ? 'No players aged 19 or under in your senior squad.' : 'This export has no Age column, so under-19s cannot be picked out. Add Age to your FM view and export again.') + ' You can also import your youth team and choose "Youth team".', IMPORT_BTN);
    return;
  }
  const free = Y.filter(p => p.youth || !ui.out.includes(p.name));
  const xi = computeXI(), yxi = computeXI(undefined, undefined, null, free);
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  // the grade after t years, on the same growth curve as Scouting and the Development tab
  const after = (p, v, t) => p.ageN == null || v == null ? null : devProject(v, p.ageN, t, devFactors(p).m);

  const others = growthOthers(), bs = others.length ? ensureBase(others) : null, B = bs ? squadOf(bs) : null, base = B && !B.error ? B : null;
  const yb = youthBase(yt), ybase = yb && !squadOf(yb).error ? squadOf(yb) : null;
  const rows = Y.map(p => {
    const fs = slotFits(p, xi), here = fs.find(f => f.mine), o = here || fs[0], top = rolesFor(p)[0];
    const q = (p.youth ? ybase : base)?.byName.get(p.name);
    const dv = devOutlook(p, xi), dr = dv ? devRoles(p, dv)[0] : null;
    return {p, o, top, st: u19Status(p, o, !!here), mins: minutesOf(p), g: q ? gainOf(p, q).d : null, dv, dr, y: SC_YEARS.map(t => after(p, top?.v, t))};
  });
  const ORD = {G: 0, P: 1, U: 2, N: 3};
  const close = [...rows].sort((a, b) => ORD[a.st[1]] - ORD[b.st[1]] || (b.o?.gain ?? -99) - (a.o?.gain ?? -99)).filter(r => r.o).slice(0, 6);
  const lab = s => s.lab || s.code;
  tiles('#u19-tiles', [
    ['Young players', Y.length, YOUTH ? `${yp.length} youth team, ${sen.length} senior` : `${n(sen.length, 'senior player')} aged ${U19_AGE} or under`],
    ['Best young XI', Math.round(yxi.avg), `average role fit in ${ui.formation}, against ${Math.round(xi.avg)} for your Best XI`],
    ['Close to the first team', rows.filter(r => r.o && r.o.gain >= -5).length, 'within 5 points of a starter'],
    close[0] && ['Closest', short(close[0].p.name), `${lab(close[0].o.s)}, ${close[0].o.mine ? 'starts there' : signed(close[0].o.gain) + ' against ' + esc(short(close[0].o.s.p?.name || 'nobody'))}`],
    ['Empty positions', yxi.slots.filter(s => !free.some(p => plays(p, s.code))).length || 'None', [...new Set(yxi.slots.filter(s => !free.some(p => plays(p, s.code))).map(s => s.code))].join(', ') || 'at least one young player for each']
  ]);

  // the picked slot and the position filter of the table go together
  if (S.uslot != null && yxi.slots[S.uslot]?.code !== S.upos) { const i = yxi.slots.findIndex(s => s.code === S.upos); S.uslot = i < 0 ? null : i; }
  if (S.uslot == null && S.upos !== 'ALL') { const i = yxi.slots.findIndex(s => s.code === S.upos); if (i >= 0) S.uslot = i; }
  $('#u19-pitch').innerHTML = pitchHTML(yxi, new Set(), S.uslot ?? -1, true);
  const chip = (v, beat, tip) => v == null ? '<span class="mut">–</span>' : `<span class="fit ${fc(v)}${beat ? ' top' : ''}"${tip ? ` title="${tip}"` : ''}>${Math.round(v)}</span>`;
  const team = p => p.youth ? 'Youth team' : 'Senior squad';
  if (S.uslot == null) {
    $('#u19-side').innerHTML = `<h3>Closest to the first team</h3><p class="note">Graded in the slot where each comes nearest to your starter.</p>${close.map((r, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span><button class="lnk" data-p="${esc(pk(r.p))}">${esc(r.p.name)}</button><small class="mut" style="display:block;font-size:13px">${team(r.p)} · ${lab(r.o.s)} ${roleCodes(r.o.s.role)} · ${r.o.mine ? 'starts here' : `${signed(r.o.gain)} vs ${esc(short(r.o.s.p?.name || 'nobody'))}`}</small></span><div class="trk"><i style="width:${barW(r.o.v)}%"></i></div><b>${Math.round(r.o.v)}</b></div>`).join('')}`;
  } else {
    const s = yxi.slots[S.uslot], st = xi.slots[S.uslot].p, stv = xi.slots[S.uslot].s, st5 = st ? after(st, stv, 5) : null;
    const all = free.filter(p => p.gk === (s.code === 'GK')).map(p => ({p, v: slotScore(p, s.code, s.role)})).sort((a, b) => b.v - a.v);
    const nat = all.filter(o => plays(o.p, s.code)), L = nat.length ? nat : all.slice(0, 3);
    const li = (o, own) => { const p = o.p, v5 = own ? st5 : after(p, o.v, 5), wrong = !own && footFit(p, s.side) < 0;
      const sub = own ? 'Your starter' : [team(p), p.age && `age ${esc(p.age)}`, esc(p.posStr || ''), wrong && `${footOf(p).toLowerCase()}-footed`, s.p === p && 'picked here', s.p !== p && yxi.slots.some(x => x.p === p) && `picked at ${lab(yxi.slots.find(x => x.p === p))}`].filter(Boolean).join(' · ');
      return `<li${own ? ' class="own"' : ''}><span><button class="lnk" data-p="${esc(pk(p))}">${esc(p.name)}</button><small>${sub}</small></span>${chip(o.v, !own && st && beats(o.v, stv))}${chip(v5, !own && st && beats(v5, st5))}</li>`; };
    $('#u19-side').innerHTML = `<div class="u-h"><h3>${lab(s)}: ${esc(namesOnce(s.role))}</h3><button class="quiet" id="u19-back">Show all</button></div>
      <p class="note">${nat.length ? `${n(nat.length, 'young player')} can play here, best first.${st ? ' An outlined grade beats your starter at that point.' : ''}` : `None of your young players play here.${L.length ? ' These would be the nearest, with retraining.' : ''}`}</p>
      <ol class="cand u-c"><li class="u-ch" aria-hidden="true"><span></span><span>Now</span><span>5 years</span></li>${st ? li({p: st, v: stv}, true) : ''}${L.map(o => li(o)).join('')}</ol>
      ${st && L.some(o => o.p !== st) ? `<p><button data-scmp="${esc(JSON.stringify([...L.filter(o => o.p !== st).slice(0, 2).map(o => pk(o.p)), pk(st)]))}">Compare the best with your starter</button></p>` : ''}`;
  }

  const has = k => DATA.info.meta.has(k) || !!YOUTH?.info.meta.has(k), both = !!sen.length && !!yp.length;
  if (!both) S.uteam = 'ALL';
  $('#u19-q').value = S.uq; $('#u19-teaml').hidden = !both; $('#u19-team').value = S.uteam;
  const codes = CODES.filter(c => c === S.upos || Y.some(p => plays(p, c)) || yxi.slots.some(s => s.code === c));
  $('#u19-pos').innerHTML = `<option value="ALL">All positions</option>${codes.map(c => `<option value="${c}"${c === S.upos ? ' selected' : ''}>${c} (${Y.filter(p => plays(p, c)).length})</option>`).join('')}`;
  $('#u19-st').innerHTML = `<option value="ALL">Any</option>${Object.entries(U19_STATUS).map(([k, l]) => `<option value="${k}"${k === S.ust ? ' selected' : ''}>${l}</option>`).join('')}`;
  const q = fold(S.uq.trim());
  const V = rows.filter(r => (!q || [r.p.name, r.p.posStr, r.p.nation].some(v => fold(v).includes(q))) && (S.upos === 'ALL' || plays(r.p, S.upos)) && (S.uteam === 'ALL' || (S.uteam === 'Y') === !!r.p.youth) && (S.ust === 'ALL' || r.st[1] === S.ust));
  const K = {name: r => r.p.name.toLowerCase(), age: r => r.p.ageN, now: r => r.top?.v, y1: r => r.y[0], y3: r => r.y[1], y5: r => r.y[2], slot: r => r.o?.gain, status: r => ORD[r.st[1]], peak: r => r.dv?.pk[1], ready: r => r.dv?.best?.tS, dev: r => r.dr?.r.name, pt: r => r.p.pt, mins: r => r.mins, ch: r => r.g, exp: r => r.p.expK};
  const k = K[S.us.k] || K.slot, d = S.us.d;
  V.sort((a, b) => { const x = k(a), y = k(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * d; });
  const small = t => t ? `<small>${t}</small>` : '';
  const cols = [
    ['name', 'Player', r => `<button class="lnk" data-p="${esc(pk(r.p))}">${esc(r.p.name)}</button>${small(`${both ? (r.p.youth ? 'Youth · ' : 'Senior · ') : ''}${esc(r.p.posStr || '')}`)}`],
    ['age', 'Age', r => esc(r.p.age || '–')],
    ['now', 'Now', r => chip(r.top?.v), 'c'],
    ...SC_YEARS.map((t, i) => ['y' + t, `${t} year${t > 1 ? 's' : ''}`, r => chip(r.y[i]), 'c']),
    ['dev', 'Best role', r => r.top ? `${roleLink(r.top.r)}${r.dr && r.dr.r.id !== r.top.r.id ? small(`develop as ${roleLink(r.dr.r)}${r.dr.plays ? '' : ', retrain'}`) : ''}` : '–'],
    ['slot', 'First-team slot', r => r.o ? `<b>${lab(r.o.s)}</b> <span class="${gainCls(r.o.gain)}">${r.o.mine ? 'starts' : signed(r.o.gain)}</span>${small(r.o.mine ? '' : `against ${esc(short(r.o.s.p?.name || 'nobody'))}`)}` : '–'],
    ['status', 'Status', r => `<span class="verdict v-${r.st[1]}">${r.st[0]}</span>`],
    ['peak', 'Outlook', r => r.dv ? `<span class="verdict v-${r.dv.verdict[1]}">${r.dv.verdict[0]}</span>${small(`peak ${Math.round(r.dv.pk[1])}`)}` : '–'],
    ['ready', 'Ready to start', r => r.dv?.best ? `${etaTxt(r.dv.best.tS)}${small(r.dv.best.tS ? `at ${halfAge(r.dv.a + r.dv.best.tS)}, ${lab(r.dv.best.s)}` : '')}` : '–'],
    ...(has('potential') && Y.some(p => p.pt != null) ? [['pt', 'Potential', r => stars(r.p.pt)]] : []),
    ...(rows.some(r => r.mins != null) ? [['mins', 'Minutes', r => r.mins == null ? '–' : r.mins.toLocaleString()]] : []),
    ...(rows.some(r => r.g != null) ? [['ch', 'Change', r => r.g == null ? '<span class="mut">new</span>' : `<span class="${r.g > 0 ? 'gain-up' : r.g < 0 ? 'gain-dn' : 'mut'}">${r.g > 0 ? '+' : ''}${r.g}</span>`]] : []),
    ...(has('expires') ? [['exp', 'Expires', r => esc(r.p.expires || '')]] : [])
  ];
  const hasG = cols.some(c => c[0] === 'ch');
  $('#u19-body').innerHTML = (V.length ? `<div class="scroll frame"><table class="pin u-t"><thead><tr>${cols.map(([c, l, , cl]) => `<th${cl ? ` class="${cl}"` : ''}><button data-us="${c}"${S.us.k === c ? ` aria-sort="${d > 0 ? 'ascending' : 'descending'}"` : ''}>${l}${S.us.k === c ? (d > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('')}</tr></thead>
      <tbody>${V.map(r => `<tr${!r.p.youth && ui.out.includes(r.p.name) ? ' class="off"' : ''}>${cols.map(([, , f, cl]) => `<td${cl ? ` class="${cl}"` : ''}>${f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : emptyBox('No young players match', 'Try another position, status or a shorter search.', '<button id="u19-reset">Clear filters</button>')) +
    `<p class="note">Now is the grade in his best role; 1, 3 and 5 years are projections from age, potential, personality and determination. The first-team slot is where he comes nearest to your starter: within 5 points is close, and at 18 or older a gap of 10 or more suggests a loan. Outlook compares his projected peak with your Best XI average. Ready to start is when he is projected to pass the starter.${hasG ? ` Change is the total attribute gain since ${[bs && `${esc(bs.label)} for senior players`, yb && `${esc(yb.label)} for the youth team`].filter(Boolean).join(' and ')}.` : ''}</p>` +
    (YOUTH ? '' : '<p class="note">Import your youth team on the <a href="#import">Import</a> page (choose "Youth team") to see it here beside your senior under-19s.</p>');
}

/* ---------- salaries ---------- */
/* Fair wage: what this squad pays for a player's level, age and position.
   Fitted on the squad's own wages: log(wage) against best-role fit, age, age squared, goalkeeper
   (and ability stars when the export has trustworthy ones), with outliers dropped and refitted. */
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
const dotp = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
function solveLin(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) return null;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/* Ridge regression; the intercept (first column) is not penalised */
function ridge(X, y, lam) {
  const k = X[0].length, A = Array.from({length: k}, () => new Array(k).fill(0)), b = new Array(k).fill(0);
  X.forEach((x, n) => { for (let i = 0; i < k; i++) { b[i] += x[i] * y[n]; for (let j = 0; j < k; j++) A[i][j] += x[i] * x[j]; } });
  for (let i = 1; i < k; i++) A[i][i] += lam;
  return solveLin(A, b);
}
function wageModel(ps) {
  const W = ps.filter(p => p.wageN > 0 && rolesFor(p)[0]);
  if (W.length < 8) return null;
  const floor = median(W.map(p => p.wageN)) * .05;
  const useAb = W.every(p => p.ab != null);
  const feat = p => { const a = (Math.min(38, Math.max(16, p.ageN ?? 26)) - 26) / 5, q = (rolesFor(p)[0].v - 65) / 10; return [1, q, a, a * a, p.gk ? 1 : 0, ...(useAb ? [p.ab - 3] : [])]; };
  let set = W.filter(p => p.wageN >= floor), beta = null;
  for (let it = 0; it < 4; it++) {
    if (set.length < 8) return null;
    beta = ridge(set.map(feat), set.map(p => Math.log(p.wageN)), 1);
    if (!beta) return null;
    const res = set.map(p => Math.log(p.wageN) - dotp(beta, feat(p)));
    const sd = Math.sqrt(res.reduce((a, r) => a + r * r, 0) / Math.max(1, res.length - beta.length));
    const keep = set.filter((p, i) => Math.abs(res[i]) <= 2.5 * sd);
    if (keep.length === set.length || keep.length < 8) break;
    set = keep;
  }
  const res = set.map(p => Math.log(p.wageN) - dotp(beta, feat(p)));
  const smear = res.reduce((a, r) => a + Math.exp(r), 0) / res.length;
  return {fair: p => rolesFor(p)[0] ? Math.exp(dotp(beta, feat(p))) * smear : null, floor, n: set.length, useAb};
}
/* Show money the way the export did: per year or per week, in its currency */
function wageUnit(ps) {
  const s = ps.map(p => p.wage).filter(Boolean), pa = s.filter(x => /p\/?a|per annum|\/yr|a year/i.test(x)).length > s.length / 2;
  const cur = (s.join('').match(/[€£$¥₩₽]|R\$|kr|CHF/) || ['€'])[0];
  return {k: pa ? 52 : 1, lab: pa ? 'p/a' : 'p/w', cur};
}
const fmtMoney = (v, u) => { const x = Math.abs(v), t = x >= 1e6 ? `${r1d(x / 1e6)}M` : x >= 1e4 ? `${Math.round(x / 1e3)}K` : x >= 1e3 ? `${r1d(x / 1e3)}K` : `${Math.round(x)}`; return `${v < 0 ? '−' : ''}${u.cur}${t}`; };
function wageVerdict(ratio, scout) {
  if (ratio >= 1.5) return [scout ? 'Well above your structure' : 'Overpaid', 'O'];
  if (ratio >= 1.2) return [scout ? 'Above your structure' : 'Slightly overpaid', 'o'];
  if (ratio <= 1 / 1.5) return [scout ? 'Well below your structure' : 'Underpaid', 'U'];
  if (ratio <= 1 / 1.2) return [scout ? 'Below your structure' : 'Slightly underpaid', 'u'];
  return [scout ? 'In line' : 'Fair', 'F'];
}
const WCLS = {O: 'over', o: 'over', U: 'under', u: 'under', F: 'fair', N: 'fair'};

function wageChart(rows, u, scout) {
  const pts = rows.filter(r => r.fair && !r.basic);
  if (pts.length < 3) return '<p class="note">Not enough wages to draw the chart.</p>';
  const W = 720, H = 430, m = {l: 62, r: 14, t: 12, b: 46}, pw = W - m.l - m.r, ph = H - m.t - m.b;
  const L = v => Math.log10(v * u.k), all = pts.flatMap(r => [L(r.fair), L(r.p.wageN)]);
  const lo = Math.min(...all) - .1, hi = Math.max(...all) + .1;
  const sx = l => m.l + (l - lo) / (hi - lo) * pw, sy = l => m.t + ph - (l - lo) / (hi - lo) * ph;
  const ticks = [];
  for (let e = Math.floor(lo); e <= Math.ceil(hi); e++) for (const f of [1, 2, 5]) { const l = Math.log10(f) + e; if (l >= lo && l <= hi) ticks.push(l); }
  const o = Math.log10(1.2);
  const band = [[lo, lo + o], [hi, hi + o], [hi, hi - o], [lo, lo - o]].map(([a, b]) => `${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join(' ');
  // name the two biggest overpays and underpays in money, the same players listed beside the chart
  const gap = r => r.p.wageN - r.fair, lab = new Set([...[...pts].filter(r => gap(r) > 0 && r.v[1] !== 'F').sort((a, b) => gap(b) - gap(a)).slice(0, 2), ...[...pts].filter(r => gap(r) < 0 && r.v[1] !== 'F').sort((a, b) => gap(a) - gap(b)).slice(0, 2)].map(r => r.p));
  return `<svg class="wchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Actual wage against fair wage for each player; points above the diagonal are paid more than their fair wage">
    <defs><clipPath id="wclip"><rect x="${m.l}" y="${m.t}" width="${pw}" height="${ph}"/></clipPath></defs>
    ${ticks.map(l => `<line class="grid" x1="${m.l}" x2="${m.l + pw}" y1="${sy(l)}" y2="${sy(l)}"/><line class="grid" y1="${m.t}" y2="${m.t + ph}" x1="${sx(l)}" x2="${sx(l)}"/>
      <text class="tick" x="${m.l - 8}" y="${sy(l) + 4}" text-anchor="end">${fmtMoney(10 ** l, u)}</text><text class="tick" x="${sx(l)}" y="${m.t + ph + 18}" text-anchor="middle">${fmtMoney(10 ** l, u)}</text>`).join('')}
    <g clip-path="url(#wclip)"><polygon class="band" points="${band}"/><line class="diag" x1="${sx(lo)}" y1="${sy(lo)}" x2="${sx(hi)}" y2="${sy(hi)}"/></g>
    <text class="corner" x="${m.l + 8}" y="${m.t + 18}">${scout ? 'Earn more than your structure pays' : 'Paid more than fair'}</text>
    <text class="corner" x="${m.l + pw - 8}" y="${m.t + ph - 10}" text-anchor="end">${scout ? 'Earn less than your structure pays' : 'Paid less than fair'}</text>
    <text class="axt" x="${m.l + pw / 2}" y="${H - 6}" text-anchor="middle">Fair wage (${u.lab})</text>
    <text class="axt" transform="translate(14 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">Actual wage (${u.lab})</text>
    ${pts.map(r => { const x = sx(L(r.fair)), y = sy(L(r.p.wageN)); return `<g class="wd" tabindex="0" data-tip="${esc(JSON.stringify([r.p.name, fmtMoney(r.p.wageN * u.k, u), fmtMoney(r.fair * u.k, u), r.v[0], u.lab]))}"><circle r="12" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" fill="transparent"/><circle class="wdot ${WCLS[r.v[1]]}" r="5" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"/>${lab.has(r.p) ? `<text class="dl" x="${(x + (x > m.l + pw * .75 ? -9 : 9)).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${x > m.l + pw * .75 ? 'end' : 'start'}">${esc(short(r.p.name))}</text>` : ''}</g>`; }).join('')}
  </svg>`;
}

function renderWages() {
  const who = S.wwho === 'scout' && SCOUT ? 'scout' : 'squad', scout = who === 'scout';
  $('#wg-who').innerHTML = `<option value="squad">Your squad</option>${SCOUT ? `<option value="scout"${scout ? ' selected' : ''}>Scouting list</option>` : ''}`;
  $('#wg-f').value = S.wf;
  const model = wageModel(DATA.players), u = wageUnit(DATA.players);
  $('#wg-chart').hidden = false;
  const empty = t => { $('#wg-sub').innerHTML = 'What players earn against what your squad\'s wage structure says is fair.'; tiles('#wg-tiles', []); $('#wg-chart').hidden = true; $('#wg-side').innerHTML = ''; $('#wg-body').innerHTML = emptyBox('No wages to judge', t, IMPORT_BTN); };
  if (!DATA.info.meta.has('wage')) return empty('This export has no wage column. Add Wage (or Salary) to your FM view and export again.');
  if (!model) return empty('Fewer than 8 players have a wage, so there is not enough to judge what is fair.');
  const P = scout ? SCOUT.players : DATA.players;
  const rows = P.filter(p => p.wageN != null).map(p => {
    const fair = model.fair(p), basic = !scout && p.wageN < model.floor, ratio = fair ? p.wageN / fair : null;
    return {p, fair, basic, ratio, v: basic ? ['Youth or basic contract', 'N'] : ratio ? wageVerdict(ratio, scout) : ['No role data', 'N'], fit: rolesFor(p)[0]};
  });
  const judged = rows.filter(r => !r.basic && r.ratio), over = judged.filter(r => r.v[1] === 'O' || r.v[1] === 'o'), under = judged.filter(r => r.v[1] === 'U' || r.v[1] === 'u');
  const bill = DATA.players.reduce((a, p) => a + (p.wageN || 0), 0);
  if (scout) {
    tiles('#wg-tiles', [['Players judged', judged.length, 'from your scouting list'], ['Above your structure', over.length, 'earn more than you pay for their level', over.length ? 'warn' : ''], ['Below your structure', under.length, 'may be easier to afford']]);
    $('#wg-sub').innerHTML = 'Fair wage is what your squad\'s wage structure pays for that level, age and position.';
  } else {
    const sumGap = L => L.reduce((a, r) => a + Math.abs(r.p.wageN - r.fair), 0) * u.k;
    tiles('#wg-tiles', [
      ['Wage bill', fmtMoney(bill * u.k, u), u.lab === 'p/a' ? 'per year' : 'per week'],
      ['Overpaid', over.length, `${fmtMoney(sumGap(over), u)} above fair in all`, over.length ? 'warn' : ''],
      ['Underpaid', under.length, `${fmtMoney(sumGap(under), u)} below fair in all`],
      ['Players judged', judged.length, rows.length > judged.length ? `${rows.length - judged.length} on youth or basic contracts left out` : 'on full contracts']
    ]);
    $('#wg-sub').innerHTML = 'What players earn against what your squad\'s own wage structure says is fair for their level, age and position.';
  }
  $('#wg-chart').innerHTML = `<div class="wlegend"><span><i class="wdot over"></i>${scout ? 'Above your structure' : 'Overpaid'}</span><span><i class="wdot fair"></i>${scout ? 'In line' : 'Fair'}</span><span><i class="wdot under"></i>${scout ? 'Below your structure' : 'Underpaid'}</span><span><i class="wband"></i>Within 20% of fair</span></div>${wageChart(rows, u, scout)}<div class="wtip" id="wg-tip" hidden></div>`;
  const by = (L, f) => [...L].sort(f).slice(0, 5);
  const line = (r, i) => `<div class="rr${i === 0 ? ' first' : ''}" style="grid-template-columns:minmax(0,1fr) auto"><span><button class="lnk" data-p="${esc(pk(r.p))}">${esc(r.p.name)}</button><small class="mut" style="display:block;font-size:13px">${fmtMoney(r.p.wageN * u.k, u)} against fair ${fmtMoney(r.fair * u.k, u)}</small></span><b>${r.ratio >= 1 ? '+' : '−'}${fmtMoney(Math.abs(r.p.wageN - r.fair) * u.k, u)}</b></div>`;
  const big = by(over, (a, b) => (b.p.wageN - b.fair) - (a.p.wageN - a.fair)), cheap = by(under, (a, b) => (b.fair - b.p.wageN) - (a.fair - a.p.wageN));
  $('#wg-side').innerHTML = `<div class="card"><h3>${scout ? 'Earn most above your structure' : 'Biggest overpays'}</h3>${big.length ? big.map(line).join('') : '<p class="note">None.</p>'}</div>
    <div class="card"><h3>${scout ? 'Most affordable for their level' : 'Best value'}</h3>${cheap.length ? cheap.map(line).join('') : '<p class="note">None.</p>'}</div>`;

  const f = S.wf, L = rows.filter(r => f === 'all' || (f === 'over' ? over.includes(r) : f === 'under' ? under.includes(r) : true));
  const K = {name: r => r.p.name.toLowerCase(), age: r => r.p.ageN, fit: r => r.fit?.v, wage: r => r.p.wageN, fair: r => r.fair, diff: r => r.basic ? null : r.ratio, exp: r => r.p.expK, value: r => r.p.valueN};
  const k = K[S.wsort.k] || K.diff, d = S.wsort.d;
  L.sort((a, b) => { const x = k(a), y = k(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * d; });
  const mi = (scout ? SCOUT : DATA).info.meta;
  const cols = [['name', 'Player'], ['', 'Position'], ['age', 'Age', 'age'], ['fit', 'Best role'], ['wage', `Wage (${u.lab})`], ['fair', `Fair wage (${u.lab})`], ['diff', 'Difference'], ['', 'Verdict'], ['exp', 'Expires', 'expires'], ['value', 'Value', 'value']].filter(c => !c[2] || mi.has(c[2]));
  const cellOf = (c, r) => {
    const p = r.p;
    switch (c) {
      case 'Player': return `<button class="lnk" data-p="${esc(pk(p))}">${esc(p.name)}</button>`;
      case 'Position': return esc(p.posStr || '');
      case 'Age': return esc(p.age || '');
      case 'Best role': return r.fit ? `<span class="fit ${fc(r.fit.v)}">${Math.round(r.fit.v)}</span> ${roleLink(r.fit.r)}` : '–';
      case 'Difference': return r.basic || !r.ratio ? '–' : `${r.ratio >= 1 ? '+' : '−'}${fmtMoney(Math.abs(p.wageN - r.fair) * u.k, u)} <span class="mut">(${r.ratio >= 1 ? '+' : '−'}${Math.round(Math.abs(r.ratio - 1) * 100)}%)</span>`;
      case 'Verdict': return `<span class="verdict w-${WCLS[r.v[1]]}">${r.v[0]}</span>`;
      case 'Expires': return esc(p.expires || '');
      case 'Value': return esc(p.value || '');
      default: return c.startsWith('Wage') ? fmtMoney(p.wageN * u.k, u) : r.fair && !r.basic ? fmtMoney(r.fair * u.k, u) : '–';
    }
  };
  $('#wg-body').innerHTML = `<div class="scroll frame"><table id="wg-t" class="pin"><thead><tr>${cols.map(([k, l]) => `<th>${k ? `<button data-wsort="${k}"${S.wsort.k === k ? ` aria-sort="${d > 0 ? 'ascending' : 'descending'}"` : ''}>${l}${S.wsort.k === k ? (d > 0 ? ' ▲' : ' ▼') : ''}</button>` : l}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${cols.map(c => `<td>${cellOf(c[1], r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="note">Fair wage is estimated from your own squad: what it pays players of the same best-role fit, age and position${model.useAb ? ' and star rating' : ''} (fitted on ${model.n} players). Overpaid means 20% or more above that, well overpaid 50% or more. It cannot see reputation, squad status promises, or when the contract was signed, so treat it as a guide for renewals and sales. ${scout ? 'Scouted wages are what their current club pays.' : 'Youth and basic contracts (under 5% of the median wage) are left out.'}</p>`;
}

/* ---------- development ---------- */
function renderGrowth() {
  const others = growthOthers();
  if (!others.length) { $('#gr-base').innerHTML = ''; tiles('#gr-tiles', []); $('#gr-body').innerHTML = emptyBox('One export so far', 'Import a second export later in the season to see who is improving.', IMPORT_BTN); return; }
  ensureBase(others);
  $('#gr-base').innerHTML = others.map(s => `<option value="${esc(s.id)}"${s.id === S.base ? ' selected' : ''}>${esc(s.label)}</option>`).join('');
  const B = squadOf(S.snaps.find(s => s.id === S.base));
  if (B.error) { $('#gr-body').innerHTML = `<p class="note">${esc(B.error)}</p>`; return; }
  const rows = DATA.players.map(p => {
    const q = B.byName.get(p.name);
    return q ? {p, ...gainOf(p, q)} : null;
  }).filter(Boolean).sort((a, b) => b.d - a.d);
  const nw = DATA.players.filter(p => !B.byName.has(p.name)), gone = B.players.filter(q => !DATA.byName.has(q.name));
  const t = rows[0];
  const w = rows[rows.length - 1], avgD = rows.length ? rows.reduce((a, r) => a + r.d, 0) / rows.length : 0;
  tiles('#gr-tiles', [
    t && t.d > 0 && ['Improved most', short(t.p.name), `+${t.d} attribute points`],
    w && w.d < 0 && ['Declined most', short(w.p.name), `${w.d} attribute points`, 'warn'],
    ['Improving', rows.filter(r => r.d > 0).length, `of ${rows.length} players in both exports`],
    ['Average change', `${avgD > 0 ? '+' : ''}${avgD.toFixed(1)}`, 'attribute points per player']
  ]);
  const max = Math.max(1, ...rows.map(r => Math.abs(r.d)));
  $('#gr-body').innerHTML = `<div class="card"><div class="gr-list">` + rows.map(r => `<div class="gr"><span><button class="lnk" data-p="${esc(r.p.name)}">${esc(r.p.name)}</button> <span class="mut">${esc(r.p.posStr || '')}${r.p.age ? ` · ${esc(r.p.age)}` : ''}</span></span><div class="ctr"><i class="${r.d >= 0 ? 'up' : 'dn'}" style="width:${Math.abs(r.d) / max * 50}%"></i></div><b>${r.d > 0 ? '+' : ''}${r.d}</b>
    <div class="chips">${r.ch.slice(0, 6).map(([k, v]) => `<span class="${v > 0 ? 'up' : 'dn'}">${FULL[k]} ${v > 0 ? '+' : ''}${v}</span>`).join('')}</div></div>`).join('') + '</div></div>' +
    (nw.length ? `<p><b>New since then:</b> ${nw.map(p => esc(p.name)).join(', ')}</p>` : '') +
    (gone.length ? `<p><b>No longer in the squad:</b> ${gone.map(p => esc(p.name)).join(', ')}</p>` : '');
}

/* ---------- role guide ---------- */
const PH_STEPS = {ip: ['Build-up', 'Progression', 'Final third'], oop: ['High press', 'Mid block', 'Low block']};
const GUIDE_GRP = [['Goalkeeper', ['GK']], ['Centre-back', ['DC']], ['Full-back and wing-back', ['DL', 'WBL']], ['Defensive midfield', ['DM']], ['Central midfield', ['MC']], ['Attacking midfield', ['AMC']], ['Wide', ['ML', 'AML']], ['Striker', ['ST']]];
const guideOrder = () => { const seen = new Set(); return GUIDE_GRP.map(([l, cs]) => [l, ROLES.filter(r => !seen.has(r.id) && r.pos.some(c => cs.includes(c)) && seen.add(r.id))]); };
const inMyXI = () => new Set(slotRoles().flat().map(r => r.id));
/* FM26 role names for a player of FM23 or FM24, and the other way round */
const fm26Name = id => { const r = ROLESETS.fm26.find(x => x[0] === id); return r ? `${r[1]} (${r[5] === 'ip' ? 'with the ball' : 'without'})` : id; };

function guideIndex() {
  const q = fold((S.gq || '').trim()), mine = inMyXI();
  if (PHASED && !['ip', 'oop'].includes(S.gph)) S.gph = 'ip';
  $('#gd-seg').innerHTML = PHASED && !q ? `<div class="seg" role="group" aria-label="Phase">${['ip', 'oop'].map(k => `<button data-gph="${k}" aria-pressed="${S.gph === k}">${PHASE_LABEL[k]}</button>`).join('')}</div>` : '';
  const hit = r => { const g = guideOf(r); return !q || [r.name, r.ab, g?.s, g?.was, ...(g?.tags || [])].some(v => fold(v).includes(q)); };
  const L = guideOrder().map(([l, rs]) => [l, rs.filter(r => hit(r) && (q || !PHASED || r.phase === S.gph))]).filter(x => x[1].length);
  $('#gd-index').innerHTML = (L.length ? L.map(([l, rs]) => `<p class="gd-g">${l}</p>${rs.map(r => `<button class="gd-i" data-role="${r.id}"${r.id === S.gr ? ' aria-current="true"' : ''}><b class="rcd">${r.ab}</b><span>${esc(r.name)}${q && PHASED ? ` <small class="mut">${r.phase === 'ip' ? 'with the ball' : 'without'}</small>` : ''}</span>${mine.has(r.id) ? '<i class="dotx" role="img" aria-label="In your Best XI"></i>' : '<i></i>'}</button>`).join('')}`).join('') : '<p class="note" style="margin:14px 8px">No role matches. Try an FM24 name, such as mezzala or anchor.</p>') +
    (L.length ? '<p class="gd-key"><i></i>Used in your Best XI</p>' : '');
}

/* Small pitch: where the role starts and where it goes, in a formation that has the slot */
function roleMap(r) {
  const codes = r.pos, back3 = /^o?(S|C)?WCB$|^OCB$/.test(r.id), side = /^(BBM|BBP|WCM|oPDM|oWCDM|oWCCM)$/.test(r.id);
  const two = {oSOAM: 'AMC', oSOCF: 'ST'}[r.id];
  const ok = (f, i) => { const s = FORM[f][i], n = FORM[f].filter(x => x[0] === s[0]).length; return codes.includes(s[0]) && (!back3 || (n === 3 && s[1] !== 50)) && (!side || (n >= 2 && s[1] !== 50)) && (!two || n >= 2); };
  const f = [ui.formation, '4-2-3-1', '4-3-3', '4-4-2', '3-4-2-1', '3-5-2', ...Object.keys(FORM)].find(x => FORM[x].some((s, i) => ok(x, i)));
  if (!f) return '';
  const k = FORM[f].findIndex((s, i) => ok(f, i)), ph = r.phase === 'oop' ? 1 : 0;
  const slots = FORM[f].map((s, i) => { const ids = [...defaultIds(f, i)]; if (i === k) ids[ph] = r.id; return {code: s[0], x: s[1], y: s[2], role: ids.map(id => RB[id])}; });
  const P = shapeOf(slots, r.phase, false), p = P[k], X = v => (v * .68).toFixed(1), Y = v => (v * .92).toFixed(1);
  const moves = Math.hypot(p.x - p.bx, p.y - p.by) > 3;
  return `<div class="gd-map"><div class="pitch" role="img" aria-label="${esc(r.name)} in a ${f}: ${moves ? 'moves from the starting position' : 'holds position'}">${PITCH}<svg viewBox="0 0 68 92" aria-hidden="true">${P.map((q, i) => i === k ? '' : `<circle class="o" cx="${X(q.x)}" cy="${Y(q.y)}" r="2"/>`).join('')}${moves ? `<circle class="g" cx="${X(p.bx)}" cy="${Y(p.by)}" r="3"/><line class="a" x1="${X(p.bx)}" y1="${Y(p.by)}" x2="${X(p.x)}" y2="${Y(p.y)}"/>` : ''}<circle class="m" cx="${X(p.x)}" cy="${Y(p.y)}" r="3.4"/></svg></div>
    <p>${moves ? 'From the starting spot to the settled one' : 'Holds the starting spot'}, in a ${f}. An estimate, not match data.</p></div>`;
}

function guideDetail(r) {
  const g = guideOf(r) || {s: '', src: []}, oop = r.phase === 'oop', gk = isGKRole(r), mine = inMyXI().has(r.id);
  const other = r.phase === 'ip' ? 'Without the ball' : 'With the ball';
  const team = DATA.players.filter(p => p.gk === gk).map(p => ({p, v: fit(p, r), nat: gk || r.pos.some(c => p.pos.has(c))})).filter(o => o.v != null).sort((a, b) => b.nat - a.nat || b.v - a.v).slice(0, 6);
  const at = (L, tag) => L.map(a => `<dt>${FULL[a]}${tag ? `<small>${tag}</small>` : ''}</dt><dd>${esc(attrWhy(g, a, oop))}</dd>`).join('');
  // attributes with a reason written for this role come first
  const key = [...r.key].sort((a, b) => !!g.a?.[b] - !!g.a?.[a]);
  const list = L => `<ul>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  const linkOr = id => RB[id] ? roleLink(RB[id]) : esc(fm26Name(id));
  return `<div class="gd-head"><div>
      <p id="gd-back"><a href="#guide">‹ All roles</a></p>
      <h2><b class="rcd">${r.ab}</b>${esc(r.name)}</h2>
      <div class="gd-meta">${r.phase ? `<span class="tag">${PHASE_LABEL[r.phase]}</span>` : ''}<span class="tag">${r.pos.join(', ')}</span>${(g.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}${mine ? '<span class="conf c-high">in your Best XI</span>' : ''}</div>
      <p class="gd-lede">${esc(g.s)}</p>
      ${g.slot || g.pct ? `<p class="note">${[g.slot && esc(g.slot), g.pct && `Used in ${g.pct}% of the FM26 tactics uploaded to assman.ai (December 2026).`].filter(Boolean).join(' ')}</p>` : ''}
    </div></div>
    <div class="lead"><div class="col">
      ${g.m ? `<div class="card"><h3>What the player does</h3><div class="gd-move"><ol class="gd-mv">${g.m.map((t, i) => `<li><b>${PH_STEPS[r.phase][i]}</b>${esc(t)}</li>`).join('')}</ol>${roleMap(r)}</div></div>` : ''}
      ${g.d ? `<div class="card"><h3>What each duty changes</h3><dl class="gd-at">${Object.entries(g.d).map(([k, t]) => `<dt>${esc(k)}</dt><dd>${esc(t)}</dd>`).join('')}</dl></div>` : ''}
      <div class="card"><h3>Attributes that matter</h3><dl class="gd-at">${at(key, r.pref.length ? 'Key' : '')}${at(r.pref, 'Helps')}</dl>
        ${r.low ? '<p class="note" style="margin-top:12px">No game-derived source lists this role\'s attributes, so they come from community lists that disagree with each other.</p>' : ''}
        <p style="margin-top:12px"><button data-gedit="${r.id}">Change these in the role editor</button></p></div>
      <div class="card"><div class="grid2"><div><h3>When to use it</h3>${list(g.use || [])}</div><div><h3 style="margin-top:0">What it costs you</h3>${list(g.risk || [])}</div></div></div>
      ${g.note ? `<div class="card"><h3>What players report</h3><p>${esc(g.note)}</p></div>` : ''}
    </div><div class="col">
      <div class="card"><h3>Best in your squad</h3>${team.length ? team.map((o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${plink(o.p)}<small class="mut" style="display:block">${esc(o.p.posStr || '')}${o.nat ? '' : ' · not in this position yet'}</small></span><div class="trk"><i style="width:${barW(o.v)}%"></i></div><b>${Math.round(o.v)}</b></div>`).join('') : '<p class="note">No players to score.</p>'}</div>
      ${g.with ? `<div class="card"><h3>Works well with</h3><ul class="gd-w">${g.with.map(([ids, t]) => `<li><span>${ids.map(linkOr).join(', ')}</span><span>${esc(cap(t))}</span></li>`).join('')}</ul></div>` : ''}
      ${g.pair ? `<div class="card"><h3>${other}</h3><p class="note">Roles that suit the same player in the other phase, first choice first.</p><ul class="gd-w">${g.pair.map(id => `<li><b class="rcd">${RB[id]?.ab || ''}</b> ${linkOr(id)}</li>`).join('')}</ul></div>` : ''}
      ${g.was ? `<div class="card"><h3>In FM24 this was</h3><p>${esc(g.was)}</p></div>` : ''}
      ${g.now ? `<div class="card"><h3>In FM26 this became</h3><ul class="gd-w">${g.now.map(id => `<li>${linkOr(id)}</li>`).join('')}</ul></div>` : ''}
      <div class="card"><h3>Sources ${confTag(g.conf)}</h3><p class="src" style="margin:0">${srcLinks(g.src)}</p></div>
    </div></div>`;
}

function guideHome() {
  const L = PHASED ? ROLE_BASICS.fm26 : ROLE_BASICS.classic, rl = id => RB[id] ? roleLink(RB[id]) : esc(fm26Name(id));
  const old = PHASED ? [...ROLESETS.classic.map(([id, name]) => [name, GUIDE.classic[id].now]), ...CLASSIC_MORE.map(m => [m[0], m[3]])].sort((a, b) => a[0].localeCompare(b[0])) : [];
  return `<div class="card"><h3>How roles work in ${esc(VERSIONS[VER].short)}</h3><ul class="adv">${L.map(b => `<li>${esc(b.t)}</li>`).join('')}</ul>
      <p class="src">Sources: ${srcLinks([...new Set(L.flatMap(b => b.src))])}</p></div>
    ${PHASED ? `<div class="card"><h3>Combinations that work</h3><ul class="gd-w">${ROLE_COMBOS.map(c => `<li><span>${c.r.map(rl).join(' + ')}</span><span>${esc(c.t)}</span></li>`).join('')}</ul>
      <p class="src">Sources: ${srcLinks([...new Set(ROLE_COMBOS.flatMap(c => c.src))])}</p></div>
    <div class="card"><h3>Coming from FM24?</h3><p class="note">The nearest FM26 roles. Where two are given, the first is with the ball and the last without it.</p>
      <div class="scroll"><table class="stack"><thead><tr><th>FM24 role</th><th>FM26 roles</th></tr></thead><tbody>${old.map(([n, ids]) => `<tr><td data-l="FM24 role"><b>${esc(n)}</b></td><td data-l="FM26 roles" style="white-space:normal">${ids.map(rl).join(' · ')}</td></tr>`).join('')}</tbody></table></div></div>` :
    `<div class="card"><h3>Roles the app does not score</h3><p class="note">These exist in FM23 and FM24 but have no attribute list here.</p><ul class="gd-w">${CLASSIC_MORE.map(([n, pos, t]) => `<li><b>${esc(n)}</b> <small class="mut">${esc(pos)}</small><span>${esc(t)}</span></li>`).join('')}</ul></div>`}`;
}

function renderGuide() {
  const r = RB[S.gr] || null;
  if (r && r.phase && GDLAST !== r.id) S.gph = r.phase;
  GDLAST = r?.id;
  if ($('#gd-q').value !== (S.gq || '')) $('#gd-q').value = S.gq || '';
  guideIndex();
  $('#gd-wrap').classList.toggle('has', !!r);
  $('#gd-body').innerHTML = r ? guideDetail(r) : guideHome();
  // keep the chosen role in sight in the list, without moving the page
  const li = $('.gd-list'), cur = li.querySelector('[aria-current]');
  if (cur && li.scrollHeight > li.clientHeight) { const y = cur.offsetTop - li.offsetTop; if (y < li.scrollTop || y > li.scrollTop + li.clientHeight - 60) li.scrollTop = y - li.clientHeight / 2; }
}
let GDLAST = null;

/* ---------- role editor ---------- */
const RGRP = [['Goalkeepers', ['GK']], ['Centre-backs', ['DC']], ['Full-backs and wing-backs', ['DL','WBL']], ['Defensive midfield', ['DM']], ['Central midfield', ['MC']], ['Wide', ['ML','AML']], ['Attacking midfield', ['AMC']], ['Strikers', ['ST']]];
const edits = () => (ui.edits[roleSetKey()] ??= {});
function renderRoles() {
  const seen = new Set(), ed = edits();
  $('#ro-sel').innerHTML = RGRP.map(([l, cs]) => {
    const rs = ROLES.filter(r => !seen.has(r.id) && r.pos.some(c => cs.includes(c)));
    rs.forEach(r => seen.add(r.id));
    return rs.length ? `<optgroup label="${l}">${rs.map(r => `<option value="${r.id}"${r.id === S.redit ? ' selected' : ''}>${esc(r.full)} (${r.ab})${ed[r.id] ? ' · edited' : ''}</option>`).join('')}</optgroup>` : '';
  }).join('');
  $('#ro-kw').value = ui.kw; $('#ro-pw').value = ui.pw; $('#ro-ew').value = ui.ew;
  $('#ro-ver').textContent = VERSIONS[VER].rolesNote || `Roles for ${VERSIONS[VER].short}.`;
  const r = RB[S.redit], gk = isGKRole(r);
  $('#ro-body').innerHTML = `<p>${esc(guideOf(r)?.s || '')} <a href="#guide/${r.id}">Open in the role guide</a></p><p class="note">${esc(r.full)} plays at ${r.pos.join(', ')}. ${PHASED && !r.pref.length ? `${r.key.length} key attributes` : `${r.key.length} key and ${r.pref.length} preferred attributes`}${ed[r.id] ? ', edited by you' : ''}.${r.low ? ' <span class="conf c-low">community list</span> No game-derived source was found for this role, so these attributes are less certain.' : ''}</p><div class="attrs">${groupsFor(gk).map(([g, L]) => `<div class="card"><h3>${g}</h3>${L.map(a => { const s = r.key.includes(a) ? 2 : r.pref.includes(a) ? 1 : 0; return `<button class="ab s${s}" data-cyc="${a}" aria-label="${FULL[a]}: ${['not used', 'preferred', 'key'][s]}"><span>${FULL[a]}</span><em>${['', 'Preferred', 'Key'][s]}</em></button>`; }).join('')}</div>`).join('')}</div>`;
  const top = DATA.players.filter(p => p.gk === gk).map(p => ({p, v: fit(p, r), f: roleFam(p, r)})).filter(o => o.v != null).sort((a, b) => b.v - a.v).slice(0, 12);
  const eg = ENGINE[engineGroup(r.pos[0])], ew = Object.entries(eg.w).sort((a, b) => b[1] - a[1]);
  $('#ro-eng').innerHTML = `<h3>Match-engine weighting${ui.ew > 0 ? '' : ' (off)'}</h3>
    <p class="note">${esc(eg.why)} Added to this role on top of its own attributes${ui.ew !== 1 ? `, times ${ui.ew}` : ''}. A weight of 3 counts like one more key attribute.</p>
    ${ew.map(([a, v], i) => `<div class="rr${i === 0 ? ' first' : ''}"><span>${FULL[a]}${ENGINE_CURVE[a] ? ` <small class="mut">${ENGINE_CURVE[a] > 1 ? 'pays off most at the top' : 'hurts most when low'}</small>` : ''}</span><div class="trk"><i style="width:${v / 4 * 100}%"></i></div><b>${v}</b></div>`).join('')}
    <p class="src">Based on engine tests: ${srcLinks(ENGINE_SRC)}</p>`;
  $('#ro-toph').textContent = `Best players for ${r.name.toLowerCase()}`;
  $('#ro-top').innerHTML = top.length ? top.map((o, i) => `<div class="rr${i === 0 ? ' first' : ''}"><span><button class="lnk" data-p="${esc(o.p.name)}">${esc(o.p.name)}</button><small class="mut" style="display:block;font-size:13px">${esc(o.p.posStr || '')}${o.f < 1 ? ' · not in this position yet' : ''}</small></span><div class="trk"><i style="width:${barW(o.v)}%"></i></div><b>${Math.round(o.v)}</b></div>`).join('') : '<p class="note">No players with these attributes.</p>';
}

/* ---------- import ---------- */
const verOptions = sel => Object.entries(VERSIONS).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(v.name)}</option>`).join('');
const viewText = () => VIEW_COLUMNS.map(([g, cs]) => `${g}: ${cs.join(', ')}`).join('\n');
function renderImport() {
  const v = VERSIONS[ui.impVer] || VERSIONS[DEFAULT_VERSION];
  $('#imp-ver').innerHTML = verOptions(ui.impVer);
  $('#imp-kind').value = ['scout', 'youth', 'opp'].includes(ui.impKind) ? ui.impKind : 'squad';
  $('#howto').innerHTML = `<h3>How to export from ${esc(v.short)}</h3><ol>${v.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` +
    (v.link ? `<p><a href="${esc(v.link[1])}" target="_blank" rel="noopener">${esc(v.link[0])}</a></p>` : '') +
    `<details><summary>Youth team, opponent and scouting files</summary><p class="note"><b>Youth team:</b> export your youth team's squad screen the same way and choose "Youth team" above. Your Best XI then uses only the senior squad, and the U19 tab shows both.</p>` +
    `<p class="note"><b>Next opponent:</b> open their squad screen in FM, export it with the same view and choose "Next opponent". The Tactics tab then shows their line-up and ratings. Keep the Picked column in the view: it gives their usual starters and formation.</p>` +
    `<p class="note"><b>Scouting list:</b> export a Player Search or your scouting shortlist the same way, with the same view, and choose "A scouting list" above. It is kept beside your squad and shown on the Scouting tab.</p></details>` +
    '<p class="note">Files are read in your browser and never uploaded. Attribute ranges from partial scouting such as 12-15 are read as their middle value; opponent ratings show the whole range.</p>';
  $('#viewkit').innerHTML = `<h3>The FM view to export with</h3>` +
    (v.view ? `<p><a class="btn pri" href="${esc(v.view)}" download>Download the ${esc(v.short)} view</a></p><p class="note">In ${esc(v.short)}, open the view menu on your Squad screen and choose Import View, then pick the downloaded file.</p>` :
      `<p class="note">No ready-made ${esc(v.short)} view file yet. Add these columns to a custom view yourself; you only need to do it once.</p>`) +
    `<details><summary>Columns the app reads</summary><div class="vcols">${VIEW_COLUMNS.map(([g, cs]) => `<div><b>${esc(g)}</b><p>${cs.map(esc).join(', ')}</p></div>`).join('')}</div>
    <p><button id="copy-cols">Copy column list</button> <span id="copy-ok" class="note" role="status"></span></p></details>`;
  $('#imp-list').innerHTML = S.snaps.map(s => {
    const d = squadOf(s);
    const k = s.kind, now = k === 'scout' ? s.id === ui.scout : k === 'youth' ? s.id === YSNAP?.id : k === 'opp' ? s.id === OSNAP?.id : s.id === S.cur;
    const kindL = {scout: 'Scouting list · ', youth: 'Youth team · ', opp: 'Opponent · '}[k] || '', nowL = {scout: ' · open on Scouting', youth: ' · open on U19', opp: ' · open on Tactics'}[k] || ' · showing now';
    const showable = k !== 'youth' || youthSnaps().includes(s);
    return `<div class="ds"><span>${s.sample ? `<b>${esc(s.label)}</b>` : `<input class="dsn" data-ren="${esc(s.id)}" value="${esc(s.label)}" aria-label="Name of this import" maxlength="60">`} <span class="mut">${kindL}${esc(VERSIONS[s.ver]?.short || '')} · ${d.error ? 'could not be read' : `${d.players.length} players · ${d.info.attrs.size} attributes`}${now ? nowL : ''}</span></span><span>${!now && showable ? `<button data-${k === 'scout' ? 'scshow' : k === 'youth' ? 'yshow' : k === 'opp' ? 'opshow' : 'ds'}="${esc(s.id)}">Show</button> ` : ''}${s.sample ? '' : `<button data-del="${esc(s.id)}">${S.arm === s.id ? 'Confirm delete' : 'Delete'}</button>`}</span></div>`;
  }).join('');
}
const msg = (ok, html) => { $('#imp-msg').innerHTML = `<div class="msg ${ok ? 'ok' : 'err'}">${html}</div>`; };
function ingest(txt, name, enc) {
  const t = parseAny(txt);
  if (t.error) { msg(false, esc(t.error)); return; }
  if (!t.headers.length) { msg(false, 'Nothing to read in that file. It needs a header row and one row per player.'); return; }
  const sq = buildSquad(t.headers, t.rows);
  if (sq.error) { msg(false, esc(sq.error) + `<br><span class="note">Headings found: ${esc(t.headers.slice(0, 14).join(', '))}${t.headers.length > 14 ? '…' : ''}</span>`); return; }
  const own = ($('#imp-name')?.value || '').trim().slice(0, 60);
  const label = own || `${name} · ${new Date().toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})}`;
  if ($('#imp-name')) $('#imp-name').value = '';
  const scout = ui.impKind === 'scout', youth = ui.impKind === 'youth', opp = ui.impKind === 'opp';
  const snap = {id: 'u' + Date.now(), label, ver: ui.impVer, headers: t.headers, rows: t.rows, ...(scout ? {kind: 'scout'} : youth ? {kind: 'youth'} : opp ? {kind: 'opp'} : {})};
  S.snaps.push(snap);
  const kept = saveSnaps();
  const miss = (sq.players.some(p => !p.gk) ? OUT : GKG).filter(a => !sq.info.attrs.has(a));
  const garbled = t.rows.slice(0, 50).some(r => r.some(c => c.includes('Ã') || c.includes('Â') || c.includes(BAD_CHAR)));
  msg(true, `Read <b>${sq.players.length} ${scout ? 'scouted ' : youth ? 'youth team ' : opp ? 'opponent ' : ''}players</b> as <b>${esc(label)}</b> and <b>${sq.info.attrs.size}</b> attributes (${esc(t.kind)}, ${esc(enc)}).` +
    (sq.info.noName ? '<br><b>This file has no Player (name) column</b>, so players are labelled by row, position and age (for example #12 ST (C) 24). Add the Player column to your view in FM and export again to see names, and to compare exports on the Development tab.' : '') +
    (sq.info.starsBad ? '<br><b>Ability and potential stars were ignored:</b> every player in the file has 4.5 or 5 stars, which happens when the export plugin misreads the star icons. Those columns stay blank for this file.' : '') +
    (miss.length ? `<br>Missing attributes: ${miss.map(lab).join(', ')}. Role scores use the attributes that are there; add the rest to your FM view for full accuracy.` : '') +
    (sq.info.extra.length ? `<br>Other columns kept on player pages: ${esc(sq.info.extra.join(', '))}.` : '') +
    (garbled ? '<br>Some names look garbled. If so, open the file in a text editor, save it as UTF-8 and import it again.' : '') +
    (kept ? '' : '<br>This browser could not save the export (storage is full or turned off), so you will need to import it again next visit.') +
    (scout ? '<br><a href="#scout">See how they fit your squad on the Scouting tab</a>.' : '') +
    (opp ? `<br><a href="#tactics">Set up the match on the Tactics tab</a>.${sq.players.some(pickedCode) ? ' Their line-up is read from the Picked column.' : ' This file has no Picked column, so their line-up is picked from the best fits.'}` : '') +
    (youth ? (S.snaps.find(s => s.id === S.cur)?.sample ? '<br>Now import your senior squad too, choosing "My squad": the youth team is shown with your own squad, not the sample one.' : '<br><a href="#u19">See them on the U19 tab</a>.') : ''));
  if (scout) { ui.scout = snap.id; saveUI(); pickScout(); renderImport(); return; }
  if (youth) { ui.youth = snap.id; saveUI(); pickYouth(); renderImport(); return; }
  if (opp) { ui.oppSnap = snap.id; saveUI(); pickOpp(); renderImport(); return; }
  S.sel = null; S.cmp = [];
  setData(snap.id);
}
async function readFile(f) { const {text, enc} = await decodeFile(f); ingest(text, f.name, enc); }
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.append(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (x) {}
    ta.remove();
    return ok;
  }
}

/* ---------- shell ---------- */
const TABS = ['xi', 'tactics', 'oppr', 'squad', 'plan', 'wages', 'room', 'games', 'u19', 'scout', 'player', 'matrix', 'compare', 'growth', 'guide', 'roles', 'import'];
const R = {xi: renderXI, tactics: renderTactics, oppr: renderOppReport, squad: renderSquad, plan: renderPlan, wages: renderWages, room: renderRoom, games: renderGames, u19: renderU19, scout: renderScout, player: renderPlayer, matrix: renderMatrix, compare: renderCompare, growth: renderGrowth, guide: renderGuide, roles: renderRoles, import: renderImport};
function render() {
  const cur = S.snaps.find(s => s.id === S.cur);
  $('#ds').innerHTML = squadSnaps().map(s => `<option value="${esc(s.id)}"${s.id === S.cur ? ' selected' : ''}>${esc(s.label)}</option>`).join('');
  $('#ver').innerHTML = Object.entries(VERSIONS).map(([k, v]) => `<option value="${k}"${k === VER ? ' selected' : ''}>${esc(v.short)}</option>`).join('');
  $('#note').textContent = cur?.sample ? 'Sample squad of fictional players. Import your own export to replace it.' : `${DATA.players.length} players loaded from your ${VERSIONS[VER].short} export.`;
  document.querySelectorAll('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + S.tab));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + S.tab));
  R[S.tab]();
}
/* Slide-in menu on narrow screens */
function menu(open) {
  const was = $('#side').classList.contains('open');
  $('#side').classList.toggle('open', open); $('#scrim').hidden = !open; $('#menu').setAttribute('aria-expanded', open);
  if (open) $('#menu-close').focus(); else if (was) $('#menu').focus();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#side').classList.contains('open')) menu(false); });
function go(tab) {
  S.tab = tab;
  render();
  syncURL(true);
  window.scrollTo({top: 0});
}
const toggleOut = (n, avail) => { ui.out = ui.out.filter(x => x !== n); if (!avail) ui.out.push(n); saveUI(); };

/* Markdown export on claude.ai: the whole squad, not just the rows on screen */
addEventListener('claude:export', e => e.detail?.setRows?.('#sq-t', DATA.players.map(p => { const rl = rolesFor(p), o2 = PHASED ? rolesFor(p, 'oop')[0] : null; return {Player: p.name, Position: p.posStr || '', Age: p.age || '', 'Best role': rl[0] ? `${rl[0].r.name} (${Math.round(rl[0].v)})` : '', 'Best out-of-possession role': o2 ? `${o2.r.name} (${Math.round(o2.v)})` : '', Available: ui.out.includes(p.name) ? 'No' : 'Yes', Ability: p.ab ?? '', Potential: p.pt ?? '', Value: p.value || '', Wage: p.wage || '', Expires: p.expires || ''}; })));
const onRoute = () => { if (location.hash === LASTH) return; const was = S.tab; if (applyRoute()) { render(); syncURL(false); if (was !== S.tab) window.scrollTo({top: 0}); } };
addEventListener('hashchange', onRoute);
addEventListener('popstate', onRoute);
document.addEventListener('click', async e => {
  const t = e.target;
  let el;
  if (t.closest('#menu')) { menu(true); return; }
  if (t.closest('#menu-close') || t.id === 'scrim' || t.closest('.tabs a')) menu(false);
  if (t.id === 'plan-all') { S.planAll = !S.planAll; renderPlan(); $('#plan-all').focus(); return; }
  if ((el = t.closest('[data-role]'))) { S.gr = el.dataset.role; go('guide'); return; }
  if ((el = t.closest('[data-gph]'))) { S.gph = el.dataset.gph; renderGuide(); $(`[data-gph="${S.gph}"]`)?.focus(); return; }
  if ((el = t.closest('[data-gedit]'))) { S.redit = el.dataset.gedit; go('roles'); return; }
  if ((el = t.closest('[data-ppos]'))) { S.plPos = el.dataset.ppos; const p = findP(S.sel); if (p) { $('#pl-pos-pitch').innerHTML = posPitchHTML(p); $('#pl-pos-roles').innerHTML = posRolesHTML(p); $(`[data-ppos="${S.plPos}"]`)?.focus(); } return; }
  if ((el = t.closest('[data-copy]'))) { try { await navigator.clipboard.writeText(el.dataset.copy); el.textContent = 'Copied'; } catch (err) { el.textContent = 'Copy failed: select the text'; } return; }
  if ((el = t.closest('[data-pltab]'))) { showPlTab(el.dataset.pltab); return; }
  if ((el = t.closest('[data-oppph]'))) { oppState().ph = el.dataset.oppph; saveUI(); $('#tc-opp').innerHTML = oppHTML(S.tcE); $(`[data-oppph="${ui.opp.ph}"]`)?.focus(); return; }
  if (t.closest('#pl-prev')) { stepPlayer(-1); return; }
  if (t.closest('#pl-next')) { stepPlayer(1); return; }
  if ((el = t.closest('[data-p]'))) { S.sel = el.dataset.p; go('player'); return; }
  if ((el = t.closest('[data-tag]'))) { const k = el.dataset.tag; ui.tags = ui.tags.includes(k) ? ui.tags.filter(x => x !== k) : [...ui.tags, k]; S.style = null; saveUI(); renderTactics(); return; }
  if ((el = t.closest('[data-shape]'))) { ui.shape = el.dataset.shape; saveUI(); document.querySelectorAll('[data-shape]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shape === shapeNow())); document.querySelectorAll('.pitch').forEach(reshape); return; }
  if ((el = t.closest('[data-gostyle]'))) { S.style = el.dataset.gostyle; go('tactics'); return; }
  if ((el = t.closest('[data-useform]'))) { ui.formation = el.dataset.useform; S.slot = null; saveUI(); go('xi'); return; }
  if ((el = t.closest('[data-style]'))) { S.style = el.dataset.style; renderTactics(); return; }
  if ((el = t.closest('[data-usestyle]'))) { const st = STYLES.find(x => x.id === el.dataset.usestyle); ui.formation = st.form; ui.slotRoles[roleSetKey() + ':' + st.form] = st.slots.map(a => [...a]); S.slot = null; saveUI(); go('xi'); return; }
  if ((el = t.closest('#u19-pitch [data-slot]'))) {
    const i = +el.dataset.slot, on = S.uslot !== i;
    S.uslot = on ? i : null; S.upos = on ? FORM[ui.formation][i][0] : 'ALL'; renderU19();
    if (innerWidth < 860 && on) $('#u19-side').scrollIntoView({block: 'start'});
    $(`#u19-pitch [data-slot="${i}"]`)?.focus({preventScroll: true}); return;
  }
  if (t.closest('#u19-back')) { S.uslot = null; S.upos = 'ALL'; renderU19(); return; }
  if (t.closest('#u19-reset')) { S.uslot = null; S.upos = S.uteam = S.ust = 'ALL'; S.uq = ''; renderU19(); $('#u19-q').focus(); return; }
  if ((el = t.closest('[data-us]'))) { const k = el.dataset.us; S.us = S.us.k === k ? {k, d: -S.us.d} : {k, d: ['name', 'age', 'status', 'ready', 'dev', 'exp'].includes(k) ? 1 : -1}; renderU19(); $(`[data-us="${k}"]`)?.focus({preventScroll: true}); return; }
  if ((el = t.closest('[data-slot]'))) { S.slot = +el.dataset.slot; renderXI(); return; }
  if ((el = t.closest('[data-sort]'))) { const k = el.dataset.sort; S.sort = S.sort.k === k ? {k, d: -S.sort.d} : {k, d: ['name', 'pos', 'exp'].includes(k) ? 1 : -1}; renderSquad(); return; }
  if ((el = t.closest('[data-mxs]'))) { S.msort = S.msort === el.dataset.mxs ? null : el.dataset.mxs; renderMatrix(); return; }
  if ((el = t.closest('[data-cyc]'))) {
    const r = RB[S.redit], a = el.dataset.cyc, s = r.key.includes(a) ? 2 : r.pref.includes(a) ? 1 : 0;
    r.key = r.key.filter(x => x !== a); r.pref = r.pref.filter(x => x !== a);
    if (s === 0) r.pref.push(a); else if (s === 1) r.key.push(a);
    const same = (x, y) => x.length === y.length && x.every(v => y.includes(v));
    if (same(r.key, r.dk) && same(r.pref, r.dp)) delete edits()[r.id]; else edits()[r.id] = {key: r.key, pref: r.pref};
    saveUI(); clearCache(); renderRoles(); return;
  }
  if ((el = t.closest('[data-ds]'))) { setData(el.dataset.ds); return; }
  if ((el = t.closest('[data-opshow]'))) { ui.oppSnap = el.dataset.opshow; saveUI(); pickOpp(); go('tactics'); return; }
  if ((el = t.closest('[data-yshow]'))) { ui.youth = el.dataset.yshow; saveUI(); pickYouth(); go('u19'); return; }
  if ((el = t.closest('[data-scshow]'))) { ui.scout = el.dataset.scshow; saveUI(); pickScout(); go('scout'); return; }
  if ((el = t.closest('[data-wsort]'))) { const k = el.dataset.wsort; S.wsort = S.wsort.k === k ? {k, d: -S.wsort.d} : {k, d: ['name', 'exp', 'age'].includes(k) ? 1 : -1}; renderWages(); return; }
  if ((el = t.closest('[data-scs]'))) { const k = el.dataset.scs; S.scs = S.scs.k === k ? {k, d: -S.scs.d} : {k, d: ['name', 'pos', 'exp', 'club', 'age'].includes(k) ? 1 : -1}; renderScout(); return; }
  if ((el = t.closest('[data-scmp]'))) { S.cmp = JSON.parse(el.dataset.scmp); go('compare'); return; }
  if ((el = t.closest('[data-del]'))) {
    const id = el.dataset.del;
    if (S.arm !== id) { S.arm = id; renderImport(); return; }
    S.arm = null; S.snaps = S.snaps.filter(s => s.id !== id); SQ.delete(id); SCQ.delete(id); saveSnaps();
    if (ui.scout === id) { ui.scout = null; saveUI(); pickScout(); }
    if (ui.youth === id) { ui.youth = null; saveUI(); }
    if (ui.oppSnap === id) { ui.oppSnap = null; saveUI(); }
    pickYouth(); pickOpp();
    if (S.cur === id) setData('sample-mid'); else renderImport();
    return;
  }
  if (t.closest('#xi-reset')) { delete ui.slotRoles[formKey()]; saveUI(); renderXI(); return; }
  if (t.closest('#sq-all')) { S.all = true; renderSquad(); return; }
  if ((el = t.closest('[data-scmore]'))) { S.scall[el.dataset.scmore] = true; renderScout(); return; }
  if (t.closest('#sc-reset')) { S.scq = S.scage = ''; S.scup = false; S.scgrp = 'ALL'; ui.scInt = ''; saveUI(); renderScout(); $('#sc-q').focus(); return; }
  if (t.closest('#sc-go')) { $('#sc-xi').scrollIntoView({block: 'start'}); $('#sc-xi').focus({preventScroll: true}); return; }
  if (t.closest('#sc-clear')) { ui.short[ui.scout] = []; saveUI(); renderScout(); return; }
  if (t.closest('#pl-cmp')) { S.cmp = [S.sel, ...S.cmp.filter(n => n && n !== S.sel)].slice(0, 3); go('compare'); return; }
  if (t.closest('#ro-reset')) { const r = RB[S.redit]; r.key = [...r.dk]; r.pref = [...r.dp]; delete edits()[r.id]; saveUI(); clearCache(); renderRoles(); return; }
  if (t.closest('#ro-resetall')) { ui.edits[roleSetKey()] = {}; ui.kw = 3; ui.pw = 1; ui.ew = 1; saveUI(); loadRoles(VER); renderRoles(); return; }
  if (t.closest('#paste-go')) { const v = $('#paste').value; if (v.trim()) ingest(v, 'Pasted text', 'pasted'); return; }
  if (t.closest('#cmp-copy')) { const ok = await copyText($('#cmp-report').innerText.replace(/Copy report\s*/, '').trim()); $('#cmp-copy-ok').textContent = ok ? 'Copied.' : 'Copy failed: select the text instead.'; return; }
  if (t.closest('#copy-cols')) { const ok = await copyText(viewText()); $('#copy-ok').textContent = ok ? 'Copied.' : 'Copy failed: select the list above instead.'; return; }
});
document.addEventListener('change', e => {
  const t = e.target, id = t.id;
  if (t.dataset.out != null) { toggleOut(t.dataset.out, t.checked); renderSquad(); return; }
  if (t.dataset.sl != null) { const n = t.dataset.sl, L = shortlist().filter(x => x !== n); if (t.checked) L.push(n); ui.short[ui.scout] = L; saveUI(); const g = t.dataset.g; renderScout(); [...document.querySelectorAll('[data-sl]')].find(x => x.dataset.sl === n && x.dataset.g === g)?.focus({preventScroll: true}); return; }
  if (t.dataset.oppslot != null) { const o = oppState(), k = t.dataset.ph || (o.ph === 'they' ? 'ip' : 'oop'); o[k][+t.dataset.oppslot] = t.value; saveUI(); $('#tc-opp').innerHTML = oppHTML(S.tcE); $(`[data-oppslot="${t.dataset.oppslot}"][data-ph="${k}"]`)?.focus(); return; }
  if (t.dataset.oppp != null) { oppState().xi[+t.dataset.oppp] = t.value; saveUI(); $('#tc-opp').innerHTML = oppHTML(S.tcE); $(`[data-oppp="${t.dataset.oppp}"]`)?.focus(); return; }
  if (t.dataset.ren != null) { const sn = S.snaps.find(x => x.id === t.dataset.ren), v = t.value.trim().slice(0, 60); if (sn && v && v !== sn.label) { sn.label = v; saveSnaps(); render(); } else t.value = sn?.label || ''; return; }
  if (id === 'or-sq') { ui.oppSnap = t.value; saveUI(); pickOpp(); renderOppReport(); $('#or-sq')?.focus(); return; }
  if (id === 'opp-sq') { ui.oppSnap = t.value; saveUI(); pickOpp(); $('#tc-opp').innerHTML = oppHTML(S.tcE); $('#opp-sq')?.focus(); return; }
  if (id === 'opp-f') { const o = oppState(); o.form = t.value; o.ip = []; o.oop = []; o.xi = []; saveUI(); $('#tc-opp').innerHTML = oppHTML(S.tcE); $('#opp-f')?.focus(); return; }
  if (id === 'opp-side') { oppState().side = t.value; saveUI(); $('#tc-opp').innerHTML = oppHTML(S.tcE); $('#opp-side')?.focus(); return; }
  if (id === 'ds') setData(t.value);
  else if (id === 'ver') {
    const s = S.snaps.find(x => x.id === S.cur);
    s.ver = t.value;
    if (!s.sample) saveSnaps();
    loadRoles(t.value); render();
  }
  else if (id === 'imp-ver') { ui.impVer = t.value; saveUI(); renderImport(); }
  else if (id === 'imp-kind') { ui.impKind = t.value; saveUI(); }
  else if (id === 'u19-pos') { S.upos = t.value; S.uslot = null; renderU19(); }
  else if (id === 'u19-team') { S.uteam = t.value; renderU19(); }
  else if (id === 'u19-st') { S.ust = t.value; renderU19(); }
  else if (id === 'u19-list') { ui.youth = t.value; saveUI(); pickYouth(); renderU19(); }
  else if (id === 'sc-list') { ui.scout = t.value; S.scall = {}; saveUI(); pickScout(); renderScout(); }
  else if (id === 'wg-who') { S.wwho = t.value; renderWages(); }
  else if (id === 'wg-f') { S.wf = t.value; renderWages(); }
  else if (id === 'sc-grp') { S.scgrp = t.value; renderScout(); }
  else if (id === 'sc-u19') { ui.scU19 = t.checked; saveUI(); renderScout(); }
  else if (id === 'sc-int') { ui.scInt = t.value; saveUI(); renderScout(); }
  else if (id === 'sc-age') { S.scage = t.value; renderScout(); }
  else if (id === 'sc-up') { S.scup = t.checked; renderScout(); }
  else if (id === 'xi-f') { ui.formation = t.value; S.slot = null; saveUI(); renderXI(); }
  else if (id === 'xi-fam') { ui.fam = t.checked; saveUI(); renderXI(); }
  else if (/^xi-role-\d$/.test(id)) { const arr = slotRoles().map(rs => rs.map(r => r.id)); arr[S.slot][+id.slice(-1)] = t.value; ui.slotRoles[formKey()] = arr; saveUI(); renderXI(); }
  else if (id === 'sq-grp') { S.grp = t.value; renderSquad(); }
  else if (id === 'pl-sel') { S.sel = t.value; renderPlayer(); syncURL(true); }
  else if (id === 'pl-av') toggleOut(S.sel, t.checked);
  else if (/^cmp\d$/.test(id)) { const c = [0, 1, 2].map(i => S.cmp[i] || ''); c[+id[3]] = t.value; S.cmp = c; renderCompare(); }
  else if (id === 'gr-base') { S.base = t.value; renderGrowth(); }
  else if (id === 'mx-g') { S.mgrp = t.value; S.msort = null; renderMatrix(); }
  else if (id === 'mx-nat') { S.mnat = t.checked; renderMatrix(); }
  else if (id === 'mx-ph') { S.mph = t.value; S.msort = null; renderMatrix(); }
  else if (id === 'ro-sel') { S.redit = t.value; renderRoles(); }
  else if (id === 'ro-kw' || id === 'ro-pw' || id === 'ro-ew') { const v = parseFloat(t.value); if (!isNaN(v) && v >= 0) { ui[{'ro-kw': 'kw', 'ro-pw': 'pw', 'ro-ew': 'ew'}[id]] = v; saveUI(); clearCache(); renderRoles(); } }
  else if (id === 'file' && t.files[0]) { readFile(t.files[0]); t.value = ''; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'gd-q') { S.gq = e.target.value; guideIndex(); }
  else if (e.target.id === 'u19-q') { S.uq = e.target.value; renderU19(); }
  else if (e.target.id === 'sq-q') { S.q = e.target.value; renderSquad(); }
  else if (e.target.id === 'sc-q') { S.scq = e.target.value; const pos = e.target.selectionStart; renderScout(); e.target.setSelectionRange?.(pos, pos); }
});
/* Wage chart tooltip */
const wTip = e => {
  const g = e.target.closest?.('#wg-chart .wd'), tip = $('#wg-tip');
  if (!tip) return;
  if (!g) { if (e.type !== 'pointerover' || !e.target.closest?.('#wg-chart')) tip.hidden = true; return; }
  const [n, w, f, v, l] = JSON.parse(g.dataset.tip), box = $('#wg-chart').getBoundingClientRect(), r = g.getBoundingClientRect();
  tip.innerHTML = `<b>${esc(n)}</b><span>Wage ${esc(w)} ${esc(l)}</span><span>Fair ${esc(f)} ${esc(l)}</span><span>${esc(v)}</span>`;
  tip.hidden = false;
  const x = r.left - box.left + r.width / 2, y = r.top - box.top;
  tip.style.left = Math.min(box.width - 190, Math.max(0, x - 90)) + 'px'; tip.style.top = Math.max(0, y - 92) + 'px';
};
['pointerover', 'focusin'].forEach(ev => document.addEventListener(ev, wTip));
document.addEventListener('pointerout', e => { if (e.target.closest?.('#wg-chart .wd') && !e.relatedTarget?.closest?.('#wg-chart .wd')) { const t = $('#wg-tip'); if (t) t.hidden = true; } });
const drop = $('#drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) readFile(f); });

/* ---------- start ---------- */
S.boot = true;
if (!VERSIONS[ui.impVer]) ui.impVer = DEFAULT_VERSION;
setData(S.cur);
}

/* Arrow keys move between the player sections */
document.addEventListener('keydown', e => {
  const b = e.target.closest?.('.ptabs [role=tab]');
  if (!b || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const ks = PLTABS.map(([k]) => k), i = ks.indexOf(b.dataset.pltab);
  const n = e.key === 'Home' ? 0 : e.key === 'End' ? ks.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + ks.length) % ks.length;
  e.preventDefault(); showPlTab(ks[n], true);
});
