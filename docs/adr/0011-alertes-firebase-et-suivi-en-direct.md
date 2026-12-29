# ADR 0011 — Alertes par Firebase et suivi en direct

- Statut : acceptée (29/12/2026), remplace l'ADR 0008

## Décision

- Le serveur envoie directement par Firebase (API HTTP v1), sans le service d'Expo : un seul compte à tenir.
- Messages « data » uniquement ; `expo-notifications` les affiche, `modules/live-tracking` prend ceux qui portent la clé `live`.
- Du départ du technicien à son arrivée, le client voit une notification permanente, promue en « Live Update » depuis Android 16 (barre d'état, écran verrouillé, Now Bar). Le téléphone décompte seul les minutes ; le serveur n'envoie que si l'estimation change (`LiveTrackingService`).

## Mise en service

1. Console Firebase : applications Android `cm.reliance.mobile` et `cm.reliance.mobile.preprod`.
2. `google-services.json` à la racine du mobile (ignoré par Git), puis nouvelle compilation.
3. Clé de compte de service dans `FCM_CREDENTIALS` du serveur (chemin, ou contenu en base64).

## Conséquences

- Sans ces fichiers, l'application et le serveur fonctionnent, sans alerte application fermée.
- iPhone : exige un compte développeur Apple ; non traité.
