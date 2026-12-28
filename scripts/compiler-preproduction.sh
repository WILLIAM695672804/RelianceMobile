#!/usr/bin/env bash
# Compile l'APK de PRÉPRODUCTION signé (https://reliance.the7ing.site).
#
#   bash scripts/compiler-preproduction.sh
#
# Met à jour ou régénère android/ (dossier généré, ignoré par git). Exige la clé privée décrite par
# ~/.reliance-signature/signature.properties (ou par la variable RELIANCE_SIGNATURE).
set -euo pipefail
cd "$(dirname "$0")/.."

# Mêmes valeurs que demarrer-preproduction.sh ; elles priment sur le .env de développement.
export EXPO_PUBLIC_ENV=staging
export EXPO_PUBLIC_API_URL=https://reliance.the7ing.site
export EXPO_PUBLIC_WS_HOST=reliance.the7ing.site
export EXPO_PUBLIC_WS_PORT=443
export EXPO_PUBLIC_WS_KEY=348a3b2a45c34c989439d03a35f38f21
export EXPO_PUBLIC_STATEFUL_ORIGIN=https://reliance.the7ing.site
export EXPO_PUBLIC_WEB_URL=https://reliance.the7ing.site
unset EXPO_PUBLIC_PROTOTYPE

# Le prebuild peut régénérer android/ et perdre local.properties : le SDK passe par l'environnement.
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"

# Cache Metro distinct : les valeurs EXPO_PUBLIC_* y sont figées.
export TMPDIR="$PWD/.expo/cache-preproduction"
mkdir -p "$TMPDIR"

# Jeton Sentry (SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT) : relie les erreurs aux lignes de code.
SENTRY_FICHIER="${RELIANCE_SENTRY:-$HOME/.reliance-sentry}"
if [ -f "$SENTRY_FICHIER" ]; then
  set -a; . "$SENTRY_FICHIER"; set +a
elif command -v sentry >/dev/null && SENTRY_AUTH_TOKEN="$(sentry auth token 2>/dev/null)"; then
  # À défaut, la connexion de l'outil « sentry » sur ce poste.
  export SENTRY_AUTH_TOKEN SENTRY_ORG=reliance-hi SENTRY_PROJECT=reliance-mobile
else
  echo "Avertissement : $SENTRY_FICHIER absent, les erreurs n'indiqueront pas la ligne de code." >&2
fi

# Lue dans .env par Expo ; sans elle, l'APK affiche la carte MapLibre.
if [ -z "${GOOGLE_MAPS_ANDROID_API_KEY:-}" ] && ! grep -qE '^GOOGLE_MAPS_ANDROID_API_KEY=.+' .env 2>/dev/null; then
  echo "Avertissement : GOOGLE_MAPS_ANDROID_API_KEY absente, Google Maps ne sera pas utilisé." >&2
fi

CI=1 npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew app:assembleRelease --max-workers=6
ls -lh app/build/outputs/apk/release/app-release.apk
