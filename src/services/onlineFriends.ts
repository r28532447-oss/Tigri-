import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  limit,
  Timestamp,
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
  phoneNumber: string;
  phoneHash: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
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

export function normalizePhoneNumber(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits;
}

export function isValidNormalizedPhone(phone: string): boolean {
  return /^[0-9]{7,15}$/.test(phone);
}

export async function hashPhoneNumber(normalizedPhone: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizedPhone);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function sanitizeName(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  return trimmed.slice(0, 40);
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

export async function fetchMyProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMyProfile(
  uid: string,
  rawName: string,
  rawPhone: string,
  existingProfile: UserProfile | null
): Promise<UserProfile> {
  const displayName = sanitizeName(rawName);
  const phoneNumber = normalizePhoneNumber(rawPhone);

  if (!displayName) {
    throw new Error('Please enter your name.');
  }
  if (!isValidNormalizedPhone(phoneNumber)) {
    throw new Error('Please enter a valid 7 to 15 digit contact number.');
  }

  const phoneHash = await hashPhoneNumber(phoneNumber);
  const dirPath = `phoneDirectory/${phoneHash}`;

  let dirSnap;
  try {
    dirSnap = await getDoc(doc(db, 'phoneDirectory', phoneHash));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, dirPath);
  }

  if (dirSnap.exists() && dirSnap.data().uid !== uid) {
    throw new Error(
      'Yeh contact number kisi aur account se pehle se juda hua hai.'
    );
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', uid);
  const dirRef = doc(db, 'phoneDirectory', phoneHash);

  if (existingProfile) {
    batch.update(userRef, {
      displayName,
      phoneNumber,
      phoneHash,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(userRef, {
      uid,
      displayName,
      phoneNumber,
      phoneHash,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (
    existingProfile &&
    existingProfile.phoneHash &&
    existingProfile.phoneHash !== phoneHash
  ) {
    batch.delete(doc(db, 'phoneDirectory', existingProfile.phoneHash));
  }

  if (dirSnap.exists()) {
    batch.update(dirRef, {
      displayName,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(dirRef, {
      uid,
      displayName,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  return {
    uid,
    displayName,
    phoneNumber,
    phoneHash,
  };
}

export type SendInviteResult =
  | { status: 'SENT'; request: MatchRequest }
  | { status: 'NOT_REGISTERED'; normalizedPhone: string };

export async function sendFriendInviteByPhone(
  myProfile: UserProfile,
  friendRawPhone: string
): Promise<SendInviteResult> {
  const normalizedPhone = normalizePhoneNumber(friendRawPhone);
  if (!isValidNormalizedPhone(normalizedPhone)) {
    throw new Error('Please enter a valid 7 to 15 digit contact number.');
  }
  if (normalizedPhone === myProfile.phoneNumber) {
    throw new Error('Aap apna khud ka number nahi daal sakte — dost ka number dalein.');
  }

  const hash = await hashPhoneNumber(normalizedPhone);
  const dirPath = `phoneDirectory/${hash}`;

  let dirSnap;
  try {
    dirSnap = await getDoc(doc(db, 'phoneDirectory', hash));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, dirPath);
  }

  if (!dirSnap.exists()) {
    return { status: 'NOT_REGISTERED', normalizedPhone };
  }

  const target = dirSnap.data() as { uid: string; displayName: string };
  if (target.uid === myProfile.uid) {
    throw new Error('Aap apna khud ka number nahi daal sakte — dost ka number dalein.');
  }

  const requestId = generateId('req');
  const reqPayload = {
    id: requestId,
    fromUid: myProfile.uid,
    fromName: myProfile.displayName,
    toUid: target.uid,
    toName: sanitizeName(target.displayName) || 'Friend',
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
    status: 'SENT',
    request: {
      id: requestId,
      fromUid: myProfile.uid,
      fromName: myProfile.displayName,
      toUid: target.uid,
      toName: reqPayload.toName,
      status: 'PENDING',
      matchId: '',
    },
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

export async function dismissFriendRequest(requestId: string): Promise<void> {
  const path = `matchRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'matchRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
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

