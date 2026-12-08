# Security Specification: RajanTigri Online Friends & Voice Chat

## 1. Data Invariants
- `users/{userId}` holds private account info and is strictly owner-only (`request.auth.uid == userId`, `allow list: if false`).
- `players/{userId}` holds ONLY non-PII display info (`uid`, `displayName`, `photoUrl`, `isPublic`, `online`, `updatedAt`) with `allow list: if isSignedIn() && resource.data.isPublic == true`.
- `matchRequests/{requestId}` can only be read by `fromUid` or `toUid`, created only by verified `fromUid` (`toUid != fromUid`, target `players/{toUid}` exists), and accepted atomically with `existsAfter` on `matches/{matchId}`.
- `matches/{matchId}` enforces turn authority (`(currentTurn == 1 ? player1Uid : player2Uid) == request.auth.uid`), strict `affectedKeys().hasOnly(...)`, and terminal state locking.
- `/matches/{matchId}/voice/{docId}` and `/matches/{matchId}/ice/{candidateId}` enforce the Master Gate (`get(/databases/$(database)/documents/matches/$(matchId)).data.participantUids`) so ONLY the two players inside that active match can exchange WebRTC audio signaling.

## 2. Adversarial Test Cases (Dirty Dozen)
1. Unauthenticated read/write on any collection -> `PERMISSION_DENIED`.
2. Cross-user `get` or `list` on `users` -> `PERMISSION_DENIED`.
3. Spoofed `players/{userId}` write for another `uid` -> `PERMISSION_DENIED`.
4. `matchRequests` creation with spoofed `fromUid` or `toUid == fromUid` -> `PERMISSION_DENIED`.
5. Accepting `matchRequests` without atomic `matches/{matchId}` creation -> `PERMISSION_DENIED`.
6. Non-participant reading or writing `matches/{matchId}` -> `PERMISSION_DENIED`.
7. Out-of-turn move on `matches/{matchId}` -> `PERMISSION_DENIED`.
8. Shadow field injection on `matches/{matchId}` -> `PERMISSION_DENIED`.
9. Modifying `winner`/`board` after `status == 'FINISHED'` -> `PERMISSION_DENIED`.
10. Third-party eavesdropping/reading `/matches/{matchId}/voice/state` -> `PERMISSION_DENIED`.
11. Spoofing `fromUid` in `/matches/{matchId}/ice/{candidateId}` -> `PERMISSION_DENIED`.
12. Exceeding 16KB SDP or 2KB ICE candidate string limits -> `PERMISSION_DENIED`.
