# Bangla Tournament — Free Fire MAX Esports Platform

Full-stack tournament management platform built with Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Hosting, Cloud Functions, and hardened Firestore Security Rules. Zero Express or separate Node.js backend required.

## Architecture Overview
- **Frontend**: Responsive dark esports web application with English and Bengali (`বাংলা`) support (`src/`).
- **Database**: Cloud Firestore (`ai-studio-25ff28e8-fdfa-459d-9e05-d1f18af9726b` on project `rapid-kite-8jkt0`).
- **Private Room Credential Vault**: Public room metadata lives in `/rooms/{roomId}` while private `gameRoomId` and `gameRoomPassword` are isolated in `/roomCredentials/{roomId}`. Security rules strictly block reads unless the caller is an admin OR is a verified, approved, currently assigned player AND the room's `isPublished` flag is `true`.
- **RBAC**: Runtime admin access uses verified email checks plus the server-managed `/admins/{uid}` allowlist. Production Cloud Functions (`functions/index.js`) also provide `setAdminRole` to manage Firebase Auth custom claims (`admin: true`), `transferPlayerRoom` for transactional transfers, and `getAssignedRoomCredentials`.

## Firestore Collections
| Collection | Purpose | Access |
|---|---|---|
| `admins/{uid}` | Trusted administrator allowlist | Owner/Admin read, Console/Admin SDK write only |
| `users/{uid}` | Player profiles (PII isolated) | Owner or Admin only |
| `tournaments/{id}` | Free Fire MAX events | Public read, Admin write |
| `registrations/{tournamentId_uid}` | Player join requests & approval status | Owner or Admin read, Player create (`pending`), Admin approve/reject/assign |
| `rooms/{roomId}` | Room schedule metadata (no passwords) | Public read, Admin write |
| `roomCredentials/{roomId}` | Private Game Room ID & Password vault | Admin or approved + assigned player when `isPublished == true` |
| `roomPlayers/{roomId_uid}` | Room roster assignments | Owner or Admin read, Admin write |
| `results/{id}` | Match result summaries | Public read, Admin write |
| `leaderboards/{id}` | Standings table | Public read, Admin write |
| `announcements/{id}` | Bilingual updates | Public read, Admin write |

## Firebase Setup & Deployment Guide
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Install frontend deps & build: `npm install && npm run build`
4. Deploy Firestore rules & indexes:
   `firebase deploy --only firestore:rules,firestore:indexes`
5. Deploy Storage rules:
   `firebase deploy --only storage`
6. Deploy Cloud Functions (optional, requires Blaze plan):
   `cd functions && npm install && cd .. && firebase deploy --only functions`
7. Deploy Hosting:
   `firebase deploy --only hosting`

## Security Rule Verification
- Rules follow the Eight Pillars of Hardened Rules (default deny, validation blueprints with `hasAll`/`hasOnly`, path ID regex checks, PII isolation, server timestamp checks, and credential vault separation).
- Lint rules with `npx eslint firestore.rules`.
- Review and harden `firestore.rules` and `storage.rules` before launching broadly.

## Exportable Project ZIP
Signed-in users can open the **Setup & Deliverables** section in the app to inspect the schema, security rules, Cloud Functions source, and download a bundled project ZIP containing the documentation and configuration files.
