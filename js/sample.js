/* Sample squad of fictional players, generated in the same format as the FM26 plugin's CSV,
   so it runs through the real import code. Two snapshots show the Development view. */

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// name, nation, age, positions, quality (1-20), strong attributes, weak attributes, personality, foot
const SAMPLE = [
  ['Aleksander Brenn','NOR',29,'GK',15,'Ref 1v1 Han Cmd Cnt','Kic Thr','Resolute','Right'],
  ['Rui Calado','POR',22,'GK',13,'Kic Pas Fir TRO Acc','Aer Com','Balanced','Right'],
  ['Ollie Penhale','ENG',18,'GK',9,'Ref Agi','Cmd Dec','Determined','Left'],
  ['Mattias Lindqvist','SWE',27,'D (C)',15,'Hea Mar Pos Jum Str Lea','Dri Fla Acc','Model Citizen','Right'],
  ['Jérémie Kouassi','CIV',24,'D (RC)',14,'Pas Cmp Tck Pac Acc Fir','Hea Lea','Professional','Right'],
  ['Dario Felletti','ITA',31,'D (C), DM',14,'Mar Pos Ant Cnt Dec Lea Hea','Pac Acc Agi','Resolute','Left'],
  ['Callum Ashdown','SCO',20,'D (C)',11,'Jum Str Hea Bra','Pas Cmp Dec','Fairly Determined','Right'],
  ['Kieran Moss','WAL',25,'D/WB (R)',13,'Cro Sta Wor Acc Tea','Hea Fin Lon','Professional','Right'],
  ['Tiago Serrano','ESP',19,'D/WB/M (R)',11,'Pac Acc Dri Cro Fla','Mar Pos Cnt','Spirited','Right'],
  ['Noah Vestergaard','DEN',23,'D/WB (L)',14,'Pas Dec Cmp Tea Tck Sta','Hea Jum Fla','Perfectionist','Left'],
  ['Isaac Amadi','NGA',28,'D (LC)',12,'Tck Mar Str Pac','Cro Pas Tec','Balanced','Left'],
  ['Bastien Rolland','FRA',26,'DM, M (C)',15,'Tck Ant Pos Tea Wor Sta Agg','Fin Fla Dri','Driven','Right'],
  ['Hugo Marrero','URU',30,'DM',13,'Pas Vis Cmp Dec Tec Fir','Pac Acc Sta','Professional','Left'],
  ['Leon Achterberg','NED',24,'M (C)',15,'Pas Tck Sta Wor OtB Lon Tea','Fla Hea','Driven','Right'],
  ['Sami Haddad','MAR',21,'M/AM (C)',13,'Dri Tec Fla Vis Pas Agi','Str Tck Mar Hea','Light-Hearted','Left'],
  ['Fintan Rourke','IRL',27,'DM, M (C)',12,'Tck Agg Wor Sta Bra','Vis Fla Tec','Spirited','Right'],
  ['Piotr Zelenka','POL',33,'M (C)',13,'Pas Vis Dec Cmp Lea Fre','Pac Acc Sta Agi','Model Professional','Right'],
  ['Yannick Doumbé','CMR',22,'AM (RL), ST (C)',14,'Acc Pac Dri Fin OtB Agi','Hea Mar Tck','Ambitious','Right'],
  ['Marco Bellandi','ITA',25,'M/AM (R)',14,'Cro Dri Tec Acc Fla Pas','Str Hea Mar','Balanced','Left'],
  ['Elias Norrgård','SWE',19,'AM (L)',11,'Dri Acc Pac Fla','Str Cmp Dec','Spirited','Right'],
  ['Diego Arriaga','ARG',28,'M/AM (L)',13,'Cro Wor Sta Tea Pas','Fin Hea','Professional','Left'],
  ['Ruben Kastelic','SVN',26,'AM (C)',15,'Pas Vis Tec Fir Dec Fla Lon','Str Tck Mar Hea','Perfectionist','Right'],
  ['Teodor Vass','HUN',24,'ST (C)',15,'Fin OtB Cmp Acc Fir Dri','Mar Tck Pos','Driven','Right'],
  ['Kwame Asante-Lyle','GHA',29,'ST (C)',13,'Hea Str Jum Bra Fin','Acc Agi Dri','Resolute','Right'],
  ['Luca Fioravanti','ITA',20,'AM (C), ST (C)',12,'Fin Fir Tec Cmp Vis','Str Hea Sta','Ambitious','Left']
];
const TPL = {GK:'Ref Han Aer Cmd 1v1 Kic',DC:'Hea Mar Tck Pos Jum Str',DW:'Tck Mar Cro Sta Pac Wor',DM:'Tck Pos Ant Tea Cnt',MC:'Pas Fir Dec Tea Sta',W:'Cro Dri Acc Pac Tec',AMC:'Pas Fir Tec Vis Dec',ST:'Fin OtB Cmp Fir Hea'};
const OUTTECH = ['Cor','Cro','Dri','Fin','Fre','Hea','Lon','LTh','Mar','Pen','Tck','Tec'];

function genBase() {
  const R = rng(2026), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const fv = v => v < 1 ? `€${Math.round(v * 1000)}K` : `€${v < 10 ? Math.round(v * 10) / 10 : Math.round(v)}M`;
  return SAMPLE.map(([name, nation, age, pos, q, hi, lo, pers, foot]) => {
    const c = [...parsePos(pos)][0], gk = c === 'GK';
    const tk = gk ? 'GK' : c === 'DC' ? 'DC' : /^(DL|DR|WB)/.test(c) ? 'DW' : ['DM','MC','AMC','ST'].includes(c) ? c : 'W';
    const T = TPL[tk].split(' '), H = hi.split(' '), L = lo.split(' '), a = {};
    for (const k of ATTRS) {
      const gko = GKX.includes(k);
      let v;
      if (gk) v = gko || k === 'Fir' || k === 'Pas' ? q - 1 + ri(-2, 1) : OUTTECH.includes(k) ? ri(2, 8) : q - 2 + ri(-2, 2);
      else v = gko ? ri(1, 4) : q - 2 + ri(-2, 2);
      if (T.includes(k)) v += 2;
      if (H.includes(k)) v = Math.max(v, q + 2 + ri(0, 2));
      if (L.includes(k)) v = Math.min(v, q - 4 + ri(-1, 1));
      if (!gko || gk) {
        if (age <= 20 && ['Str','Cmp','Dec','Lea'].includes(k)) v -= 2;
        if (age >= 31 && ['Acc','Pac','Agi','Sta'].includes(k)) v -= 2;
        if (age >= 29 && ['Dec','Ant','Pos','Cmp','Lea'].includes(k)) v += 1;
      }
      a[k] = Math.max(1, Math.min(20, Math.round(v)));
    }
    const stars = Math.max(.5, Math.min(5, Math.round(q - 6) / 2));
    const pot = Math.min(5, stars + (age <= 20 ? 1.5 : age <= 23 ? 1 : age <= 25 ? .5 : 0));
    const wk = Math.round(2 ** (q / 2.2)), val = 2 ** ((q - 8) / 1.4) * (age <= 23 ? 1.4 : age >= 30 ? .5 : 1);
    return {name, nation, age, pos, stars, pot, pers, foot, value: `${fv(val * .85)} - ${fv(val * 1.15)}`, wage: `€${(wk * 1000).toLocaleString('en-US')} p/w`, exp: `30/6/${2027 + ri(0, 4)}`, a};
  });
}

function derivePre(base) {
  const R = rng(77), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  return base.filter(p => p.name !== 'Luca Fioravanti').map(p => {
    const a = {...p.a}, keys = p.pos === 'GK' ? [...GKX, 'Cmp', 'Cnt', 'Dec', 'Pos', 'Agi'] : OUT;
    const n = p.age <= 21 ? ri(5, 9) : p.age <= 24 ? ri(2, 5) : ri(0, 2);
    for (let i = 0; i < n; i++) { const k = keys[ri(0, keys.length - 1)]; a[k] = Math.max(1, a[k] - (p.age <= 21 && R() < .35 ? 2 : 1)); }
    if (p.age >= 30) for (const k of ['Acc', 'Pac', 'Sta']) a[k] = Math.min(20, a[k] + 1);
    return {...p, a, stars: p.age <= 21 ? Math.max(.5, p.stars - .5) : p.stars};
  });
}

function toSnap(list, id, label) {
  const headers = ['Inf','Player','Nation','Position','Age','Ability','Potential','Personality','Preferred Foot','Transfer Value','Wage','Expires',...ATTRS.map(lab)];
  const f = n => String(n).replace('.', ',');
  const rows = list.map(p => ['', p.name, p.nation, p.pos, String(p.age), f(p.stars), f(p.pot), p.pers, p.foot, p.value, p.wage, p.exp, ...ATTRS.map(k => String(p.a[k]))]);
  return {id, label, ver: DEFAULT_VERSION, headers, rows, sample: true};
}

function sampleSnaps() {
  const base = genBase();
  return [toSnap(derivePre(base), 'sample-pre', 'Sample squad · pre-season'), toSnap(base, 'sample-mid', 'Sample squad · mid-season')];
}
