/* Tactics knowledge per game, written from community research (December 2026).
   Everything here is a summary in our own words; each item points at its sources by id.
   conf: 'high' | 'medium' | 'low'. Edit freely: the app only reads this data. */

const SOURCES = {
  si_youth26: ['Football Manager: top tips for youth development in FM26', 'https://www.footballmanager.com/the-dugout/top-tips-youth-development-fm26'],
  fms_train26:['FM Scout: FM26 training guide and schedules by JonasMorais', 'https://www.fmscout.com/a-fm26-training-guide-and-schedules-by-jonasmorais.html'],
  fmi_youth:  ['FMInside: youth development, part 1 (FM20)', 'https://fminside.net/guides/youth-guides/46-youth-development-part-1'],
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
/* Trait catalogue. A trait changes what a player tries, not how well he does it (FM-Arena engine tests),
   so each trait lists the attributes that decide whether the extra attempts succeed.
   need: [attr, n] means n or more, [attr, -n] means n or less. pos: position groups where it can help
   (GK, CB, FB, MID, W, AM, ST, as in ENGINE). roles: roles it is made for (in or out of possession).
   not: traits it clashes with; the app suggests only the better fit of a clashing pair.
   fam groups similar traits so the player page can show how his attributes choose between them.
   Thresholds are community guidance plus the engine descriptions, not measured cut-offs. */
const TRAIT_FAMS = {fin: 'Finishing', range: 'Shooting range', drib: 'Taking on a defender', pass: 'Passing', move: 'Movement', def: 'Defending', set: 'Set pieces', gk: 'Goalkeeping'};
const ATT = ['ST', 'AM', 'W'];
const TRAITS = [
  // finishing: how he shoots
  {t: 'Places Shots', fam: 'fin', pos: ATT, roles: ['CF', 'P', 'IF', 'WF', 'SS', 'F9', 'DLF'], need: [['Fin', 14], ['Cmp', 14], ['Tec', 14]], pri: 1, not: ['Shoots With Power'], why: 'aims for the corners, which takes technique and composure', src: ['arena_traits', 'fms_traits'], conf: 'low'},
  {t: 'Shoots With Power', fam: 'fin', pos: ATT, roles: ['TF', 'CF', 'CHF', 'P', 'WF'], need: [['Fin', 13], ['Lon', 12]], not: ['Places Shots'], why: 'hits it hard rather than aiming, which forgives lower composure and technique', src: ['arena_traits', 'fms_traits'], conf: 'low'},
  {t: 'Tries First Time Shots', fam: 'fin', pos: ['ST'], roles: ['P', 'CF', 'IF', 'WF'], need: [['Fin', 15], ['Tec', 14], ['Ant', 13]], why: 'shoots without a touch, so the finishing has to be clean', src: ['p4fm_traits'], conf: 'low'},
  {t: 'Likes To Round Keeper', fam: 'fin', pos: ['ST', 'W'], roles: ['P', 'IF', 'WF', 'CF'], need: [['Dri', 14], ['Acc', 14], ['Cmp', 13]], not: ['Likes To Lob Keeper'], why: 'takes the keeper on in one-on-ones, so he needs dribbling, a burst and composure', src: ['arena_traits'], conf: 'low'},
  {t: 'Likes To Lob Keeper', fam: 'fin', pos: ['ST', 'AM'], roles: ['F9', 'SS', 'CF', 'AM'], need: [['Tec', 15], ['Cmp', 15], ['Fla', 14]], not: ['Likes To Round Keeper'], why: 'chips the keeper, which only works with high technique and composure', src: ['fms_traits'], conf: 'low'},
  // shooting range
  {t: 'Shoots From Distance', fam: 'range', pos: ['ST', 'AM', 'W', 'MID'], roles: ['AM', 'SS', 'IF', 'BBM', 'CM'], need: [['Lon', 16], ['Tec', 14]], not: ['Refrains From Taking Long Shots'], why: 'measured in the engine: about 4.6 more shots a game, 21 fewer passes and no better chances, so only an elite long shot makes it pay', src: ['arena_traits'], conf: 'medium'},
  {t: 'Refrains From Taking Long Shots', fam: 'range', pos: ['CB', 'FB', 'MID', 'AM', 'W'], roles: ['DM', 'HB', 'DLP', 'CM', 'FB', 'WB', 'IWB'], need: [['Lon', -11]], not: ['Shoots From Distance'], why: 'keeps the ball instead of wasting it on long shots he rarely scores', src: ['arena_traits'], conf: 'low'},
  // taking on a defender
  {t: 'Knocks Ball Past Opponent', fam: 'drib', pos: ['W', 'FB', 'ST'], roles: ['W', 'WF', 'IF', 'WB', 'AWB', 'WM'], need: [['Acc', 15], ['Pac', 15], ['Dri', 12]], pri: 1, why: 'pushes the ball past his man and outruns him, so pace and acceleration do the work more than dribbling', src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  {t: 'Runs With Ball Often', fam: 'drib', pos: ['W', 'AM', 'ST', 'MID'], roles: ['W', 'IF', 'IW', 'WF', 'AM', 'SS', 'BBM', 'WM'], need: [['Dri', 14], ['Agi', 13], ['Bal', 13]], not: ['Runs With Ball Rarely'], why: 'the engine values a dribble up to twice as much, so he needs the dribbling and balance to keep the ball', src: ['arena_traits'], conf: 'medium'},
  {t: 'Runs With Ball Rarely', fam: 'drib', pos: ['CB', 'MID', 'FB'], roles: ['DM', 'HB', 'DLP', 'NNCB', 'CB', 'FB'], need: [['Dri', -11]], not: ['Runs With Ball Often', 'Runs With Ball Through Centre', 'Knocks Ball Past Opponent'], why: 'passes instead of losing the ball in a dribble', src: ['arena_traits'], conf: 'medium'},
  {t: 'Tries Tricks', fam: 'drib', pos: ['W', 'AM', 'ST'], roles: ['W', 'IF', 'AM', 'SS', 'F9', 'IW'], need: [['Fla', 15], ['Tec', 14], ['Dri', 14]], why: 'tricks only pay off with high flair and technique', src: ['fms_traits'], conf: 'low'},
  {t: 'Runs With Ball Through Centre', fam: 'drib', pos: ['MID', 'AM'], roles: ['AM', 'SS', 'BBM', 'MP'], need: [['Dri', 14], ['Acc', 13], ['Bal', 13]], not: ['Runs With Ball Rarely'], why: 'drives through the middle, which needs dribbling and balance in traffic', src: ['p4fm_traits'], conf: 'low'},
  {t: 'Cuts Inside From {side} Wing', fam: 'drib', pos: ['W'], roles: ['IF', 'IW', 'WF', 'W'], need: [['Dri', 13]], wide: 'inside', not: ['Hugs Line', 'Runs With Ball Down {side}'], why: 'comes inside onto his stronger foot to shoot or pass', src: ['fms_traits'], conf: 'medium'},
  {t: 'Runs With Ball Down {side}', fam: 'drib', pos: ['W', 'FB'], roles: ['W', 'WM', 'WB', 'AWB'], need: [['Dri', 13], ['Pac', 13]], wide: 'outside', not: ['Cuts Inside From {side} Wing'], why: 'stays wide and attacks the flank on his stronger foot', src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  {t: 'Moves Ball To {foot} Foot Before Dribble Attempt', fam: 'drib', pos: ['W'], roles: ['IF', 'IW', 'W'], need: [['Dri', 13]], oneFoot: true, why: 'sets himself on his stronger foot before taking a man on', src: ['fms_traits'], conf: 'medium'},
  // passing
  {t: 'Tries Killer Balls Often', fam: 'pass', pos: ['MID', 'AM', 'W', 'ST'], roles: ['AP', 'PW', 'FR', 'DLP', 'MP', 'BBP', 'F9'], need: [['Vis', 15], ['Pas', 14]], pri: 1, not: ['Plays Short Simple Passes'], why: 'the engine lets him try through balls without a high vision roll, so the vision and passing have to be real', src: ['arena_traits', 'fms_traits'], conf: 'medium'},
  {t: 'Tries Long Range Passes', fam: 'pass', pos: ['CB', 'MID', 'FB'], roles: ['DLP', 'BPCB', 'HB', 'PLWB', 'BBP'], need: [['Pas', 15], ['Vis', 14], ['Tec', 13]], not: ['Plays Short Simple Passes'], why: 'long balls and switches, which give the ball away when misplaced', src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  {t: 'Switches Ball To Other Flank', fam: 'pass', pos: ['MID', 'FB'], roles: ['DLP', 'BBP', 'AP', 'PLWB', 'IWB', 'HB'], need: [['Pas', 15], ['Vis', 15]], not: ['Plays Short Simple Passes'], why: 'opens play to the far side, which takes range and vision', src: ['fms_traits'], conf: 'low'},
  {t: 'Plays One-Twos', fam: 'pass', pos: ['AM', 'ST', 'MID', 'W'], roles: ['AP', 'F9', 'DLF', 'SS', 'AM', 'MP', 'IW', 'IF', 'FR'], need: [['Pas', 13], ['Fir', 13], ['OtB', 13]], why: 'quick give-and-goes need a clean touch and the run after', src: ['fms_traits'], conf: 'medium'},
  {t: 'Dictates Tempo', fam: 'pass', pos: ['MID'], roles: ['DLP', 'BBP', 'MP', 'AP', 'HB'], need: [['Pas', 14], ['Vis', 14], ['Dec', 14], ['Cmp', 14]], why: 'sets the team\'s rhythm, so he must be a good decision-maker', src: ['fms_traits'], conf: 'medium'},
  {t: 'Plays Short Simple Passes', fam: 'pass', pos: ['CB', 'MID', 'FB'], roles: ['DM', 'HB', 'CM', 'NNCB', 'CB', 'FB'], need: [['Vis', -12]], not: ['Tries Killer Balls Often', 'Tries Long Range Passes', 'Switches Ball To Other Flank'], why: 'keeps it simple when his vision is limited; measured at about 14 more completed passes a game', src: ['arena_traits'], conf: 'medium'},
  {t: 'Crosses Early', fam: 'pass', pos: ['W', 'FB'], roles: ['W', 'WB', 'AWB', 'FB', 'WM'], need: [['Cro', 14], ['Vis', 12]], why: 'crosses before the defence is set', src: ['fms_traits'], conf: 'low'},
  {t: 'Curls Ball', fam: 'pass', pos: ['W', 'FB', 'AM', 'MID'], need: [['Tec', 15], ['Cro', 13]], why: 'one of the few traits that changes the ball itself, not how often he tries something', src: ['fms_traits'], conf: 'medium'},
  // movement
  {t: 'Likes To Try To Break Offside Trap', fam: 'move', pos: ['ST', 'W'], roles: ['P', 'CF', 'WF', 'CHF', 'SS', 'IF'], need: [['Acc', 15], ['Pac', 14], ['OtB', 13], ['Ant', 13]], not: ['Comes Deep To Get Ball'], why: 'the engine has him wait about 1.5 m from the last defender instead of 3 m, so he needs the pace to win the race', src: ['arena_traits', 'fms_traits'], conf: 'medium'},
  {t: 'Gets Into Opposition Area', fam: 'move', pos: ['ST', 'W', 'AM'], roles: ['CF', 'P', 'IF', 'WF', 'SS'], need: [['OtB', 14], ['Fin', 12]], why: 'arrives in the box for chances', src: ['p4fm_traits'], conf: 'medium'},
  {t: 'Arrives Late In Opposition Area', fam: 'move', pos: ['MID', 'AM'], roles: ['BBM', 'CM', 'CHM', 'MP', 'AM', 'BBP'], need: [['OtB', 13], ['Ant', 13], ['Sta', 14]], why: 'late runs from midfield need timing and the legs to make them', src: ['fms_traits'], conf: 'medium'},
  {t: 'Moves Into Channels', fam: 'move', pos: ['ST', 'MID'], roles: ['CHF', 'CF', 'WF', 'CHM', 'DLF'], need: [['Pac', 14], ['OtB', 13]], why: 'drifts into the gaps between full-back and centre-back', src: ['fms_traits'], conf: 'medium'},
  {t: 'Comes Deep To Get Ball', fam: 'move', pos: ['ST', 'AM'], roles: ['DLF', 'F9', 'SS', 'FR'], need: [['Fir', 14], ['Pas', 13], ['Vis', 13]], not: ['Likes To Try To Break Offside Trap'], why: 'drops off to link play, so he needs the touch and passing to use it', src: ['fms_traits'], conf: 'medium'},
  {t: 'Plays With Back To Goal', fam: 'move', pos: ['ST'], roles: ['TF', 'DLF', 'CF'], need: [['Str', 15], ['Bal', 13], ['Fir', 12]], why: 'holds the ball up against a defender, which takes strength and balance', src: ['fms_traits'], conf: 'medium'},
  {t: 'Hugs Line', fam: 'move', pos: ['W', 'FB'], roles: ['W', 'WM', 'WB', 'AWB'], need: [['Pac', 13], ['Cro', 12]], wide: 'outside', not: ['Cuts Inside From {side} Wing'], why: 'stays wide to stretch the pitch', src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  {t: 'Gets Forward Whenever Possible', fam: 'move', pos: ['FB', 'MID'], roles: ['AWB', 'WB', 'BBM', 'CHM'], need: [['Sta', 15], ['Acc', 13], ['Wor', 13]], not: ['Stays Back At All Times'], why: 'overlaps at every chance, and needs the stamina to get back', src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  {t: 'Stays Back At All Times', fam: 'move', pos: ['FB', 'MID', 'CB'], roles: ['oHFB', 'oHWB', 'DM', 'HB', 'NNCB', 'IFB'], need: [['Pos', 13]], not: ['Gets Forward Whenever Possible'], why: 'holds position to protect the defence', src: ['fms_traits'], conf: 'medium'},
  {t: 'Roams From Position', fam: 'move', pos: ['AM', 'ST', 'MID'], roles: ['FR', 'SS', 'F9', 'MP'], need: [['Fla', 14], ['OtB', 13], ['Dec', 13]], why: 'finds space, but a poor decision-maker just leaves a hole', src: ['fms_traits'], conf: 'low'},
  // defending
  {t: 'Marks Opponent Tightly', fam: 'def', pos: ['CB', 'FB', 'MID'], need: [['Mar', 14], ['Acc', 13], ['Str', 13]], why: 'the engine skips his teamwork and positioning check and has him stick to his man, so he must be quick and strong enough not to get turned', src: ['arena_traits'], conf: 'medium'},
  {t: 'Does Not Dive Into Tackles', fam: 'def', pos: ['CB', 'FB', 'MID'], roles: ['CB', 'NNCB', 'BPCB', 'ACB', 'WCB', 'oCB', 'FB', 'IFB'], need: [['Tck', -15]], not: ['Dives Into Tackles'], why: 'stays on his feet; testers rate it almost always useful unless he is an elite tackler', src: ['arena_traits', 'fms_traits'], conf: 'low'},
  {t: 'Dives Into Tackles', fam: 'def', pos: ['MID'], roles: ['oPDM', 'oPCM'], need: [['Tck', 15], ['Agg', 13]], not: ['Does Not Dive Into Tackles'], why: 'goes to ground to win the ball in a pressing role, which needs elite tackling', src: ['p4fm_traits'], conf: 'medium'},
  {t: 'Brings Ball Out Of Defence', fam: 'def', pos: ['CB', 'FB'], roles: ['ACB', 'BPCB', 'WCB', 'OCB', 'IWB', 'HB'], need: [['Dri', 12], ['Cmp', 13], ['Pas', 12]], why: 'carries the ball out from the back, so he needs composure under a press', src: ['fms_traits', 'p4fm_traits'], conf: 'medium'},
  // set pieces
  {t: 'Possesses Long Flat Throw', fam: 'set', pos: ['FB', 'W', 'MID', 'CB'], need: [['LTh', 16]], why: 'the engine adds about 8 m to his long throws, turning them into crosses', src: ['arena_traits'], conf: 'medium'},
  // goalkeepers
  {t: 'Uses Long Throw To Start Counter Attacks', fam: 'gk', gk: true, pos: ['GK'], roles: ['GK', 'BPGK', 'oSK'], need: [['Thr', 15]], why: 'releases quick attacks by hand', src: ['fms_traits'], conf: 'low'},
  {t: 'Plays Ball With Feet', fam: 'gk', gk: true, pos: ['GK'], roles: ['BPGK', 'oSK'], need: [['Pas', 12], ['Kic', 13], ['Cmp', 13]], why: 'joins the build-up, which needs composure and a decent pass', src: ['fms_traits'], conf: 'medium'}
];

/* Traits to avoid; when(p, role) decides if the warning applies to this player */
const TRAITS_AVOID = [
  {trait: 'Argues With Officials', when: () => true, why: 'brings cards and bans; train it out', src: ['fms_traits'], conf: 'high'},
  {trait: 'Dwells On Ball', when: (p, r) => !['DLP', 'MP', 'AP', 'FR', 'BBP', 'PW', 'PLWB'].includes(r?.id), why: 'slows attacks and invites pressing; only a very composed playmaker gets away with it', src: ['fms_traits', 'p4fm_traits'], conf: 'high'},
  {trait: 'Dives Into Tackles', when: p => p.pos.has('DC') || (p.a.Tck != null && p.a.Tck < 12), why: 'fouls and gaps behind when the tackle is missed, worst on centre-backs', src: ['fms_traits', 'p4fm_traits'], conf: 'high'},
  {trait: 'Shoots From Distance', when: p => p.a.Lon != null && p.a.Lon < 13, why: 'more shots, fewer passes and no better chances unless long shots are a strength', src: ['arena_traits'], conf: 'medium'},
  {trait: 'Tries Tricks', when: p => (p.a.Fla != null && p.a.Fla < 12) || p.pos.has('DC'), why: 'loses the ball without the flair to back it up', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Looks For Pass Rather Than Attempting To Score', when: (p, r) => ['CF', 'P', 'CHF', 'TF', 'SS'].includes(r?.id), why: 'a striker who is there to finish should shoot', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Plays No Through Balls', when: (p, r) => ['AP', 'MP', 'FR', 'DLP', 'PW', 'BBP', 'F9'].includes(r?.id), why: 'takes away a creator\'s main weapon', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Knocks Ball Past Opponent', when: p => !p.gk && (p.a.Acc < 13 || p.a.Pac < 13), why: 'without the pace to win the race he just gives the ball away', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Runs With Ball Often', when: p => !p.gk && p.a.Dri != null && p.a.Dri < 12, why: 'loses the ball in dribbles he is not good enough to win', src: ['arena_traits'], conf: 'medium'},
  {trait: 'Tries Killer Balls Often', when: p => !p.gk && ((p.a.Vis ?? 20) < 12 || (p.a.Pas ?? 20) < 12), why: 'forces through balls he cannot see or play', src: ['arena_traits'], conf: 'medium'},
  {trait: 'Tries Long Range Passes', when: p => !p.gk && p.a.Pas != null && p.a.Pas < 13, why: 'misplaced long balls hand the ball over', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Likes To Try To Break Offside Trap', when: p => !p.gk && p.a.Acc < 12 && p.a.Pac < 12, why: 'too slow to win the race, and the engine showed it costs passes and possession', src: ['arena_traits'], conf: 'medium'},
  {trait: 'Marks Opponent Tightly', when: p => ['DC', 'DL', 'DR'].some(c => p.pos.has(c)) && (p.a.Acc < 11 || p.a.Pac < 11), why: 'quick forwards turn a slow tight marker', src: ['arena_traits'], conf: 'low'},
  {trait: 'Gets Forward Whenever Possible', when: p => ['DL', 'DR', 'WBL', 'WBR'].some(c => p.pos.has(c)) && p.a.Sta != null && p.a.Sta < 12, why: 'leaves his flank open when he cannot get back', src: ['fms_traits'], conf: 'medium'},
  {trait: 'Tries To Play Way Out Of Trouble', when: p => p.gk && ((p.a.Cmp ?? 20) < 14 || (p.a.Pas ?? 20) < 12), why: 'a keeper who dribbles under pressure without the composure for it gifts goals', src: ['fms_traits'], conf: 'medium'}
];

const TRAIT_NOTES = [
  'Most traits change how often a player tries something, not how good he is at it, so a trait only helps when his attributes win the extra attempts. That is why every suggestion here checks his attributes. Curls Ball and Possesses Long Flat Throw are the exceptions.',
  'Similar traits compete: a player can have Places Shots or Shoots With Power, not both. Placed shots need finishing, composure and technique; power shots forgive lower composure. Knocks Ball Past Opponent is a pace trait, Runs With Ball Often a dribbling trait, Tries Tricks a flair trait.',
  'Only a few trait effects have been measured. Shoots From Distance adds shots and costs passes with no better chances; Plays Short Simple Passes adds passes; breaking the offside trap costs some possession. The rest are guidance, so the thresholds are a starting point.',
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

/* Youth development model.
   curve: typical yearly gain in best-role fit (0-100, where 5 points is one attribute point on average) for an
   ordinary prospect, by age at the start of the season. Growth is fastest in the mid-teens, slows towards 24
   and turns into decline after 29. A professional personality, high determination and potential stars still to
   come speed it up; a poor personality slows it. Physical and technical attributes grow most with training and
   games, mental attributes keep improving with age, and pace, acceleration, agility, balance, jumping reach and
   flair are the hardest to add later (innate). */
const DEV = {
  maxAge: 21, peak: 25,
  curve: {15: 4, 16: 4, 17: 3.6, 18: 3.2, 19: 2.7, 20: 2.2, 21: 1.6, 22: 1.1, 23: .6, 24: .3, 25: 0, 26: 0, 27: 0, 28: 0, 29: -.2, 30: -.5, 31: -1, 32: -1.5, 33: -2},
  persona: [
    [/temperamental|unambitious|slack|casual|low self-belief|spineless|mercenary|low determination|easily discouraged|unsporting/i, .7],
    [/model citizen|model professional|perfectionist|resolute|driven|iron willed/i, 1.3],
    [/fairly professional|fairly determined|fairly ambitious|spirited/i, 1.1],
    [/professional|determined|ambitious/i, 1.2]
  ],
  innate: ['Pac', 'Acc', 'Agi', 'Bal', 'Jum', 'Fla', 'Nat'],
  src: ['si_youth26', 'fms_train26', 'fmi_youth'],
  notes: [
    'The projection grows his best-role fit along a typical age curve: about 3 to 4 points a year in the mid-teens, slowing to almost nothing by 25.',
    'Personality and determination change the speed: professional, determined or driven players grow up to 30% faster, slack or temperamental ones about 30% slower. Potential stars still to come count too when the export has trustworthy stars.',
    'The range shows a slower and a faster path. Real development also depends on training facilities, coaches, mentoring and game time, which the export does not show.',
    'Ready to rotate means he would beat your best current back-up for that slot; ready to start means he would beat the starter, whose own rating is projected too (young starters improve, players over 29 decline).',
    'Develop as projects each attribute to his peak: trainable attributes grow most, pace, acceleration, agility, balance, jumping reach and flair grow little, so roles built on his natural strengths rank higher.'
  ]
};

