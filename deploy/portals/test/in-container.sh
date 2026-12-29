#!/usr/bin/env bash
set -euo pipefail

failures=0
check() { # name, actual, expected (a bash pattern)
  # shellcheck disable=SC2053
  if [[ "$2" == $3 ]]; then echo "ok    $1"; else echo "FAIL  $1: got '$2', wanted '$3'"; failures=$((failures + 1)); fi
}
run() { set +e; bash "$bundle/deploy-on-host.sh" > /tmp/deploy.log 2>&1; code=$?; set -e; }
get() { local host="$1" path="$2"; shift 2; curl -sk --max-time 20 --resolve "$host:443:127.0.0.1" --resolve "$host:80:127.0.0.1" "$@" "https://$host$path"; }
code_of() { get "$1" "$2" -o /dev/null -w '%{http_code}' "${@:3}"; }

portals=(resident community-admin vendor sports healthcare service-provider operations super-admin workforce education)
names=(resident community-admin vendor sports health partners ops platform workforce education)
health=health.dev.manacommunityhub.com

# ── The host: a site for dev.manacommunityhub.com, a backend on 8082, certbot and systemctl ──────
mkdir -p /etc/nginx/sites-available /etc/nginx/sites-enabled /etc/letsencrypt/live/dev /var/www/dev /stub
rm -f /etc/nginx/conf.d/default.conf
sed -i 's#include /etc/nginx/conf.d/\*.conf;#include /etc/nginx/conf.d/*.conf; include /etc/nginx/sites-enabled/*;#' /etc/nginx/nginx.conf
openssl dhparam -dsaparam -out /etc/letsencrypt/ssl-dhparams.pem 2048 2>/dev/null
echo 'ssl_protocols TLSv1.2 TLSv1.3;' > /etc/letsencrypt/options-ssl-nginx.conf
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=dev -keyout /etc/letsencrypt/live/dev/privkey.pem -out /etc/letsencrypt/live/dev/fullchain.pem 2>/dev/null
echo 'main dev site' > /var/www/dev/index.html
cat > /etc/nginx/sites-enabled/default <<'N'
server { listen 443 ssl; listen [::]:443 ssl ipv6only=on; server_name dev.manacommunityhub.com; root /var/www/dev; ssl_certificate /etc/letsencrypt/live/dev/fullchain.pem; ssl_certificate_key /etc/letsencrypt/live/dev/privkey.pem; }
server { listen 80 default_server; listen [::]:80 default_server; server_name dev.manacommunityhub.com; return 404; }
N
big="$(head -c 2500 /dev/zero | tr '\0' x)"
cat > /etc/nginx/conf.d/backend.conf <<N
server {
  listen 127.0.0.1:8082; client_max_body_size 40m;
  location = /api/auth/login { return 200 "host=\$http_host proto=\$http_x_forwarded_proto"; }
  location = /api/admin-login { add_header Set-Cookie "a=$big"; add_header Set-Cookie "b=$big"; add_header Set-Cookie "c=$big"; add_header Set-Cookie "d=$big"; return 200 signed-in; }
  location = /api/upload { return 200 stored; }
  location /ws { return 200 "upgrade=\$http_upgrade connection=\$http_connection"; }
}
N
cat > /stub/systemctl <<'N'
#!/bin/sh
[ "$1 $2" = "reload nginx" ] || exit 1
# A test can ask for a backend restart at the moment the named version goes live.
if [ -e /tmp/restart-at ] && grep -q "$(cat /tmp/restart-at)" /var/www/mana-portals-dev/vendor/current/index.html; then
  rm /tmp/restart-at; /stub/restart-backend 15 &
fi
nginx -s reload && sleep 1
N
cat > /stub/restart-backend <<'N'
#!/bin/sh
# Takes the backend away for this many seconds.
mv /etc/nginx/conf.d/backend.conf /tmp/; nginx -s reload; sleep "$1"
mv /tmp/backend.conf /etc/nginx/conf.d/; nginx -s reload
N
cat > /stub/certbot <<'N'
#!/usr/bin/env bash
# Checks each name the way the real authority does, then issues a certificate.
set -eu
[ ! -e /tmp/no-dns ] || { echo "DNS problem: NXDOMAIN" >&2; exit 1; }
san=""; mkdir -p /var/www/letsencrypt/.well-known/acme-challenge; echo token > /var/www/letsencrypt/.well-known/acme-challenge/t
while [ $# -gt 0 ]; do
  if [ "$1" = -d ]; then
    [ "$(curl -s --resolve "$2:80:127.0.0.1" "http://$2/.well-known/acme-challenge/t")" = token ] || { echo "challenge failed for $2" >&2; exit 1; }
    san="$san,DNS:$2"; shift
  fi; shift
done
mkdir -p /etc/letsencrypt/live/mana-portals-dev; cd /etc/letsencrypt/live/mana-portals-dev
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=portals -addext "subjectAltName=${san#,}" -keyout privkey.pem -out fullchain.pem 2>/dev/null
cp fullchain.pem /usr/local/share/ca-certificates/portals.crt; update-ca-certificates >/dev/null 2>&1
N
chmod +x /stub/*; export PATH="/stub:$PATH"
nginx && sleep 1

make_bundle() { # version
  bundle="/tmp/bundle-$1"; rm -rf "$bundle"; mkdir -p "$bundle/sites"
  cp /portals/deploy-on-host.sh /portals/*.conf "$bundle/"
  for portal in "${portals[@]}"; do
    mkdir -p "$bundle/sites/$portal/assets"
    echo "<title>$portal $1</title>" > "$bundle/sites/$portal/index.html"
    echo "{\"portal\":\"$portal\",\"commit\":\"$1\"}" > "$bundle/sites/$portal/version.json"
    echo "$1" > "$bundle/sites/$portal/assets/app-$1.js"
  done
}

echo '── No DNS yet: nothing may be left behind'
make_bundle one; touch /tmp/no-dns; run; rm /tmp/no-dns
check 'fails' "$code" '[1-9]*'
check 'leaves no nginx site' "$(ls /etc/nginx/sites-enabled | tr '\n' ' ')" 'default '
check 'the main dev site still works' "$(get dev.manacommunityhub.com /)" 'main dev site'

echo '── First deployment'
run; check 'succeeds' "$code" 0; [[ $code -eq 0 ]] || cat /tmp/deploy.log
for i in "${!portals[@]}"; do
  host="${names[$i]}.dev.manacommunityhub.com"
  check "$host serves ${portals[$i]}" "$(get "$host" /)" "*${portals[$i]} one*"
  check "$host API keeps its name and https" "$(get "$host" /api/auth/login)" "host=$host proto=https"
done
check 'deep link opens the app' "$(get $health /no-shows)" '*healthcare one*'
check 'missing asset is 404' "$(code_of $health /assets/none.js)" 404
check 'administrator sign-in with large cookies' "$(code_of $health /api/admin-login)" 200
head -c 20000000 /dev/zero > /tmp/upload
check '20 MB upload' "$(code_of $health /api/upload --data-binary @/tmp/upload)" 200
check 'live updates are upgraded' "$(get $health /ws/x -H 'Upgrade: websocket' --http1.1)" 'upgrade=websocket connection=upgrade'
check 'http goes to https' "$(curl -s -o /dev/null -w '%{redirect_url}' --resolve $health:80:127.0.0.1 http://$health/x)" "https://$health/x"
check 'page cannot be framed' "$(get $health / -D - -o /dev/null | grep -ci 'x-frame-options: deny')" 1
check 'Resident may load payments' "$(get resident.dev.manacommunityhub.com / -D - -o /dev/null | grep -c cashfree)" 1
check 'others may not' "$(get $health / -D - -o /dev/null | grep -c cashfree || true)" 0
check 'the main dev site still works' "$(get dev.manacommunityhub.com /)" 'main dev site'
check 'and answers for unknown names' "$(get other.manacommunityhub.com /)" 'main dev site'

echo '── Update'
sleep 1; make_bundle two; run; check 'succeeds' "$code" 0
check 'new version is live' "$(get $health /)" '*healthcare two*'
check 'open pages still find old files' "$(get $health /assets/app-one.js)" one

releases() { find /var/www/mana-portals-dev/vendor/releases -mindepth 1 -maxdepth 1 | wc -l; }

echo '── Backend stays down: nothing is changed'
sleep 1; make_bundle three; mv /etc/nginx/conf.d/backend.conf /tmp/; nginx -s reload; sleep 1
before="$(releases)"; BACKEND_WAIT_SECONDS=6 run
check 'fails' "$code" 3
check 'says so' "$(cat /tmp/deploy.log)" '*Nothing was changed*'
check 'previous version is live' "$(get $health /)" '*healthcare two*'
check 'no release was added' "$(releases)" "$before"
mv /tmp/backend.conf /etc/nginx/conf.d/; nginx -s reload; sleep 1

echo '── API route is wrong: back to the previous version, without waiting'
sleep 1; make_bundle three; sed -i 's/127.0.0.1:8082/127.0.0.1:8083/' "$bundle/mana-portals-dev.conf"
started=$SECONDS; run
check 'fails' "$code" 4
check 'does not wait' "$((SECONDS - started < 60))" 1
check 'previous version is live' "$(get $health /)" '*healthcare two*'
check 'the API works again' "$(code_of $health /api/auth/login)" 200
check 'no release was added' "$(releases)" "$before"

echo '── Backend is restarting: waits, then deploys'
sleep 1; make_bundle three; /stub/restart-backend 8 & sleep 1; run; wait $!
check 'succeeds' "$code" 0; [[ $code -eq 0 ]] || cat /tmp/deploy.log
check 'waited' "$(cat /tmp/deploy.log)" '*Waiting for the development backend*'
check 'new version is live' "$(get $health /)" '*healthcare three*'

echo '── Backend restarts while the portals are published: waits, then finishes'
sleep 1; make_bundle threeb; echo 'vendor threeb' > /tmp/restart-at; run
check 'succeeds' "$code" 0; [[ $code -eq 0 ]] || cat /tmp/deploy.log
check 'the restart happened' "$(ls /tmp/restart-at 2>/dev/null || true)" ''
check 'waited' "$(cat /tmp/deploy.log)" '*Waiting for the development backend*'
check 'new version is live' "$(get $health /)" '*healthcare threeb*'

echo '── Incomplete bundle: nothing is changed'
make_bundle four; rm "$bundle/sites/vendor/index.html"; run
check 'fails' "$code" 2
check 'previous version is live' "$(get $health /)" '*healthcare threeb*'

echo '── Old releases are removed'
for v in five six seven; do sleep 1; make_bundle $v; run; check "deploys $v" "$code" 0; done
check 'keeps three' "$(ls /var/www/mana-portals-dev/vendor/releases | wc -l)" 3
check 'newest is live' "$(get $health /)" '*healthcare seven*'

echo; [[ $failures -eq 0 ]] && echo 'All checks passed.' || { echo "$failures checks failed."; exit 1; }
