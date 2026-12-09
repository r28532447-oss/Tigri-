# Security Specification: RajanTigri Online Friends

## 1. Data Invariants
- `users/{userId}` holds private account info and is strictly owner-only (`request.auth.uid == userId`, `allow list: if false`).
- `users/{userId}/blocked/{blockedUid}` stores players blocked by `userId` (`owner-only read/write/delete`); `matchRequests` creation checks `!exists(/databases/$(database)/documents/users/$(incoming().toUid)/blocked/$(request.auth.uid))` so blocked senders cannot harass the recipient.
- `players/{userId}` holds ONLY non-PII display info (`uid`, `displayName`, `photoUrl`, `playerNumber`, `isPublic`, `online`, `createdAt`, `updatedAt`) with `allow list: if isSignedIn() && resource.data.isPublic == true`. `playerNumber` is immutable once assigned.
- `counters/players` stores `{ nextNumber, legacyRanks, updatedAt }` (`allow list: if false`); `legacyRanks` is immutable after creation and `nextNumber` can only increase by +0/+1 per transaction.
- `matchRequests/{requestId}` can only be read by `fromUid` or `toUid`, created only by verified `fromUid` (`toUid != fromUid`, target `players/{toUid}` exists, sender not blocked by `toUid`), and accepted atomically with `existsAfter` on `matches/{matchId}`.
- `matches/{matchId}` enforces turn authority (`(currentTurn == 1 ? player1Uid : player2Uid) == request.auth.uid`), strict `affectedKeys().hasOnly(...)`, and terminal state locking.

## 2. Adversarial Test Cases (Dirty Dozen)
1. Unauthenticated read/write on any collection -> `PERMISSION_DENIED`.
2. Cross-user `get` or `list` on `users` or `users/{uid}/blocked` -> `PERMISSION_DENIED`.
3. Spoofed `players/{userId}` write for another `uid` -> `PERMISSION_DENIED`.
4. `matchRequests` creation with spoofed `fromUid`, `toUid == fromUid`, or by a blocked sender -> `PERMISSION_DENIED`.
5. Accepting `matchRequests` without atomic `matches/{matchId}` creation -> `PERMISSION_DENIED`.
6. Non-participant reading or writing `matches/{matchId}` -> `PERMISSION_DENIED`.
7. Out-of-turn move on `matches/{matchId}` -> `PERMISSION_DENIED`.
8. Shadow field injection on `matches/{matchId}` or `users/{uid}/blocked/{blockedUid}` -> `PERMISSION_DENIED`.
9. Modifying `winner`/`board` after `status == 'FINISHED'` -> `PERMISSION_DENIED`.
10. Over-length strings (`displayName > 40`, `statusMessage > 200`) -> `PERMISSION_DENIED`.
11. Invalid ID characters or path traversal on document IDs -> `PERMISSION_DENIED`.
12. Client-supplied fake timestamps (`createdAt != request.time` / `updatedAt != request.time`) -> `PERMISSION_DENIED`.
