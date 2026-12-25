import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { calculateNetWorth, getJobById } from './data';
import { LeaderboardEntry, PlayerSaveData, PresencePlayer } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function loginWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function logoutGoogle(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

function sanitizeSavePayload(save: PlayerSaveData, isCreate: boolean) {
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)));
  const safeName = (save.playerName || 'Pemain').trim().slice(0, 24) || 'Pemain';
  const payload: Record<string, unknown> = {
    uid: save.uid,
    playerName: safeName,
    appearance: {
      gender: save.appearance.gender,
      skinColor: save.appearance.skinColor.slice(0, 12),
      hairStyle: save.appearance.hairStyle,
      hairColor: save.appearance.hairColor.slice(0, 12),
      outfitStyle: save.appearance.outfitStyle,
      shirtColor: save.appearance.shirtColor.slice(0, 12),
      pantsStyle: save.appearance.pantsStyle || 'slim',
      pantsColor: save.appearance.pantsColor.slice(0, 12),
      shoeStyle: save.appearance.shoeStyle || 'sneakers',
      shoeColor: save.appearance.shoeColor.slice(0, 12),
      accessory: save.appearance.accessory || 'none',
    },
    cash: clamp(save.cash, 0, 100_000_000_000),
    day: clamp(save.day, 1, 100_000),
    timeOfDay: Number(Math.max(0, Math.min(0.9999, save.timeOfDay)).toFixed(4)),
    weather: save.weather === 'rain' ? 'rain' : 'sunny',
    lifePath: save.lifePath,
    education: save.education,
    studyProgress: clamp(save.studyProgress, 0, 100),
    currentJobId: save.currentJobId.slice(0, 32),
    shiftPreset: save.shiftPreset === 'siang' || save.shiftPreset === 'weekend' ? save.shiftPreset : 'pagi',
    attendanceStatus:
      save.attendanceStatus === 'present' ||
      save.attendanceStatus === 'absent' ||
      save.attendanceStatus === 'holiday'
        ? save.attendanceStatus
        : 'pending',
    remindedDay: clamp(save.remindedDay || 0, 0, 100_000),
    shiftsCompleted: clamp(save.shiftsCompleted, 0, 100_000),
    houseLevel: clamp(save.houseLevel, 1, 5),
    needs: {
      energy: clamp(save.needs.energy, 0, 100),
      hunger: clamp(save.needs.hunger, 0, 100),
      thirst: clamp(save.needs.thirst, 0, 100),
      hygiene: clamp(save.needs.hygiene, 0, 100),
      mood: clamp(save.needs.mood, 0, 100),
    },
    ownedAssets: save.ownedAssets.slice(0, 32),
    equippedVehicleId: save.equippedVehicleId ? save.equippedVehicleId.slice(0, 32) : '',
    ownedBusinesses: save.ownedBusinesses.slice(0, 16),
    family: {
      partnerId: save.family.partnerId ? save.family.partnerId.slice(0, 32) : '',
      partnerName: save.family.partnerName ? save.family.partnerName.slice(0, 32) : '',
      affection: clamp(save.family.affection, 0, 100),
      isMarried: Boolean(save.family.isMarried),
      childrenCount: clamp(save.family.childrenCount, 0, 6),
      familyMood: clamp(save.family.familyMood, 0, 100),
    },
    claimedMissions: save.claimedMissions.slice(0, 20),
    totalEarned: clamp(save.totalEarned, 0, 100_000_000_000),
    posX: Number(Math.max(-80, Math.min(80, save.posX)).toFixed(2)),
    posZ: Number(Math.max(-80, Math.min(80, save.posZ)).toFixed(2)),
    inHouse: Boolean(save.inHouse),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function loadPlayerSave(uid: string): Promise<PlayerSaveData | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as PlayerSaveData;
    return {
      ...data,
      appearance: {
        ...data.appearance,
        pantsStyle: data.appearance?.pantsStyle || 'slim',
        shoeStyle: data.appearance?.shoeStyle || 'sneakers',
        accessory: data.appearance?.accessory || 'none',
      },
      shiftPreset: data.shiftPreset || 'pagi',
      attendanceStatus: data.attendanceStatus || 'pending',
      remindedDay: typeof data.remindedDay === 'number' ? data.remindedDay : 0,
      equippedVehicleId: data.equippedVehicleId || null,
      family: {
        ...data.family,
        partnerId: data.family?.partnerId || null,
        partnerName: data.family?.partnerName || null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePlayerData(save: PlayerSaveData, isCreate = false): Promise<void> {
  const path = `players/${save.uid}`;
  try {
    const payload = sanitizeSavePayload(save, isCreate);
    await setDoc(doc(db, 'players', save.uid), payload, { merge: !isCreate });

    // Sync public wealth leaderboard entry (no PII!)
    const netWorth = calculateNetWorth(save);
    const job = getJobById(save.currentJobId);
    const lbEntry = {
      uid: save.uid,
      playerName: (save.playerName || 'Pemain').trim().slice(0, 24) || 'Pemain',
      jobTitle: job.title.slice(0, 40),
      houseLevel: Math.max(1, Math.min(5, Math.round(save.houseLevel))),
      businessCount: Math.max(0, Math.min(16, save.ownedBusinesses.length)),
      netWorth: Math.max(0, Math.round(netWorth)),
      cash: Math.max(0, Math.round(save.cash)),
      hasSpouse: Boolean(save.family.isMarried),
      gender: save.appearance.gender,
      skinColor: save.appearance.skinColor.slice(0, 12),
      shirtColor: save.appearance.shirtColor.slice(0, 12),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'leaderboard', save.uid), lbEntry);
  } catch (error) {
    // Non-blocking warning if quota or permission issue
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      console.warn('Cloud save skipped due to error:', error);
    }
  }
}

export async function fetchLeaderboard(maxItems = 25): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('netWorth', '>=', 0),
      orderBy('netWorth', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LeaderboardEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function pushPresence(
  save: PlayerSaveData,
  x: number,
  y: number,
  z: number,
  rotY: number,
  greeting = '',
  greetingAt = 0
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== save.uid) return;
  const path = `presence/${uid}`;
  const job = getJobById(save.currentJobId);
  try {
    await setDoc(doc(db, 'presence', uid), {
      uid,
      playerName: (save.playerName || 'Pemain').trim().slice(0, 24) || 'Pemain',
      jobTitle: job.title.slice(0, 40),
      x: Number(Math.max(-80, Math.min(80, x)).toFixed(2)),
      y: Number(Math.max(-5, Math.min(10, y)).toFixed(2)),
      z: Number(Math.max(-80, Math.min(80, z)).toFixed(2)),
      rotY: Number(rotY.toFixed(2)),
      inHouse: Boolean(save.inHouse),
      houseLevel: Math.max(1, Math.min(5, Math.round(save.houseLevel))),
      vehicleId: (save.equippedVehicleId || '').slice(0, 32),
      gender: save.appearance.gender,
      skinColor: save.appearance.skinColor.slice(0, 12),
      hairColor: save.appearance.hairColor.slice(0, 12),
      hairStyle: save.appearance.hairStyle,
      outfitStyle: save.appearance.outfitStyle,
      shirtColor: save.appearance.shirtColor.slice(0, 12),
      pantsColor: save.appearance.pantsColor.slice(0, 12),
      greeting: greeting.slice(0, 60),
      greetingAt: Math.round(greetingAt),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Presence update failed:', error);
    void path;
  }
}

export function subscribePresence(
  myUid: string,
  onPlayers: (players: PresencePlayer[]) => void
): Unsubscribe {
  const path = 'presence';
  const q = query(collection(db, path), where('greetingAt', '>=', 0), limit(20));
  return onSnapshot(
    q,
    (snapshot) => {
      const others: PresencePlayer[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as PresencePlayer;
        if (data.uid && data.uid !== myUid) {
          others.push(data);
        }
      });
      onPlayers(others);
    },
    (error) => {
      console.warn('Presence listener error:', error);
    }
  );
}
