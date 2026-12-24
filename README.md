# FM squad lab

A squad analysis tool for Football Manager exports. Drop in a player export and get:

- **Best XI**: the strongest lineup for a formation, shown on a pitch, with a depth chart and the weakest spots. In FM26 the pitch can switch between the formation, the in-possession shape and the out-of-possession shape: each player moves where his role takes him, adjusted for the roles around him (a full-back overlaps further when the winger in front of him comes inside, a half back drops between the centre-backs and they split wide, an inside forward comes in less when the full-back behind him tucks inside). The Tactics pitch and the opponent pitch use the same shapes.
- **Tactics** (FM26): pick the kind of football you want with tags (press high, sit deep, keep the ball, counter-attack and more). The app ranks ten playing styles by how well they match your picks and how well your squad fits them, then shows the mentality, team instructions in and out of possession, the in-possession and out-of-possession role for every slot, your best XI for it, the players who suit it, weak links and retraining ideas. Below it, set an opponent's formation and their in-possession and out-of-possession roles: the app shows both teams on one pitch for each phase, who has more players in each zone (back line, midfield, each flank, players left high to counter), the key duels with your players' deciding attributes, and which roles to change. Import the opponent's squad export as "Next opponent" and the app reads their starters and formation from FM's Picked column (leaving out injured and suspended players), lets you change their players, shows each player's fit in his in-possession and out-of-possession role (as a range when your scouts only know attribute ranges), lists their squad by best role, and compares your players with theirs in the key duels. Every import can be given its own name, and renamed later in the dataset list. The Opponent view turns that into a scouting report: unit-by-unit role fit against your Best XI, where to attack them (pace in behind, a weak flank, the air, space between the lines, a midfield that cannot play through a press, a weak keeper, their weakest starter), their strengths with how to blunt each, key players, starters still worth scouting, and a counter plan: formations ranked by your Best XI's fit and who outnumbers whom in each zone, playstyles ranked by squad fit and how well they answer this opponent, and match instructions.
- **Squad**: sortable table with each player's best role, age profile, contracts ending and thin positions.
- **Planning**: depth at every position of your Best XI (starter, next two and the young player projected to take over), warnings for thin cover, ageing starters and expiring contracts, the wage bill already committed for coming seasons, a sell list, transfer-market search profiles for weak positions, and renew/sell/let go advice for every contract.
- **Salaries**: every player's wage against a fair wage estimated from your own squad's wage structure (best-role fit, age and position), with a chart, the biggest overpays and best value, and the difference in money and percent. Switch to your scouting list to see who would fit your wage structure.
- **Dressing room**: players who need attention (unhappy with playing time, low morale, influential), the hierarchy, captain candidates and suggested mentoring groups. Needs Morale, Playing Time Happiness and Hierarchy in the export.
- **Matches**: average rating against what a player's attributes predict (who is over- or under-performing), set-piece takers and aerial targets, workload and who is easy to rotate, and players missing games. Needs Rating, Minutes, Goals and Assists in the export.
- **U19**: your youth team (imported separately, so it stays out of the Best XI) and senior players aged 19 or under: the best young lineup in your formation, how close each one is to the first team, and who might need a loan for games. Click a position on the pitch to list every young player there against your starter, now and in 5 years. The table can be sorted by any column and filtered by position, team and status, with projected grades in 1, 3 and 5 years. Shows minutes and attribute gains when the export has them.
- **Scouting**: import a scouting export (a Player Search or shortlist) and see every scouted player in the squad depth of your formation: one table per position and role, ranked together with everyone in your squad who plays there, including players who start in another slot. Left and right centre-backs and central midfielders have their own tables: left-footed players on the left, right-footed on the right, and two-footed players (or players without foot data) on both. Each player has a grade now and a projected grade in 1, 3 and 5 years, marked where it beats your starter's at the same point in time. Your U19 players (youth team and seniors aged 19 or under) are listed in blue and can be hidden; each scouted player shows whether they beat the best of them, now or later. Filter by position, age, interest in joining (from FM's Player's Interest column), or players who could start now or within 5 years. Tick players to see your Best XI with them in it, open them on the Player page, or compare them with your current options.
- **Player**: grouped into Overview, Positions, Attributes, Traits and Development sections. Every player has his own address (for example `#player/toni-fruk/traits`, from the export's UID column when it has one), so the browser's back and forward buttons, including the side buttons on a mouse, step through the players you opened; the arrows beside the picker go to the previous or next player in the list. Shows development outlook for players aged 21 or under (projected peak, how many seasons until they can rotate or start in your Best XI, which role to develop them into and what to train), a pitch of every position with his best role fit there (click one for all its roles), attribute radar, best roles in and out of possession, colour-coded attributes, traits worth training or training out (each checked against the attributes it relies on, choosing between clashing traits such as Places Shots and Shoots With Power), and which new positions he could realistically retrain for (age, room to grow, how close the position is).
- **Role matrix**: every player against every role in an area of the pitch.
- **Compare**: up to three players side by side, from your squad, youth team or scouting list, with a written scouting report: each player's profile, strengths and concerns, head to head by area, the biggest gaps, who suits which role, and a verdict.
- **Development**: attribute changes between two exports of the same squad.
- **Role guide**: every role in FM26 (40 with the ball, 39 without) and 34 from FM23 and FM24. For each: what the player does in each phase, where they move, which attributes matter and why, when to use it, what it costs you, partner roles, the FM24 equivalent, what players report, sources with a confidence label, and who in your squad fits best. Role names across the app open their page, and each has its own address (for example `#guide/IWB`).
- **Role editor**: change which attributes count for each role, and how much the match-engine weighting counts. Role fit adds the physical attributes that engine tests show matter for each position (pace and acceleration everywhere, jumping reach for centre-backs and strikers, agility for goalkeepers), with links to the tests.

It is plain HTML, CSS and JavaScript with no build step and no server. Exports are read in the browser and never uploaded; imports and settings are kept in the browser's local storage.

## Supported games

| Game | How to export |
|------|---------------|
| FM26 | The [FM26 Player Export plugin](https://www.fmscout.com/a-fm26-player-csv-export.html) (Windows; its download includes BepInEx 6) writes a semicolon CSV to `Documents\Sports Interactive\Football Manager 26\FM26PlayerExport by vinteset\Exports CSV`. |
| FM24, FM23 | Built in: select the list, press Ctrl+P, and save as Web Page (.html) or Text File (.rtf). |

The Import tab shows the steps and the columns to put in your custom view for each game. For FM26 it also offers a ready-made view to download ([views/fm26-squad-lab.fmf](views/fm26-squad-lab.fmf)) with the columns the app reads: in FM26, open the view menu on the Squad screen or a Player Search, choose Import View and pick the file.
Football Manager 25 was cancelled, so there is no FM25 entry.

## Run it locally

Open `index.html` in a browser. That's it.

## Put it on GitHub Pages

1. Create a new repository on GitHub, for example `fm-squad-lab`.
2. Upload the contents of this folder to it (drag the files into the repository page, or push with git).
3. In the repository, go to **Settings → Pages**, set **Source** to **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/fm-squad-lab/`.

The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

## Error reports

`js/hub.js` sends uncaught errors from the live site to Project Hub (`fm-squad` project). Put the project's ingest key from the hub's settings page in `HUB_INGEST_KEY`. The key is public by design: all it allows is sending error reports. Nothing is sent from `localhost` or `file://`.

## Adding or changing things

| To change | Edit |
|-----------|------|
| A game version, its export steps or its view file | `js/versions.js` |
| Role definitions, or a new role set for a newer game | `js/roles.js` |
| Playing styles, team instructions, trait and retraining advice, sources | `js/knowledge.js` |
| Role guide: descriptions, attribute reasons, partners, sources | `js/roleguide.js` |
| Formations and attribute names | `js/data.js` |
| How files are read | `js/parse.js` |
| Screens and behaviour | `js/app.js` |
| Look | `css/app.css` |

To offer a ready-made custom view for download, put the `.fmf` file in `views/` and set `view` for that game in `js/versions.js` (see `views/README.md`).

**About FM26 roles:** FM26 gives each player an in-possession and an out-of-possession role, with no duties and a single list of key attributes per role. The app has all 40 in-possession and 39 out-of-possession roles, taken from community databases built from the game. A slot's score is the average of its two roles. A few roles had no game-derived source and use community attribute lists; the Role editor marks them.

**About the tactics knowledge:** `js/knowledge.js` was written in December 2026 from FM26 guides, forums, patch notes and community tests (FM Scout, Passion4FM, assman.ai, FM-Arena, Sports Interactive's own articles and bug tracker, Steam). It summarises them in our own words, gives a confidence level for each piece of advice, and links every source. Instruction labels follow the FM26 screens as closely as the sources agree, so check them in game. Football Manager 27 is out and keeps the same tactic model, but it relabels some instructions; it would need its own entry.

**About the role guide:** `js/roleguide.js` was written in December 2026 from Sports Interactive's articles, community role databases, guides and forum threads, in its own words. The Sports Interactive forum and Sortitoutsi block automated reading, so their threads were read through search summaries and are labelled that way; Reddit could not be read at all. FM26's wide and overlapping centre-back roles have only community attribute lists that disagree with each other, so those pages are marked low confidence.

Fan-made, not affiliated with Sports Interactive or SEGA.
