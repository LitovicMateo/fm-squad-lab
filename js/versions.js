/* Supported game versions. To add one, copy an entry and change it.
   roleSet: a key of ROLESETS in roles.js.
   view:    path to a ready-made FM custom view file in the views folder, or null.
            When set, the Import tab shows a download button for it. */

const VERSIONS = {
  fm26: {
    name: 'Football Manager 26',
    short: 'FM26',
    roleSet: 'fm26',
    rolesNote: 'FM26 gives every player an in-possession and an out-of-possession role, each with one list of key attributes. Key attributes come from community databases built from the game; roles marked "community list" had no game-derived source and are less certain.',
    steps: [
      'FM26 has no built-in export, so install the FM26 Player Export plugin (Windows only). Its download already includes BepInEx 6: close FM26, then copy winhttp.dll, doorstop_config.ini and the BepInEx folder into the FM26 game folder, next to fm.exe.',
      'Start FM26. The first start with BepInEx takes a few extra minutes while it sets itself up.',
      'Download the FM squad lab view below and import it on your Squad screen or a Player Search (or set up a view yourself with the columns listed below).',
      'Select the players to export, then press F9 or Ctrl+P. Keep your hands off the mouse until it finishes scrolling. If the file comes out empty, press F8 and export again.',
      'Find the newest file in Documents\\Sports Interactive\\Football Manager 26\\FM26PlayerExport by vinteset\\Exports CSV and drop it here.'
    ],
    link: ['FM26 Player Export plugin on FM Scout', 'https://www.fmscout.com/a-fm26-player-csv-export.html'],
    view: 'views/fm26-squad-lab.fmf'
  },
  fm24: {
    name: 'Football Manager 2024',
    short: 'FM24',
    roleSet: 'classic',
    rolesNote: '',
    steps: [
      'Open your Squad screen or a Player Search and set up a custom view with the columns listed below, or import the ready-made view if there is one.',
      'Click a player and press Ctrl+A to select the whole list.',
      'Press Ctrl+P and choose Web Page (saves .html) or Text File (saves .rtf).',
      'Drop the saved file here.'
    ],
    link: null,
    view: null
  },
  fm23: {
    name: 'Football Manager 2023',
    short: 'FM23',
    roleSet: 'classic',
    rolesNote: '',
    steps: [
      'Open your Squad screen or a Player Search and set up a custom view with the columns listed below, or import the ready-made view if there is one.',
      'Click a player and press Ctrl+A to select the whole list.',
      'Press Ctrl+P and choose Web Page (saves .html) or Text File (saves .rtf).',
      'Drop the saved file here.'
    ],
    link: null,
    view: null
  }
};
const DEFAULT_VERSION = 'fm26';

/* Columns to add to the custom view, in the order they appear in FM's column picker */
const VIEW_COLUMNS = [
  ['General', ['Inf', 'Player', 'Position', 'Age', 'Height', 'Nationality', 'Personality', 'Preferred Foot']],
  ['Contract and value', ['Transfer Value', 'Wage', 'Contract Expires', 'Yearly Salary Raise']],
  ['Scouting', ['Ability', 'Potential', 'Player\'s Interest']],
  ['Squad dynamics', ['Morale', 'Playing Time Happiness', 'Hierarchy']],
  ['Season stats', ['Appearances', 'Minutes', 'Goals', 'Assists', 'Average Rating', 'Player of the Match', 'Games Missed In A Row']],
  ['Technical attributes', TECH.map(a => FULL[a])],
  ['Mental attributes', MENT.map(a => FULL[a])],
  ['Physical attributes', PHYS.map(a => FULL[a])],
  ['Goalkeeping attributes', GKX.map(a => FULL[a])]
];
