/* Tactics knowledge per game, written from community research (December 2026).
   Everything here is a summary in our own words; each item points at its sources by id.
   conf: 'high' | 'medium' | 'low'. Edit freely: the app only reads this data. */

const SOURCES = {
  fma_fm27:   ['FM-Arena: FM27 match engine, what we know so far (attribute tests per position)', 'https://fm-arena.com/threads/fm27-match-engine-what-we-know-so-far.122/'],
  rs_fm24:    ['RealSport101: FM24 community test suggests only 9 attributes matter', 'https://realsport101.com/football-manager/fm24-only-9-attributes-really-matter-claims-community-test/'],
  si_pace26:  ['SI Community: FM26, can a squad with 20 pace and 20 acceleration win the league?', 'https://community.sports-interactive.com/forums/topic/600169-fm26-can-a-squad-with-20-pace-20-acceleration-and-1-for-everything-else-win-the-league/'],
  fmp_attrs:  ['FM Projects: attributes that actually matter', 'https://fmprojects.substack.com/p/attributes-that-actually-matter'],
  si_ipoop:   ['Football Manager: In Possession, Out of Possession (FM26 feature)', 'https://www.footballmanager.com/fm26/features/possession-out-possession-fm26s-new-tactical-evolution'],
  si_wide:    ['Football Manager: FM26 wide roles', 'https://www.footballmanager.com/node/1051'],
  si_strikers:['Football Manager Dugout: dominate with dual strikers', 'https://www.footballmanager.com/the-dugout/dominate-dual-strikers-fm26'],
  fmsk:       ['FM Sidekick role database', 'https://fmsidekick.com/database/roles/all'],
  assman:     ['assman.ai: FM roles explained', 'https://assman.ai/guides/fm-roles-explained'],
  p4fm_tac:   ['Passion4FM: FM26 tactics creation beginners guide', 'https://www.passion4fm.com/fm26-tactics-creation-beginners-guide/'],
  fms_tac:    ['FM Scout: FM26 tactics overhaul', 'https://www.fmscout.com/a-fm26-tactics-overhaul.html'],
  fms_traits: ['FM Scout: player traits guide (FM26/FM27)', 'https://www.fmscout.com/a-player-traits-guide.html'],
  p4fm_traits:['Passion4FM: player traits', 'https://www.passion4fm.com/football-manager-player-traits/'],
  arena_traits:['FM-Arena: do player traits matter?', 'https://fm-arena.com/threads/player-traits-in-fm-do-they-matter.198/'],
  si_manual:  ['SI FM24 manual: players, traits and positions', 'https://community.sports-interactive.com/sigames-manual/football-manager-2024/players-r4958/'],
  sio_retrain:['Sortitoutsi: how to retrain a player\'s position', 'https://sortitoutsi.net/content/67473/fm24-guide-how-to-retrain-players-position'],
  sio_hidden: ['Sortitoutsi: FM26 hidden attributes explained', 'https://sortitoutsi.net/content/74854/fm26-hidden-attributes-explained'],
  si_oopbug:  ['SI bug tracker: out-of-possession familiarity does not increase', 'https://community.sports-interactive.com/bugtracker/1644_football-manager-26-bugs-tracker/1887_newgen-development-training/oop-position-familiarity-does-not-increase-r44901/'],
  si_catest:  ['SI forum: impact of retraining on current ability', 'https://community.sports-interactive.com/forums/topic/556430-test-impact-of-retraining-on-ca'],
  si_wingers: ['SI forum: retraining wingers to wing-backs', 'https://community.sports-interactive.com/forums/topic/403770-retraining-wingers-to-wingbacks/'],
  steam_retrain:['Steam: FM26 position retraining discussion', 'https://steamcommunity.com/app/3551340/discussions/0/695371826098953751/']
};

/* ---------- traits ----------
   side: 'L'/'R' is filled in from the player's wide position where a trait names a side.
   need: attributes that must be at least this high for the advice to apply. */
const TRAITS_BY_ROLE = {
  P:    {good: ['Likes To Try To Break Offside Trap', 'Penalty Box Player'], src: ['fms_traits'], conf: 'medium'},
  TF:   {good: ['Plays With Back To Goal'], src: ['fms_traits'], conf: 'medium'},
  DLF:  {good: ['Comes Deep To Get Ball', 'Plays One-Twos'], src: ['fms_traits'], conf: 'medium'},
  F9:   {good: ['Comes Deep To Get Ball', 'Plays One-Twos'], src: ['fms_traits'], conf: 'medium'},
  CHF:  {good: ['Moves Into Channels'], src: ['fms_traits'], conf: 'medium'},
  CF:   {good: ['Gets Into Opposition Area', 'Tries First Time Shots'], src: ['p4fm_traits'], conf: 'medium'},
  IF:   {good: ['Cuts Inside From {side} Wing', 'Moves Ball To {foot} Foot Before Dribble Attempt'], src: ['fms_traits'], conf: 'medium'},
  WF:   {good: ['Likes To Try To Break Offside Trap'], src: ['si_wide'], conf: 'low'},
  W:    {good: ['Hugs Line', 'Runs With Ball Down {side}'], src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  PW:   {good: ['Tries Killer Balls Often'], need: {Vis: 13, Pas: 13}, src: ['fms_traits'], conf: 'medium'},
  AP:   {good: ['Tries Killer Balls Often', 'Plays One-Twos'], need: {Vis: 13, Pas: 13}, src: ['fms_traits'], conf: 'medium'},
  FR:   {good: ['Tries Killer Balls Often', 'Plays One-Twos'], need: {Vis: 13, Pas: 13}, src: ['fms_traits'], conf: 'medium'},
  DLP:  {good: ['Dictates Tempo', 'Tries Long Range Passes'], src: ['fms_traits'], conf: 'medium'},
  BBM:  {good: ['Arrives Late In Opposition Area'], src: ['fms_traits'], conf: 'medium'},
  CHM:  {good: ['Moves Into Channels'], src: ['fms_traits'], conf: 'medium'},
  ACB:  {good: ['Brings Ball Out Of Defence'], src: ['fms_traits'], conf: 'medium'},
  BPCB: {good: ['Tries Long Range Passes', 'Brings Ball Out Of Defence'], src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  AWB:  {good: ['Gets Forward Whenever Possible', 'Knocks Ball Past Opponent'], src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  WB:   {good: ['Knocks Ball Past Opponent', 'Runs With Ball Down {side}'], src: ['p4fm_traits'], conf: 'medium'},
  BPGK: {good: ['Plays Ball With Feet'], src: ['fms_traits'], conf: 'medium'},
  oSK:  {good: ['Plays Ball With Feet'], src: ['fms_traits'], conf: 'medium'},
  oHFB: {good: ['Stays Back At All Times'], src: ['fms_traits'], conf: 'medium'},
  oHWB: {good: ['Stays Back At All Times'], src: ['fms_traits'], conf: 'medium'},
  oPDM: {good: ['Dives Into Tackles'], need: {Tck: 13}, src: ['p4fm_traits'], conf: 'medium'},
  oPCM: {good: ['Dives Into Tackles'], need: {Tck: 13}, src: ['p4fm_traits'], conf: 'medium'}
};

/* Attribute-based suggestions for any outfield player (one community theory, untested) */
const TRAITS_BY_ATTR = [
  {trait: 'Places Shots', when: p => p.a.Fin >= 14 && p.a.Cmp >= 14 && p.a.Tec >= 14, why: 'finishes with composure and technique', src: ['arena_traits'], conf: 'low'},
  {trait: 'Shoots With Power', when: p => p.a.Fin >= 13 && p.a.Cmp != null && p.a.Cmp <= 11, why: 'good finisher whose composure is low', src: ['arena_traits'], conf: 'low'},
  {trait: 'Likes To Round Keeper', when: p => p.a.Dri >= 14 && p.a.Fin != null && p.a.Fin <= 11, why: 'strong dribbler, weaker finisher', src: ['arena_traits'], conf: 'low'}
];

/* Traits to avoid; when(p, role) decides if the warning applies to this player */
const TRAITS_AVOID = [
  {trait: 'Argues With Officials', when: () => true, why: 'brings cards and bans; train it out', src: ['fms_traits'], conf: 'high'},
  {trait: 'Dwells On Ball', when: (p, r) => !['DLP', 'MP', 'AP', 'FR', 'BBP', 'PW', 'PLWB'].includes(r?.id), why: 'slows attacks and invites pressing; only a very composed playmaker gets away with it', src: ['fms_traits', 'p4fm_traits'], conf: 'high'},
  {trait: 'Dives Into Tackles', when: p => p.pos.has('DC') || (p.a.Tck != null && p.a.Tck < 12), why: 'fouls and gaps behind when the tackle is missed, worst on centre-backs', src: ['fms_traits', 'p4fm_traits'], conf: 'high'},
  {trait: 'Shoots From Distance', when: p => p.a.Lon != null && p.a.Lon < 13, why: 'more shots, fewer passes and no better chances unless long shots are a strength', src: ['arena_traits'], conf: 'medium'},
  {trait: 'Tries Tricks', when: p => (p.a.Fla != null && p.a.Fla < 12) || p.pos.has('DC'), why: 'loses the ball without the flair to back it up', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Looks For Pass Rather Than Attempting To Score', when: (p, r) => ['CF', 'P', 'CHF', 'TF', 'SS'].includes(r?.id), why: 'a striker who is there to finish should shoot', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Plays No Through Balls', when: (p, r) => ['AP', 'MP', 'FR', 'DLP', 'PW', 'BBP', 'F9'].includes(r?.id), why: 'takes away a creator\'s main weapon', src: ['fms_traits'], conf: 'medium'}
];

const TRAIT_NOTES = [
  'Most traits change how often a player tries something, not how good he is at it. Curls Ball and Possesses Long Flat Throw are the exceptions.',
  'In FM26, check on-ball traits against the in-possession role and tackling or marking traits against the out-of-possession role.',
  'Learning a trait takes weeks to months and can fail; young, professional players whose attributes suit the trait learn fastest. Mentoring and the coach\'s own suggestions worked best for FM26 players.',
  'Traits that fit the team instructions make the action happen more often; traits that clash make a player unpredictable.'
];

/* ---------- position retraining ---------- */
const RETRAIN = {
  notes: [
    'Retraining adds familiarity, not attributes: the player must already have the new role\'s key attributes.',
    'Players learn a position mostly by playing there. In FM26 keep his in-possession and out-of-possession positions the same while he learns; time in an out-of-possession-only position has been reported not to count.',
    'Expect 6 to 12 months of regular matches to reach a usable level. FM26 players report it is often slower than FM24.',
    'Aim for Competent for squad cover and Accomplished for a starter.',
    'Versatility is hidden and decides how quickly a player adapts; scout reports sometimes hint at it.'
  ],
  src: ['sio_retrain', 'si_manual', 'si_oopbug', 'sio_hidden', 'steam_retrain', 'si_catest', 'si_wingers']
};

/* Games the trait, retraining and tactics advice is written for */
const KNOWLEDGE_VERSIONS = ['fm26'];

/* ---------- playing styles (FM26) ----------
   form: one of the formations in data.js. slots: [in-possession role, out-of-possession role]
   in the same slot order as that formation. attrs: attributes the whole side leans on, with weights.
   Instruction labels follow the FM26 screens as best the sources agree; check them in game. */
Object.assign(SOURCES, {
  as_gegen:   ['assman.ai: gegenpress in FM26', 'https://assman.ai/guides/gegenpressing'],
  as_poss:    ['assman.ai: possession-based tactics', 'https://assman.ai/guides/possession-based-tactics'],
  as_tiki:    ['assman.ai: tiki-taka vs positional play', 'https://assman.ai/guides/tiki-taka-vs-positional-play'],
  as_counter: ['assman.ai: counter-attacking', 'https://assman.ai/guides/counter-attacking-excellence'],
  as_direct:  ['assman.ai: direct and vertical football', 'https://assman.ai/guides/direct-vertical-football'],
  as_low:     ['assman.ai: low block and park the bus', 'https://assman.ai/guides/low-block-park-the-bus'],
  as_wing:    ['assman.ai: wing play vs central play', 'https://assman.ai/guides/wing-play-vs-central'],
  as_lines:   ['assman.ai: defensive line and line of engagement', 'https://assman.ai/guides/defensive-line-and-line-of-engagement'],
  as_ment:    ['assman.ai: mentality and roles', 'https://assman.ai/guides/mentality-duty-roles'],
  fms_ti:     ['FM Scout: FM26 team instructions guide', 'https://www.fmscout.com/a-fm26-team-instructions-guide.html'],
  fms_conv:   ['FM Scout: converting FM24 tactics to FM26', 'https://www.fmscout.com/a-how-to-convert-your-fm24-tactics-to-fm26.html'],
  fms_1313:   ['FM Scout: FM26 update 26.1.3 notes', 'https://www.fmscout.com/a-fm26-update-26.1.3.html'],
  fms_knap:   ['FM Scout: Knap FM26 tactics and testing notes', 'https://www.fmscout.com/q-33952-Knap-FM-26-Tactics.html?d=12'],
  fms_concord:['FM Scout: Concord anti-meta 4-2-3-1', 'https://www.fmscout.com/a-concord-anti-meta-fm26-tactic.html'],
  p4fm_hawk:  ['Passion4FM: Hawkeye 4-3-3', 'https://www.passion4fm.com/fm26-meta-tactic-quadruple-winning-4-3-3-tactic/'],
  p4fm_roles: ['Passion4FM: strongest FM26 roles', 'https://www.passion4fm.com/football-manager-26-overpowered-player-roles/'],
  p4fm_tips:  ['Passion4FM: FM26 hints and tips', 'https://www.passion4fm.com/master-football-manager-26-proven-hints-tips-to-elevate-your-game/'],
  si_rest:    ['Football Manager Dugout: mastering your rest attack', 'https://www.footballmanager.com/the-dugout/mastering-your-rest-attack-fm26'],
  si_carrick: ['Football Manager Dugout: recreating Michael Carrick\'s tactics', 'https://www.footballmanager.com/the-dugout/recreating-michael-carricks-tactics-fm26'],
  strikerless:['Operation Sports: how strong is strikerless in FM26', 'https://www.operationsports.com/how-broken-is-a-strikerless-tactic-in-fm26']
});

const STYLE_TAGS = [
  ['press', 'Press high'], ['mid', 'Mid block'], ['deep', 'Sit deep'],
  ['poss', 'Keep the ball'], ['counter', 'Counter-attack'], ['direct', 'Go direct'],
  ['wide', 'Attack the wings'], ['central', 'Through the middle'], ['tempo', 'High tempo'],
  ['patient', 'Patient build-up'], ['physical', 'Physical'], ['setp', 'Set pieces'],
  ['fav', 'We are favourites'], ['under', 'We are underdogs']
];

const STYLES = [
  {id: 'gegen', name: 'Gegenpress', tags: ['press', 'tempo', 'counter', 'central', 'fav'], conf: 'medium',
   summary: 'Win the ball back high and fast, then attack before the opponent is set. The most common style in shared FM26 tactics.',
   mentality: 'Positive (Balanced or Attacking also common)', form: '4-3-3', oop: '4-1-4-1 high press',
   slots: [['BPGK','oSK'],['IFB','oPFB'],['BPCB','oCB'],['BPCB','oCCB'],['FB','oPFB'],['DM','oSDM'],['AP','oPCM'],['CHM','oPCM'],['WF','oTW'],['WF','oTW'],['CF','oTCF']],
   ip: [['Passing directness', 'Standard'], ['Tempo', 'Much Higher'], ['Attacking width', 'Narrower'], ['Creative freedom', 'Balanced'], ['Attacking transition', 'Counter-Attack'], ['Build-up', 'Play Through Press'], ['Goal kicks', 'Short'], ['Pass reception', 'Pass Into Space'], ['Final third', 'Work Ball Into Box']],
   oopI: [['Line of engagement', 'High Press'], ['Defensive line', 'Higher'], ['Trigger press', 'Much More Often'], ['Defensive transition', 'Counter-Press'], ['Tackling', 'Standard (Get Stuck In with disciplined players)'], ['Short GK distribution', 'Yes (stop it)']],
   attrs: {Wor: 3, Sta: 3, Nat: 2, Acc: 2, Tea: 2, Agg: 1, Ant: 1, Pac: 1},
   cautions: ['Players tire by the hour mark: rotate, and check the weakest central midfielder\'s stamina and work rate.', 'Do not max trigger press, tempo and tackling together with a thin squad.', 'A high line needs centre-backs with recovery pace.'],
   src: ['as_gegen', 'fms_ti', 'p4fm_hawk', 'si_ipoop']},
  {id: 'control', name: 'Control possession', tags: ['poss', 'patient', 'press', 'fav'], conf: 'medium',
   summary: 'Keep the ball with short passing, move the opponent around and press straight after losing it. Topped one small test of the FM26 presets.',
   mentality: 'Positive', form: '4-3-3', oop: '4-1-4-1 or 4-3-3 high press',
   slots: [['BPGK','oSK'],['IFB','oFB'],['BPCB','oCB'],['BPCB','oCCB'],['IWB','oFB'],['DLP','oSDM'],['MP','oCM'],['CHM','oPCM'],['W','oW'],['W','oW'],['CF','oCF']],
   ip: [['Passing directness', 'Shorter'], ['Tempo', 'Lower'], ['Attacking width', 'Standard'], ['Creative freedom', 'Balanced'], ['Build-up', 'Play Through Press'], ['Goal kicks', 'Short, to centre-backs'], ['Pass reception', 'Pass to Feet or Balanced'], ['Final third', 'Work Ball Into Box']],
   oopI: [['Line of engagement', 'High Press'], ['Defensive line', 'Higher'], ['Trigger press', 'More Often'], ['Defensive transition', 'Counter-Press']],
   attrs: {Pas: 3, Cmp: 3, Fir: 2, Tec: 2, Dec: 2, Vis: 1, OtB: 1, Tea: 1},
   cautions: ['Defenders and keeper need passing, composure and first touch.', 'Much Higher tempo with Much Shorter passing and Play Through Press is a known clash.', 'Keep both half-spaces filled: when a full-back tucks in, the winger on that side holds the width.'],
   src: ['as_poss', 'as_tiki', 'fms_ti']},
  {id: 'tiki', name: 'Tiki-taka', tags: ['poss', 'patient', 'central', 'press', 'fav'], conf: 'medium',
   summary: 'An extreme version of possession: very short passes to feet, slow tempo and a false nine dropping in to make an extra midfielder.',
   mentality: 'Positive', form: '4-3-3', oop: '4-1-4-1 high press',
   slots: [['BPGK','oSK'],['IFB','oFB'],['BPCB','oCB'],['BPCB','oCCB'],['IWB','oFB'],['DLP','oSDM'],['MP','oCM'],['AP','oPCM'],['W','oW'],['IW','oW'],['F9','oCF']],
   ip: [['Passing directness', 'Much Shorter'], ['Tempo', 'Much Lower'], ['Attacking transition', 'Hold Shape'], ['Pass reception', 'Pass to Feet'], ['Build-up', 'Play Through Press'], ['Final third', 'Work Ball Into Box']],
   oopI: [['Line of engagement', 'High Press'], ['Defensive line', 'Higher'], ['Trigger press', 'More Often'], ['Defensive transition', 'Counter-Press']],
   attrs: {Pas: 3, Fir: 3, Cmp: 3, Tec: 2, Agi: 1, Bal: 1, Dec: 2, Vis: 1},
   cautions: ['Pass Into Space works against this style; use Pass to Feet.', 'Can turn sterile: if chances dry up, add creative freedom or lower patience.', 'Ranked low in one small test of the presets; possession alone does not win games.'],
   src: ['as_tiki', 'as_poss']},
  {id: 'vtt', name: 'Vertical tiki-taka', tags: ['poss', 'central', 'tempo', 'press', 'counter'], conf: 'medium',
   summary: 'Short passing that looks forward through the middle, with channel runners and inside forwards attacking the gaps.',
   mentality: 'Positive or Balanced', form: '4-2-3-1', oop: '4-4-1-1 high press',
   slots: [['BPGK','oSK'],['WB','oPFB'],['BPCB','oCB'],['CB','oCCB'],['WB','oPFB'],['DLP','oSDM'],['BBM','oDM'],['IF','oTW'],['CHM','oTAM'],['IW','oTW'],['CF','oTCF']],
   ip: [['Passing directness', 'Shorter'], ['Tempo', 'Lower'], ['Attacking width', 'Much Narrower'], ['Attacking transition', 'Counter-Attack'], ['Progress through', 'Middle'], ['Build-up', 'Play Through Press']],
   oopI: [['Line of engagement', 'High Press'], ['Defensive line', 'Higher'], ['Trigger press', 'More Often'], ['Defensive transition', 'Counter-Press']],
   attrs: {Pas: 2, Vis: 2, OtB: 2, Acc: 2, Dec: 2, Tec: 2, Fir: 1, Wor: 1},
   cautions: ['With narrow width the full-backs give all the width, so they need stamina.', 'Narrow width is overridden by wide roles; keep the wide players inside.'],
   src: ['as_poss', 'p4fm_roles']},
  {id: 'fluid', name: 'Fluid counter-attack', tags: ['counter', 'mid', 'tempo', 'under'], conf: 'medium',
   summary: 'Defend in a compact mid block and break quickly with runners, keeping one outlet high to receive the first pass.',
   mentality: 'Cautious', form: '4-2-3-1', oop: '4-4-1-1 mid block',
   slots: [['GK','oGK'],['FB','oFB'],['CB','oSCB'],['BPCB','oCCB'],['FB','oHFB'],['BBM','oWCDM'],['DM','oSDM'],['WF','oWOW'],['AP','oTAM'],['IF','oTW'],['CHF','oCOCF']],
   ip: [['Passing directness', 'Standard'], ['Tempo', 'Higher'], ['Attacking transition', 'Counter-Attack'], ['Pass reception', 'Pass Into Space']],
   oopI: [['Line of engagement', 'Mid Block'], ['Defensive line', 'Standard'], ['Trigger press', 'More Often'], ['Defensive transition', 'Counter-Press (sources split: Regroup if you sit deeper)']],
   attrs: {Acc: 3, Pac: 3, OtB: 2, Ant: 2, Dec: 1, Pos: 1, Tea: 1, Wor: 1},
   cautions: ['Use one or two outlet roles, not more, or the team splits in two.', 'A wide forward with an outlet role needs a wide covering midfielder behind him.'],
   src: ['as_counter', 'si_rest', 'si_wide']},
  {id: 'dcounter', name: 'Direct counter-attack', tags: ['counter', 'deep', 'direct', 'tempo', 'under'], conf: 'medium',
   summary: 'Sit in a low block, then go long and early into space for quick forwards.',
   mentality: 'Cautious', form: '4-4-2', oop: '4-4-2 low block',
   slots: [['GK','oLHK'],['FB','oHFB'],['NNCB','oSCB'],['CB','oCCB'],['FB','oHFB'],['WM','oTWM'],['CM','oSCM'],['CHM','oCM'],['W','oWOWM'],['CHF','oCOCF'],['CF','oTCF']],
   ip: [['Passing directness', 'More Direct'], ['Tempo', 'Higher'], ['Attacking transition', 'Counter-Attack'], ['Build-up', 'Bypass Press'], ['Pass reception', 'Pass Into Space'], ['Goalkeeper', 'Distribute Quickly']],
   oopI: [['Line of engagement', 'Low Block'], ['Defensive line', 'Lower'], ['Trigger press', 'More Often'], ['Defensive line behaviour', 'Drop Off More'], ['Tackling', 'Get Stuck In'], ['Defensive transition', 'Regroup']],
   attrs: {Pac: 3, Acc: 3, Pos: 2, OtB: 1, Fin: 1, Tck: 1, Mar: 1, Cnt: 1},
   cautions: ['Needs genuinely fast forwards; without pace the long balls just come back.', 'Defenders need positioning and tackling more than passing.'],
   src: ['as_direct', 'fms_ti', 'as_low']},
  {id: 'wing', name: 'Wing play', tags: ['wide', 'direct', 'mid', 'tempo'], conf: 'low',
   summary: 'Stretch the pitch, get the ball wide quickly and deliver crosses for a striker who attacks the box.',
   mentality: 'Balanced', form: '4-2-3-1', oop: '4-4-1-1 mid block',
   slots: [['GK','oGK'],['WB','oFB'],['CB','oSCB'],['BPCB','oCCB'],['FB','oHFB'],['DM','oSDM'],['BBM','oDM'],['IF','oW'],['AM','oTAM'],['W','oTW'],['TF','oCF']],
   ip: [['Passing directness', 'More Direct'], ['Tempo', 'Higher'], ['Attacking width', 'Wider'], ['Attacking transition', 'Counter-Attack'], ['Progress through', 'Both Flanks'], ['Final third', 'Hit Early Crosses'], ['Crossing', 'Balanced (Low Crosses if you lose headers)']],
   oopI: [['Line of engagement', 'Mid Block'], ['Defensive line', 'Standard'], ['Trigger press', 'More Often'], ['Defensive transition', 'Standard']],
   attrs: {Cro: 3, Dri: 2, Acc: 2, Pac: 2, Hea: 1, Jum: 1, OtB: 1, Sta: 1},
   cautions: ['On each flank pair one player who holds the width with one who comes inside.', 'Keep one holding full-back or tracking winger as cover against counters.', 'Do not stack forward-running roles next to an advanced wing-back.'],
   src: ['as_wing', 'p4fm_roles']},
  {id: 'route', name: 'Route one', tags: ['direct', 'physical', 'setp', 'under', 'wide'], conf: 'low',
   summary: 'Skip midfield with long balls to a target forward, with a quicker partner running off him, and make set pieces count.',
   mentality: 'Balanced', form: '4-4-2', oop: '4-4-2 mid block',
   slots: [['NNGK','oGK'],['FB','oFB'],['NNCB','oSCB'],['NNCB','oCCB'],['FB','oFB'],['W','oWM'],['CM','oCM'],['CHM','oSCM'],['W','oWM'],['TF','oTCF'],['CHF','oCOCF']],
   ip: [['Passing directness', 'Much More Direct'], ['Tempo', 'Higher'], ['Build-up', 'Bypass Press'], ['Goal kicks', 'Long'], ['Final third', 'Hit Early Crosses'], ['Play for set pieces', 'On'], ['Creative freedom', 'More Disciplined'], ['Attacking transition', 'Counter-Attack']],
   oopI: [['Line of engagement', 'Mid Block'], ['Defensive line', 'Lower'], ['Defensive transition', 'Regroup'], ['Tackling', 'Get Stuck In'], ['Pressing trap', 'Trap Outside']],
   attrs: {Str: 3, Hea: 3, Jum: 2, Bra: 1, Agg: 1, Cro: 1, Pac: 1},
   cautions: ['Ranked near the bottom in one small test of the presets.', 'Never play two poachers; pair the target man with a runner of a different type.'],
   src: ['as_direct', 'si_strikers']},
  {id: 'bus', name: 'Low block', tags: ['deep', 'under', 'counter', 'physical'], conf: 'low',
   summary: 'Defend the box with five at the back and a deep line, and keep one striker as an out-ball for the counter.',
   mentality: 'Defensive', form: '5-3-2', oop: '5-3-2 low block',
   slots: [['GK','oLHK'],['WB','oHWB'],['CB','oSCB'],['NNCB','oCCB'],['CB','oSCB'],['WB','oHWB'],['CM','oSCM'],['CM','oSCM'],['CHM','oCM'],['CF','oCOCF'],['TF','oTCF']],
   ip: [['Passing directness', 'More Direct'], ['Attacking transition', 'Counter-Attack'], ['Build-up', 'Bypass Press'], ['Pass reception', 'Pass Into Space'], ['Time wasting', 'More Often, late with a lead']],
   oopI: [['Line of engagement', 'Low Block'], ['Defensive line', 'Lower'], ['Trigger press', 'Less Often'], ['Defensive transition', 'Regroup'], ['Cross engagement', 'Stop Crosses']],
   attrs: {Pos: 3, Cnt: 2, Mar: 2, Tck: 2, Hea: 2, Tea: 2, Jum: 1, Bra: 1, Dec: 1},
   cautions: ['Too many sitting roles leave nobody to clear the ball to.', 'Stopping centre-backs need heading, jumping and bravery; covering ones need pace and positioning.'],
   src: ['as_low', 'fms_knap']},
  {id: 'balanced', name: 'Balanced 4-2-3-1', tags: ['mid', 'tempo', 'wide', 'fav'], conf: 'medium',
   summary: 'A positive side that builds into a 3-2-5 and defends in a 4-4-1-1 mid block, modelled on Sports Interactive\'s own Carrick example.',
   mentality: 'Positive', form: '4-2-3-1', oop: '4-4-1-1 mid block',
   slots: [['BPGK','oGK'],['FB','oFB'],['BPCB','oCB'],['CB','oCCB'],['IWB','oFB'],['DLP','oSDM'],['BBM','oPDM'],['IF','oTW'],['AP','oTAM'],['W','oTW'],['CF','oTCF']],
   ip: [['Passing directness', 'Standard or More Direct'], ['Tempo', 'Higher'], ['Attacking width', 'Narrower'], ['Creative freedom', 'More Expressive'], ['Pass reception', 'Pass Into Space'], ['Progress through', 'Both Flanks'], ['Crossing', 'Low Crosses']],
   oopI: [['Line of engagement', 'Mid Block'], ['Defensive line', 'Standard'], ['Trigger press', 'More Often'], ['Pressing trap', 'Trap Outside'], ['Tackling', 'Get Stuck In'], ['Defensive transition', 'Counter-Press']],
   attrs: {Dec: 2, Tea: 2, Wor: 2, Pas: 1, Acc: 1, Ant: 1, OtB: 1, Sta: 1},
   cautions: ['More Expressive suits squads with good flair and dribbling; otherwise keep Balanced.', 'This is an official example, not a tested tactic.'],
   src: ['si_carrick', 'fms_concord']}
];

/* Rules of thumb and current match-engine notes */
const TACTIC_RULES = [
  {t: 'Match the line to the press: Higher line with High Press, Standard with Mid Block, Lower with Low Block. A high press with a deep line leaves a gap between the lines.', src: ['as_lines', 'fms_ti'], conf: 'medium'},
  {t: '"Standard" settings follow the mentality, so changing mentality also moves your line, press and tempo.', src: ['as_ment'], conf: 'medium'},
  {t: 'Keep a player\'s in-possession and out-of-possession positions close together; long distances open holes and the staff will warn you.', src: ['p4fm_tips'], conf: 'medium'},
  {t: 'Avoid two roles that want the same space, such as an attacking midfielder and an inside forward in one channel, or two poachers.', src: ['p4fm_tips', 'si_strikers'], conf: 'medium'},
  {t: 'Too many outlet roles split the team; too many deep roles leave nobody to clear the ball to.', src: ['si_rest', 'p4fm_tips'], conf: 'medium'},
  {t: 'Pace and acceleration are still the strongest attributes in FM26, but less dominant than in FM24. Work rate below 6 hurts, and finishing, composure and strength matter more than before.', src: ['fms_knap'], conf: 'medium'},
  {t: 'Strikerless shapes were very strong at launch; patch 26.1.3 (February 2026) improved defending against them and changed many tactics, so only trust tests on 26.2 or later.', src: ['strikerless', 'fms_1313'], conf: 'medium'},
  {t: 'Do not change tactics often: familiarity builds slowly. Judge friendlies by how players behave, not the score.', src: ['p4fm_tips', 'fms_conv'], conf: 'medium'}
];

/* Match-engine weighting for physical attributes.
   Engine tests in FM24, FM26 and FM27 agree that Pace and Acceleration move results more than any other
   attribute, for every outfield position, with Jumping Reach next and far more for centre-backs and
   strikers. Stamina, Balance, Strength and Agility follow. Natural Fitness has no effect inside a match.
   Goalkeepers are different: Agility (with Reflexes) dominates and pace barely matters.
   These weights are added to every role in the position group, on top of the role's own key (3) and
   preferred (1) attributes, so a weight of 3 counts like one more key attribute. Values are scaled from
   the per-position table in the FM27 tests (centre-back Jumping Reach about five times a DM's) and
   checked against the FM26 ranking (Pace, Acceleration, then Work Rate, Jumping Reach, Agility). */
const ENGINE = {
  GK: {w: {Agi: 2.5, Pac: .3, Acc: .3}, why: 'Agility decides most saves; keepers barely use pace.'},
  CB: {w: {Jum: 4, Acc: 2.6, Pac: 1.8, Bal: 1.3, Str: 1.2, Sta: 1}, why: 'Jumping Reach is worth more for a centre-back than anywhere else, then acceleration to recover.'},
  FB: {w: {Acc: 2.4, Pac: 2.4, Sta: 1.4, Jum: 1.1, Bal: .8, Agi: .6, Str: .4}, why: 'Full-backs and wing-backs live on pace, acceleration and stamina.'},
  MID: {w: {Acc: 2.1, Pac: 1.7, Sta: 1.3, Jum: .8, Bal: .6, Agi: .6, Str: .5}, why: 'Midfielders gain most from acceleration and stamina; jumping matters least here.'},
  W: {w: {Pac: 2.8, Acc: 2.6, Agi: .9, Sta: 1.3, Bal: .6, Jum: .8, Str: .3}, why: 'Wide attackers are judged on pace and acceleration above all.'},
  AM: {w: {Pac: 2.4, Acc: 2.1, Sta: 1.4, Jum: 1.4, Agi: .8, Bal: .5, Str: .4}, why: 'Pace and acceleration first, then stamina for pressing.'},
  ST: {w: {Pac: 3, Acc: 2.8, Jum: 2.7, Bal: 1.3, Str: 1, Sta: 1, Agi: .7}, why: 'Strikers need pace and acceleration, and Jumping Reach matters nearly as much as for centre-backs.'}
};
/* Returns are not linear: pace, acceleration, stamina and strength hurt most when low (concave),
   Jumping Reach pays off most at the top end (convex). Both curves keep 1 and 20 where they are. */
const ENGINE_CURVE = {Pac: .75, Acc: .75, Sta: .7, Str: .75, Jum: 1.3};
const ENGINE_SRC = ['fma_fm27', 'si_pace26', 'rs_fm24', 'fmp_attrs'];
const engineGroup = code => code === 'GK' ? 'GK' : code === 'DC' ? 'CB' : ['DL', 'DR', 'WBL', 'WBR'].includes(code) ? 'FB' : ['DM', 'MC'].includes(code) ? 'MID' : ['ML', 'MR', 'AML', 'AMR'].includes(code) ? 'W' : code === 'AMC' ? 'AM' : 'ST';
const engineValue = (a, v) => ENGINE_CURVE[a] ? 20 * (v / 20) ** ENGINE_CURVE[a] : v;

