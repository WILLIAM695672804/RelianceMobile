// Ajoute au code compilé l'identifiant qui relie une erreur à sa ligne d'origine dans Sentry.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
