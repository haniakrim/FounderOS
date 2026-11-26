#!/bin/bash
# Cutover deploy: ships the built matchco-workspace image + compose + env form
# to the host and starts it. Usage:
#   ./scripts/deploy-kovanel.sh <host[:port]> [--key <ssh-key-path>]
# Prereqs: docker + docker compose on the host, .env.cutover filled by the
# operator (gitignored, never committed), DNS per replica/deploy.md.
set -euo pipefail

HOST="${1:?usage: deploy-kovanel.sh <host[:port]> [--key <path>]}"
KEY_FLAG=()
if [ "${3:-}" = "--key" ]; then KEY_FLAG=(-i "${4:?--key needs a path}"); fi
cd "$(dirname "$0")/.."

# secrets never pass through stdout or logs; the env form rides scp only
ssh "${KEY_FLAG[@]}" "$HOST" 'command -v docker >/dev/null' \
  || { echo "Host has no docker CLI. Install docker or use the Coolify panel path." >&2; exit 1; }
docker image inspect matchco-workspace:latest >/dev/null \
  || { echo "Build first: docker build -f clone/Dockerfile -t matchco-workspace . (repo root)" >&2; exit 1; }

echo "1/4 saving image archive"
docker save matchco-workspace:latest | gzip > /tmp/matchco-workspace.tar.gz

echo "2/4 uploading image + compose + env form (scp; env stays out of chat)"
ssh "${KEY_FLAG[@]}" "$HOST" 'mkdir -p ~/matchco'
scp "${KEY_FLAG[@]}" -q /tmp/matchco-workspace.tar.gz "docker-compose.yml" "$HOST:~/matchco/"
# the env form becomes the compose auto-read .env on the host
scp "${KEY_FLAG[@]}" -q ".env.cutover" "$HOST:~/matchco/.env"
rm -f /tmp/matchco-workspace.tar.gz

echo "3/4 loading image and starting with a persistent volume"
ssh "${KEY_FLAG[@]}" "$HOST" 'cd ~/matchco \
  && gunzip -c matchco-workspace.tar.gz | docker load \
  && docker compose up -d'

echo "4/4 health check from the host itself"
if ssh "${KEY_FLAG[@]}" "$HOST" 'for i in $(seq 1 30); do \
  code=$(curl -o /dev/null -s -w "%{http_code}" http://127.0.0.1:4210/pricing 2>/dev/null); \
  [ "$code" = "200" ] && echo "HEALTH 200 after ${i}s" && exit 0; sleep 1; done; exit 1'; then
  echo "Deployed. Set DNS per replica/deploy.md and verify https://kovanel.com."
else
  echo "Health check failed — run: ssh $HOST 'docker logs matchco-workspace'" >&2
  exit 1
fi
