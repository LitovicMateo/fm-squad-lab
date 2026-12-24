/* Shared constants and helpers. Loaded first; plain scripts share top-level names. */

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const r1 = v => v == null ? '–' : Math.round(v);
const store = {
  get(k, d) { try { const v = localStorage.getItem('fmsl.v1.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fmsl.v1.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};

/* ---------- attributes ---------- */
const TECH = ['Cor','Cro','Dri','Fin','Fir','Fre','Hea','Lon','LTh','Mar','Pas','Pen','Tck','Tec'];
const MENT = ['Agg','Ant','Bra','Cmp','Cnt','Dec','Det','Fla','Lea','OtB','Pos','Tea','Vis','Wor'];
const PHYS = ['Acc','Agi','Bal','Jum','Nat','Pac','Sta','Str'];
const GKX  = ['Aer','Cmd','Com','Ecc','Han','Kic','1v1','Pun','Ref','TRO','Thr'];
const GKG  = ['Aer','Cmd','Com','Ecc','Fir','Han','Kic','1v1','Pas','Pun','Ref','TRO','Thr'];
const OUT = [...TECH, ...MENT, ...PHYS], ATTRS = [...OUT, ...GKX];
const FULL = {Cor:'Corners',Cro:'Crossing',Dri:'Dribbling',Fin:'Finishing',Fir:'First touch',Fre:'Free kick taking',Hea:'Heading',Lon:'Long shots',LTh:'Long throws',Mar:'Marking',Pas:'Passing',Pen:'Penalty taking',Tck:'Tackling',Tec:'Technique',Agg:'Aggression',Ant:'Anticipation',Bra:'Bravery',Cmp:'Composure',Cnt:'Concentration',Dec:'Decisions',Det:'Determination',Fla:'Flair',Lea:'Leadership',OtB:'Off the ball',Pos:'Positioning',Tea:'Teamwork',Vis:'Vision',Wor:'Work rate',Acc:'Acceleration',Agi:'Agility',Bal:'Balance',Jum:'Jumping reach',Nat:'Natural fitness',Pac:'Pace',Sta:'Stamina',Str:'Strength',Aer:'Aerial reach',Cmd:'Command of area',Com:'Communication',Ecc:'Eccentricity',Han:'Handling',Kic:'Kicking','1v1':'One on ones',Pun:'Punching (tendency)',Ref:'Reflexes',TRO:'Rushing out (tendency)',Thr:'Throwing'};
const lab = a => a === 'LTh' ? 'L Th' : a;
const groupsFor = gk => gk ? [['Goalkeeping', GKG], ['Mental', MENT], ['Physical', PHYS]] : [['Technical', TECH], ['Mental', MENT], ['Physical', PHYS]];

/* Column headings (abbreviated or full) mapped to attribute codes */
const ATTR_IX = {};
for (const a of ATTRS) { ATTR_IX[norm(a)] = a; ATTR_IX[norm(FULL[a])] = a; }
Object.assign(ATTR_IX, {longthrows:'LTh',freekicks:'Fre',freekick:'Fre',penalties:'Pen',jumping:'Jum',punching:'Pun',tendencytopunch:'Pun',rushingout:'TRO',tendencytorushout:'TRO',oneonones:'1v1',workrate:'Wor',offtheball:'OtB',aerialability:'Aer'});

/* Column headings mapped to player details */
const META = {name:'player name playername',posStr:'position positions',bestPos:'bestpos bestposition',age:'age',nation:'nation nationality',club:'club team',wage:'wage wages salary',value:'transfervalue value askingprice estimatedvalue estvalue',expires:'expires contractexpires contract expiry contractend',ability:'ability currentability ca abilitystars',potential:'potential potentialability pa potentialstars',personality:'personality',foot:'preferredfoot foot',height:'height',inf:'inf',interest:'playersinterest playerinterest interest interestlevel'};
const META_IX = {};
for (const [k, v] of Object.entries(META)) for (const a of v.split(' ')) META_IX[a] = k;

/* ---------- positions ---------- */
const CODES = ['GK','DL','DC','DR','WBL','WBR','DM','ML','MC','MR','AML','AMC','AMR','ST'];
const NEAR = {GK:[],DL:['WBL','DC'],DR:['WBR','DC'],DC:['DL','DR','DM'],WBL:['DL','ML'],WBR:['DR','MR'],DM:['MC','DC'],ML:['WBL','AML','MC'],MR:['WBR','AMR','MC'],MC:['DM','AMC','ML','MR'],AML:['ML','ST','AMC'],AMR:['MR','ST','AMC'],AMC:['MC','ST','AML','AMR'],ST:['AMC','AML','AMR']};

/* "D/WB (R), DM" -> Set {DR, WBR, DM} */
function parsePos(s) {
  const out = new Set(), re = /((?:GK|DM|ST|AM|WB|D|M)(?:\/(?:GK|DM|ST|AM|WB|D|M))*)\s*(?:\(([RLC]+)\))?/g;
  const t = String(s || '').toUpperCase();
  let m;
  while ((m = re.exec(t))) {
    for (const r of m[1].split('/')) {
      if (r === 'GK' || r === 'DM' || r === 'ST') { out.add(r); continue; }
      for (const c of (m[2] || 'C')) { if (r === 'WB') { if (c !== 'C') out.add('WB' + c); } else out.add(r + c); }
    }
  }
  return out;
}

/* Position familiarity multiplier: 1 natural, .9 neighbouring, .75 elsewhere */
function fam(p, code) {
  if (code === 'GK') return p.gk ? 1 : .3;
  if (p.gk) return .3;
  if (!p.pos.size || p.pos.has(code)) return 1;
  return NEAR[code].some(c => p.pos.has(c)) ? .9 : .75;
}

/* ---------- formations: [position, x %, y %, default role] ---------- */
const G = ['GK',50,90,'GK'], B4 = [['DL',13,70,'FB'],['DC',37,75,'CD'],['DC',63,75,'BPD'],['DR',87,70,'FB']];
const FORM = {
  '4-2-3-1': [G,...B4,['DM',36,55,'DLP'],['DM',64,55,'BWM'],['AML',15,31,'IF'],['AMC',50,35,'AM'],['AMR',85,31,'W'],['ST',50,12,'AF']],
  '4-3-3': [G,...B4,['DM',50,57,'A'],['MC',29,43,'MEZ'],['MC',71,43,'BBM'],['AML',16,21,'IF'],['AMR',84,21,'W'],['ST',50,11,'CF']],
  '4-4-2': [G,...B4,['ML',13,45,'WM'],['MC',38,50,'BBM'],['MC',62,50,'DLP'],['MR',87,45,'W'],['ST',37,15,'AF'],['ST',63,15,'TF']],
  '4-1-2-1-2': [G,...B4,['DM',50,58,'A'],['MC',28,46,'CM'],['MC',72,46,'BBM'],['AMC',50,32,'AP'],['ST',37,13,'AF'],['ST',63,13,'P']],
  '4-1-4-1': [G,...B4,['DM',50,58,'A'],['ML',13,39,'W'],['MC',37,43,'BBM'],['MC',63,43,'AP'],['MR',87,39,'IW'],['ST',50,12,'AF']],
  '3-5-2': [G,['DC',26,73,'BPD'],['DC',50,76,'CD'],['DC',74,73,'BPD'],['WBL',11,49,'WB'],['DM',50,58,'DM'],['MC',32,41,'MEZ'],['MC',68,41,'BBM'],['WBR',89,49,'CWB'],['ST',37,14,'AF'],['ST',63,14,'DLF']],
  '3-4-3': [G,['DC',26,73,'BPD'],['DC',50,76,'CD'],['DC',74,73,'BPD'],['WBL',11,50,'WB'],['MC',37,51,'BWM'],['MC',63,51,'DLP'],['WBR',89,50,'WB'],['AML',18,23,'IF'],['ST',50,13,'AF'],['AMR',82,23,'IF']],
  '3-4-2-1': [G,['DC',26,73,'BPD'],['DC',50,76,'CD'],['DC',74,73,'BPD'],['WBL',11,50,'WB'],['MC',37,51,'BWM'],['MC',63,51,'DLP'],['WBR',89,50,'WB'],['AMC',33,29,'AP'],['AMC',67,29,'SS'],['ST',50,12,'AF']],
  '3-4-2-1 DM': [G,['DC',26,73,'BPD'],['DC',50,76,'CD'],['DC',74,73,'BPD'],['WBL',11,52,'WB'],['DM',37,58,'DM'],['DM',63,58,'DLP'],['WBR',89,52,'WB'],['AMC',33,30,'AP'],['AMC',67,30,'SS'],['ST',50,12,'AF']],
  '5-3-2': [G,['WBL',10,59,'WB'],['DC',29,73,'CD'],['DC',50,76,'NCB'],['DC',71,73,'BPD'],['WBR',90,59,'WB'],['MC',27,44,'BWM'],['MC',50,47,'DLP'],['MC',73,44,'BBM'],['ST',37,15,'AF'],['ST',63,15,'TF']]
};

/* On narrow screens, tables with class "stack" show each cell with its column heading */
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}).observe(document, {childList: true, subtree: true});
