import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { applyNodeClick, createInitialState } from '../engine/morris';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CellOwner,
  GamePhase,
  GameState,
  MoveRecord,
  Player,
  SoundEvent,
  WinReason,
} from '../types/game';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicPlayer {
  uid: string;
  displayName: string;
  photoUrl: string;
  isPublic: boolean;
  online: boolean;
  updatedAt?: Timestamp;
}

export interface BlockedUser {
  blockedUid: string;
  blockedName: string;
  createdAt?: Timestamp;
}

export const ONLINE_HEARTBEAT_TTL_MS = 60_000;

export function isPlayerCurrentlyOnline(
  player: Pick<PublicPlayer, 'online' | 'updatedAt'>,
  nowMs = Date.now()
): boolean {
  if (!player.online) return false;
  const updatedMs = player.updatedAt?.toMillis?.();
  if (!updatedMs) return false;
  return nowMs - updatedMs <= ONLINE_HEARTBEAT_TTL_MS;
}

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';

export interface MatchRequest {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: RequestStatus;
  matchId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type OnlineMatchStatus = 'ACTIVE' | 'FINISHED' | 'ABANDONED';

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
  status: OnlineMatchStatus;
  rematchMatchId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VoiceSessionState {
  offerBy: string;
  offerSdp: string;
  answerBy: string;
  answerSdp: string;
  p1MicOn: boolean;
  p2MicOn: boolean;
  updatedAt?: Timestamp;
}

export interface VoiceIceCandidateDoc {
  id: string;
  fromUid: string;
  candidate: string;
  sdpMid: string;
  sdpMLineIndex: number;
  createdAt?: Timestamp;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidFirebaseId(id: string): boolean {
  return VALID_ID_REGEX.test(id);
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function sanitizeName(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  return trimmed.slice(0, 40);
}

export function sanitizePhotoUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().slice(0, 512);
}

function sanitizeHistoryForFirestore(history: MoveRecord[]): MoveRecord[] {
  return history.slice(0, 30).map((item) => {
    const clean: MoveRecord = {
      id: item.id,
      player: item.player,
      action: item.action,
      to: item.to,
    };
    if (item.from) {
      clean.from = item.from;
    }
    if (item.formedMill !== undefined) {
      clean.formedMill = item.formedMill;
    }
    return clean;
  });
}

export function onlineMatchToGameState(
  match: OnlineMatchDoc,
  localSelectedNode: number | null
): GameState {
  const board: CellOwner[] = match.board.map((v) =>
    v === 1 || v === 2 ? v : null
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
    piecesInHand: {
      1: match.p1InHand,
      2: match.p2InHand,
    },
    selectedNode: localSelectedNode,
    lastActionNode: match.lastActionNode >= 0 ? match.lastActionNode : null,
    lastMovedFromNode:
      match.lastMovedFromNode >= 0 ? match.lastMovedFromNode : null,
    highlightedMills,
    winner: match.winner === 1 || match.winner === 2 ? match.winner : null,
    winReason: match.winReason ? match.winReason : null,
    moveCount: match.moveCount,
    millsFormed: {
      1: match.p1MillsFormed,
      2: match.p2MillsFormed,
    },
    captures: {
      1: match.p1Captures,
      2: match.p2Captures,
    },
    statusMessage: match.statusMessage || null,
    history: match.history || [],
  };
}

function createInitialOnlineMatchFields(
  matchId: string,
  player1Uid: string,
  player1Name: string,
  player2Uid: string,
  player2Name: string
) {
  const initial = createInitialState();
  return {
    id: matchId,
    player1Uid,
    player1Name: sanitizeName(player1Name) || 'Player 1',
    player2Uid,
    player2Name: sanitizeName(player2Name) || 'Player 2',
    participantUids: [player1Uid, player2Uid],
    board: initial.board.map((c) => (c === 1 || c === 2 ? c : 0)),
    currentTurn: 1 as Player,
    phase: initial.phase,
    p1InHand: initial.piecesInHand[1],
    p2InHand: initial.piecesInHand[2],
    selectedNode: -1,
    lastActionNode: -1,
    lastMovedFromNode: -1,
    highlightedMillNodes: [] as number[],
    winner: 0 as 0 | 1 | 2,
    winReason: '' as const,
    moveCount: 0,
    p1MillsFormed: 0,
    p2MillsFormed: 0,
    p1Captures: 0,
    p2Captures: 0,
    statusMessage: '',
    history: [] as MoveRecord[],
    status: 'ACTIVE' as OnlineMatchStatus,
    rematchMatchId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

/**
 * Automatically ensures the signed-in user (Anonymous Name login or Google)
 * has both their `users/{uid}` profile and non-PII `players/{uid}` card.
 * Safely migrates any legacy profile documents that had old phone fields.
 */
export async function ensureUserAndPlayerProfile(
  user: User,
  preferredName?: string
): Promise<UserProfile> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const playerRef = doc(db, 'players', uid);

  let userSnap;
  let playerSnap;
  try {
    [userSnap, playerSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(playerRef),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const existingData = userSnap.exists()
    ? (userSnap.data() as Record<string, unknown>)
    : null;

  const hasLegacyFields = Boolean(
    existingData &&
      ('phoneNumber' in existingData || 'phoneHash' in existingData)
  );

  // Cleanly remove legacy phone-era user doc before recreating with the simplified schema
  if (hasLegacyFields) {
    try {
      await deleteDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    }
  }

  const existingDisplayName =
    typeof existingData?.displayName === 'string'
      ? sanitizeName(existingData.displayName)
      : '';
  const cleanPreferred = sanitizeName(preferredName || '');
  const fallbackName =
    sanitizeName(user.displayName || user.email?.split('@')[0] || '') || '';

  const displayName =
    cleanPreferred || existingDisplayName || fallbackName || 'Player';

  const existingPhoto =
    typeof existingData?.photoUrl === 'string'
      ? sanitizePhotoUrl(existingData.photoUrl)
      : '';
  const photoUrl = sanitizePhotoUrl(user.photoURL) || existingPhoto;

  const batch = writeBatch(db);

  if (!userSnap.exists() || hasLegacyFields) {
    batch.set(userRef, {
      uid,
      displayName,
      photoUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (
    existingData?.displayName !== displayName ||
    existingData?.photoUrl !== photoUrl ||
    !('photoUrl' in existingData)
  ) {
    batch.update(userRef, {
      displayName,
      photoUrl,
      updatedAt: serverTimestamp(),
    });
  }

  if (!playerSnap.exists()) {
    batch.set(playerRef, {
      uid,
      displayName,
      photoUrl,
      isPublic: true,
      online: true,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(playerRef, {
      displayName,
      photoUrl,
      online: true,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `players/${uid}`);
  }

  return {
    uid,
    displayName,
    photoUrl,
  };
}

export async function updateMyDisplayName(
  uid: string,
  rawName: string,
  photoUrl: string
): Promise<UserProfile> {
  const displayName = sanitizeName(rawName);
  if (!displayName) {
    throw new Error('Please enter a valid name.');
  }

  const cleanPhoto = sanitizePhotoUrl(photoUrl);
  const batch = writeBatch(db);

  batch.update(doc(db, 'users', uid), {
    displayName,
    photoUrl: cleanPhoto,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'players', uid), {
    displayName,
    photoUrl: cleanPhoto,
    online: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  return {
    uid,
    displayName,
    photoUrl: cleanPhoto,
  };
}

export async function setPlayerOnlineStatus(
  uid: string,
  online: boolean
): Promise<void> {
  if (!isValidFirebaseId(uid)) return;
  const path = `players/${uid}`;
  try {
    await updateDoc(doc(db, 'players', uid), {
      online,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-fatal if player doc doesn't exist yet or user just signed out
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes('not-found')
    ) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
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
    return snap.data() as PublicPlayer;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribePublicPlayers(
  myUid: string,
  onChange: (players: PublicPlayer[]) => void
): () => void {
  const path = 'players';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(250)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as PublicPlayer)
        .filter((p) => p.uid !== myUid);

      const nowMs = Date.now();
      items.sort((a, b) => {
        const aOnline = isPlayerCurrentlyOnline(a, nowMs);
        const bOnline = isPlayerCurrentlyOnline(b, nowMs);
        if (aOnline !== bOnline) return aOnline ? -1 : 1;
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });

      onChange(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function blockPlayer(
  myUid: string,
  targetUid: string,
  targetName: string,
  pendingRequestIds: string[] = []
): Promise<void> {
  if (!isValidFirebaseId(myUid) || !isValidFirebaseId(targetUid)) return;
  if (myUid === targetUid) return;

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', myUid, 'blocked', targetUid), {
    blockedUid: targetUid,
    blockedName: sanitizeName(targetName) || 'Player',
    createdAt: serverTimestamp(),
  });

  for (const reqId of pendingRequestIds) {
    if (isValidFirebaseId(reqId)) {
      batch.update(doc(db, 'matchRequests', reqId), {
        status: 'DECLINED',
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `users/${myUid}/blocked/${targetUid}`
    );
  }
}

export async function unblockPlayer(
  myUid: string,
  targetUid: string
): Promise<void> {
  if (!isValidFirebaseId(myUid) || !isValidFirebaseId(targetUid)) return;
  const path = `users/${myUid}/blocked/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'users', myUid, 'blocked', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeBlockedPlayers(
  uid: string,
  onChange: (blocked: BlockedUser[]) => void
): () => void {
  const path = `users/${uid}/blocked`;
  const q = query(collection(db, 'users', uid, 'blocked'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as BlockedUser);
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onChange(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendFriendInvite(
  myProfile: UserProfile,
  targetPlayer: PublicPlayer
): Promise<MatchRequest> {
  if (targetPlayer.uid === myProfile.uid) {
    throw new Error('Aap apne aap ko request nahi bhej sakte.');
  }

  const requestId = generateId('req');
  const toName = sanitizeName(targetPlayer.displayName) || 'Friend';
  const reqPayload = {
    id: requestId,
    fromUid: myProfile.uid,
    fromName: sanitizeName(myProfile.displayName) || 'Friend',
    toUid: targetPlayer.uid,
    toName,
    status: 'PENDING' as RequestStatus,
    matchId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'matchRequests', requestId), reqPayload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `matchRequests/${requestId}`
    );
  }

  return {
    id: requestId,
    fromUid: reqPayload.fromUid,
    fromName: reqPayload.fromName,
    toUid: reqPayload.toUid,
    toName: reqPayload.toName,
    status: 'PENDING',
    matchId: '',
  };
}

export async function acceptFriendInvite(
  request: MatchRequest
): Promise<string> {
  const matchId = generateId('match');
  const batch = writeBatch(db);

  batch.set(
    doc(db, 'matches', matchId),
    createInitialOnlineMatchFields(
      matchId,
      request.fromUid,
      request.fromName,
      request.toUid,
      request.toName
    )
  );

  batch.update(doc(db, 'matchRequests', request.id), {
    status: 'ACCEPTED',
    matchId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `matchRequests/${request.id}`
    );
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
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelFriendInvite(requestId: string): Promise<void> {
  const path = `matchRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'matchRequests', requestId), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function dismissFriendRequest(requestId: string): Promise<void> {
  const path = `matchRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'matchRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeIncomingRequests(
  uid: string,
  onChange: (requests: MatchRequest[]) => void
): () => void {
  const path = 'matchRequests';
  const q = query(
    collection(db, path),
    where('toUid', '==', uid),
    where('status', '==', 'PENDING'),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as MatchRequest);
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onChange(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOutgoingRequests(
  uid: string,
  onChange: (requests: MatchRequest[]) => void
): () => void {
  const path = 'matchRequests';
  const q = query(
    collection(db, path),
    where('fromUid', '==', uid),
    where('status', 'in', ['PENDING', 'ACCEPTED', 'DECLINED']),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as MatchRequest);
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onChange(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeActiveMatches(
  uid: string,
  onChange: (matches: OnlineMatchDoc[]) => void
): () => void {
  const path = 'matches';
  const q = query(
    collection(db, path),
    where('participantUids', 'array-contains', uid),
    where('status', '==', 'ACTIVE'),
    limit(5)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as OnlineMatchDoc);
      items.sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onChange(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOnlineMatch(
  matchId: string,
  onChange: (match: OnlineMatchDoc | null) => void
): () => void {
  const path = `matches/${matchId}`;
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(snap.data() as OnlineMatchDoc);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export interface OnlineClickResult {
  localSelectedNode: number | null;
  localStatusMessage: string | null;
  sound: SoundEvent | null;
  committedToServer: boolean;
}

export async function applyOnlineMove(
  match: OnlineMatchDoc,
  myUid: string,
  localSelectedNode: number | null,
  nodeId: number
): Promise<OnlineClickResult> {
  if (match.status !== 'ACTIVE' || match.phase === 'GAME_OVER') {
    return {
      localSelectedNode: null,
      localStatusMessage: null,
      sound: null,
      committedToServer: false,
    };
  }

  const myPlayer: Player | null =
    match.player1Uid === myUid ? 1 : match.player2Uid === myUid ? 2 : null;
  if (!myPlayer || match.currentTurn !== myPlayer) {
    return {
      localSelectedNode,
      localStatusMessage: `Waiting for ${match.currentTurn === 1 ? match.player1Name : match.player2Name}'s move.`,
      sound: 'invalid',
      committedToServer: false,
    };
  }

  const currentState = onlineMatchToGameState(match, localSelectedNode);
  const { state: nextState, sound } = applyNodeClick(currentState, nodeId);

  if (sound === 'invalid' || sound === null) {
    return {
      localSelectedNode: nextState.selectedNode,
      localStatusMessage: nextState.statusMessage,
      sound,
      committedToServer: false,
    };
  }

  // Pure piece selection / deselection during MOVING phase stays instant & local
  if (sound === 'select') {
    return {
      localSelectedNode: nextState.selectedNode,
      localStatusMessage: nextState.statusMessage,
      sound: 'select',
      committedToServer: false,
    };
  }

  const nextStatus: OnlineMatchStatus =
    nextState.phase === 'GAME_OVER' ? 'FINISHED' : 'ACTIVE';

  const highlightedMillNodes: number[] = [];
  for (const mill of nextState.highlightedMills) {
    for (const n of mill) {
      highlightedMillNodes.push(n);
    }
  }

  const path = `matches/${match.id}`;
  try {
    await updateDoc(doc(db, 'matches', match.id), {
      board: nextState.board.map((c) => (c === 1 || c === 2 ? c : 0)),
      currentTurn: nextState.currentTurn,
      phase: nextState.phase,
      p1InHand: nextState.piecesInHand[1],
      p2InHand: nextState.piecesInHand[2],
      selectedNode: -1,
      lastActionNode:
        nextState.lastActionNode !== null ? nextState.lastActionNode : -1,
      lastMovedFromNode:
        nextState.lastMovedFromNode !== null ? nextState.lastMovedFromNode : -1,
      highlightedMillNodes: highlightedMillNodes.slice(0, 12),
      winner: nextState.winner ?? 0,
      winReason: nextState.winReason ?? '',
      moveCount: nextState.moveCount,
      p1MillsFormed: nextState.millsFormed[1],
      p2MillsFormed: nextState.millsFormed[2],
      p1Captures: nextState.captures[1],
      p2Captures: nextState.captures[2],
      statusMessage: (nextState.statusMessage ?? '').slice(0, 200),
      history: sanitizeHistoryForFirestore(nextState.history),
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    localSelectedNode: null,
    localStatusMessage: null,
    sound,
    committedToServer: true,
  };
}

export async function leaveOnlineMatch(
  match: OnlineMatchDoc,
  myUid: string
): Promise<void> {
  if (match.status !== 'ACTIVE') return;
  const winner: 1 | 2 = match.player1Uid === myUid ? 2 : 1;
  const leaverName =
    match.player1Uid === myUid ? match.player1Name : match.player2Name;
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
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createOnlineRematch(
  finishedMatch: OnlineMatchDoc
): Promise<string> {
  if (finishedMatch.rematchMatchId) {
    return finishedMatch.rematchMatchId;
  }

  const newMatchId = generateId('match');
  const batch = writeBatch(db);

  // Swap starting colors on rematch so both players get fair turns
  batch.set(
    doc(db, 'matches', newMatchId),
    createInitialOnlineMatchFields(
      newMatchId,
      finishedMatch.player2Uid,
      finishedMatch.player2Name,
      finishedMatch.player1Uid,
      finishedMatch.player1Name
    )
  );

  batch.update(doc(db, 'matches', finishedMatch.id), {
    rematchMatchId: newMatchId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `matches/${finishedMatch.id}`
    );
  }

  return newMatchId;
}

// ---------- Live In-Game WebRTC Voice Chat Signaling ----------

export function subscribeVoiceState(
  matchId: string,
  onChange: (state: VoiceSessionState | null) => void
): () => void {
  const path = `matches/${matchId}/voice/state`;
  return onSnapshot(
    doc(db, 'matches', matchId, 'voice', 'state'),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(snap.data() as VoiceSessionState);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function upsertVoiceState(
  matchId: string,
  patch: Partial<Omit<VoiceSessionState, 'updatedAt'>>
): Promise<void> {
  const path = `matches/${matchId}/voice/state`;
  const stateRef = doc(db, 'matches', matchId, 'voice', 'state');

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(stateRef);
      const current: VoiceSessionState = snap.exists()
        ? (snap.data() as VoiceSessionState)
        : {
            offerBy: '',
            offerSdp: '',
            answerBy: '',
            answerSdp: '',
            p1MicOn: false,
            p2MicOn: false,
          };

      const next = {
        offerBy: (patch.offerBy ?? current.offerBy ?? '').slice(0, 128),
        offerSdp: (patch.offerSdp ?? current.offerSdp ?? '').slice(0, 16000),
        answerBy: (patch.answerBy ?? current.answerBy ?? '').slice(0, 128),
        answerSdp: (patch.answerSdp ?? current.answerSdp ?? '').slice(0, 16000),
        p1MicOn: Boolean(patch.p1MicOn ?? current.p1MicOn),
        p2MicOn: Boolean(patch.p2MicOn ?? current.p2MicOn),
        updatedAt: serverTimestamp(),
      };

      tx.set(stateRef, next);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendIceCandidate(
  matchId: string,
  fromUid: string,
  candidateInit: RTCIceCandidateInit
): Promise<void> {
  if (!candidateInit.candidate) return;
  const candidateId = generateId('ice');
  const path = `matches/${matchId}/ice/${candidateId}`;
  const sdpMLineIndex =
    typeof candidateInit.sdpMLineIndex === 'number' &&
    candidateInit.sdpMLineIndex >= 0 &&
    candidateInit.sdpMLineIndex <= 20
      ? Math.trunc(candidateInit.sdpMLineIndex)
      : 0;

  try {
    await setDoc(doc(db, 'matches', matchId, 'ice', candidateId), {
      id: candidateId,
      fromUid,
      candidate: candidateInit.candidate.slice(0, 2000),
      sdpMid: (candidateInit.sdpMid ?? '').slice(0, 64),
      sdpMLineIndex,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeIceCandidates(
  matchId: string,
  myUid: string,
  onCandidate: (docData: VoiceIceCandidateDoc) => void
): () => void {
  const path = `matches/${matchId}/ice`;
  const q = query(collection(db, 'matches', matchId, 'ice'), limit(60));
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snapshot) => {
      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added') continue;
        const data = change.doc.data() as VoiceIceCandidateDoc;
        if (data.fromUid === myUid) continue;
        if (seenIds.has(data.id)) continue;
        seenIds.add(data.id);
        onCandidate(data);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
