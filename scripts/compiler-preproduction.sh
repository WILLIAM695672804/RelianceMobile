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

# Lue dans .env par Expo ; sans elle, l'APK affiche la carte MapLibre.
if [ -z "${GOOGLE_MAPS_ANDROID_API_KEY:-}" ] && ! grep -qE '^GOOGLE_MAPS_ANDROID_API_KEY=.+' .env 2>/dev/null; then
  echo "Avertissement : GOOGLE_MAPS_ANDROID_API_KEY absente, Google Maps ne sera pas utilisé." >&2
fi

CI=1 npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew app:assembleRelease --max-workers=6
ls -lh app/build/outputs/apk/release/app-release.apk
