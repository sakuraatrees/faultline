#!/usr/bin/env bash
# Sets up a fresh Ubuntu server as a public Faultline host. Run it as root with the server's address:
#   bash setup.sh play.example.com https://example.com
# The second part is optional: other pages allowed to connect, separated by commas.
# Running it again is safe. It keeps inventories, maps, the DEV key and anything changed in /etc/faultline.env.
set -euo pipefail
umask 022

REPO=https://github.com/sakuraatrees/faultline.git
APP=/opt/faultline
DATA=/var/lib/faultline
KEEP=/var/backups/faultline
CONF=/etc/faultline.env
PORT=8787

say(){ printf '\n== %s\n' "$*"; }
stop(){ printf '\nStopped: %s\n' "$*" >&2; exit 1; }

DOMAIN=${1:-}
SITES=${2:-}
[ "$(id -u)" = 0 ] || stop 'run this as root, for example with sudo.'
[[ $DOMAIN =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || stop 'give the address in small letters without https, such as: bash setup.sh play.example.com'
[[ -z $SITES || $SITES =~ ^https://[a-z0-9.-]+(,https://[a-z0-9.-]+)*$ ]] || stop 'other pages look like https://example.com,https://www.example.com'
. /etc/os-release
[ "${ID:-}" = ubuntu ] || stop 'this script is for Ubuntu. Pick Ubuntu 24.04 LTS when making the server.'

# The https certificate can only be made once the name leads here, and failed tries are limited, so check first.
say "Checking that $DOMAIN leads to this server"
mine=" $(hostname -I) "
found=$(getent ahosts "$DOMAIN" | awk '{print $1}' | sort -u || true)
[ -n "$found" ] || stop "$DOMAIN doesn't lead anywhere yet. Add an A record for it with this server's address (one of:$mine), wait a few minutes and run this again."
for ip in $found; do
 [[ $mine == *" $ip "* ]] || stop "$DOMAIN leads to $ip, which isn't this server (its addresses are:$mine). Fix its A and AAAA records, wait a few minutes and run this again."
done

say 'Installing Node.js, Caddy and Git'
export DEBIAN_FRONTEND=noninteractive
wait_apt=(-o DPkg::Lock::Timeout=300)
apt-get "${wait_apt[@]}" update -q
apt-get "${wait_apt[@]}" install -qy ca-certificates curl gnupg git ufw unattended-upgrades
# Both come from their makers' own signed package lists.
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/nodesource.gpg
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
chmod 644 /usr/share/keyrings/nodesource.gpg /usr/share/keyrings/caddy-stable-archive-keyring.gpg
echo 'deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main' > /etc/apt/sources.list.d/nodesource.list
echo 'deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/debian any-version main' > /etc/apt/sources.list.d/caddy-stable.list
# Ubuntu has its own, older Node.js, so say which one to take.
printf 'Package: nodejs\nPin: origin deb.nodesource.com\nPin-Priority: 900\n' > /etc/apt/preferences.d/nodesource
apt-get "${wait_apt[@]}" update -q
apt-get "${wait_apt[@]}" install -qy nodejs caddy
[ "$(node -p 'parseInt(process.versions.node)')" -ge 22 ] || stop 'Node.js 22 or newer did not install.'

# A small server can run short of memory while it installs updates.
if [ -z "$(swapon --show)" ] && [ ! -e /swapfile ]; then
 say 'Adding 1 GB of swap'
 fallocate -l 1G /swapfile; chmod 600 /swapfile; mkswap /swapfile >/dev/null; swapon /swapfile
 echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say 'Getting the game'
id faultline >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin faultline
# The game runs as its own user, which can write to its data and nothing else.
install -d -o faultline -g faultline -m 700 "$DATA"
install -d -m 700 "$KEEP"
if [ -d "$APP/.git" ]; then
 git -C "$APP" fetch -q origin main; git -C "$APP" checkout -q --detach origin/main
else
 git clone -q --branch main "$REPO" "$APP"
fi

touch "$CONF"; chmod 600 "$CONF"
has(){ grep -q "^$1=" "$CONF"; }
put(){ if has "$1"; then sed -i "s|^$1=.*|$1=$2|" "$CONF"; else echo "$1=$2" >> "$CONF"; fi; }
put PORT "$PORT"; put DATA_DIR "$DATA"; put PUBLIC_URL "https://$DOMAIN"
if [ -n "$SITES" ]; then put SITES "$SITES"; fi
has DEV_KEY || put DEV_KEY "$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"

cat > /etc/systemd/system/faultline.service <<END
[Unit]
Description=Faultline game server
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=0

[Service]
User=faultline
Group=faultline
WorkingDirectory=$APP
EnvironmentFile=$CONF
ExecStart=/usr/bin/node server.mjs
Restart=always
RestartSec=2
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
END

# Caddy gets the https certificate and renews it. It also replaces any forwarded address a player makes up.
if [ -e /etc/caddy/Caddyfile ] && [ ! -e /etc/caddy/Caddyfile.before-faultline ]; then cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.before-faultline; fi
cat > /etc/caddy/Caddyfile <<END
$DOMAIN {
	reverse_proxy 127.0.0.1:$PORT
}
END

cat > /etc/cron.daily/faultline-backup <<END
#!/bin/sh
# Keeps two weeks of inventories and player maps, and of what other games save.
umask 077
[ ! -d /var/lib/games ] || tar -czf $KEEP/games-\$(date +%F).tgz -C /var/lib games
tar -czf $KEEP/\$(date +%F).tgz -C $DATA . && find $KEEP -name '*.tgz' -mtime +14 -delete
END
chmod 755 /etc/cron.daily/faultline-backup

cat > /usr/local/bin/faultline-check <<END
#!/bin/sh
# Waits up to 20 seconds for the game to answer.
for i in \$(seq 20); do
 curl -fsS -m 2 -H 'Host: $DOMAIN' http://127.0.0.1:$PORT/health 2>/dev/null | grep -q '"game":"Faultline"' && exit 0
 sleep 1
done
exit 1
END
cat > /usr/local/bin/faultline-update <<END
#!/usr/bin/env bash
# Gets the newest version from GitHub and restarts. If it doesn't start, the old one comes back.
set -euo pipefail
[ "\$(id -u)" = 0 ] || { echo 'Run this with sudo.'; exit 1; }
cd $APP
old=\$(git rev-parse HEAD); git fetch -q origin main; new=\$(git rev-parse origin/main)
[ "\$old" != "\$new" ] || { echo 'Already up to date.'; exit 0; }
git log --format='  %s' "\$old..\$new"
if ! systemctl is-enabled -q faultline; then
 git checkout -q --detach "\$new"; echo 'Updated. Another game is running, so start it with: switch-game faultline'; exit 0
fi
if [ "\${1:-}" != -y ]; then
 read -rp 'This ends every match in progress. Update now? [y/N] ' yes
 [[ \$yes == [yY]* ]] || exit 0
fi
/etc/cron.daily/faultline-backup
git checkout -q --detach "\$new"; systemctl restart faultline
if faultline-check; then echo 'Updated and running.'; exit 0; fi
echo 'The new version did not start, so the old one is going back.'
git checkout -q --detach "\$old"; systemctl restart faultline
if faultline-check; then echo 'The old version is running.'; else echo 'It did not start either. See: journalctl -u faultline -n 50'; fi
exit 1
END
chmod 755 /usr/local/bin/faultline-check /usr/local/bin/faultline-update
# These two come from the game's own folder, so faultline-update keeps them current.
for f in switch-game add-game; do chmod 755 "$APP/tools/server/$f"; ln -sfn "$APP/tools/server/$f" "/usr/local/bin/$f"; done

say 'Opening only SSH and the web'
ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null; ufw --force enable

say 'Starting'
systemctl daemon-reload
systemctl enable -q caddy
live=$(switch-game --live)
if [ -n "$live" ] && [ "$live" != faultline ]; then
 systemctl restart caddy
 say "Done. $live is the game running now, so Faultline was left off. Start it with: switch-game faultline"
 exit 0
fi
systemctl enable -q faultline
systemctl restart faultline
faultline-check || { journalctl -u faultline -n 30 --no-pager; stop 'the game did not start. The lines above say why.'; }
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || stop 'Caddy did not accept its settings.'
systemctl restart caddy
ready=
for i in $(seq 30); do if curl -fsS -m 5 "https://$DOMAIN/health" 2>/dev/null | grep -q '"game":"Faultline"'; then ready=1; break; fi; sleep 2; done
[ -n "$ready" ] || stop "the game is running, but https isn't ready yet. Wait a few minutes and open https://$DOMAIN. If it still fails, see: journalctl -u caddy -n 50"

cat <<END

Faultline is live at https://$DOMAIN

Your DEV page. Open this once in your own browser, and never share it:
  https://$DOMAIN/#dev=$(sed -n 's/^DEV_KEY=//p' "$CONF")

Update the game     faultline-update
Change games        switch-game
See what it says    journalctl -u faultline -n 50
Change settings     nano $CONF, then systemctl restart faultline
Backups             $KEEP
END
