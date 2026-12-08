# Security Specification: RajanTigri Online Multiplayer

## 1. Data Invariants
- `users/{userId}` holds PII (`phoneNumber`) and is strictly restricted to `request.auth.uid == userId` (`allow list: if false`).
- `phoneDirectory/{phoneHash}` uses a 64-char SHA-256 hex digest ID and stores only `{ uid, displayName, updatedAt }` with `allow list: if false` so users can look up a known contact number via `get` without scraping or leaking raw phone numbers.
- `matchRequests/{requestId}` can only be read (`get`/`list`) by `fromUid` or `toUid`, created only by verified `fromUid` (`toUid != fromUid`, target `users/{toUid}` exists), and transitioned from `PENDING` to `ACCEPTED` (only atomically with `existsAfter` on `matches/{matchId}`), `DECLINED` (by `toUid`), or `CANCELLED` (by `fromUid`).
- `matches/{matchId}` is restricted strictly to `player1Uid` and `player2Uid`. Moves are only permitted while `status == 'ACTIVE'` and only by the UID whose turn it currently is (`currentTurn == 1 ? player1Uid : player2Uid`). Outcome fields lock once `status != 'ACTIVE'`, except linking a one-time `rematchMatchId` with `existsAfter`.

## 2. Adversarial Test Cases (Dirty Dozen)
1. **Unauthenticated read/write**: Any read or write to `users`, `phoneDirectory`, `matchRequests`, or `matches` without `request.auth != null` -> `PERMISSION_DENIED`.
2. **PII Cross-User Read**: User B calling `get` on `users/userA` or `list` on `users` -> `PERMISSION_DENIED`.
3. **Directory Scraping**: Any user calling `list` on `phoneDirectory` -> `PERMISSION_DENIED`.
4. **Directory Hijacking**: User A creating `phoneDirectory/{hash}` with `uid: "userB"` -> `PERMISSION_DENIED`.
5. **Sender Identity Spoofing**: User A creating `matchRequests/{id}` with `fromUid: "userB"` -> `PERMISSION_DENIED`.
6. **Self-Invite Abuse**: User A creating `matchRequests/{id}` with `toUid == fromUid` -> `PERMISSION_DENIED`.
7. **Orphan Request**: Creating `matchRequests/{id}` for a nonexistent `toUid` -> `PERMISSION_DENIED`.
8. **Unauthorized Request Acceptance**: Sender (`fromUid`) trying to change `PENDING` request status to `ACCEPTED` -> `PERMISSION_DENIED`.
9. **Phantom Match Acceptance**: Recipient updating request to `ACCEPTED` without atomically creating `matches/{matchId}` -> `PERMISSION_DENIED`.
10. **Out-of-Turn Board Tampering**: Player 2 updating `board` while `currentTurn == 1` -> `PERMISSION_DENIED`.
11. **Shadow Field Injection**: Updating `matches/{id}` with an undocumented field `isAdmin: true` -> `PERMISSION_DENIED`.
12. **Terminal State Mutation**: Modifying `winner` or `board` after `status == 'FINISHED'` -> `PERMISSION_DENIED`.
