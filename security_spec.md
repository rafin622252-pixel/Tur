# Security Specification — Bangla Tournament

## 1. Data Invariants
1. A `roomCredentials/{roomId}` document MUST NEVER be listable by non-admins, and `get` MUST fail unless the caller is an admin OR is signed in with a verified email, has a `roomPlayers/{roomId}_{uid}` record with `status == 'assigned'`, has a `registrations/{tournamentId}_{uid}` record with `status == 'approved'` and `assignedRoomId == roomId`, AND the parent `rooms/{roomId}` has `isPublished == true`.
2. Private room credentials (`gameRoomId`, `gameRoomPassword`) MUST live strictly inside `roomCredentials/{roomId}`, never inside the public `rooms/{roomId}` metadata document.
3. Users (`users/{userId}`) may ONLY read and update their own profile document. No user may read another user's email or phone number.
4. Players creating a `registrations/{registrationId}` document MUST use their own `request.auth.uid`, MUST set `status: 'pending'`, MUST leave `assignedRoomId: ''`, `assignedRoomName: ''`, and `adminNote: ''`, and MUST reference an existing `tournaments/{tournamentId}`.
5. Admin writes to `tournaments`, `rooms`, `roomCredentials`, `roomPlayers`, `results`, `leaderboards`, and `announcements` MUST verify admin status via `email_verified == true` for the bootstrapped admin email OR existence in `/admins/{uid}`.
6. All IDs are validated with `isValidId()`, all strings enforce explicit `.size()` bounds, all timestamps validate `== request.time` on write, and all documents reject shadow/unknown keys via `keys().hasAll(...) && keys().hasOnly(...)`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Room Password Theft**: `GET /roomCredentials/room_1` with `auth: null`.
2. **Unassigned Player Credential Probe**: `GET /roomCredentials/room_1` as signed-in user with no `roomPlayers/room_1_{uid}` doc.
3. **Unpublished Room Peek**: `GET /roomCredentials/room_1` as approved, assigned player while `rooms/room_1.isPublished == false`.
4. **Credential Collection Scraping**: `LIST /roomCredentials` as non-admin player.
5. **Self-Approval Escalation**: `CREATE /registrations/t1_{uid}` with `status: 'approved'`.
6. **Shadow Field Injection on User**: `UPDATE /users/{uid}` adding `{ isAdmin: true }`.
7. **Other Player PII Read**: `GET /users/victim_uid` as non-admin attacker.
8. **Spoofed Registration Owner**: `CREATE /registrations/t1_victim` with `userId: 'victim'` as attacker.
9. **Spoofed Admin Email**: `CREATE /tournaments/t99` with `token.email: 'rafin.622252@gmail.com'` and `email_verified: false`.
10. **Orphaned Registration**: `CREATE /registrations/ghost_{uid}` referencing nonexistent `tournamentId: 'ghost'`.
11. **Value Poisoning on Player Profile**: `UPDATE /users/{uid}` with `freeFireUid: 'not-numbers'` or 50KB `displayName`.
12. **Client Timestamp Forgery**: `CREATE /registrations/t1_{uid}` with `createdAt: '2020-01-01T00:00:00Z'`.
