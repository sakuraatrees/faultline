FAULTLINE
A browser FPS for a private group

PLAY ON THIS PC
Run Play.cmd from the extracted Faultline folder. The first launch starts
a Node.js server and opens http://127.0.0.1:8787 in your browser. If the
host is already running, Play.cmd opens the existing game.

Use a desktop browser with WebGL 2, a mouse and a keyboard. Edge and
Chrome are good choices. The host needs Node.js 22 or newer. The game
includes its libraries and assets. No npm install is needed.

RADMIN VPN
1. Connect all players to the same Radmin VPN network before hosting.
2. On one PC, open Play.cmd and leave the server running.
3. Choose a mode and use Invite to copy its link. Share it with your group.
4. Friends open the link in their browsers and click Go or Join Match.
   They don't need the game folder or Node.js. Only the host runs Play.cmd.
5. To stop hosting, run Stop Host.cmd in this folder or press Ctrl+C in
   the server console. Closing a game tab leaves the server running.

The host listens on loopback and the Radmin VPN IPv4 address detected at
startup. Anyone who can reach that address can join an open match. When a
mode's match is full, the next player gets a new one. Use a trusted VPN
group. There are no accounts.
If you see Local only, connect Radmin VPN and restart the host. If the
address changes, restart and copy a fresh invite. If a friend can't reach
the page, check both VPN connections and whether Windows Firewall allows
the Node.js host on the Radmin adapter for TCP port 8787.

PRIVATE LOBBIES
Under Play, pick Private and click Create lobby. Invite shows a five-letter
code and a link. Friends type the code beside Private, or open the link.
A lobby works for 1v1, 5v5 and bot matches, isn't listed anywhere, and
closes about a minute and a half after the last player leaves.

PUBLIC SERVER
The host can also run on a rented server behind a web server that handles
https, such as Caddy. tools/server/setup.sh sets all of it up on a fresh
Ubuntu server, and the README beside it has the steps. The settings are:
PUBLIC_URL  The server's address, such as https://play.example.com
SITES       Other pages allowed to connect, separated by commas
INVITE_URL  The page that invite links open
DEV_KEY     At least 24 characters. Without it there is no Dev page. Open
            the game once with #dev= and the key after its address.
SEATS       The most players connected at once, normally 80
The game itself listens only on that machine, so never open its own port
to the internet. Leave all of these unset for Radmin.

WEBSITE VERSION
The website's menu links to the public server at play.2018ye.xyz.
A singleplayer version can also be built to run with no host: bot matches,
practice, cases, loadouts and the map editor. 1v1, 5v5 and sharing maps
are crossed out there. Its inventory is kept in that browser only and is
separate from the one on this host. Clearing the site's data erases it.

MODES
1v1         Two humans only. One player waits for a rival. If someone
            leaves, the duel resets and waits. No bots ever join.
5v5         Humans only. Starts once both teams have at least one player.
            Up to five per side. Mid-round arrivals play next round.
Bot Match   Five per side. Bots fill empty seats. The first person picks
            the difficulty for that match. Friends can replace bots.
Practice    A map to yourself, with endless money, ammo and grenades and no
            rounds. You come back after dying. Bots are optional.

PRACTICE
Choose Off under Bots before you click Go to start alone. In the match, press
N to add or remove bots. Press Esc for the other switches: whether bots
shoot, whether you take damage, endless ammo, and the grenade path. While
you hold a grenade's pin, dots show its flight and a ring shows where it
goes off. Press B to buy at any time. Practice earns no cases.

MAPS
Relay       Mountain radar station.
Afterglow   Neon district at midnight.
Dreadhold   Castle of the Iron Monarch. Site B is his throne hall.
GT FOREST   Treehouse clearing under the cliffs.
Winterfest  Christmas market in the snow. Site A is Santa's yard, site B
            the bandstand. Everyone wears a Santa hat: red for Raiders,
            green for Wardens.
Stadium     Game day on a football field in Buffalo, New York, in front of a
            full house. Site A is the home sideline, site B the visitors'.
            Jets fly over during rounds. Now and then one makes a gun run:
            a red strip on the field and the radar shows where. You have
            about four seconds to leave it or get behind tall cover.
Rotation    Starts on a random map and changes after every match.
The first person into an empty room picks the map.
The time of day and the weather change with every match. There can be rain,
storms, snow or fog. They change how the map looks and sounds, not the rules.

CHRISTMAS
Through December and until 6 January the main menu is decorated and
presents are handed out. Winterfest and the Holiday Case stay all year.

WEAPONS AND LOADOUT
The game has the full CS2 weapon list: 10 pistols, 7 submachine guns,
4 shotguns, 2 machine guns, 7 rifles, 4 sniper rifles, a knife and the
Zeus. Some weapons belong to one side, such as the AK-47 for Raiders and
the M4A4 for Wardens.

Open Loadout to choose what is in your buy menu. Each side has five
pistols, five mid-tier weapons and five rifles. Click one to change its
skin or swap it for another weapon. Drag them to change their order, which
the buy menu follows. The first pistol is the one you start with. Loadouts
are saved on the host.

Everyone always carries a knife. Left click slashes and right click stabs.
A stab from behind kills. Kill rewards depend on the weapon: $1500 for a
knife, $600 for most submachine guns, $100 for the AWP. A vest covers the
body. Only the helmet covers your head.

Guns kick upwards, and shots land above the crosshair as they do. Pull the
mouse down to keep them on target. Turn on Follows recoil on the Crosshair
page to see where they go.
Running shots are wild, so stop first. Getting hit slows you down, and shakes
your aim if you have no armor there. Hits to the stomach do a quarter more
damage, and hits to the legs a quarter less.
As in CS2, only guns with a scope can aim: the AUG, SG 553, SSG 08, AWP,
G3SG1 and SCAR-20. Right click raises it, and the gun's own sight replaces
your crosshair. Snipers have two zooms and need a moment to settle.
Bigger guns take longer to raise. A spent Zeus charges again in 30 seconds.

Bullets go through crates, containers, vans, trees and thin edges of walls,
losing damage on the way. Rifles and snipers do it best. Solid buildings stop
everything.

DROPPING AND PICKING UP
In the buy phase, press G to throw down the weapon or grenade in your hand. You
can't drop anything once the round is live. Practice lets you at any time. Buy a gun and drop
it to arm a teammate. Walk over a weapon to take it if that slot is empty, or
press E to swap. Anyone who dies leaves their best gun, one grenade and their
defuse kit. A gun you drop can't be refunded.

KNIVES, GLOVES AND INSPECTING
Everyone owns a Classic Knife, a Karambit, a Butterfly Knife and the
Legendary Karambit Astral. Click your knife in Loadout to change it. Knives you
unbox appear there too.
Everyone also owns the Legendary Astral Gloves. More gloves drop from
cases. Click your gloves in Loadout to change them. Everyone sees them.
Press H or 9 to put everything away and hold nothing.
Press F to inspect what you are holding. Common skins get a simple look,
and rarer ones get more. With empty hands you inspect your gloves: you take
them off, look them over and put them back on. The rarest skins, knives and
gloves float.

GRENADES
Carry up to four: one HE grenade, two flashbangs, a smoke and a Molotov or
incendiary. Take them out with 5. Press again for the next one, or use
6, 7, 8 and 0 for a certain kind. Hold left click to pull the pin and release
to throw. Right click tosses it underhand for a short throw, and both buttons
together throw a medium distance. HE hurts enemies and you, but not teammates.
Flashbangs blind everyone who sees them, so look away. Smoke fills the
space where it lands for 18 seconds. Bullets open small holes in it that close
within a second, and an HE clears the middle for longer. Molotovs ($400) and
incendiaries ($500) break on the ground and burn anyone standing there except
the thrower's teammates. Smoke puts fire out. Bots use grenades too.

MAP EDITOR
Open Maps in the main menu. Pick a theme, then start from three lanes, a
crossroads, an empty yard or a copy of one of the game's own maps.
Click a piece on the left and click the plan to place it. Drag to move it, and
drag its corners or edges to resize it. R turns, Del removes, Ctrl+D copies,
Ctrl+Z undoes, the arrow keys nudge, and Alt gives fine steps. The wheel zooms
and a right drag moves the plan. Sites and the Wardens' bot spots (the blue
diamonds) can be dragged too. The 3D view shows the finished map.
The list on the right says what needs fixing, such as spawns that see each
other or a site nobody can reach. Bot trial plays about 40 quick rounds and
says whether the sides are even.
Test play     Opens the map in Practice. Leave to return to the editor.
Save file     Saves a .faultline file. Open file, or drop one on the page.
Share         Puts the map on this host for everyone. The host checks it by
              itself, so nobody has to approve it. Sharing again replaces
              your older version. You or the host can remove it.
Everyone finds shared maps under Player maps on the Play page, and the host
sends the map when they join. Your own maps are kept in your browser, so save
a file for any you want to keep. Shared maps are saved in data/maps.
Pieces stand upright, there are no ramps or upper floors, and every map is the
same overall size with up to 140 pieces.

CROSSHAIR
Open Crosshair in the main menu, or press Esc in a match and choose it
there. Pick a preset, or set the color, parts, length, thickness, gap,
outline and opacity yourself. Click the preview to see it open as you
fire. Copy gives you a code to share. To use a friend's code, paste it in
the box and click Apply code. Your crosshair is saved in your browser.

CASES AND SKINS
Everyone owns the M4A4 Temukau. It starts equipped.
Skins change how a weapon looks and nothing else. Everyone can see them.
Field Case     Free and unlimited, with the lowest odds.
Relay Case     One for every round you play.
Monarch Case   One for finishing a match, two if you win it. Best odds.
Holiday Case   One for every round you win on Winterfest, and three as a
               present once each Christmas. Its 18 skins drop nowhere else.
Point at a case to see its exact odds. Open cases and equip skins under
Inventory in the main menu. If you join mid-round, you start earning from
the next round. Bot matches count too.

Inventories are saved on the host in data\lockers.json. Keep that folder
when you update or move the game. Your browser holds a private key to your
inventory, so use the same browser and the same address each time. Clearing
site data, or a change of Radmin address, starts you on a new inventory.

DEV PAGE
The PC that hosts the game has a Dev page in the main menu and a Dev tab
in the buy menu. In a match, press B at any time to open the tab. Click a
skin there to put it on at once, and click it again to take it off. You can
also set the time of day and the weather for everyone in the match.
Start live event works on GT FOREST. It plays a short scene for everyone,
then ends the match and returns all players to the main menu.
On Stadium, Jet flyover sends a four-jet formation. Gun run warns both
teams before firing along the red strip. Each button closes the menu so
you can watch. Wait for the current flight to finish before calling another.
Gun runs need a live round with at least 11 seconds left, or Practice.

The Dev page in the main menu works from the host's local or Radmin
address. Click a skin to give it to yourself, or add cases. Friends don't
see any of this, and the host refuses their requests. It fills the inventory of the address you have open, so use the
one you play on.

OBJECTIVE
First team to win five rounds wins the match. A new match follows.
After a round ends you have 7 seconds to walk around (8 after the last round).
Nobody can shoot. Pick up what the fallen left behind.
The weapon keeps its finish into the next round. Everyone sees it until
you lose or replace the gun. The skin stays in its owner's inventory.

Bought the wrong thing? Click the back arrow on the item for a full refund.
This works until you close and reopen the buy menu or the round goes live.

Each round starts with a 12-second buy phase. Use B to buy weapons, armor
and grenades. Press a column number, then a slot number, or click. Point at a
weapon to see its stats. Survivors keep gear. A primary or sidearm
purchase replaces the weapon in that slot. Use Return to match to capture
your mouse.

Raiders can eliminate all Wardens or plant a charge at A or B. Any Raider
can plant. Stand inside the yellow boundary and hold E still for 3 seconds.
Wardens win by surviving 100 seconds without a plant or by eliminating all
Raiders before a plant. Once armed, hold E next to the charge for 10 seconds
to defuse it before its 40-second timer runs out. A defuse kit ($400) cuts
that to 5. Get clear in the last seconds: the blast kills within about 14
meters (11 in armor), goes through walls, and hurts less the further away you
are. Past about 28 meters it does nothing.

MONEY
Everyone starts a match with $800, so the first round is fought with pistols.
Winning a round pays $3250, or $3500 with the charge. Losing pays $1900 the
first time and more for each loss in a row, up to $3400. Planting pays the
planter $300, and all Raiders $800 more if they still lose. Defusing pays $300.
Each Warden gets $50 for every Raider killed. Raiders who are alive when time
runs out without a plant get nothing. You can hold $16000. Join a match late
and you start with $3500.

CONTROLS
W A S D    Move                  Mouse         Look
Left       Fire                  Right         Scope or stab
1 / 2      Primary / sidearm     3 / 4         Knife / Zeus
Wheel      Switch weapon         Q             Last weapon
F          Inspect weapon        5             Next grenade
R          Reload                6 / 7 / 8 / 0 HE / flash / smoke / fire
Space      Hold to hop                  Shift         Walk quietly
C          Crouch                E            Plant, defuse, pick up
B          Buy gear              Tab           Hold for scoreboard
H / 9      Empty hands           N             Practice: bots on or off
M          Mute effects          Esc           Match menu
G          Drop weapon
L          Release or lock mouse. Clicking the game locks it again too.
These are the usual keys. Change any of them in Settings, Mouse and keys.
Left click while spectating cycles living teammates.

You run fastest with your knife out, about a seventh quicker than with empty
hands. Walking is still silent with it.

Movement has weight, as in CS2. You take a moment to reach full speed and slide
briefly when you let go. Tap the opposite key to stop at once, since shots are
accurate only when you are nearly still. In the air, let go of W, hold A or D
and turn the mouse the same way to curve and gain a little speed. Holding Space
keeps your speed between hops, up to a tenth faster than running.

Footsteps get quieter with distance and through walls. You can hear someone
run from about a third of the way across the map, so further on big maps.
Steps sound different on road, stone, wood, metal, earth, snow and wet ground,
so you can tell when someone climbs a crate. All are equally loud.
Landing from a jump is louder and carries further, hopping included. Walking
and crouching are silent. Planting and defusing can be heard nearby, and shots
that just miss you snap past. Far shots sound distant, with the map's echo.

Music plays in the main menu. Click the speaker at the top to mute it, or
point at it for a volume slider. Your browser may hold the music back until
you click something.

MENU MUSIC
The button beside the speaker, with a gear on it, opens the music panel.
Pick YouTube or Spotify, then search or paste a song's link.
The song plays in that service's own player, starts again when it ends, and
stops when a match starts. Close the panel to hide the player, and open it
again with the same button. Spotify keeps playing while it is closed. YouTube
only allows videos to play in view, so the usual music plays until you open
the panel again. Remove brings back the usual music for good.
Your choice is saved in your browser. Playing songs needs the internet.
Spotify plays a short preview unless you are signed in to it in the same
browser, and it has its own volume. Some songs can't be played outside
their own site.

Pasting links always works. Search needs keys from each service, which only
the host adds, once, in music.json in this folder:
youtubeKey      In Google Cloud, enable YouTube Data API v3 and create an
                API key. Free, with about 100 searches a day.
spotifyId and   Create an app at developer.spotify.com. The owner of the
spotifySecret   app needs Spotify Premium.
Leave the ones you don't use empty. Changes work without a restart. The keys
stay on the host, so don't share music.json with anyone.

WATCH TRAILER
Click Watch trailer beside Menu settings in the main lobby. The one-minute
video streams from the host when you open it. Use the player controls to
pause, seek or go fullscreen. Close it with the X or Esc to return to the
lobby and resume menu music.

MENU SETTINGS
The button at the bottom left of the main menu changes how the menu looks:
Raider or Warden, what they hold, the map behind them, how blurred it is,
and the Christmas decorations while they are up. Auto picks for you. Your
choices are saved in your browser and change nothing in a match.
The player there looks around, checks the weapon and fidgets while you wait,
unless your system is set to reduce motion.

SETTINGS
Open them with the gear on the menu, or from the match menu (Esc).
Game            Field of view, weapon view, HUD and radar size, frame rate,
                and whether crouch and walk are held or toggled.
Mouse and keys  Sensitivity on the same scale as CS2, zoom sensitivity, raw
                input, and two keys or buttons for every action. Click a box
                and press a key, a mouse button or turn the wheel. Delete
                clears it. Browsers close the page on Ctrl+W, so avoid Ctrl
                for moving.
Audio           Separate volumes for the game, weather, headshots, menus and
                music. 3D sound tells front from back on headphones.
Video           Quality presets, or resolution, shadows, texture filtering,
                effects, anti-aliasing, frame rate limit and brightness.
Crosshair       The same editor as the Crosshair page.
Everything is saved in your browser.
The Guide contains a map and key bindings. The buy menu shows weapon stats.

TECHNICAL NOTES
Run node --test tests.mjs in this folder for the local gameplay checks.
Match rules run in match.mjs. Inventories and cases run in locker.mjs. server.mjs serves the browser game and syncs
players over WebSockets. Static assets and client modules live in public.
Three.js, ws and font licenses are in licenses. Original menu art details
are in Art.txt. Sound sources, all free to use,
are in licenses/sounds.txt.
