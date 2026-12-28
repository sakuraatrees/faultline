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

Turning multiplayer on at the website is separate: set `SERVER` in `web/link.mjs`, then build and deploy the site.
