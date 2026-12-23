#!/usr/bin/env bash
# Runs deploy-on-host.sh and the nginx files for real, inside a throwaway nginx container with a
# stand-in backend and certificate authority. Needs Docker.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
docker run --rm --volume "$here:/portals:ro" --entrypoint bash nginx:1.28 /portals/test/in-container.sh
