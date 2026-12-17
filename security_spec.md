# Security Specification — DARKNESS LIVE

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId` (`request.auth.uid == userId`).
2. Every document ID path variable must pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
3. All `ownerId` / `uid` fields must equal `request.auth.uid` on create and remain immutable on update.
4. All `createdAt` timestamps must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
5. No private API secrets (LivePix client secret, Spotify client secret) may ever be stored in Firestore documents; only non-secret status metadata is permitted.
6. Every string field enforces strict `.size()` upper bounds, and array fields (`ignoredWords`) enforce `.size() <= 50`.
7. Verified identity (`request.auth.token.email_verified == true`) is required for all reads and writes.

## 2. Dirty Dozen Payloads (Must All Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Authenticated `userB` attempting `get` on `/users/userA` (PII leak test).
3. Authenticated `userA` attempting `list` on `/users` (blanket user enumeration).
4. `userA` creating `/users/userA` with `uid: "userB"` (identity spoofing).
5. `userA` creating `/users/userA` with an injected shadow field `isAdmin: true` (shadow field injection).
6. `userA` creating `/users/userA` with `displayName` exceeding 80 chars (resource poisoning).
7. `userA` updating `/users/userA` attempting to mutate `createdAt` or `uid` (immortal field mutation).
8. `userA` writing to `/users/userA/donations/d1` with negative `amount: -50` or invalid `source: "hacked"`.
9. `userA` writing to `/users/userA/ttsSettings/default` with `ignoredWords` array of > 50 items or non-string first element.
10. `userA` creating document with spoofed `createdAt` timestamp in the past (`createdAt != request.time`).
11. Unverified email user (`email_verified: false`) attempting write to `/users/userA/alerts/a1`.
12. `userA` attempting to write to `/users/userA/overlayConfigs/invalid_id!@#` (path variable poisoning).
