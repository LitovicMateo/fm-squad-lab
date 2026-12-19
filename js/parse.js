/* Reading exports: CSV (any delimiter), FM's "Text File" print (pipe tables), HTML tables. */

const BAD_CHAR = String.fromCharCode(0xFFFD);

/* "14" -> 14, "12-15" -> 13.5 (partial scouting), "4,5" -> 4.5, "-" -> null */
function num(v) {
  const s = String(v ?? '').trim();
  if (!s || /^[-–—?]+$/.test(s)) return null;
  const m = s.match(/^(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)$/);
  if (m) return (parseFloat(m[1].replace(',', '.')) + parseFloat(m[2].replace(',', '.'))) / 2;
  const n = parseFloat(s.replace(',', '.'));
  return isNaN(n) ? null : n;
}

/* "€12.5M - €16M" -> 14.25e6, "£45,000 p/w" -> 45000; per-year wages become weekly */
function money(s, wage) {
  if (!s) return null;
  const one = p => {
    const m = p.match(/(\d[\d.,]*)\s*([KkMmBb])?/);
    if (!m) return null;
    let x = m[1];
    if (!m[2] && /[.,]\d{3}([.,]\d{3})*$/.test(x)) x = x.replace(/[.,]/g, '');
    else x = x.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
    return parseFloat(x) * ({k: 1e3, m: 1e6, b: 1e9}[(m[2] || '').toLowerCase()] || 1);
  };
  const v = String(s).split(/\s[-–]\s/).map(one).filter(x => x != null && !isNaN(x));
  if (!v.length) return null;
  let n = v.reduce((a, b) => a + b) / v.length;
  if (wage && /p\/?a|per annum|\/yr|a year/i.test(s)) n /= 52;
  return n;
}

/* Sortable yyyymmdd from "30/6/2028", "2028-06-30" or "2028" */
function dateKey(s) {
  const t = String(s || '');
  let m = t.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  if (m) return +m[3] * 1e4 + +m[2] * 100 + +m[1];
  m = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return +m[1] * 1e4 + +m[2] * 100 + +m[3];
  m = t.match(/(\d{4})/);
  return m ? +m[1] * 1e4 + 630 : null;
}

function parseDelim(text) {
  const t = text.replace(/^sep=.\r?\n/i, '');
  const first = t.split(/\r?\n/).find(l => l.trim()) || '';
  const cnt = c => first.split(c).length - 1;
  const d = [';', '\t', ','].sort((a, b) => cnt(b) - cnt(a))[0];
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && cell === '') q = true;
    else if (ch === d) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const ne = rows.filter(r => r.some(c => c.trim()));
  return {headers: (ne[0] || []).map(h => h.trim()), rows: ne.slice(1), kind: d === ';' ? 'semicolon-separated' : d === ',' ? 'comma-separated' : 'tab-separated'};
}

/* FM's Print > Text File: "| Inf | Name | Position |" rows with "| ----- |" rules between */
function parsePipe(text) {
  const lines = text.split(/\r?\n/).filter(l => l.includes('|') && !/^[\s|\-=+_]*$/.test(l));
  const rows = lines.map(l => {
    const c = l.split('|').map(x => x.trim());
    if (c[0] === '') c.shift();
    if (c.length && c[c.length - 1] === '') c.pop();
    return c;
  });
  return {headers: rows[0] || [], rows: rows.slice(1), kind: 'FM text export'};
}

function parseHTML(text) {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const ts = [...doc.querySelectorAll('table')];
  if (!ts.length) return null;
  const t = ts.sort((a, b) => b.rows.length - a.rows.length)[0];
  const rows = [...t.rows].map(r => [...r.cells].map(c => c.textContent.replace(/\s+/g, ' ').trim())).filter(r => r.some(Boolean));
  return {headers: rows[0] || [], rows: rows.slice(1), kind: 'HTML table'};
}

/* Picks the right reader for whatever was dropped or pasted */
function parseAny(raw) {
  const text = raw.replace(/^\uFEFF/, '');
  if (/^\s*\{\\rtf/.test(text)) return {error: 'This is a formatted rich-text file. In FM, print the screen as Web Page or Text File instead.'};
  if (/<table[\s>]/i.test(text)) return parseHTML(text) || {error: 'No table was found in that HTML file.'};
  const first = text.split(/\r?\n/).find(l => l.trim()) || '';
  if ((first.match(/\|/g) || []).length >= 3) return parsePipe(text);
  return parseDelim(text);
}

const isNumCol = (rows, i) => {
  const v = rows.slice(0, 20).map(r => (r[i] || '').trim()).filter(Boolean);
  return v.length > 0 && v.every(x => /^[\d\s\-–.,]+$/.test(x));
};

/* Headings + rows -> players with attributes, details and any extra columns */
function buildSquad(headers, rows) {
  const map = [], info = {attrs: new Set(), meta: new Set(), extra: []};
  headers.forEach((h, i) => {
    const k = norm(h);
    let t = null;
    if (k === 'nat') t = isNumCol(rows, i) ? ['a', 'Nat'] : ['m', 'nation'];      // Natural fitness or Nationality
    else if (k === 'pos') t = isNumCol(rows, i) ? ['a', 'Pos'] : ['m', 'posStr']; // Positioning or Position
    else if (META_IX[k]) t = ['m', META_IX[k]];
    else if (ATTR_IX[k]) t = ['a', ATTR_IX[k]];
    else if (h.trim()) t = ['x', h.trim()];
    if (t && t[0] !== 'x' && map.some(m => m && m[0] === t[0] && m[1] === t[1])) t = null;
    map[i] = t;
    if (t) (t[0] === 'a' ? info.attrs.add(t[1]) : t[0] === 'm' ? info.meta.add(t[1]) : info.extra.push(t[1]));
  });
  // Without a Name column, label players by row, position and age so the file is still usable
  info.noName = !info.meta.has('name');
  if (info.noName && !info.meta.has('posStr') && !info.attrs.size) return {error: 'No Player column was found. Check that the first row of the file holds the column headings, and that your FM view includes the Player column.'};
  const players = [], byName = new Map();
  rows.forEach((r, ri) => {
    const p = {id: players.length, a: {}, x: {}};
    map.forEach((t, i) => {
      if (!t) return;
      const v = (r[i] ?? '').trim();
      if (t[0] === 'a') { p.a[t[1]] = num(v); const g = v.match(/^(\d+)\s*[-–]\s*(\d+)$/); if (g && +g[1] !== +g[2]) (p.rg ||= {})[t[1]] = [+g[1], +g[2]]; }
      else if (t[0] === 'm') p[t[1]] = v;
      else if (v) p.x[t[1]] = v;
    });
    if (info.noName) {
      if (!r.some(c => (c ?? '').trim())) return;
      p.name = ['#' + (ri + 1), (p.posStr || '').split(',')[0].trim(), p.age].filter(Boolean).join(' ');
    }
    if (!p.name) return;
    let n = p.name, k = 2;
    while (byName.has(n)) n = `${p.name} (${k++})`;
    p.name = n;
    if (!p.posStr && p.bestPos) p.posStr = p.bestPos; // Best Pos only when the file has no Position column
    p.pos = parsePos(p.posStr);
    p.gk = p.pos.has('GK') || (!p.pos.size && (p.a.Ref ?? 0) > (p.a.Fin ?? 0) + 6);
    p.ageN = num(p.age); p.ab = num(p.ability); p.pt = num(p.potential);
    p.wageN = money(p.wage, true); p.valueN = money(p.value);
    p.expK = dateKey(p.expires); p.expY = p.expK ? Math.floor(p.expK / 1e4) : null;
    players.push(p); byName.set(p.name, p);
  });
  if (!players.length) return {error: 'The file has headings but no player rows.'};
  // The FM26 Player Export plugin can misread star ratings: every player comes out as 4.5 or 5 stars.
  // A real squad never looks like that, so ignore both star columns rather than show wrong values.
  const abs = players.map(p => p.ab).filter(v => v != null);
  if (abs.length >= 15 && abs.every(v => v === 4.5 || v === 5)) {
    info.starsBad = true;
    for (const p of players) { p.ab = p.pt = null; p.ability = p.potential = ''; }
  }
  return {players, byName, info};
}

/* File -> text, falling back to Windows-1252 when UTF-8 decoding fails */
async function decodeFile(f) {
  const buf = await f.arrayBuffer(), b = new Uint8Array(buf);
  if (b[0] === 0xFF && b[1] === 0xFE) return {text: new TextDecoder('utf-16le').decode(buf), enc: 'UTF-16'};
  const t = new TextDecoder('utf-8').decode(buf);
  if (!t.includes(BAD_CHAR)) return {text: t, enc: 'UTF-8'};
  return {text: new TextDecoder('windows-1252').decode(buf), enc: 'Windows-1252'};
}
