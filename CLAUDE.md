# Faultline

Browser tactical FPS (plant/defuse, first to 5 rounds) hosted from one PC for friends on a Radmin VPN.
Plain ES modules, no build step, no package.json, no npm install. Needs Node 22+.
Player-facing rules, controls and hosting steps are in README.txt.

## Before and after each request

The game is tracked in Git and published at https://github.com/sakuraatrees/faultline (`origin`, branch `main`). The repository is public. Commits replace the old `Faultline-backup-...` folder copies, so don't make new ones. Leave the existing ones alone.

- Before editing, run `git status`. If anything is uncommitted, commit it on its own first, so the user's or another tool's changes stay separate from yours.
- After the work is done and the tests pass, commit it with a short message saying what changed. If you must stop with something broken, say so in the message.
- Push every game update to GitHub once it is committed and the tests pass (`git push origin main`). The user has approved this for all updates. Never force-push.
- Never make a release or a version tag until the user asks for one.
- The game runs in two places from this same code: on Radmin from this folder, and publicly at https://play.2018ye.xyz, a server set up with `tools/server/setup.sh`. A push doesn't update that server. The user does, by logging in and running `faultline-update`, so remind them after game updates.
- The website 2018ye.xyz (`../site`) only links to that server, from its menu in `nav.js`. No game files go there. Ask before deploying the site.
- The singleplayer version in `web/` is no longer published, but keep it working. `node web/build.mjs` writes it to `../faultline-singleplayer`.
- Delete temporary test files before committing, and check the staged list.
- `.gitignore` keeps out `music.json`, `data/` and `data-dev/`. Never force-add them or print secrets from `music.json`. Git therefore doesn't back up inventories: before changing how `locker.mjs` saves or reads them, copy `data/` to a new folder beside the game.
- To undo work, prefer `git revert`, or `git restore` on named files. Don't rewrite history, use `reset --hard` or `clean`, or add another remote unless the user asks.
- If `git` isn't on the PATH, use `C:\Program Files\Git\cmd\git.exe`.

## Working with Codex

The user wants Codex used alongside Claude, to save usage and raise quality. `AGENTS.md` holds its rules.

- Give Codex work that is large, self-contained and easy to check: a new module with tests, a mechanical change, or a second opinion on a risky diff. Do small edits yourself, since writing the brief costs more than the edit.
- Run it in a git worktree outside the project (`git worktree add`), never in this folder. `music.json` and `data/` aren't in a worktree, and two agents can't overwrite each other there. Remove the worktree afterwards.
- Name the files it may touch, what done looks like and which tests prove it. Never let both work on the same file.
- Read its diff and run the tests yourself before committing. Its report is not proof.

## The public server

`tools/server/README.md` has the full steps. Private details such as the login are in `CLAUDE.local.md`, which Git ignores. Never copy them into a tracked file.

- The user runs every command on the server. Give short steps with each command on its own, and say whether it goes in the PC's terminal or on the server. Don't log in unless asked.
- Caddy handles https and passes everything to port 8787 on the same machine. The running game is a systemd service: `faultline`, or `game-NAME` for games put in with `add-game`.
- `faultline-update` gets the newest version from GitHub, backs up and restarts, which ends matches. If the new version doesn't start, the old one comes back. When another game is running it only fetches.
- `faultline-update` also updates `switch-game` and `add-game`, but not what `setup.sh` writes (services, Caddy, backups, `faultline-update` itself). After changing `setup.sh`, the user runs it again on the server: `bash /opt/faultline/tools/server/setup.sh play.2018ye.xyz`.
- Paths: code in `/opt/faultline`, inventories and maps in `/var/lib/faultline`, settings and the DEV key in `/etc/faultline.env`, daily backups for two weeks in `/var/backups/faultline`. Other games: `/opt/games`, `/var/lib/games`, `/etc/games`.
- Is it up, and with which game: open https://play.2018ye.xyz/health. Faultline answers with `"game":"Faultline"`. Logs: `journalctl -u faultline -n 50`.
- Radmin and the public server keep separate inventories.
- The DEV link holds a key. Never print it, or ask the user to paste it or `/etc/faultline.env`.

## Commands

- Tests: `node --test tests.mjs wire.tests.mjs health.tests.mjs motion.tests.mjs`
- Motion tests alone: `MOTION=1 PART=view node --test motion.tests.mjs` prints the worst moments. `PART` is `view` or `body`, and `GROUP=0/4` takes a quarter of the weapons, so parts can run side by side.
- One test: `node --test --test-name-pattern "Rifle spray" tests.mjs`
- Website version: `node web/build.mjs` (or give it another folder), then serve that folder to try it
- Syntax check a client module: `node --check public/game.mjs`
- Dev server: the `faultline-dev` entry in `.claude/launch.json` (port 8788, inventories in `data-dev`)
- Real host: `Play.cmd` (port 8787), stopped by `Stop Host.cmd`. Friends may be playing on it, so don't use or stop it for testing.

`PORT` overrides the port and `DATA_DIR` the inventory folder. The server also binds the Radmin adapter's IPv4 address when one exists.

## Layout

- `match.mjs`: authoritative rules. `Match` holds rounds, economy, damage, recoil, lag compensation and bot AI.
- `server.mjs`: static files, WebSocket protocol, input validation, tick loop. Matches come from `rooms.mjs`, plus a private one for each player in `practice`.
- `rooms.mjs`: `Rooms`. One open match per mode that always exists, more when it fills up, and private lobbies found by code. `sweep` closes empty ones.
- `web/`: what the website version needs. `build.mjs` makes it, `host.mjs` runs the real `server.mjs` in a browser worker, `node.mjs` stands in for Node's modules there, and `link.mjs` replaces `public/link.mjs`. `trailer.mp4` is a smaller copy of the trailer, since the site pays for bandwidth.
- `public/link.mjs`: how the page reaches its host, and `SOLO`, which is true only on the website.
- `locker.mjs`: inventories and loadouts. Opens cases, equips skins, pays round rewards, saves `data/lockers.json`.
- `atlas.mjs`: player maps on this host. Checks uploads, saves shared ones in `data/maps`, keeps test plays in memory. `mapwork.mjs` is its worker thread: the full check, bot routes and the bot trial.
- `public/mapfile.mjs`: shared. The `.faultline` format: `THEMES` and their pieces, `read` (strict), `pack`, `build` (file to playable map), `inspect` (can it be played) and the starters.
- `public/paths.mjs`: shared. Bot routes for a map (`chart`, `follow`).
- `public/editor.mjs`: the Maps page and editor. `public/scout.mjs`: its 3D view.
- `jukebox.mjs`: song search and link names for the music panel. Reads the host's keys from `music.json`. Never send those to a browser.
- `public/songs.mjs`: shared. Reads and checks YouTube and Spotify links.
- `public/tunes.mjs`: the menu's music panel and the two embedded players. `public/spotify.html` and `spotify.mjs` hold Spotify's player.
- `public/gloves.mjs`: the hand model, gloved or bare, and the joints that bend it into poses.
- `public/volume.mjs`: distance volumes and the mesher, used by hands.
- `public/materials.mjs`: the surfaces used on maps (concrete, brick, bark and so on), painted in code into one texture array, and the material that shows them.
- `public/audio.mjs`: `Mixer` plays every sound, places it around you and holds the volume groups. Also `footing`, `struck` and `passed`.
- `public/sounds.mjs`: made by the builder, don't edit. Which clip sits where in each `sound-*.ogg`, and the `bed-*.ogg` loops.
- `tools/sound`: mixes the sound files from recordings (`build.mjs`, recipes) and encodes them in a browser (`lab.mjs`). Not needed to run the game. Its README has the steps. `report.json` is measurements the tests read.
- `tools/server/setup.sh`: turns a fresh Ubuntu server into a public host (Node, Caddy, systemd, daily backups, `faultline-update`). Its README has the steps. Keep it safe to run again, and with LF line endings. `switch-game` and `add-game` beside it let the server hold several games and run one, all on the same port. They are linked into `/usr/local/bin`, so they must stay executable in Git (`git update-index --chmod=+x`).
- `public/controls.mjs`: shared. Every action (`ACTIONS`), its default keys, and key names. `public/settings.mjs`: every setting (`TABS`), limits, presets, and the Settings panel.
- `public/mouse.mjs`: `Mouse`, everything about freeing and capturing the mouse.
- `public/recoil.mjs`: shared. Recoil patterns, how fast they settle, and `VIEW`, the share of the climb your view follows.
- `public/clouds.mjs`: shared. Which space a smoke fills (`Cloud`), holes in it, and which floor a fire covers (`flames`). `public/haze.mjs` draws both.
- `public/weapons.mjs`: shared. Weapon stats (`GUNS`), equipment prices (`EXTRAS`), buy menu slots (`DEFAULTS`, `validSlots`).
- `public/sim.mjs`: shared by server and browser. `walk` movement, ray tests, objectives.
- `public/maps.mjs`: shared. Collision boxes, sites, bot posts and place names per map.
- `public/climate.mjs`: shared. Times of day and weather each map can get, and the live event's map and length.
- `public/net.mjs`: snapshot changes (shared), smooth playback of other players (`Playback`), and instant flash and sound for your own shots (`Trigger`).
- `public/wire.mjs`: shared. The compact form snapshots are sent in (`encode`, `decode`). Fields it doesn't know still work, just larger, so add common new ones to `keys`. `WIRE` names the version, and a page with another one gets plain JSON.
- `public/skins.mjs`: shared. Skin list, tiers, case odds, `roll`, and the canvas patterns (`skinArt`).
- `public/game.mjs`: client entry. Input, prediction, networking, menus, shop, audio.
- `public/world.mjs`: Three.js scene, thrown grenades, effects.
- `public/sky.mjs`: sky dome, light, fog, rain and snow, lightning, and the wet, snowy or shattering ground shader.
- `public/ambience.mjs`: which loops play on each map, time and weather (`layers`), far-off sounds, and the live event's sounds, which are made in code.
- `public/finale.mjs`: the live event's scenes, camera and timing. `public/giant.mjs`: the giant and the dog.
- `public/viewmodel.mjs`: first-person weapon, hands, firing, reload, knife and inspect animation, plus reload sound `cues`.
- `public/work.mjs`: planting and defusing in first person, and `WORK`, when each of their sounds plays.
- `public/body.mjs`: player models. Loads `body-<team>.bin` and its two pictures, makes one skinned mesh per team and detail level, and `Body.pose` animates it. `Body.collapse` is the fall when someone dies.
- `tools/body`: makes those files from Microsoft Rocketbox characters (`paint.py`, `build.py` in Blender, `pack.py`). Not needed to run the game. Its README has the steps.
- `public/forest.mjs`: art for GT FOREST.
- `public/blast.mjs`: the charge going off. One draw call the graphics card animates by itself, and a shock wave.
- `public/noel.mjs`: art for Winterfest, the Christmas market.
- `public/stadium.mjs`: art for Stadium: the field, stands, crowd and video boards.
- `public/sorties.mjs`: shared. The jets over Stadium: kinds of visit, where each jet is at a given time, and where a gun run lands.
- `public/jets.mjs`: the jet model, its flame, smoke and shadow, tracers and the warning strip.
- `public/festive.mjs`: snow and lights on the main menu, shown while `festive` in `climate.mjs` says it is Christmas.
- `public/stages.mjs`: art, sky and lighting for each map. `public/kit.mjs`: mesh helpers, including `batch`.
- `public/arsenal.mjs`: every weapon and knife model, with the `meta` that places hands and drives animation. `public/rig.mjs`: its drawing kit.
- `public/guns.mjs`: weapon materials, skins on models, hands, and `Studio`, which renders weapons for the menus.
- `public/loadout.mjs`: the Loadout page (tab id `armory`) and the buy menu.
- `public/hall.mjs`: the player standing on the main menu. `IDLES` holds what they do while waiting, and `stance` picks one. It shares the menus' `Studio` renderer and sleeps while nobody can see it.
- `public/inventory.mjs`: inventory page, case reel, skin inspection, and the host's DEV page.
- `public/crosshair.mjs`: crosshair settings, drawing (also used by the HUD), share codes and the Crosshair page. Saved in the browser as `prefs.cross`.
- `public/hud.mjs`: 2D canvas HUD, scoreboard, kill feed. `public/ui.mjs`: icons, radar and guide page.
- Vendored, don't edit: `socket.cjs` (bundled ws), `public/three.*.min.js` (r180).

## How it fits together

- Simulation and snapshots both run at 60 Hz (`STEP`). `broadcast` in `server.mjs` sends only the fields that changed. A new or lagging player gets a full snapshot. The server does nothing for a room in phase `idle`.
- Phases: `idle`, `wait` (needs a rival), `buy`, `live`, `armed`, `over`, `event` (live event).
- Team 0 is Raiders (attack), team 1 is Wardens (defend). Player id is `team * 5 + slot`.
- Clients send input frames `[seq, yaw, pitch, keys, flags, view]`. `view` is the server time their screen showed, which `past` in `match.mjs` uses to rewind targets, at most a quarter second. They predict with `walk`, then replay unacknowledged inputs on each snapshot.
- Key bits: 1 forward, 2 back, 4 left, 8 right, 16 walk, 32 crouch, 64 jump. Flags: 1 shoot, 2 use, 4 zoom.
- Never trust client values. Validate new message types in `server.mjs` and decide outcomes in `match.mjs`.

## Gotchas

- Changing `walk` in `sim.mjs` or boxes in `maps.mjs` affects server and client together. Keep `walk` deterministic or prediction will rubber-band.
- Anything a client needs must be added to `Match.snapshot()`.
- Snapshot events are drained by `snapshot()`, so call it once per broadcast.
- Restart the server after editing `match.mjs`, `server.mjs`, `locker.mjs`, `sim.mjs`, `weapons.mjs`, `maps.mjs` or `skins.mjs`, or after adding a file to `public`, since the file list is read at startup. Other client edits only need a page reload.
- `public` is served flat, with no subfolders. New file types need an entry in `mime`.
- The CSP blocks inline scripts and outside resources, except the music panel's players and song pictures. Keep everything else local. Spotify's script needs `unsafe-eval`, so only `spotify.html` allows it.
- YouTube's rules: its player must be visible while it plays, at least 200 px each way, with nothing on top. Closing the music panel therefore pauses it (`heard` in `tunes.mjs`), while Spotify plays on hidden. Moving a player in the DOM reloads it.
- Rooms can be on different maps at once, so pass the map to `walk`, `clear`, `blockRay`, `siteAt` and `objective`. There is no global map.
- Lying snow is drawn in `weathered` in `sky.mjs`, over every map: drifts, banks at walls, boot trails, bare patches and sparkle. It uses `nonPerturbedNormal`, so cracks in the surface below don't show through. A stage with `snowy` (Winterfest) has it in every weather (`laid`), and a material with `defines.BARE` never gets any (the crowd).
- `fill` in `body.mjs` thickens sleeves and forearms when the body files load, by `BULK`. It fades out at the wrist so gloves still fit. `Body.pose` moves weight late on purpose (`push`, `sway`, `tip`, `rock`), and that is what keeps players from looking stiff.
- Player maps have ids like `c` plus 12 hex digits, `own:true` and a `theme`. For looks, sound and weather use `map.theme`, never the id. Rewards and the live event still go by the real id. `mapIds` holds only the game's own maps, and `MAPS[id]` can be missing in a browser until the host sends the map, so use `info.name` for names.
- Uploads are data from strangers. `read` copies only known values into a new object, so never pass the raw file on. Show names with `textContent`.
- A new piece kind or map needs an entry in `THEMES`, with sizes the art can handle. Pieces can be turned: draw them through `turned` in `stages.mjs`, and skip fixed decorations when `map.own`.
- The editor and the match share the `ground` uniforms in `sky.mjs`, so set `sky.key=''` when going from one to the other. `scrap` frees a player map's art after use.
- Checking and charting maps belongs in the worker. Doing it on the main thread would stall every match.
- Map art is generated from the collision boxes, by each box's kind `k`. Bot path nodes come from them too.
- Boxes up to `STAIR` tall are walked onto. Anything taller needs a jump or blocks.
- A new map needs an entry in `maps.mjs` and a builder in `buildStage`. The tests check its spawns, routes, sightlines and bot rounds.
- The server rolls every case. The client reel is only for show.
- Skin ids come from weapon and name. Renaming a skin orphans it in saved inventories.
- Skins with `plain` are extra knife shapes without art. They are never equipped for you, and `coat` must not be called for them.
- Smoke and fire shapes are never sent. Server and browser both work them out from the position and the map, so keep `clouds.mjs` deterministic and free of `Math.hypot` and random numbers. The browser opens holes from `shot` and `boom` events.
- `pierce` in `sim.mjs` takes bullets through cover, by box kind in `THIN`. A kind not listed stops everything. `power` in `weapons.mjs` is how well a gun does it.
- Things on the ground are `Match.drops`. `place` works out where one comes to rest at once, so it is sent once and `floor` in `world.mjs` only plays the tumble. All deaths go through `fall`, which leaves the weapon behind.
- `p.slow` (hit slowdown) and `p.sit` (how far crouched) are part of `walk`, so both must be in the snapshot. `eye` uses `p.sit`.
- Your own recoil comes from `Trigger.aim`, not the snapshot. From the hip the view shows only part of it and `world.gap` is the rest.
- A click carries its own aim and time (`click` in `game.mjs`, `input.click` on the server), since it can fall between two inputs.
- Money constants are at the top of `match.mjs` (`PURSE`, `WIN`, `LOSS` and so on). `Match.mood` decides whether a bot side buys or saves.
- Holding fire pulls a grenade's pin (`p.pin`) and letting go throws it. `cook`, `toss`, `fly` and `burst` in `match.mjs` run the rest.
- Inspect animations are in `flourish` in `viewmodel.mjs`, chosen by skin tier. Anything it moves must set `h.loose` so it is reset next frame. Only karambits of Legendary tier and up spin. Glove inspects are in `bareHands`.
- `distant` bakes the right hand into weapons seen on other players. `Body.pose` reaches for `info.rightWrist` and `info.leftWrist`, so a new weapon needs no work there.
- Menu music is `public/sedated.mp3`. Its volume is separate from effects.
- Skins with `gift` belong to everyone and never drop from cases. Skins with `box` drop only from that case, which is marked `own` in `CASES`.
- `Body.festive` shows a Santa hat, on Winterfest and in the Christmas lobby. `Lockers.get` hands out the yearly presents and records the year in `p.xmas`.
- Snow on Winterfest's models is part of the art, so it still looks wintry in clear weather. Fine trim goes in `trim`, which casts no shadows.
- Models are drawn in cm: u forward along the barrel, v up, x right, bore at v 0. A material class ending in `*` takes skins. Skin art gets the same units through `X(u)` and `Y(v)`.
- `weapon(id,model,low)` builds the full model for first person and menus, or a light one for other players. Geometry is indexed and carries a `surf` attribute (metalness, roughness, edge wear) read by the shader patch in `guns.mjs`.
- Hands are measured to fit each weapon by `fit`, `grasp` and `support` in `guns.mjs`. `close` curls the fingers until they touch, and `reach` aims one digit. Don't place fingers by hand. `outline` and `rail` measure the real grip and handguard for them, so a new weapon needs no numbers.
- One hand mesh is built once and bent for every pose. Bending costs a few ms, so do it once per pose. `flexed` re-bends every frame and is only for short moves such as the butterfly knife. `drifting` is the cheap way for constant movement.
- Knives rest in a palm-down hold (`HOLD` in `viewmodel.mjs`), with the free hand (`h.off`) open on the left. Inspects still use the upright hold, and `up` blends between them. A karambit rests reversed, and `regrip` turns it over.
- The butterfly knife's flicks are in `balisong` in `viewmodel.mjs`. The loose handle must always fall behind the held one, never through the palm.
- The DEV page is for the host PC only. `hosting` in `server.mjs` checks the connection's address. Never decide it from anything a browser sends.
- A match's sky is `Match.air` (`{time,weather}`), sent as `r.air`. Stages say which time they were built for in `base`. Fog must stay fair, so don't thicken it much.
- `weathered` in `sky.mjs` patches every stage material and keeps any `onBeforeCompile` set before it. Set yours before `buildStage` returns.
- In phase `event` nothing moves and nobody can join. `Match.ended` tells the server to send everyone to the menu. The scene follows `r.left`, so its beats in `finale.mjs` must fit `EVENT.time`. `Finale.stop` must undo everything it changed on the map.
- `Playback` already smooths other players, so don't ease their positions again in `body.mjs` or `world.mjs`. It only adds delay.
- `Trigger` is only for show. Ammo, spread and hits come from the server.
- The menus follow CS2: grey see-through panels, white for what is selected, green for prices and Go. `data-page` on `#menu` is the open tab, and `--scene` is the picture behind it. Gold is only a small accent.
- The main menu's own settings are `LOBBY` in `settings.mjs`, shown in `#lobby`. `dressMenu` in `game.mjs` applies them, and `showpiece` picks the weapon shown.
- The DEV tools are one element, `#devBox`, moved between the DEV page and the buy menu by `Inventory.bench`.
- `pack` in `stages.mjs` merges still scenery by material after a map is built. Anything animated must be returned as `moving`, or it will freeze.
- The `mouse` action (L) frees or captures the mouse in a match. All of it is in `Mouse` in `mouse.mjs`, which retries when the browser refuses (Chrome does for about a second after Esc) and falls back to dragging. The click that recaptures must never fire.
- Only guns with `scope` in `weapons.mjs` can aim (`canZoom`), as in CS2. While they do, the HUD draws no crosshair: `lens` in `arsenal.mjs` and `glass` in `viewmodel.mjs` show the gun's own sight. Snipers have no crosshair at all.
- `rig.mjs` helpers for guns: `clip` for curved magazines, `seam` for panel lines, `port` for ejection ports, and `bt` in `poly` for deep oval bevels. A bevel wider than its outline folds faces inside out, which the tests catch. The `grip` material gets its checkering from the shader in `guns.mjs`, chosen by roughness.
- `gather` in `gloves.mjs` draws the fingers together before `close` curls them. Palms and cloth keep `surf` roughness above .7, so the shader dulls their shine.
- `weight` in `viewmodel.mjs` is the sway and landing dip. It fades out while aiming, so sights stay true.
- First-person light strength is `hand` in `TIME` in `sky.mjs`. It also scales the reflections, so guns stay dark at night.
- Raiders wear an olive balaclava with three holes, checked shirt with rolled sleeves and khaki vest. Wardens wear a black gas mask, helmet and dark kit. Keep the two outlines and tones far apart, since nothing else marks the teams.
- A body has three detail levels, `bodies(team)`: near is the middle one with every triangle split and rounded in the browser. The tests cap triangles for each. Colours and folds are in the pictures, so change them in `tools/body/paint.py`, then rebuild. `shade` on each point is baked soft shadow.
- Players asked for real human proportions and no bulk, so keep vests and sleeves thin. Bodies have wrist bones (`PALM`) and helper bones (`SPINE`, `NECK`, `COLLAR`, `UPPER`, `LOWER`, `TOE`) that share out bends and twists. `Body.rest` puts an empty hand in line with its forearm, and elbows swing to keep wrists straight, so never give a hand a fixed angle. A test checks every weapon and idle.
- `new Body(...,true)` is the menu's close-up version: `display` in `guns.mjs` gives it the full weapon and hands instead of the light ones from `distant`.
- `BROAD`, `LEGS` and `BULK` in `body.mjs` set how wide shoulders, legs and arms are. `labour` is the pose for planting and defusing.
- `WIDE` in `arsenal.mjs` thickens every gun sideways (`Rig.wide`), and `Rig.lift` keeps black metal from turning into a hole. `hollow` in `guns.mjs` bakes contact shadows for each weapon. They are set just before a weapon is drawn, so draw one weapon per render call.
- `hollow` is baked a slice per frame by `dig`, and `warm` in `world.mjs` builds weapons and their shaders ahead of time. Keep both, or the first look at a gun freezes the picture.
- `prop(id)` in `guns.mjs` is a loose model of a tool, such as the charge on the ground. `charge` and `pliers` in `arsenal.mjs` are not weapons, so never add them to `GUNS`.
- Whenever the hand on a weapon is swapped for another (reload, inspect, bolt), `relay` in `viewmodel.mjs` carries over its position, turn and fingers, and `settle` does the same for the weapon when a move is cut short. Never show or hide a hand any other way, or it will jump.
- Short jobs share five hands (`spare`, built by `helper` in `guns.mjs`). `World.warm` builds them while the map loads. A new one belongs in `missing`.
- First-person elbows hang from the body in `sleeve`, which also limits how far a wrist bends. Forearms are built per side by `forearm`.
- `motion.tests.mjs` plays every weapon and body move and fails on jumps, folded wrists, sliding feet and gaps between hand and grip. Fix the motion before loosening a limit.
- On bodies, the planted foot stays exactly where it is (`tread`), steps start and stop through `gait`, elbows and arm roll have a top speed (`swivel`), and `collapse` starts from the pose the player died in.
- In inspects and draws, `handle` in `viewmodel.mjs` brings a hand to the slide or charging handle. `view.tell` plays the sound that goes with it.
- Snapshots share nothing with the live match, since the last one is the baseline for the next update. Copy anything that changes in place.
- Use `soon` in `game.mjs` for anything timed in a match, so it can't carry over into the next one.
- Joints of the body are in `J`, and `tools/body/build.py` poses the source to match. Change both together.
- Don't use `Math.hypot` in `volume.mjs`. It is far slower than `Math.sqrt`, and it runs millions of times.
- Bullet marks are flat decals. `facing` in `world.mjs` finds the surface from the collision boxes.
- The charge: `BOMB` and `shatter` in `match.mjs` decide the damage, on a bell curve like CS2. `World.detonate` starts the show. `Blast.tick` draws it once, unseen, on the first frame, so nothing is built mid-match. Its firelight is the `blaze` uniform in `sky.mjs`. Never add a real light mid-match, since that rebuilds every material.
- Jets: `patrol` in `match.mjs` decides when they come and sends one `jets` event (`act`, `dir`, `x`, `lean`, `at`). Server and browser both work out the flight and every round from that with `sorties.mjs`, so keep it deterministic. A gun run must give at least four seconds of warning, hits both teams alike, and is stopped by cover. Bots leave the strip too (`scorched`).
- `Jets.prime` draws every jet once, unseen, while the map loads, so nothing is built mid-match. Their sounds are the `jets` pack, fetched only for Stadium, and `LEAD` in `game.mjs` is where each flyby is loudest.
- Stadium has no real team names or sponsors. Its crowd is one draw call, `roar` makes it cheer and puts news on the boards, and `boards` keeps the score. Nobody is drawn behind windows, since a shape there would look like an enemy.
- Shot effects are pooled in `world.mjs`. Reuse them through `effect`, since new materials mid-fight cause stutter.
- `map-*.jpg` are captures of each map, used by the menu and the crosshair preview. A new map needs one.
- Weapon slots: 1 primary, 2 pistol, 3 knife, 4 Zeus, 5 the grenade in hand, 6 empty hands (`hands`, flag `empty`). Grenades you carry are counted in `p.nades`, and `p.bag[5]` exists only while one is held. `p.bag` is keyed by slot, and a player can only buy what is in `p.loadout[team]`.
- Glove skins have `gun:'hands'`. `dress(hand,id)` in `guns.mjs` puts them on a hand. The action number for empty hands is 9, because 6 to 8 and 0 pick grenades.
- Dropping with G follows `Match.shopping`, the same rule as buying. `take` swaps your weapon for one on the ground with E, and `gather` picks things up by walking over them, in any phase but the live event. `loot` in `sim.mjs` picks it for server and HUD. After a round (`over`) the living can walk for 7 seconds, but nobody can fire. Guns keep their finish in the bag entry's `skin` (empty string for bare, absent for the current loadout). Refill ammo in place on spawn. Never copy a pickup into `p.skins`.
- `p.bought` holds what can be refunded. `buy` fills it, and spawning, going live or a `shop` message (menu opened) clears it. `returnable` decides, and the snapshot lists it as `back`.
- `batch` rounds the edges of cubes in shadow-casting scenery. `litter` in `stages.mjs` adds small ground detail to every map.
- Corner shading comes from `shadeOf` in `sky.mjs`, baked from the collision boxes. Stains and grime are in `weathered`. Call `spill` on a fixture group before batching to bake its colour into the map with `bounceOf`. The first-person lights follow the camera rotation in `Sky.tick`.
- Map surfaces: call `as('brick')` in `kit.mjs` before adding shapes, or pass `kind` to `batch`. `KIND` in `materials.mjs` lists them. `batch` writes the `lay` attribute (texture position and layer), and `surfaced` samples it, so one draw call can hold many surfaces. Colour comes from vertices, so keep it natural. Its shader must keep the includes that `weathered` patches.
- `walk` follows Source: friction, acceleration and air strafing act on `p.vx` and `p.vz`, so set those as well as the position when you place a player. The snapshot sends them for people, and zero for bots. Never leave a field out for some players, since updates can't remove one. `p.motion` (shot spread) comes from real speed, and bots press keys through `steer`.
- The view you see is your player carried on to the current frame with one extra `walk` on a copy in `game.mjs`. Never do that on `me` itself.
- Gun sounds are made only from recordings, never synthesis. A new gun needs a free recording in `FIELD`, a recipe in `GUN` (both in `tools/sound/build.mjs`), an entry in `SOUND` (`synth.mjs`) and a credit in `licenses/sounds.txt`, then a rebuild. Each has three takes. `level` sets loudness from `vol`, so change that rather than the layers. Keep most energy above 100 Hz, or small speakers lose the shot. The tests check that no two guns sound alike.
- Sound files are Ogg Opus at 48 kHz with sample-exact starts. Clips are played as slices of a pack, so a rebuilt pack and `sounds.mjs` must change together.
- Your own sounds skip the limiter to save a few milliseconds. Others go through `world`. Nothing else should connect to the speakers.
- Never test for a key by its code in `game.mjs`. Use `bound`, `holding` and `pressed`, and `hud.key` or `data-key` to show one. Never make Ctrl a default. `cleanPrefs` must accept settings saved by any older version.
- `headshot.mp3` plays for your own headshot kills. `HEADSHOT` in `game.mjs` is its volume before the player's own slider.
- `footing` in `audio.mjs` decides the surface from the map, the box underfoot and the weather. A new map needs an entry in `FLOOR`, and a new kind of box one in `TOPS` unless it is stone. Keep all surfaces equally loud, which the tests check.
- `SKIN` in `sim.mjs` forgives touching a wall by a couple of millimetres. Without it, rounded positions threw players out of the far side of a box.
- Footsteps: `stride` in `match.mjs` wraps `walk` and sends `step` events with a loudness `v`. `footfall` in `net.mjs` fades them with distance, scaled to the map's size. Anything slower than `QUIET` and crouching must stay silent.
- Practice is `Match.free`, its settings object, or null in every other mode. It stays in phase `live` for ever. New rules about rounds, money or rewards must check it.
- `launch`, `glide` and `spent` in `sim.mjs` are the grenade flight. The server throws with them and practice draws the path with them.
- Shotguns with `shells` load one shell per reload cycle, so `reload` is the time for one shell.
- Bot aim is tuned so both sides win about equally often. Small changes to it swing results a lot, so simulate matches after touching weapon damage or bot spread.
- Never delete or overwrite `data/`. It holds players' real inventories.
- Reload animation times and sound `cues` in `viewmodel.mjs` are matching fractions of the weapon's reload time. `fit` in `guns.mjs` measures the magazine grip. Both views use `transfer` so the glove follows the magazine as it turns. Keep the magazine seated from .615 onward.
- Smoke colour per time of day is `smoke` in `TIME` in `sky.mjs`. From inside, `Haze.veil` covers the world but not your hands. Keep it fully solid, or people could see out.
- Files mix CRLF and LF line endings. `sed -i` in Git Bash strips CRLF, so check `git diff --stat` afterwards.
- The website runs the same `server.mjs`, so a new `node:` import in it, `locker.mjs`, `atlas.mjs`, `mapwork.mjs` or `jukebox.mjs` needs a stand-in in `web/node.mjs`. A test checks this. Keep `match.mjs` free of Node.
- Addresses in `public` must be relative (`body-raider.avif`, not `/body-raider.avif`), since the website isn't at the top of its domain. Scope menu styles to `#menu`, because the site's own menu is on that page too.
- On the website, inventories live in the visitor's browser (`fl.locker`), nobody is a host, so there is no DEV page, and song search has no keys. Hide or cross out anything that needs other people with `SOLO` or the `solo` class.
- `PUBLIC_URL` puts `server.mjs` in public mode, behind a web server on the same machine. Every connection then looks local, so nothing may go by address: `who` reads the last forwarded address, and DEV needs `DEV_KEY`. Lobby codes are secrets, so never put them in `lobby` messages or logs.
- `SERVER` in `web/link.mjs` is empty, since the website links to the server instead. Setting it turns multiplayer on in the singleplayer version, which falls back to singleplayer when that server doesn't answer.
- When controls or rules change, update README.txt and the guide in `public/index.html` and `ui.mjs`.

## Style

One-space indents, no semicolons, short names, single quotes. Match the surrounding code.
