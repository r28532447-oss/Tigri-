import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { applyNodeClick } from '../engine/morris';
import { auth, db } from '../firebase';
import {
  CellOwner,
  GamePhase,
  GameState,
  MoveRecord,
  Player,
  SoundEvent,
  WinReason,
} from '../types/game';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl: string;
  playerNumber: number;
}

export interface PublicPlayer {
  uid: string;
  displayName: string;
  photoUrl: string;
  playerNumber: number | null;
  isPublic: boolean;
  online: boolean;
  updatedAtMs: number;
}

export interface BlockedUser {
  blockedUid: string;
  blockedName: string;
}

export type MatchRequestStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'CANCELLED';

export interface MatchRequest {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: MatchRequestStatus;
  matchId: string;
  updatedAtMs: number;
}

export interface OnlineMatchDoc {
  id: string;
  player1Uid: string;
  player1Name: string;
  player2Uid: string;
  player2Name: string;
  participantUids: string[];
  board: number[];
  currentTurn: Player;
  phase: GamePhase;
  p1InHand: number;
  p2InHand: number;
  selectedNode: number;
  lastActionNode: number;
  lastMovedFromNode: number;
  highlightedMillNodes: number[];
  winner: 0 | 1 | 2;
  winReason: '' | WinReason;
  moveCount: number;
  p1MillsFormed: number;
  p2MillsFormed: number;
  p1Captures: number;
  p2Captures: number;
  statusMessage: string;
  history: MoveRecord[];
  status: 'ACTIVE' | 'FINISHED' | 'ABANDONED';
  rematchMatchId: string;
  updatedAtMs: number;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidFirebaseId(value: string): boolean {
  return VALID_ID_REGEX.test(value);
}

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
  return cleaned.length > 0 ? cleaned : 'Player';
}

function sanitizePhotoUrl(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim().slice(0, 512);
  return trimmed.startsWith('https://') ? trimmed : '';
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function isPlayerLiveOnline(player: PublicPlayer): boolean {
  if (!player.online) return false;
  if (player.updatedAtMs === 0) return true;
  return Date.now() - player.updatedAtMs < 95_000;
}

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.slice(0, 64);
}

function parseValidNumber(val: unknown): number | null {
  const n = Number(val);
  return Number.isInteger(n) && n >= 1 && n <= 1_000_000 ? n : null;
}

async function assignOrGetPlayerNumber(
  uid: string,
  knownExistingNumber?: number | null
): Promise<number> {
  if (knownExistingNumber && knownExistingNumber >= 1) {
    return knownExistingNumber;
  }

  const counterRef = doc(db, 'counters', 'players');
  const legacyRanksSeed: Record<string, number> = {};
  let seedNextNumber = 1;

  try {
    const existingCounter = await getDoc(counterRef);
    if (!existingCounter.exists()) {
      const playersSnap = await getDocs(
        query(
          collection(db, 'players'),
          where('isPublic', '==', true),
          limit(500)
        )
      );
      const sortedDocs = playersSnap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const createdMs = timestampToMs(data.createdAt);
          const updatedMs = timestampToMs(data.updatedAt);
          return {
            uid: String(data.uid ?? d.id),
            playerNum: parseValidNumber(data.playerNumber),
            sortMs: createdMs > 0 ? createdMs : updatedMs,
          };
        })
        .sort((a, b) => {
          if (a.sortMs !== b.sortMs) {
            if (a.sortMs === 0) return 1;
            if (b.sortMs === 0) return -1;
            return a.sortMs - b.sortMs;
          }
          return a.uid.localeCompare(b.uid);
        });

      let maxNum = 0;
      const unnumbered: string[] = [];
      for (const item of sortedDocs) {
        if (item.playerNum !== null) {
          if (item.playerNum > maxNum) maxNum = item.playerNum;
        } else {
          unnumbered.push(item.uid);
        }
      }

      let cursor = maxNum + 1;
      for (const legacyUid of unnumbered) {
        legacyRanksSeed[legacyUid] = cursor++;
      }
      seedNextNumber = cursor;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'counters/players');
  }

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      if (!snap.exists()) {
        const hasUidInLegacy = Object.prototype.hasOwnProperty.call(
          legacyRanksSeed,
          uid
        );
        const myNum = hasUidInLegacy ? legacyRanksSeed[uid] : seedNextNumber;
        const nextNum = hasUidInLegacy ? seedNextNumber : seedNextNumber + 1;
        tx.set(counterRef, {
          nextNumber: nextNum,
          legacyRanks: legacyRanksSeed,
          updatedAt: serverTimestamp(),
        });
        return myNum;
      }

      const data = snap.data() as Record<string, unknown>;
      const legacyRanks =
        typeof data.legacyRanks === 'object' && data.legacyRanks !== null
          ? (data.legacyRanks as Record<string, unknown>)
          : {};
      const legacyVal = parseValidNumber(legacyRanks[uid]);
      if (legacyVal !== null) {
        return legacyVal;
      }

      const currentNext = parseValidNumber(data.nextNumber) ?? 1;
      tx.update(counterRef, {
        nextNumber: currentNext + 1,
        updatedAt: serverTimestamp(),
      });
      return currentNext;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'counters/players');
  }
}

export async function ensureUserAndPlayerProfile(
  user: User,
  preferredName?: string
): Promise<UserProfile> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const playerPath = `players/${uid}`;

  let existingDisplayName = '';
  let existingUserNum: number | null = null;
  let userExists = false;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      userExists = true;
      const data = userSnap.data() as {
        displayName?: string;
        playerNumber?: unknown;
      };
      existingDisplayName = data.displayName ?? '';
      existingUserNum = parseValidNumber(data.playerNumber);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let playerExists = false;
  let existingPlayerNum: number | null = null;
  let playerHasCreatedAt = false;
  try {
    const playerSnap = await getDoc(doc(db, 'players', uid));
    if (playerSnap.exists()) {
      playerExists = true;
      const pData = playerSnap.data() as Record<string, unknown>;
      existingPlayerNum = parseValidNumber(pData.playerNumber);
      playerHasCreatedAt = Boolean(pData.createdAt);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, playerPath);
  }

  const playerNumber = await assignOrGetPlayerNumber(
    uid,
    existingPlayerNum ?? existingUserNum
  );

  const displayName = sanitizeDisplayName(
    preferredName || existingDisplayName || user.displayName || 'Player'
  );
  const photoUrl = sanitizePhotoUrl(user.photoURL);

  try {
    if (!userExists) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName,
        photoUrl,
        playerNumber,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (
      existingUserNum === null ||
      (preferredName && preferredName.trim() !== existingDisplayName)
    ) {
      const updatePayload: Record<string, unknown> = {
        displayName,
        photoUrl,
        updatedAt: serverTimestamp(),
      };
      if (existingUserNum === null) {
        updatePayload.playerNumber = playerNumber;
      }
      await updateDoc(doc(db, 'users', uid), updatePayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  try {
    if (!playerExists) {
      await setDoc(doc(db, 'players', uid), {
        uid,
        displayName,
        photoUrl,
        playerNumber,
        isPublic: true,
        online: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const playerUpdatePayload: Record<string, unknown> = {
        displayName,
        photoUrl,
        online: true,
        updatedAt: serverTimestamp(),
      };
      if (existingPlayerNum === null) {
        playerUpdatePayload.playerNumber = playerNumber;
      }
      if (!playerHasCreatedAt) {
        playerUpdatePayload.createdAt = serverTimestamp();
      }
      await updateDoc(doc(db, 'players', uid), playerUpdatePayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, playerPath);
  }

  return { uid, displayName, photoUrl, playerNumber };
}

export async function updateMyDisplayName(
  uid: string,
  rawName: string,
  photoUrlRaw = ''
): Promise<UserProfile> {
  const displayName = sanitizeDisplayName(rawName);
  const photoUrl = sanitizePhotoUrl(photoUrlRaw);
  const userPath = `users/${uid}`;
  const playerPath = `players/${uid}`;

  let existingNumber: number | null = null;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      existingNumber = parseValidNumber(
        (userSnap.data() as Record<string, unknown>).playerNumber
      );
    }
  } catch {
    // Ignore read error, resolved below
  }
  const playerNumber = await assignOrGetPlayerNumber(uid, existingNumber);

  try {
    const payload: Record<string, unknown> = {
      displayName,
      photoUrl,
      updatedAt: serverTimestamp(),
    };
    if (existingNumber === null) {
      payload.playerNumber = playerNumber;
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }

  try {
    const playerSnap = await getDoc(doc(db, 'players', uid));
    const pData = playerSnap.exists()
      ? (playerSnap.data() as Record<string, unknown>)
      : {};
    const payload: Record<string, unknown> = {
      displayName,
      photoUrl,
      online: true,
      updatedAt: serverTimestamp(),
    };
    if (parseValidNumber(pData.playerNumber) === null) {
      payload.playerNumber = playerNumber;
    }
    if (!pData.createdAt) {
      payload.createdAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'players', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, playerPath);
  }

  return { uid, displayName, photoUrl, playerNumber };
}

export async function setPlayerOnlineStatus(
  uid: string,
  online: boolean
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  try {
    await updateDoc(doc(db, 'players', uid), {
      online,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore transient offline/unmount presence updates
  }
}

export async function fetchPublicPlayer(
  uid: string
): Promise<PublicPlayer | null> {
  if (!isValidFirebaseId(uid)) return null;
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    return {
      uid: String(d.uid ?? uid),
      displayName: sanitizeDisplayName(d.displayName as string),
      photoUrl: sanitizePhotoUrl(d.photoUrl as string),
      playerNumber: parseValidNumber(d.playerNumber),
      isPublic: Boolean(d.isPublic),
      online: Boolean(d.online),
      updatedAtMs: timestampToMs(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export function subscribePublicPlayers(
  currentUid: string,
  onPlayers: (players: PublicPlayer[]) => void
): () => void {
  const path = 'players';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(500)
  );

  interface RawPlayerRow {
    uid: string;
    displayName: string;
    photoUrl: string;
    playerNumber: number | null;
    isPublic: boolean;
    online: boolean;
    createdAtMs: number;
    updatedAtMs: number;
  }

  let rawRows: RawPlayerRow[] = [];
  let legacyRanks: Record<string, number> = {};
  let counterHasDoc = false;

  const emitMerged = () => {
    const sortedAll = [...rawRows].sort((a, b) => {
      const aTime = a.createdAtMs > 0 ? a.createdAtMs : a.updatedAtMs;
      const bTime = b.createdAtMs > 0 ? b.createdAtMs : b.updatedAtMs;
      if (aTime !== bTime) {
        if (aTime === 0) return 1;
        if (bTime === 0) return -1;
        return aTime - bTime;
      }
      return a.uid.localeCompare(b.uid);
    });

    let maxKnown = 0;
    for (const r of sortedAll) {
      const n = r.playerNumber ?? parseValidNumber(legacyRanks[r.uid]);
      if (n !== null && n > maxKnown) maxKnown = n;
    }
    for (const val of Object.values(legacyRanks)) {
      if (val > maxKnown) maxKnown = val;
    }

    const fallbackNumbers = new Map<string, number>();
    let cursor = maxKnown + 1;
    for (const r of sortedAll) {
      const known = r.playerNumber ?? parseValidNumber(legacyRanks[r.uid]);
      if (known !== null) {
        fallbackNumbers.set(r.uid, known);
      } else if (!counterHasDoc || rawRows.length > 0) {
        fallbackNumbers.set(r.uid, cursor++);
      }
    }

    const list: PublicPlayer[] = [];
    for (const row of rawRows) {
      // Never include own user in Other Players list
      if (row.uid === currentUid) continue;
      const resolvedNum =
        row.playerNumber ??
        parseValidNumber(legacyRanks[row.uid]) ??
        fallbackNumbers.get(row.uid) ??
        null;
      list.push({
        uid: row.uid,
        displayName: row.displayName,
        photoUrl: row.photoUrl,
        playerNumber: resolvedNum,
        isPublic: row.isPublic,
        online: row.online,
        updatedAtMs: row.updatedAtMs,
      });
    }

    list.sort((a, b) => {
      const aLive = isPlayerLiveOnline(a) ? 1 : 0;
      const bLive = isPlayerLiveOnline(b) ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;
      const aNum = a.playerNumber ?? Number.MAX_SAFE_INTEGER;
      const bNum = b.playerNumber ?? Number.MAX_SAFE_INTEGER;
      if (aNum !== bNum) return aNum - bNum;
      return a.displayName.localeCompare(b.displayName);
    });

    onPlayers(list);
  };

  const unsubPlayers = onSnapshot(
    q,
    (snapshot) => {
      rawRows = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          uid: String(data.uid ?? d.id),
          displayName: sanitizeDisplayName(data.displayName as string),
          photoUrl: sanitizePhotoUrl(data.photoUrl as string),
          playerNumber: parseValidNumber(data.playerNumber),
          isPublic: Boolean(data.isPublic),
          online: Boolean(data.online),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );

  const unsubCounter = onSnapshot(
    doc(db, 'counters', 'players'),
    (snap) => {
      if (snap.exists()) {
        counterHasDoc = true;
        const data = snap.data() as Record<string, unknown>;
        const rawMap =
          typeof data.legacyRanks === 'object' && data.legacyRanks !== null
            ? (data.legacyRanks as Record<string, unknown>)
            : {};
        const cleaned: Record<string, number> = {};
        for (const [k, v] of Object.entries(rawMap)) {
          const parsed = parseValidNumber(v);
          if (parsed !== null) cleaned[k] = parsed;
        }
        legacyRanks = cleaned;
      } else {
        counterHasDoc = false;
        legacyRanks = {};
      }
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.GET, 'counters/players')
  );

  return () => {
    unsubPlayers();
    unsubCounter();
  };
}

export function subscribeIncomingRequests(
  uid: string,
  onRequests: (requests: MatchRequest[]) => void
): () => void {
  const path = 'matchRequests';
  const q = query(
    collection(db, path),
    where('toUid', '==', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: MatchRequest[] = snapshot.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.id ?? d.id),
            fromUid: String(data.fromUid ?? ''),
            fromName: sanitizeDisplayName(data.fromName as string),
            toUid: String(data.toUid ?? ''),
            toName: sanitizeDisplayName(data.toName as string),
            status: (data.status as MatchRequestStatus) ?? 'PENDING',
            matchId: String(data.matchId ?? ''),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        })
        .filter((req) => req.status === 'PENDING');
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onRequests(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeOutgoingRequests(
  uid: string,
  onRequests: (requests: MatchRequest[]) => void
): () => void {
  const path = 'matchRequests';
  const q = query(
    collection(db, path),
    where('fromUid', '==', uid),
    limit(20)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: MatchRequest[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? d.id),
          fromUid: String(data.fromUid ?? ''),
          fromName: sanitizeDisplayName(data.fromName as string),
          toUid: String(data.toUid ?? ''),
          toName: sanitizeDisplayName(data.toName as string),
          status: (data.status as MatchRequestStatus) ?? 'PENDING',
          matchId: String(data.matchId ?? ''),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onRequests(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeBlockedPlayers(
  uid: string,
  onBlocked: (list: BlockedUser[]) => void
): () => void {
  const path = `users/${uid}/blocked`;
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: BlockedUser[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          blockedUid: String(data.blockedUid ?? d.id),
          blockedName: sanitizeDisplayName(data.blockedName as string),
        };
      });
      onBlocked(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeActiveMatches(
  uid: string,
  onMatches: (matches: OnlineMatchDoc[]) => void
): () => void {
  const path = 'matches';
  const q = query(
    collection(db, path),
    where('participantUids', 'array-contains', uid),
    limit(20)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => parseMatchDoc(d.id, d.data() as Record<string, unknown>))
        .filter((m) => m.status === 'ACTIVE');
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onMatches(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeOnlineMatch(
  matchId: string,
  onMatch: (match: OnlineMatchDoc | null) => void
): () => void {
  const path = `matches/${matchId}`;
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => {
      if (!snap.exists()) {
        onMatch(null);
        return;
      }
      onMatch(parseMatchDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => handleFirestoreError(err, OperationType.GET, path)
  );
}

export async function sendFriendInvite(
  sender: UserProfile,
  target: PublicPlayer
): Promise<MatchRequest> {
  const id = generateId('req');
  const path = `matchRequests/${id}`;
  const fromName = sanitizeDisplayName(sender.displayName);
  const toName = sanitizeDisplayName(target.displayName);

  try {
    await setDoc(doc(db, 'matchRequests', id), {
      id,
      fromUid: sender.uid,
      fromName,
      toUid: target.uid,
      toName,
      status: 'PENDING',
      matchId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id,
    fromUid: sender.uid,
    fromName,
    toUid: target.uid,
    toName,
    status: 'PENDING',
    matchId: '',
    updatedAtMs: Date.now(),
  };
}

export async function acceptFriendInvite(req: MatchRequest): Promise<string> {
  const matchId = generateId('match');
  const batch = writeBatch(db);
  const matchRef = doc(db, 'matches', matchId);
  const reqRef = doc(db, 'matchRequests', req.id);

  batch.set(matchRef, {
    id: matchId,
    player1Uid: req.fromUid,
    player1Name: sanitizeDisplayName(req.fromName),
    player2Uid: req.toUid,
    player2Name: sanitizeDisplayName(req.toName),
    participantUids: [req.fromUid, req.toUid],
    board: Array<number>(24).fill(0),
    currentTurn: 1,
    phase: 'PLACING',
    p1InHand: 9,
    p2InHand: 9,
    selectedNode: -1,
    lastActionNode: -1,
    lastMovedFromNode: -1,
    highlightedMillNodes: [],
    winner: 0,
    winReason: '',
    moveCount: 0,
    p1MillsFormed: 0,
    p2MillsFormed: 0,
    p1Captures: 0,
    p2Captures: 0,
    statusMessage: '',
    history: [],
    status: 'ACTIVE',
    rematchMatchId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(reqRef, {
    status: 'ACCEPTED',
    matchId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `matches/${matchId}`);
  }

  return matchId;
}

export async function declineFriendInvite(requestId: string): Promise<void> {
  const path = `matchRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'matchRequests', requestId), {
      status: 'DECLINED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelFriendInvite(requestId: string): Promise<void> {
  const path = `matchRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'matchRequests', requestId), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function dismissFriendRequest(requestId: string): Promise<void> {
  const path = `matchRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'matchRequests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function blockPlayer(
  myUid: string,
  targetUid: string,
  targetName: string,
  pendingRequestIds: string[]
): Promise<void> {
  const blockPath = `users/${myUid}/blocked/${targetUid}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', myUid, 'blocked', targetUid), {
    blockedUid: targetUid,
    blockedName: sanitizeDisplayName(targetName),
    createdAt: serverTimestamp(),
  });
  for (const reqId of pendingRequestIds) {
    batch.update(doc(db, 'matchRequests', reqId), {
      status: 'DECLINED',
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, blockPath);
  }
}

export async function unblockPlayer(
  myUid: string,
  targetUid: string
): Promise<void> {
  const blockPath = `users/${myUid}/blocked/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'users', myUid, 'blocked', targetUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, blockPath);
  }
}

function parseMatchDoc(id: string, d: Record<string, unknown>): OnlineMatchDoc {
  const boardRaw = Array.isArray(d.board) ? d.board : Array<number>(24).fill(0);
  const board = Array.from({ length: 24 }, (_, i) => {
    const v = Number(boardRaw[i] ?? 0);
    return v === 1 || v === 2 ? v : 0;
  });

  const historyRaw = Array.isArray(d.history) ? d.history : [];
  const history: MoveRecord[] = historyRaw.slice(0, 30).map((item, idx) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    const actionVal = rec.action;
    const action: MoveRecord['action'] =
      actionVal === 'MOVE' || actionVal === 'REMOVE' ? actionVal : 'PLACE';
    const parsed: MoveRecord = {
      id: Number(rec.id ?? idx + 1),
      player: Number(rec.player) === 2 ? 2 : 1,
      action,
      to: String(rec.to ?? ''),
    };
    if (typeof rec.from === 'string' && rec.from.length > 0) {
      parsed.from = rec.from;
    }
    if (typeof rec.formedMill === 'boolean') {
      parsed.formedMill = rec.formedMill;
    }
    return parsed;
  });

  return {
    id: String(d.id ?? id),
    player1Uid: String(d.player1Uid ?? ''),
    player1Name: sanitizeDisplayName(d.player1Name as string),
    player2Uid: String(d.player2Uid ?? ''),
    player2Name: sanitizeDisplayName(d.player2Name as string),
    participantUids: Array.isArray(d.participantUids)
      ? d.participantUids.map(String)
      : [],
    board,
    currentTurn: Number(d.currentTurn) === 2 ? 2 : 1,
    phase: (d.phase as GamePhase) ?? 'PLACING',
    p1InHand: Number(d.p1InHand ?? 9),
    p2InHand: Number(d.p2InHand ?? 9),
    selectedNode: Number(d.selectedNode ?? -1),
    lastActionNode: Number(d.lastActionNode ?? -1),
    lastMovedFromNode: Number(d.lastMovedFromNode ?? -1),
    highlightedMillNodes: Array.isArray(d.highlightedMillNodes)
      ? d.highlightedMillNodes.map(Number)
      : [],
    winner: Number(d.winner) === 1 ? 1 : Number(d.winner) === 2 ? 2 : 0,
    winReason: (d.winReason as '' | WinReason) ?? '',
    moveCount: Number(d.moveCount ?? 0),
    p1MillsFormed: Number(d.p1MillsFormed ?? 0),
    p2MillsFormed: Number(d.p2MillsFormed ?? 0),
    p1Captures: Number(d.p1Captures ?? 0),
    p2Captures: Number(d.p2Captures ?? 0),
    statusMessage: String(d.statusMessage ?? ''),
    history,
    status: (d.status as OnlineMatchDoc['status']) ?? 'ACTIVE',
    rematchMatchId: String(d.rematchMatchId ?? ''),
    updatedAtMs: timestampToMs(d.updatedAt),
  };
}

export function onlineMatchToGameState(
  match: OnlineMatchDoc,
  localSelectedNode: number | null
): GameState {
  const board: CellOwner[] = match.board.map((v) =>
    v === 1 ? 1 : v === 2 ? 2 : null
  );

  const highlightedMills: number[][] = [];
  for (let i = 0; i + 2 < match.highlightedMillNodes.length; i += 3) {
    highlightedMills.push([
      match.highlightedMillNodes[i],
      match.highlightedMillNodes[i + 1],
      match.highlightedMillNodes[i + 2],
    ]);
  }

  return {
    board,
    currentTurn: match.currentTurn,
    phase: match.phase,
    piecesInHand: { 1: match.p1InHand, 2: match.p2InHand },
    selectedNode:
      localSelectedNode !== null
        ? localSelectedNode
        : match.selectedNode >= 0
          ? match.selectedNode
          : null,
    lastActionNode: match.lastActionNode >= 0 ? match.lastActionNode : null,
    lastMovedFromNode:
      match.lastMovedFromNode >= 0 ? match.lastMovedFromNode : null,
    highlightedMills,
    winner: match.winner === 1 || match.winner === 2 ? match.winner : null,
    winReason: match.winReason ? match.winReason : null,
    moveCount: match.moveCount,
    millsFormed: { 1: match.p1MillsFormed, 2: match.p2MillsFormed },
    captures: { 1: match.p1Captures, 2: match.p2Captures },
    statusMessage: match.statusMessage ? match.statusMessage : null,
    history: match.history,
  };
}

export interface OnlineMoveResult {
  committedToServer: boolean;
  localSelectedNode: number | null;
  localStatusMessage: string | null;
  sound: SoundEvent | null;
}

export async function applyOnlineMove(
  match: OnlineMatchDoc,
  myUid: string,
  localSelectedNode: number | null,
  nodeId: number
): Promise<OnlineMoveResult> {
  if (match.status !== 'ACTIVE' || match.phase === 'GAME_OVER') {
    return {
      committedToServer: false,
      localSelectedNode: null,
      localStatusMessage: null,
      sound: null,
    };
  }

  const expectedUid =
    match.currentTurn === 1 ? match.player1Uid : match.player2Uid;
  if (myUid !== expectedUid) {
    const oppName =
      match.currentTurn === 1 ? match.player1Name : match.player2Name;
    return {
      committedToServer: false,
      localSelectedNode: null,
      localStatusMessage: `Waiting for ${oppName}'s move...`,
      sound: 'invalid',
    };
  }

  const currentState = onlineMatchToGameState(match, localSelectedNode);
  const { state: nextState, sound } = applyNodeClick(currentState, nodeId);

  const selectionChanged =
    nextState.phase === 'MOVING' &&
    currentState.phase === 'MOVING' &&
    nextState.selectedNode !== currentState.selectedNode &&
    nextState.moveCount === currentState.moveCount;

  const actionCommitted =
    nextState.moveCount !== currentState.moveCount ||
    nextState.phase !== currentState.phase ||
    nextState.currentTurn !== currentState.currentTurn;

  if (selectionChanged && !actionCommitted) {
    const path = `matches/${match.id}`;
    try {
      await updateDoc(doc(db, 'matches', match.id), {
        selectedNode: nextState.selectedNode ?? -1,
        statusMessage: (nextState.statusMessage ?? '').slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    return {
      committedToServer: true,
      localSelectedNode: nextState.selectedNode,
      localStatusMessage: nextState.statusMessage,
      sound,
    };
  }

  if (!actionCommitted) {
    return {
      committedToServer: false,
      localSelectedNode: nextState.selectedNode,
      localStatusMessage: nextState.statusMessage,
      sound,
    };
  }

  const cleanHistory = nextState.history.slice(0, 30).map((rec) => {
    const obj: Record<string, unknown> = {
      id: rec.id,
      player: rec.player,
      action: rec.action,
      to: rec.to,
    };
    if (rec.from) obj.from = rec.from;
    if (typeof rec.formedMill === 'boolean') obj.formedMill = rec.formedMill;
    return obj;
  });

  const isGameOver =
    nextState.phase === 'GAME_OVER' &&
    (nextState.winner === 1 || nextState.winner === 2);

  const path = `matches/${match.id}`;
  try {
    await updateDoc(doc(db, 'matches', match.id), {
      board: nextState.board.map((c) => (c === 1 ? 1 : c === 2 ? 2 : 0)),
      currentTurn: nextState.currentTurn,
      phase: nextState.phase,
      p1InHand: nextState.piecesInHand[1],
      p2InHand: nextState.piecesInHand[2],
      selectedNode: -1,
      lastActionNode: nextState.lastActionNode ?? -1,
      lastMovedFromNode: nextState.lastMovedFromNode ?? -1,
      highlightedMillNodes: nextState.highlightedMills.flat().slice(0, 12),
      winner: isGameOver ? nextState.winner : 0,
      winReason: isGameOver && nextState.winReason ? nextState.winReason : '',
      moveCount: nextState.moveCount,
      p1MillsFormed: nextState.millsFormed[1],
      p2MillsFormed: nextState.millsFormed[2],
      p1Captures: nextState.captures[1],
      p2Captures: nextState.captures[2],
      statusMessage: (nextState.statusMessage ?? '').slice(0, 200),
      history: cleanHistory,
      status: isGameOver ? 'FINISHED' : 'ACTIVE',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    committedToServer: true,
    localSelectedNode: null,
    localStatusMessage: null,
    sound,
  };
}

export async function deleteOnlineMatch(matchId: string): Promise<void> {
  if (!isValidFirebaseId(matchId)) return;
  try {
    await deleteDoc(doc(db, 'matches', matchId));
  } catch {
    // Ignore if opponent already deleted the finished match
  }
}

export async function leaveOnlineMatch(
  match: OnlineMatchDoc,
  myUid: string
): Promise<void> {
  if (match.status !== 'ACTIVE') {
    await deleteOnlineMatch(match.id);
    return;
  }

  // If no moves were played yet, delete immediately instead of leaving a dead Move 0 match
  if (match.moveCount === 0) {
    await deleteOnlineMatch(match.id);
    return;
  }

  const winner: 1 | 2 = myUid === match.player1Uid ? 2 : 1;
  const leaverName =
    myUid === match.player1Uid ? match.player1Name : match.player2Name;
  const path = `matches/${match.id}`;

  try {
    await updateDoc(doc(db, 'matches', match.id), {
      status: 'ABANDONED',
      phase: 'GAME_OVER',
      winner,
      winReason: 'OPPONENT_LEFT',
      statusMessage: `${leaverName} left the match.`.slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createOnlineRematch(
  prevMatch: OnlineMatchDoc
): Promise<string> {
  if (prevMatch.rematchMatchId) return prevMatch.rematchMatchId;

  const newMatchId = generateId('match');
  const newMatchPayload = {
    id: newMatchId,
    player1Uid: prevMatch.player2Uid,
    player1Name: sanitizeDisplayName(prevMatch.player2Name),
    player2Uid: prevMatch.player1Uid,
    player2Name: sanitizeDisplayName(prevMatch.player1Name),
    participantUids: [prevMatch.player2Uid, prevMatch.player1Uid],
    board: Array<number>(24).fill(0),
    currentTurn: 1,
    phase: 'PLACING',
    p1InHand: 9,
    p2InHand: 9,
    selectedNode: -1,
    lastActionNode: -1,
    lastMovedFromNode: -1,
    highlightedMillNodes: [],
    winner: 0,
    winReason: '',
    moveCount: 0,
    p1MillsFormed: 0,
    p2MillsFormed: 0,
    p1Captures: 0,
    p2Captures: 0,
    statusMessage: '',
    history: [],
    status: 'ACTIVE',
    rematchMatchId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const prevSnap = await getDoc(doc(db, 'matches', prevMatch.id));
    if (prevSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'matches', newMatchId), newMatchPayload);
      batch.update(doc(db, 'matches', prevMatch.id), {
        rematchMatchId: newMatchId,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return newMatchId;
    }
  } catch {
    // Fall back to standalone creation if previous match was already deleted
  }

  try {
    await setDoc(doc(db, 'matches', newMatchId), newMatchPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `matches/${newMatchId}`);
  }

  return newMatchId;
}
