# Public server

`setup.sh` turns a fresh Ubuntu 24.04 server into a public Faultline host. It isn't needed for Radmin.

1. Make the server: Ubuntu 24.04 LTS, Basic, regular CPU, 1 GB of memory, in the region closest to the players. Use an SSH key rather than a password.
2. Where the domain is managed, add an **A record**: name `play`, pointing at the server's IPv4 address. Don't add an AAAA record unless IPv6 is turned on for the server.
3. Wait a few minutes, open the server's console as root and run these, with your own addresses:

```
curl -fsSLO https://raw.githubusercontent.com/sakuraatrees/faultline/main/tools/server/setup.sh
bash setup.sh play.example.com https://example.com,https://www.example.com
```

The second part lists other websites whose pages may connect. The script ends with the address of the game and a private link that opens the DEV page.

- **Updates:** `faultline-update` shows what is new, asks, backs up, then restarts. Matches in progress end. If the new version doesn't start, it goes back to the old one.
- **Data:** inventories and maps are in `/var/lib/faultline`, with two weeks of daily copies in `/var/backups/faultline`. Those copies are on the same server, so download one now and then.
- **Settings:** `/etc/faultline.env`. README.txt lists them. Restart with `systemctl restart faultline`.
- **Song search:** optional. Make `/opt/faultline/music.json` as README.txt describes, then `chown root:faultline` and `chmod 640` it.
- **New DEV key:** delete the `DEV_KEY` line in the settings and run `setup.sh` again.

## More games, one at a time

All games share the one address, and only one runs. Starting another ends every match in the running one.

```
switch-game                      lists the games
switch-game faultline            stops the running game and starts this one
add-game mygame https://github.com/you/mygame.git
add-game mygame /root/mygame     from a folder copied to the server
```

- If a game doesn't start, the one before it comes back.
- Running `add-game` again puts in a newer copy. Its saved data and settings stay.
- A game with a server must listen on the port in `PORT` and save only in the folder in `DATA_DIR`. If it needs its own start command, add it at the end: `add-game mygame /root/mygame 'node index.js'`. A folder with just an `index.html` is served as a web page.
- Files are in `/opt/games`, saved data in `/var/lib/games` (backed up daily too) and settings in `/etc/games`. Logs: `journalctl -u game-mygame -n 50`.
- Games share one address, so a browser treats them as one site and they can read each other's saved settings there. Only add games you trust.
- A server set up before these commands existed gets them by running `setup.sh` once more.

The website only needs a link to the server's address.
