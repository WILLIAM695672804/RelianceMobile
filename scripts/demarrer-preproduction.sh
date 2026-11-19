#!/usr/bin/env bash
# Lance Metro pour le client de développement, branché sur la PRÉPRODUCTION
# (https://reliance.the7ing.site), et ouvre l'application sur le téléphone USB.
#
#   bash scripts/demarrer-preproduction.sh          # port 8082
#   bash scripts/demarrer-preproduction.sh 8083     # autre port
#
# Le .env de développement n'est pas modifié : Expo n'écrase jamais une variable déjà
# présente dans l'environnement, celles-ci priment donc sur le fichier.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${1:-8082}"
ADB="${ADB:-$HOME/Android/Sdk/platform-tools/adb}"

export EXPO_PUBLIC_ENV=staging
export EXPO_PUBLIC_API_URL=https://reliance.the7ing.site
export EXPO_PUBLIC_WS_HOST=reliance.the7ing.site
export EXPO_PUBLIC_WS_PORT=443
# Clé publique du serveur WebSocket (elle figure aussi dans le JavaScript du site).
export EXPO_PUBLIC_WS_KEY=348a3b2a45c34c989439d03a35f38f21
# Seule origine acceptée par le serveur pour les sessions (SANCTUM_STATEFUL_DOMAINS).
export EXPO_PUBLIC_STATEFUL_ORIGIN=https://reliance.the7ing.site
export EXPO_PUBLIC_WEB_URL=https://reliance.the7ing.site
unset EXPO_PUBLIC_PROTOTYPE

# Cache Metro propre à la préproduction : les valeurs EXPO_PUBLIC_* sont figées dans le cache
# de transformation, qu'un Metro de développement lancé à côté ne doit pas partager.
export TMPDIR="$PWD/.expo/cache-preproduction"
mkdir -p "$TMPDIR"

"$ADB" reverse "tcp:$PORT" "tcp:$PORT" >/dev/null
( sleep 12
  "$ADB" shell am start -a android.intent.action.VIEW \
    -d "exp+reliance-mobile://expo-development-client/?url=http%3A%2F%2Flocalhost%3A$PORT" >/dev/null
) &

echo "Préproduction : Metro sur le port $PORT, ouverture de l'application dans 12 s." >&2
exec npx expo start --dev-client --port "$PORT"
