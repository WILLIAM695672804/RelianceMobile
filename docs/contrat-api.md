# Contrat API — Reliance Mobile

Source de vérité : le code de `RelianceBackend/` (`php artisan route:list --path=api/v1`).

## 1. Correspondance features ↔ endpoints ↔ écrans

Voir la spécification, § 5.2. Ce tableau est tenu à jour à mesure de l'implémentation.

| Feature         | État                                                | Endpoints implémentés                                                                                                                                                                                                                                           |
| --------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`          | Livré (Plan 1, recette appareil en attente)         | `auth/login`, `auth/register`, `auth/logout`, `auth/me`, `auth/forgot-password`, `auth/reset-password`, `auth/2fa/{generate,enable,disable}`, `auth/email/verification-notification`                                                                            |
| `profile`       | Livré (Plans 2 et 4, recette appareil en attente)   | `auth/profile`, `auth/profile/password`, `auth/profile/avatar`, `locations`, `locations/{id}`, `locations/{id}/default`, `auth/request-upgrade`, `technician/profile`, `technician/location`, `technician/skills`, `technician/skills/{id}`, `technician/stats` |
| `directory`     | Livré (Plan 4, recette appareil en attente)         | `technicians`, `technicians/{id}/profile`                                                                                                                                                                                                                       |
| `kyc`           | Livré (Plan 2, recette appareil en attente)         | `auth/kyc/mine`, `auth/kyc/upload`                                                                                                                                                                                                                              |
| `requests`      | Livré (Plan 3, recette appareil en attente)         | `requests` (GET, POST), `requests/{id}`, `skills`                                                                                                                                                                                                               |
| `matching`      | Livré (Plan 3, recette appareil en attente)         | `requests/{id}/match`, `requests/{id}/select-technician`, `technicians/{id}/profile`, `proposals/my`, `proposals/active-mission`, `proposals/{id}/accept`, `proposals/{id}/refuse`                                                                              |
| `missions`      | Livré (Plan 5, recette appareil en attente)         | `jobs` (GET, POST), `jobs/{id}`, `jobs/{id}/status`, `jobs/{id}/phases`, `jobs/{id}/tracking`, `mission/active`, `position/update`, `position/technician`                                                                                                       |
| `billing`       | Livré (Plan 6, recette appareil en attente)         | `quotes` (POST), `quotes/{id}`, `quotes/{id}/{send,accept,reject}`, `requests/{requestId}/quotes`, `invoices`, `invoices/{id}`, `invoices/{id}/pay`                                                                                                             |
| `notifications` | Livré (Plan 7, recette appareil en attente)         | `notifications`, `notifications/{id}/read`, `notifications/read-all`, `notifications/unread-count`, `notification-settings` (GET, PUT)                                                                                                                          |
| `chat`          | Livré (Plan 7, recette appareil en attente)         | `conversations` (GET, POST), `conversations/{id}`, `conversations/unread-count`, `conversations/{id}/messages` (GET, POST), `conversations/{id}/messages/read`                                                                                                  |
| `wallet`        | Livré (Plan 8, recette appareil en attente)         | `wallet`, `wallet/transactions`, `wallet/recharge`, `wallet/withdraw`                                                                                                                                                                                           |
| `reviews`       | Livré (Plan 8, recette appareil en attente)         | `reviews` (POST), `reviews/technician/{id}`, `reviews/mine`, `badges/user/{id}`, `reputation/{id}`                                                                                                                                                              |
| `planning`      | Livré (Plan 9, recette appareil en attente)         | `technician/calendar`, `technician/time-slots`, `technician/time-slots/{id}`, `technician/exceptions`, `technician/exceptions/{id}`, `appointments`, `appointments/upcoming`, `appointments/{id}`, `appointments/{id}/status`                                   |
| `agency`        | Livré (Plan 10, recette appareil en attente)        | `my-agency`, `agencies` (GET, POST), `agencies/{id}`, `agencies/{id}/members`, `agencies/{id}/members/{userId}`                                                                                                                                                 |
| `social`        | Livré (Plans 10 et 11, recette appareil en attente) | `posts/feed`, `posts/explore`, `posts` (POST), `posts/{id}`, `posts/{id}/like`, `posts/{id}/comments` (GET, POST), `follows/{id}` (POST, DELETE), `follows/{id}/check`, `follows/suggestions`, `users/{id}/follow-counts`                                       |
| Hors périmètre  | Litiges, crédits, jetons de poussée                 | `disputes/*`, `credits/*`, `push-tokens/*`                                                                                                                                                                                                                      |

## 2. Réponses d'authentification constatées

| Cas                                        | Statut | Corps                                                        |
| ------------------------------------------ | ------ | ------------------------------------------------------------ |
| Connexion réussie                          | 200    | `{ message: "Connexion réussie", user }` (rôles chargés)     |
| Identifiants invalides                     | 401    | `{ message: "Identifiants invalides" }`                      |
| Compte désactivé                           | 403    | `{ message: "Compte désactivé" }`                            |
| 2FA requise                                | 403    | `{ message: "Code 2FA requis", requires_2fa: true }`         |
| Code 2FA invalide                          | 401    | `{ message: "Code 2FA invalide" }`                           |
| Inscription                                | 201    | `{ message: "Inscription réussie", user }` (session ouverte) |
| E-mail non vérifié (middleware `verified`) | 403    | `{ message: "Your email address is not verified." }`         |

### Profil et justificatifs

| Cas                                          | Statut | Corps                                                                      |
| -------------------------------------------- | ------ | -------------------------------------------------------------------------- |
| Profil mis à jour                            | 200    | `{ message: "Profil mis à jour", user }` (rôles non chargés)               |
| Ancien mot de passe incorrect                | 400    | `{ message: "L'ancien mot de passe est incorrect." }`                      |
| Avatar mis à jour                            | 200    | `{ message: "Avatar mis à jour", avatar_url }` (URL absolue sur `APP_URL`) |
| Adresse créée                                | 201    | `{ message: "Adresse ajoutée avec succès", location }`                     |
| Passage technicien déjà acquis ou en attente | 422    | `{ message }` sans `errors`                                                |
| Justificatif soumis                          | 200    | `{ message: "Document KYC soumis", document: { id, type, status, url } }`  |

### Demandes et rapprochement

| Cas                             | Statut | Corps                                                                    |
| ------------------------------- | ------ | ------------------------------------------------------------------------ |
| Demande créée                   | 201    | `{ status: "success", data: request }` (statut `new`)                    |
| Demande invalide                | 422    | `{ message, errors }`                                                    |
| Rapprochement                   | 200    | `{ status, data: { technicians, scoring_details } }`                     |
| Proposition envoyée             | 201    | `{ status, message, data: proposal }` (statut `pending`, expire en 24 h) |
| Proposition acceptée ou refusée | 200    | `{ status: "success", message }`                                         |
| Proposition expirée             | 410    | `{ message }`                                                            |
| Aucune mission en cours         | 200    | `{ status: "success", data: null }`                                      |

### Volet technicien et annuaire

| Cas                           | Statut | Corps                                                              |
| ----------------------------- | ------ | ------------------------------------------------------------------ |
| Profil professionnel          | 200    | `{ status, data: IdentityHubResource }`                            |
| Présentation enregistrée      | 200    | `{ status, data: IdentityHubResource }`                            |
| Zone enregistrée              | 200    | `{ status, message, data: IdentityHubResource }`                   |
| Zone invalide                 | 422    | `{ message, errors: { latitude, longitude, radius } }`             |
| Compétence ajoutée ou retirée | 200    | `{ status, message }`                                              |
| Compétence invalide           | 422    | `{ message, errors: { skill_id, proficiency, experience_years } }` |
| Statistiques                  | 200    | objet plat, **sans** enveloppe `data`                              |
| Annuaire                      | 200    | pagination Laravel de `TechnicianCardResource` (20 par page)       |

### Suivi d'intervention

| Cas                           | Statut | Corps                                                                   |
| ----------------------------- | ------ | ----------------------------------------------------------------------- |
| Mission créée                 | 201    | `{ data: JobResource }` (statut `pending`, `phases: null`)              |
| Statut mis à jour             | 200    | `{ data: JobResource }`                                                 |
| Statut invalide               | 422    | `{ message, errors: { status } }`                                       |
| Mission d'un autre technicien | 403    | `{ message: "Non autorisé" }`                                           |
| Phases enregistrées           | 200    | `{ data: JobResource }`                                                 |
| Suivi d'une mission           | 200    | `{ status, data: { job_id, status, phases, technician } }`              |
| Mission en cours du client    | 200    | `{ status, data }` ou `data: null`                                      |
| Position transmise            | 200    | `{ status: "ok" }` (sans `data`)                                        |
| Position du technicien        | 200    | `{ status, data: { latitude, longitude, updated_at } }` ou `data: null` |

### Devis et factures

| Cas                 | Statut | Corps                                                      |
| ------------------- | ------ | ---------------------------------------------------------- |
| Devis créé          | 201    | `{ data: QuoteResource }` (statut `draft`)                 |
| Devis invalide      | 422    | `{ message, errors: { request_id, total_amount } }`        |
| Devis envoyé        | 200    | `{ data: QuoteResource }` (statut `sent`)                  |
| Devis déjà envoyé   | 422    | `{ message }` **sans** `errors`                            |
| Devis accepté       | 200    | `{ status, message, data: { quote, invoice_id } }`         |
| Devis non décidable | 422    | `{ message }` **sans** `errors`                            |
| Devis refusé        | 200    | `{ data: QuoteResource }` (statut `rejected`)              |
| Factures            | 200    | pagination Laravel de `InvoiceResource` (reçues et émises) |
| Paiement déclaré    | 200    | `{ data: InvoiceResource }` (statut `paid`)                |
| Facture déjà payée  | 422    | `{ message }` **sans** `errors`                            |

### Notifications et messagerie

| Cas                             | Statut | Corps                                                           |
| ------------------------------- | ------ | --------------------------------------------------------------- |
| Notifications                   | 200    | pagination Laravel **brute** (champs de page à la racine)       |
| Compteur de non-lues            | 200    | `{ count }`                                                     |
| Notification marquée            | 200    | `{ message }`                                                   |
| Préférences                     | 200    | `{ data: [{ channel, enabled }] }` (valeurs par défaut si vide) |
| Conversation créée ou retrouvée | 201    | `{ status, message, data: ConversationResource }`               |
| Conversation invalide           | 422    | `{ message, errors: { members } }`                              |
| Messages                        | 200    | pagination de `MessageResource`, **ordre décroissant**          |
| Message envoyé                  | 201    | `{ status, message, data: MessageResource }`                    |
| Message vide sans pièce jointe  | 422    | `{ message, errors: { body } }`                                 |
| Fil marqué comme lu             | 200    | `{ status, message }`                                           |

### Portefeuille et avis

| Cas                           | Statut | Corps                                                             |
| ----------------------------- | ------ | ----------------------------------------------------------------- |
| Portefeuille                  | 200    | `{ data: { balance, available_balance, held_amount, currency } }` |
| Historique                    | 200    | pagination de `TransactionResource`                               |
| Recharge initiée              | 200    | `{ message, payment_id, external_ref, status: "pending" }`        |
| Recharge refusée (passerelle) | 422    | `{ message, payment_id, status: "failed" }`                       |
| Retrait enregistré            | 200    | `{ message, payment_id }`                                         |
| Solde insuffisant             | 422    | `{ message: "Solde insuffisant" }`                                |
| Avis déposé                   | 201    | `{ status, message, data: review, new_badges }`                   |
| Avis déjà déposé              | 409    | `{ message }`                                                     |
| Avis d'un technicien          | 200    | `{ data: paginator }` (pagination **imbriquée**)                  |
| Réputation                    | 200    | `{ data: paginator, total }`                                      |

### Planning et rendez-vous

| Cas                    | Statut | Corps                                                                                              |
| ---------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| Calendrier             | 200    | `{ status, data: { schedule_id, timezone, recurring_slots, exceptions, appointments, insights } }` |
| Créneau créé           | 201    | `{ status, data: slot }` (`start_time` tel que soumis)                                             |
| Créneau invalide       | 422    | `{ message, errors: { day_of_week, start_time, end_time } }`                                       |
| Créneau supprimé       | 200    | `{ status: "success" }`                                                                            |
| Indisponibilité créée  | 201    | `{ status, data: exception }`                                                                      |
| Rendez-vous créé       | 201    | `{ data: appointment }` (`status` à `null`)                                                        |
| Rendez-vous invalide   | 422    | `{ message, errors }`                                                                              |
| Statut mis à jour      | 200    | `{ data: appointment }`                                                                            |
| Rendez-vous d'un tiers | 403    | `{ message: "Non autorisé" }`                                                                      |

### Agence et fil social

| Cas                        | Statut | Corps                                                 |
| -------------------------- | ------ | ----------------------------------------------------- |
| Aucune agence rattachée    | 200    | `{ data: null, message }`                             |
| Agence créée               | 201    | `{ message, data: agency }` (créateur `admin`)        |
| Agence invalide            | 422    | `{ message, errors: { name } }`                       |
| Fiche mise à jour          | 200    | `{ message, data: agency }` ; 403 hors administrateur |
| Technicien invité          | 201    | `{ message, data: invitation }`                       |
| Déjà membre ou déjà invité | 422    | `{ message }`                                         |
| Publication créée          | 201    | `{ status, message, data: post }`                     |
| Publication vide           | 422    | `{ message, errors: { content } }`                    |
| Mention « j'aime »         | 200    | `{ status, liked, likes_count }`                      |
| Commentaire ajouté         | 201    | `{ status, message, data: comment }`                  |

### Suivi de comptes

| Cas               | Statut | Corps                                                    |
| ----------------- | ------ | -------------------------------------------------------- |
| État de suivi     | 200    | `{ following }`                                          |
| Compte suivi      | 201    | `{ status, message, following, followers_count }`        |
| Compte déjà suivi | 409    | `{ message }` (traité comme un succès par le mobile)     |
| Désabonnement     | 200    | `{ status, message, following: false, followers_count }` |
| Compteurs         | 200    | `{ followers_count, following_count }`                   |
| Suggestions       | 200    | `{ data: [{ id, name, avatar_url, rating, verified }] }` |

## 3. Statuts

| Objet       | Valeurs                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Demande     | `new`, `analyzed`, `quoted`, `assigned`, `completed`, `cancelled` (les commentaires de migration, obsolètes, citent `pending`, `matching`, `proposed`, `accepted`) |
| Proposition | `pending`, `accepted`, `refused`, `rejected` (propositions concurrentes à l'acceptation), `expired` (la migration cite `sent`, `view`)                             |
| Mission     | `pending`, `en_route`, `arrived`, `in_progress`, `completed`, `cancelled`                                                                                          |
| Devis       | `draft`, `sent`, `accepted`, `rejected`, `expired`                                                                                                                 |

## 4. Temps réel

Aucun événement ne définit `broadcastAs` : le nom diffusé est `App\Events\<Classe>`. Écoute mobile : `listen('<Classe>')`, sans point initial. Le frontend web écoute `'.<Classe>'`, forme qui désigne littéralement `<Classe>` et ne correspond pas au nom diffusé : point à vérifier côté web.

## 5. Écarts constatés dans les PDF

| Sujet                       | PDF                                                                                            | Backend                                              |
| --------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Authentification            | Jeton Bearer, `POST /auth/refresh`                                                             | Session web + CSRF ; pas de route `refresh`          |
| Canaux                      | `private-user.{id}`, `private-job.{id}`, `private-wallet.{id}`                                 | `user.{id}`, `jobs.{jobId}`, `wallet.{userId}`, etc. |
| Statuts de mission          | `created → accepted → diagnostic_done → quote_sent …`                                          | voir § 3                                             |
| Rôles                       | `technician`, `agency`                                                                         | `technicien`, `agence`                               |
| Routes (Document 5, ch. 16) | `/jobs/available`, `/chat/messages`, `/schedule`, `/agency/jobs`, `/agency/assign`, `/profile` | inexistantes                                         |
| Notifications push          | envoyées via FCM                                                                               | squelette non implémenté                             |

## 6. Observations de sécurité backend

- **Abonnements retirés** (2026-11-19) : le système n'en gère pas ; les routes `subscriptions/*` et `admin/subscriptions/*`, l'option `REQUIRE_SUBSCRIPTION` et les modèles associés ont disparu du serveur. Les tables restent en base.

- `User::$hidden` ne masque que `password` et `remember_token` : `two_factor_secret` et `two_factor_recovery_codes` sont sérialisés dans `/auth/me` et `/auth/login`. Le mobile les ignore (schéma Zod strict), mais la correction relève du backend.
- `POST /auth/forgot-password` valide `exists:users,email` : la réponse 422 permet l'énumération des comptes.
- `SANCTUM_STATEFUL_DOMAINS` doit contenir `mobile.reliance.local` (origine déclarée par le mobile).
- `avatar_url` et l'`url` des justificatifs sont construits sur `APP_URL` : sur appareil physique, `APP_URL` doit désigner une adresse joignable depuis le téléphone (par exemple `http://192.168.1.159:8010`), faute de quoi les images ne se chargent pas.
- `KycController::upload` ne relit pas le modèle : `document.status` vaut `null` dans la réponse, bien que la base enregistre `pending`.
- `GET /technicians/{id}/profile`, route publique, sérialise le courriel et le téléphone du technicien. Le mobile les écarte (schéma Zod), mais la correction relève du backend.
- `POST /requests/{id}/select-technician` et `GET /proposals/my` renvoient les modèles `User` bruts du client et du technicien (même exposition que `/auth/me`).
- `GET /technician/stats` ne respecte pas l'enveloppe `{ status, data }` des autres routes : la réponse est l'objet de statistiques lui-même.
- `POST /technician/skills` écrit `experience_years` dans le `meta` du pivot ; les compétences créées par le seeder renvoient donc `0`.
- `GET /technicians` ne filtre pas sur le KYC : un technicien listé peut avoir `kyc_approved: false`.
- ~~`POST /jobs` ne vérifie pas que la demande est attribuée au technicien appelant~~ — corrigé, voir § 7.
- `POST /position/update` ne respecte pas l'enveloppe `{ status, data }` : la réponse est `{ "status": "ok" }`.
- `GET /position/technician` renvoie la position du technicien de la dernière proposition `pending` ou `accepted` du client, sans vérifier qu'une mission est en cours.
- Le statut de la demande n'est pas repassé à `completed` lorsque la mission est achevée : seul `technician_jobs.status` l'est.
- ~~`Quote::isAcceptable()`~~ corrigé, voir § 7. Auparavant : acceptation possible d'un devis `draft` : un brouillon jamais envoyé peut être accepté par le client qui en connaît l'identifiant. Le mobile ne présente que les devis `sent`.
- ~~`GET /requests/{requestId}/quotes`~~ corrigé, voir § 7. Auparavant : la route ne vérifiait pas que l'appelant est le client ou le technicien de la demande.
- ~~`POST /invoices/{id}/pay` ne déclenche aucun mouvement financier~~ — corrigé, voir § 7.
- `GET /notifications` ne passe par aucune ressource : les colonnes de la table (dont `user_id`) sont exposées telles quelles, et la pagination n'est pas enveloppée.
- Deux défauts bloquaient la messagerie, corrigés dans `RelianceBackend` (commit `fix(social)`) : `MessageResource` sérialisait la relation `attachments` non chargée — la colonne JSON homonyme masquant de surcroît la relation — et `Conversation::lastMessage()` employait `latestOfMany()`, qui agrège `MAX(uuid)`, refusé par PostgreSQL.
- `POST /reviews` renvoie le technicien brut sous `data.target`, courriel compris ; le mobile l'écarte.
- Les routes d'avis, de badges et de réputation imbriquent la pagination sous `data`, contrairement au reste de l'API.
- `JobController::updateStatus` ne clôturait pas la demande : l'avis était alors impossible (`ReviewController` exige `completed`). Corrigé dans `RelianceBackend` (commit `fix(operations)`).
- `POST /appointments` ne vérifie ni que le technicien est celui de la demande, ni l'absence de chevauchement avec un autre rendez-vous.
- `GET /technician/calendar` renvoie `insights.total_hours` à 45 heures par défaut : la charge affichée peut dépasser 100 %.
- Les créneaux renvoient `start_time` au format `HH:MM:SS` en lecture et `HH:MM` à la création ; le mobile normalise.
- La table `agencies` n'a ni `owner_id` ni `email`/`phone` : le contrôleur écrivait des champs inexistants et comparait un propriétaire toujours nul (toute mise à jour échouait en 403). Corrigé dans `RelianceBackend` (`fix(profile)`) : la responsabilité suit l'appartenance au rôle `admin`, les coordonnées vivent dans `contact_email` et `contact_phone`, et `AgencyMembership` gagne ses relations.
- `/posts/{id}` capturait `/posts/feed` et `/posts/trending` faute de contrainte UUID. Corrigé dans `RelianceBackend` (`fix(social)`).
- `GET /my-agency` exposait les membres sous forme de comptes bruts (courriel et `meta` compris). Corrigé dans `RelianceBackend` : seuls `id`, `name`, `avatar_url`, `verified` et `pivot` sont rendus.
- `FeedService::suggestionsToFollow` sélectionnait `is_verified`, colonne inexistante (`users.verified`) : `/follows/suggestions` répondait 500. Corrigé dans `RelianceBackend` (`fix(social)`).
- `GET /follows/suggestions` ne filtre pas par rôle : des clients peuvent être suggérés.

## 7. Évolutions du contrat (correctifs serveur)

- `POST /invoices/{id}/pay` débite le portefeuille du client (hold puis capture au profit du technicien). **402** `{ message }` si le solde est insuffisant : le mobile l'affiche (`normalizeError` : `validation` + message serveur).
- `POST /quotes/{id}/accept` accepte le devis, émet la facture et bloque son montant, de façon indissociable. **402** `{ message, data: { escrow: 'insufficient_funds', available, missing } }` si le solde ne suffit pas : le devis reste acceptable et rien n'est engagé. L'annulation du job libère les fonds.
- `POST /auth/login` répond **403** `{ requires_email_verification: true, email }` tant que l'adresse n'est pas vérifiée (`emailNotVerified`) ; lien envoyé à l'inscription ; renvoi public : `POST /auth/email/resend { email }`.
- `POST /jobs` et `POST /quotes` exigent une proposition acceptée du technicien appelant (**403** sinon) ; `POST /jobs` est idempotent par demande.
- `POST /reviews` accepte `stage` (`pre` : demande `assigned`/`in_progress` ; `post` : `completed`, défaut) ; un avis par étape.
- `POST /payments/{id}/confirm` est réservé au payeur (vérification passerelle) ou à l'admin (virement).
- Refus ou expiration d'une proposition : la demande repasse à `analyzed` et le client est notifié. Les notifications push utilisent les jetons Expo enregistrés via `POST /push-tokens`.
- **Limitation de débit** (**429**, `rateLimited`) : `POST /auth/login` à 5 tentatives par minute et par couple e-mail + IP ; `POST /auth/register`, `/auth/forgot-password`, `/auth/reset-password` et `POST /contact` à 10 requêtes par minute et par IP.
- `POST /auth/forgot-password` répond **200** `{ message }` que le compte existe ou non (plus de 422 « Aucun compte trouvé » : énumération de comptes impossible). Le message est neutre (« Si un compte correspond… »).
- Le secret 2FA chiffré (`two_factor_secret`) n'est plus présent dans l'objet `user` (`/auth/me`, connexion, inscription).
- `GET /jobs/{id}/tracking` expose désormais `request_id` (ajout, compatible).
- `POST /disputes` : l'auteur et la partie adverse doivent être le client de la demande et le technicien de la proposition acceptée (**403** sinon).
- **Justificatifs KYC et pièces jointes** : l'`url` renvoyée (`auth/kyc/mine`, `auth/kyc/upload`, pièces jointes de messagerie) est désormais une URL absolue, temporaire et signée (`…/fichier?expires=…&signature=…`), valable 10 minutes pour le KYC et 1 heure pour les pièces jointes ; les fichiers ne sont plus sur le disque public. Le mobile doit l'utiliser telle quelle, sans la reconstruire depuis `file_path`, et relire la ressource plutôt que mettre l'URL en cache au-delà de sa validité (**403** une fois expirée).
- Envoi d'une pièce jointe (`POST /conversations/{id}/messages` avec `attachments[]`) et suppression d'un message qui en porte une : les deux répondaient **500** ; corrigé.
- **Flux SSE** `GET /proposals/stream` : le jeton Sanctum n'est plus accepté dans l'URL. Obtenir d'abord un jeton éphémère par `POST /proposals/stream-token` (`{ token, expires_in: 60 }`), à usage unique, puis ouvrir `…/proposals/stream?token=…` ; le serveur ferme le flux après `SSE_MAX_SECONDS` (300 s), redemander un jeton avant chaque reconnexion.
- **Temps réel** : le serveur WebSocket est désormais Laravel Reverb (protocole Pusher, mêmes clé et port 6001) : aucune modification côté mobile. En développement : `php artisan reverb:start --port=6001`.
- **Connexion et inscription par Google et Apple** (OpenID Connect médié par le serveur, sans module natif) :
  1. `GET /auth/social/providers` → `{ providers: ['google', 'apple'] }`, limité aux fournisseurs configurés ; le mobile masque les autres ;
  2. `POST /auth/social/{provider}/start { scheme }` → `{ url, secret }` : le mobile conserve le secret et ouvre l'adresse dans le navigateur ;
  3. le fournisseur rappelle le serveur, qui rouvre l'application sur `<schéma>://social?code=…` ou `?error=cancelled|failed|expired` ;
  4. `POST /auth/social/exchange { code, secret, role?, two_factor_code? }` → **200** ou **201** `{ user, created }`. **409** `role_required` : aucun compte, type à choisir ; **403** `requires_2fa`, `disabled` ou `email_unverified` ; **401** : code 2FA erroné ; **410** : tentative expirée.
- `PUT /auth/profile` accepte `agency_name` et `address` pour une agence. `user.meta.name_missing` signale un nom non transmis par le fournisseur.
- **Agences** : l'inscription crée l'agence, dont le compte est administrateur ; `PUT /auth/profile` avec `agency_name` la crée ou la met à jour.
  - `POST /agencies` : comptes agence seulement (**403**), une seule agence par compte (**422**).
  - `PUT /agencies/{id}` : un champ absent est conservé, un champ `null` est effacé (sauf `name`, **422**).
  - `GET /agencies` : administrateurs de la plateforme. `GET /agencies/{id}` et `/members` : membres de l'agence, **403** sinon.
  - `POST /agencies/{id}/members` : technicien au compte actif, **422** sinon. Le compte agence titulaire ne peut être retiré (**422**).
- **Création de compte retirée du mobile** : `POST /auth/register` n'est plus appelé ; « Créer un compte » ouvre `<site>/devenir-membre`. Les boutons Google et Apple sont gelés : `app/(auth)/login.tsx` ne transmet plus `social`.
- `GET /proposals/my` : le mobile exploite désormais `created_at`, `request.client.name` et `request.photos` (écran de détail d'une demande entrante, `/proposals/[id]`).
- `POST /auth/kyc/upload` : JPEG, PNG ou PDF, 5 Mo au plus, contrôlés avant l'envoi. Le selfie ne provient que de l'appareil photo.
- **Pause de deux heures** : exception de planning de type indisponibilité ; elle suspend les nouvelles demandes.
- **Fuseau des plannings** : défaut `Africa/Douala` au lieu de `UTC` (migration `2026_12_26_000002`), qui décalait les horaires d'une heure.
- `POST /position/update` est émis au premier plan seulement, de « En route » à « Travaux en cours » : tous les 15 m et toutes les 30 s.
- Sans autorisation de localisation, le géocodeur Android refuse aussi les adresses saisies : le client pose alors son repère sur la carte.
- `GET /jobs/{id}/route?map=google|maplibre` (client ou technicien de la mission, **403** sinon) : `{ data: { provider, polyline, distance_meters, duration_seconds, computed_at } | null }`, seulement en statut `en_route`. Le serveur ne recalcule que si le technicien s'écarte de plus de 150 m du tracé ; le mobile déduit l'arrivée estimée de la position reçue. Deux moteurs, sans trafic :
  - **OSRM** (`OSRM_URL`), prioritaire et gratuit : un calcul toutes les 15 s au plus par mission ; durée multipliée par `OSRM_DURATION_FACTOR` (2). La mention « © OpenStreetMap » est obligatoire ;
  - **Google Routes** (`GOOGLE_MAPS_SERVER_KEY`), à défaut d'OSRM et seulement avec `map=google` : une fois par minute, six fois par mission et `GOOGLE_ROUTES_DAILY_LIMIT` (300) fois par jour au plus.
- **Règlement d'une demande** (`settlement`, sur `GET /requests/{id}`, `/mission/active` et `/proposals/active-mission`) : `{ status: 'held' | 'unpaid' | 'paid', amount, invoice_id } | null`, nul sans devis accepté. `proposal_price` est le tarif transmis au technicien, `analysis.suggested_price` une estimation automatique ; seul le devis accepté est payé.
- `PATCH /jobs/{id}/status` : `in_progress` (ou un passage direct à `completed`) exige un règlement `held` ou `paid`, sinon **422** `{ code: 'payment_not_secured' }`.
- `GET /mission/active` et `GET /position/technician` acceptent `request_id`. Sans lui : mission attribuée, puis mission terminée à régler, puis proposition en attente. `job_status` est ajouté à la première.
- `GET /holds` : `request_id` désigne la demande garantie. `POST /holds/{id}/capture` paie l'émetteur de la facture, quel que soit `payee_id`, et solde la facture. `POST /holds/{id}/release` répond **422** au client pour le séquestre d'une facture.
- **Messagerie** : diffusion après validation en base, sans effet sur l'envoi en cas de panne ; une notification `{ type: 'message', conversation_id }` par série de messages non lus.
- **Canaux privés** : les identifiants étaient comparés comme des entiers, ce qui ouvrait certains canaux personnels à d'autres comptes. Corrigé.
- **Transport** : tarif du technicien (`travel_fee`, exposé au rapprochement et au profil), figé par `POST /requests/{id}/select-technician` (**402** `{ data: { travel_fee, missing } }` si le solde est insuffisant). `POST /proposals/{id}/accept` le bloque chez le client ; si le solde a baissé entre-temps, **422**, la proposition reste en attente et le client est notifié (`travel_unfunded`). Il est versé au début des travaux, ou si la mission est annulée par le client après le départ du technicien, ou par le technicien sur place après un devis refusé ou négocié ; sinon il est rendu. `travel` : `{ status: 'due' | 'held' | 'paid' | 'refunded', amount } | null` sur les mêmes réponses que `settlement`.
- **Négociation** : `POST /quotes/{id}/negotiate { amount, message? }` (client, montant inférieur au devis) → `countered` ; `POST /quotes/{id}/answer-counter { accept }` (technicien) → le devis redevient `sent`, au montant proposé ou inchangé ; le client l'accepte ensuite. Envoyer un nouveau devis remplace le précédent (`superseded`). Seul un devis `sent` s'accepte ; un seul devis accepté par demande. Devis lisibles par les seules parties (**403** sinon). `quote` résume le dernier devis sur `/mission/active` et `/proposals/active-mission`.
- `POST /requests/{id}/cancel { reason? }` (client) → `{ data: { status, travel_paid } }` ; **422** une fois les travaux commencés.
- **Appareil reconnu** : après un premier code 2FA valide, `POST /auth/login` (et `/auth/2fa/enable`) renvoie `device_token` si `wants_device_token` est vrai. Le mobile le conserve, un par compte, même après déconnexion, et le renvoie à la connexion : le code n'est plus demandé sur ce téléphone (durée glissante d'un an). Le site emploie un cookie `httpOnly`. Un changement de mot de passe ou la désactivation de la 2FA oublie tous les appareils.
- **403** `{ requires_2fa_setup: true }` sur une opération financière → `twoFactorSetupRequired`, avec accès direct aux réglages. `GET /auth/me` porte le même drapeau.
- **Frais de recharge et de retrait** : figés à la demande et retenus sur le montant saisi (`metadata.fees`, `metadata.net_amount`). `GET /wallet` expose le barème `fee_rules: { recharge, withdrawal }`, chacun `{ rate, fixed }`.
- **Supervision** (administrateur, site seulement) : `GET /admin/finance/{summary,accounts,movements,holds}` et `POST /admin/finance/accounts/{id}/credit { amount, reason, operation_id }`, idempotent par `operation_id`. Le titulaire reçoit une notification `wallet_credited` ; le mouvement porte `meta.source = 'admin_credit'`.
- **Encaissement Fapshi** (`PAIEMENT_FOURNISSEUR=fapshi`) : `POST /wallet/recharge` envoie la demande sur le téléphone du client, sans redirection. `GET /payments/{id}` relit l'état chez Fapshi (toutes les onze secondes au plus) ; `POST /payments/{id}/confirm` répond **200** si réglé, **202** s'il attend, **422** s'il a échoué. `GET /wallet` expose `payment_methods`.
- **Invitations d'agence** : `POST /agencies/{id}/invitations { user_id | contact, role? }` (trente par heure), `contact` étant un courriel ou un téléphone ; la réponse est la même que le compte existe ou non, et `technician` reste `null` pour une invitation par contact. L'adhésion n'est créée qu'à `POST /agency-invitations/{id}/accept` ; `/decline` la refuse. Une invitation expire après quatorze jours ; `GET /agencies/{id}/invitations` rend les états `pending`, `declined` et `expired`. **422** si le technicien appartient déjà à une agence (une seule à la fois) ou si l'invitation n'est plus en attente. `POST /agencies/{id}/members` crée désormais une invitation, lui aussi. `POST /my-agency/leave` : départ du technicien.
- **Mention d'agence** : `agency: { id, name } | null` au rapprochement, dans l'annuaire et sur le profil public ; `null` tant que l'administrateur n'a pas validé l'agence (`PUT /admin/agencies/{id}/validation`, site seulement). Un changement de nom retire la validation.
- Notifications `agency_invitation`, `agency_member_removed` (technicien) ; `agency_invitation_accepted`, `agency_invitation_declined`, `agency_member_left` (agence).
