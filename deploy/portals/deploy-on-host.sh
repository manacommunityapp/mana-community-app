#!/usr/bin/env bash
# Publishes the ten development portals on the host's own nginx. Run as root from the unpacked
# bundle, which holds this script, the two nginx files and sites/<portal>/ for each portal.
#
# The first run also requests one certificate for all ten names. If anything fails, the portals
# and the nginx files go back to what they were.
set -euo pipefail

bundle="$(cd "$(dirname "$0")" && pwd)"
web_root=/var/www/mana-portals-dev
acme_root=/var/www/letsencrypt
cert_name=mana-portals-dev
cert_dir=/etc/letsencrypt/live/$cert_name
available=/etc/nginx/sites-available
enabled=/etc/nginx/sites-enabled
release="$(date -u +%Y%m%d%H%M%S)"
keep_releases=3
# A backend deployment restarts the backend, and deploy-backend.sh gives it 25 minutes to start.
# This is the most a portal deployment waits for it, in total.
backend=http://127.0.0.1:8082
backend_wait="${BACKEND_WAIT_SECONDS:-1500}"

declare -A hosts=(
  [resident]=resident.dev.manacommunityhub.com
  [community-admin]=community-admin.dev.manacommunityhub.com
  [vendor]=vendor.dev.manacommunityhub.com
  [sports]=sports.dev.manacommunityhub.com
  [healthcare]=health.dev.manacommunityhub.com
  [service-provider]=partners.dev.manacommunityhub.com
  [operations]=ops.dev.manacommunityhub.com
  [super-admin]=platform.dev.manacommunityhub.com
  [workforce]=workforce.dev.manacommunityhub.com
  [education]=education.dev.manacommunityhub.com
)

for portal in "${!hosts[@]}"; do
  if [[ ! -s "$bundle/sites/$portal/index.html" ]] || ! grep -q "\"portal\": *\"$portal\"" "$bundle/sites/$portal/version.json"; then
    echo "The bundle has no valid build for $portal. Nothing was changed." >&2
    exit 2
  fi
done

# Asks the backend itself, not through nginx, so that a wrong nginx route is not waited for.
wait_for_backend() {
  local next_message=0
  until curl --fail --silent --max-time 10 --output /dev/null "$backend/api/auth/login"; do
    if ((SECONDS >= backend_wait)); then
      echo "The development backend did not answer within $backend_wait seconds." >&2
      return 1
    fi
    if ((SECONDS >= next_message)); then
      echo "Waiting for the development backend to answer (${SECONDS}s)."
      next_message=$((SECONDS + 60))
    fi
    sleep 5
  done
}

if ! wait_for_backend; then
  echo "Nothing was changed. Run this deployment again once the backend is up." >&2
  exit 3
fi

backup="$(mktemp -d)"
declare -A previous=()
finished=0

undo() {
  status=$?
  if [[ $finished -eq 0 ]]; then
    echo "Deployment failed. Restoring the previous portals and nginx files." >&2
    for portal in "${!previous[@]}"; do
      if [[ -n "${previous[$portal]}" ]]; then
        ln -sfn "${previous[$portal]}" "$web_root/$portal/current"
      else
        rm -f "$web_root/$portal/current"
      fi
      rm -rf "${web_root:?}/$portal/releases/$release"
    done
    for file in mana-portals-dev mana-portals-dev-http; do
      if [[ -f "$backup/$file" ]]; then
        cp "$backup/$file" "$available/$file"
      else
        rm -f "$enabled/$file" "$available/$file"
      fi
    done
    nginx -t && systemctl reload nginx
  fi
  rm -rf "$backup"
  exit "$status"
}
trap undo EXIT

install_site() {
  install -m 0644 "$bundle/$1.conf" "$available/$1"
  ln -sfn "$available/$1" "$enabled/$1"
  nginx -t
  systemctl reload nginx
  # systemctl reload returns as soon as the signal is sent; give workers time to swap configs/certs.
  sleep 2
}

for file in mana-portals-dev mana-portals-dev-http; do
  if [[ -f "$available/$file" ]]; then cp "$available/$file" "$backup/$file"; fi
done

mkdir -p "$acme_root"
install_site mana-portals-dev-http

if [[ ! -s "$cert_dir/fullchain.pem" ]]; then
  domains=()
  for host in "${hosts[@]}"; do domains+=(-d "$host"); done
  certbot certonly --webroot -w "$acme_root" --cert-name "$cert_name" "${domains[@]}" \
    --non-interactive --deploy-hook "systemctl reload nginx"
fi

for portal in "${!hosts[@]}"; do
  target="$web_root/$portal/releases/$release"
  previous[$portal]="$(readlink "$web_root/$portal/current" || true)"
  mkdir -p "$target"
  cp -r "$bundle/sites/$portal/." "$target/"
  # Pages opened before this release still ask for the files they were built with.
  if [[ -d "${previous[$portal]}/assets" ]]; then
    cp -rnp "${previous[$portal]}/assets/." "$target/assets/" || true
    find "$target/assets" -type f -mtime +14 -delete
  fi
  chown -R www-data:www-data "$web_root/$portal"
  ln -sfn "$target" "$web_root/$portal/current"
done

install_site mana-portals-dev

# Through nginx, as a browser would: the right portal, and an API call that reaches the backend.
for portal in "${!hosts[@]}"; do
  host="${hosts[$portal]}"
  check=(curl --fail --silent --show-error --max-time 20 --resolve "$host:443:127.0.0.1")
  portal_ok=0
  for attempt in 1 2 3 4 5 6; do
    if "${check[@]}" "https://$host/version.json" 2>/tmp/portal-check.err | grep -q "\"portal\": *\"$portal\""; then
      portal_ok=1
      break
    fi
    sleep 2
  done
  if [[ $portal_ok -eq 0 ]]; then
    cat /tmp/portal-check.err >&2 || true
    rm -f /tmp/portal-check.err
    echo "$host does not serve the $portal portal." >&2
    exit 4
  fi
  rm -f /tmp/portal-check.err
  api=("${check[@]}" --retry 3 --retry-delay 2 --output /dev/null "https://$host/api/auth/login")
  # The backend may have restarted since the start of this script. If so, wait and ask once more.
  if ! "${api[@]}" && ! { wait_for_backend && "${api[@]}"; }; then
    echo "$host does not reach the development backend." >&2
    exit 4
  fi
done

finished=1
for portal in "${!hosts[@]}"; do
  find "$web_root/$portal/releases" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n +$((keep_releases + 1)) | xargs -r rm -rf
done
echo "All ten development portals are live as release $release."
