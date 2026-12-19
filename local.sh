#!/usr/bin/env bash
# Dev sur le Mac : site statique servi par python3 (pas de build, pas de Docker).
set -e
cd "$(dirname "$0")"

PORT="${PORT:-8000}"
DIR=.local            # pid + log du serveur (ignoré par git)
PID="$DIR/server.pid"
SITE=https://kodasbiblio.github.io/
VERCEL_SITE=https://kodasbiblio.vercel.app/
VERCEL_TOKEN_FILE=~/.vercel-kodas  # jeton du compte Vercel du proprio, hors du dépôt
SUPABASE_REF=aijtfzcvsulmllxejdza

# barre de progression : step "<message>" commande... ; étape n sur $STEPS, animée pendant que la commande tourne
# ponytail: ASCII seulement, le bash 3.2 de macOS casse les caractères comme █ en locale fr_FR.UTF-8
step() {
  msg="$1"; shift; n=$((n + 1)); W=30; t0=$SECONDS; i=0
  mkdir -p "$DIR"; "$@" >"$DIR/step.log" 2>&1 & pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    draw "$(( (n - 1) * W / STEPS ))" "${SPIN:i++%4:1}"; sleep 0.2
  done
  if wait "$pid"; then draw "$(( n * W / STEPS ))" "✓"; echo
  else draw "$(( (n - 1) * W / STEPS ))" "✗"; echo; tail -5 "$DIR/step.log" >&2; exit 1; fi
}
SPIN='|/-\'
draw() {
  bar="$(printf '%*s' "$1" '' | tr ' ' '#')$(printf '%*s' "$((W - $1))" '' | tr ' ' '.')"
  printf '\r[%s] %d/%d %s %s %ds  ' "$bar" "$n" "$STEPS" "$msg" "$2" "$((SECONDS - t0))"
}

pages_watch() {  # attend la publication GitHub Pages du commit poussé
  sha="$(git rev-parse HEAD)"; run=""
  for _ in $(seq 1 30); do
    run="$(gh run list --commit "$sha" --workflow pages.yml --json databaseId --jq '.[0].databaseId' 2>/dev/null)"
    [ -n "$run" ] && break; sleep 2
  done
  [ -n "$run" ] || { echo "✗ Publication GitHub Pages introuvable : voir l'onglet Actions"; return 1; }
  gh run watch "$run" --exit-status >/dev/null || { echo "✗ Publication échouée : gh run view $run --log-failed"; return 1; }
}

running() { [ -f "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; }
lan_ip() { ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true; }

show_urls() {
  ip="$(lan_ip)"
  echo "Local"
  echo "  Site   : http://localhost:$PORT"
  echo "  Admin  : http://localhost:$PORT/admin.html"
  [ -n "$ip" ] && echo "  Mobile : http://${ip}:$PORT  (même wifi)"
  echo "GitHub Pages"
  echo "  Site   : ${SITE}"
  echo "  Admin  : ${SITE}admin.html"
  echo "Vercel"
  echo "  Site   : ${VERCEL_SITE}"
  echo "  Admin  : ${VERCEL_SITE}admin.html"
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
  deploy)  # pousse main : GitHub Pages et Vercel republient le site ; fonctions Supabase modifiées redéployées
    [ "$(git branch --show-current)" = "main" ] || { echo "✗ Déploiement seulement depuis main : git checkout main" >&2; exit 1; }
    [ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "✗ Modifications non commitées : commite d'abord" >&2; exit 1; }
    git fetch -q origin main
    [ -z "$(git rev-list HEAD..origin/main)" ] || { echo "✗ GitHub a des commits que tu n'as pas : git pull --rebase" >&2; exit 1; }
    changed="$(git diff --name-only origin/main HEAD)"
    [ -n "$changed" ] || { echo "✓ Rien à déployer"; exit 0; }
    funcs="$(printf '%s\n' "$changed" | sed -n 's#^supabase/functions/\([^/]*\)/.*#\1#p' | sort -u)"
    tok="${VERCEL_TOKEN_FILE/#\~/$HOME}"  # vérifié avant de pousser : pas de site à moitié déployé
    [ -s "$tok" ] || { echo "✗ Jeton Vercel absent : $VERCEL_TOKEN_FILE" >&2; exit 1; }
    if [ -n "$funcs" ]; then
      command -v supabase >/dev/null || { echo "✗ CLI Supabase absente : brew install supabase/tap/supabase" >&2; exit 1; }
      supabase projects list >/dev/null 2>&1 || { echo "✗ Pas connecté à Supabase : supabase login" >&2; exit 1; }
    fi
    STEPS=$((3 + $(printf '%s' "$funcs" | grep -c . || true))); n=0
    step "Envoi du code sur GitHub" git push -q origin main
    for f in $funcs; do  # appelées par la base et le navigateur sans JWT utilisateur : --no-verify-jwt
      step "Fonction Supabase « $f »" supabase functions deploy "$f" --remote="$SUPABASE_REF" --no-verify-jwt --yes
    done
    step "Publication Vercel" npx -y vercel@latest deploy --prod --yes --token "$(cat "$tok")"
    step "Publication GitHub Pages" pages_watch
    printf '%s\n' "$changed" | grep -q '^supabase/.*\.sql$' \
      && echo "⚠ Fichiers SQL modifiés : à exécuter dans le SQL Editor de Supabase"
    echo "✓ En ligne : $SITE"
    echo "✓ En ligne : $VERCEL_SITE"
    ;;
  *)
    echo "Usage: $0 start | url | stop | destroy | deploy"
    ;;
esac
