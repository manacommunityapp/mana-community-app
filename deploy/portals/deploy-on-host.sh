#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${GHCR_TOKEN:-}" ]]; then
  echo "GHCR_TOKEN is required for this deployment." >&2
  exit 2
fi

compose_file="/opt/mana-portals-dev/docker-compose.dev.yml"
image_tags_file="/opt/mana-portals-dev/portal-image-tags.env"
nginx_source="/opt/mana-portals-dev/mana-portals-dev.conf"
nginx_target="/etc/nginx/sites-available/mana-portals-dev"
portal_hosts=(
  resident.dev.manacommunityhub.com
  community-admin.dev.manacommunityhub.com
  vendor.dev.manacommunityhub.com
  sports.dev.manacommunityhub.com
  health.dev.manacommunityhub.com
  partners.dev.manacommunityhub.com
  ops.dev.manacommunityhub.com
  platform.dev.manacommunityhub.com
)

for host in "${portal_hosts[@]}"; do
  if [[ ! -s "/etc/letsencrypt/live/${host}/fullchain.pem" || ! -s "/etc/letsencrypt/live/${host}/privkey.pem" ]]; then
    echo "TLS certificate missing for ${host}; no containers or Nginx routes were changed." >&2
    exit 3
  fi
done

if [[ ! -s "$image_tags_file" ]]; then
  echo "Per-portal image tag manifest is missing." >&2
  exit 2
fi
set -a
source "$image_tags_file"
set +a
for tag in "${RESIDENT_IMAGE_TAG:-}" "${COMMUNITY_ADMIN_IMAGE_TAG:-}" "${VENDOR_IMAGE_TAG:-}" "${SPORTS_IMAGE_TAG:-}" "${HEALTHCARE_IMAGE_TAG:-}" "${SERVICE_PROVIDER_IMAGE_TAG:-}" "${OPERATIONS_IMAGE_TAG:-}" "${SUPER_ADMIN_IMAGE_TAG:-}"; do
  if [[ ! "$tag" =~ ^(develop|[a-f0-9]{40})$ ]]; then
    echo "Each portal image tag must be develop or a full lowercase commit SHA." >&2
    exit 2
  fi
done

docker compose version >/dev/null
sudo test -s "$nginx_source"
sudo install -m 0644 "$nginx_source" "$nginx_target"
sudo ln -sfn "$nginx_target" /etc/nginx/sites-enabled/mana-portals-dev
sudo nginx -t

printf '%s' "$GHCR_TOKEN" | sudo docker login ghcr.io --username "${GHCR_USER:-github-actions}" --password-stdin >/dev/null
sudo --preserve-env=RESIDENT_IMAGE_TAG,COMMUNITY_ADMIN_IMAGE_TAG,VENDOR_IMAGE_TAG,SPORTS_IMAGE_TAG,HEALTHCARE_IMAGE_TAG,SERVICE_PROVIDER_IMAGE_TAG,OPERATIONS_IMAGE_TAG,SUPER_ADMIN_IMAGE_TAG docker compose -f "$compose_file" pull
sudo --preserve-env=RESIDENT_IMAGE_TAG,COMMUNITY_ADMIN_IMAGE_TAG,VENDOR_IMAGE_TAG,SPORTS_IMAGE_TAG,HEALTHCARE_IMAGE_TAG,SERVICE_PROVIDER_IMAGE_TAG,OPERATIONS_IMAGE_TAG,SUPER_ADMIN_IMAGE_TAG docker compose -f "$compose_file" up -d --remove-orphans
sudo nginx -t
sudo systemctl reload nginx
sudo docker logout ghcr.io >/dev/null || true

for port in 18101 18102 18103 18104 18105 18106 18107 18108; do
  sudo curl --fail --silent --show-error --retry 5 --retry-delay 2 "http://127.0.0.1:${port}/version.json" >/dev/null
done

echo "All eight development portal containers are healthy on their selected image tags."
