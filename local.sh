#!/usr/bin/env bash
# Dev sur le Mac : site statique servi par python3 (pas de build, pas de Docker).
set -e
cd "$(dirname "$0")"

PORT="${PORT:-8000}"
DIR=.local            # pid + log du serveur (ignoré par git)
PID="$DIR/server.pid"
SITE=https://kodasbiblio.github.io/
SUPABASE_REF=aijtfzcvsulmllxejdza

running() { [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; }
lan_ip() { ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true; }

show_urls() {
  echo "✓ http://localhost:$PORT  (admin : http://localhost:$PORT/admin.html)"
  ip="$(lan_ip)"
  [ -n "$ip" ] && echo "✓ Mobile (même wifi) : http://${ip}:$PORT"
  echo "✓ Prod : ${SITE}  (admin : ${SITE}admin.html)"
  return 0
}

stop() {
  if running; then kill "$(cat "$PID")"; echo "✓ Arrêté"; else echo "✓ Déjà arrêté"; fi
  rm -f "$PID"
}

case "${1:-}" in
  start)
    if running; then echo "✓ Déjà lancé"; show_urls; exit 0; fi
    lsof -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1 && { echo "✗ Port $PORT déjà pris : PORT=8080 ./local.sh start" >&2; exit 1; }
    mkdir -p "$DIR"
    nohup python3 -m http.server "$PORT" --bind 0.0.0.0 >"$DIR/server.log" 2>&1 </dev/null &
    echo $! >"$PID"
    sleep 0.5
    running || { echo "✗ Échec du lancement :" >&2; cat "$DIR/server.log" >&2; exit 1; }
    show_urls
    ;;
  url)
    show_urls
    ;;
  stop)
    stop
    ;;
  destroy)
    stop
    rm -rf "$DIR"
    echo "✓ Détruit (serveur, pid, logs)"
    ;;
  deploy)  # pousse main : GitHub Pages republie le site ; fonctions Supabase modifiées redéployées
    [ "$(git branch --show-current)" = "main" ] || { echo "✗ Déploiement seulement depuis main : git checkout main" >&2; exit 1; }
    [ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "✗ Modifications non commitées : commite d'abord" >&2; exit 1; }
    git fetch -q origin main
    [ -z "$(git rev-list HEAD..origin/main)" ] || { echo "✗ GitHub a des commits que tu n'as pas : git pull --rebase" >&2; exit 1; }
    changed="$(git diff --name-only origin/main HEAD)"
    [ -n "$changed" ] || { echo "✓ Rien à déployer"; exit 0; }
    funcs="$(printf '%s\n' "$changed" | sed -n 's#^supabase/functions/\([^/]*\)/.*#\1#p' | sort -u)"
    if [ -n "$funcs" ]; then  # vérifié avant de pousser : pas de site à moitié déployé
      command -v supabase >/dev/null || { echo "✗ CLI Supabase absente : brew install supabase/tap/supabase" >&2; exit 1; }
      supabase projects list >/dev/null 2>&1 || { echo "✗ Pas connecté à Supabase : supabase login" >&2; exit 1; }
    fi
    git push -q origin main
    echo "✓ Code envoyé"
    for f in $funcs; do  # appelées par la base et le navigateur sans JWT utilisateur : --no-verify-jwt
      supabase functions deploy "$f" --remote="$SUPABASE_REF" --no-verify-jwt
      echo "✓ Fonction Supabase « $f » déployée"
    done
    printf '%s\n' "$changed" | grep -q '^supabase/.*\.sql$' \
      && echo "⚠ Fichiers SQL modifiés : à exécuter dans le SQL Editor de Supabase"
    sha="$(git rev-parse HEAD)"; run=""
    for _ in $(seq 1 30); do
      run="$(gh run list --commit "$sha" --workflow pages.yml --json databaseId --jq '.[0].databaseId' 2>/dev/null)"
      [ -n "$run" ] && break; sleep 2
    done
    [ -n "$run" ] || { echo "✗ Publication GitHub Pages introuvable : voir l'onglet Actions" >&2; exit 1; }
    echo "→ Publication du site..."
    gh run watch "$run" --exit-status >/dev/null || { echo "✗ Publication échouée : gh run view $run --log-failed" >&2; exit 1; }
    echo "✓ En ligne : $SITE"
    ;;
  *)
    echo "Usage: $0 start | url | stop | destroy | deploy"
    ;;
esac
