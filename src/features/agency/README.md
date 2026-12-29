# Feature `agency`

Espace agence : fiche et équipe.

## Périmètre

| Écran        | Composant          | Route                                               |
| ------------ | ------------------ | --------------------------------------------------- |
| E07 — Agence | `AgencyScreen`     | `app/agence/index.tsx` (accueil de l'espace agence) |
| Équipe       | `AgencyTeamScreen` | `app/(agence)/agency/team/[id].tsx`                 |

Tant que `GET /my-agency` ne renvoie rien, l'écran propose la création : le créateur devient membre `admin`. La fiche (nom, présentation, adresse, téléphone, courriel) est modifiable par un administrateur. L'équipe liste les adhésions avec leur rôle ; un technicien est invité depuis l'annuaire (`@/features/directory`), par courriel ou par téléphone, et retiré après confirmation. L'adhésion n'existe qu'après l'accord du technicien, donné dans `TechnicianAgencyScreen` (`app/(profil)/my-agency.tsx`), d'où il peut aussi quitter l'agence.

## Endpoints

| Fonction                   | Méthode et route                                     | Hook                     |
| -------------------------- | ---------------------------------------------------- | ------------------------ |
| `fetchMyAgency`            | `GET /my-agency`                                     | `useMyAgency`            |
| `fetchAgency`              | `GET /agencies/{id}`                                 | `useAgency`              |
| `createAgency`             | `POST /agencies`                                     | `useCreateAgency`        |
| `updateAgency`             | `PUT /agencies/{id}`                                 | `useUpdateAgency`        |
| `fetchAgencyMembers`       | `GET /agencies/{id}/members`                         | `useAgencyMembers`       |
| `inviteTechnician`         | `POST /agencies/{id}/invitations`                    | `useInviteTechnician`    |
| `fetchSentInvitations`     | `GET /agencies/{id}/invitations`                     | `useSentInvitations`     |
| `cancelInvitation`         | `DELETE /agencies/{id}/invitations/{invitationId}`   | `useCancelInvitation`    |
| `fetchReceivedInvitations` | `GET /agency-invitations`                            | `useReceivedInvitations` |
| `answerInvitation`         | `POST /agency-invitations/{id}/accept` ou `/decline` | `useAnswerInvitation`    |
| `leaveAgency`              | `POST /my-agency/leave`                              | `useLeaveAgency`         |
| `removeAgencyMember`       | `DELETE /agencies/{id}/members/{userId}`             | `useRemoveAgencyMember`  |

## Fixtures

`src/test/fixtures/agency/` — capturées par `./scripts/capture-agency-social-fixtures.sh`, puis anonymisées.

## Limites connues

- La table `agencies` n'a pas de propriétaire : la responsabilité repose sur l'appartenance au rôle `admin` (correctif serveur `fix(profile)`).
- Les coordonnées sont lues sous `contact_email` et `contact_phone`, mais écrites sous `email` et `phone`.
- `GET /my-agency` renvoie les membres sous forme de comptes bruts ; le schéma mobile ne retient que l'identité.
- Aucun tableau de bord d'activité d'agence : le serveur n'expose pas d'indicateurs agrégés.
