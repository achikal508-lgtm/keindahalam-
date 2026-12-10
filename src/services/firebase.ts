/**
 * Firebase Client Integration for Raja Ampat 360° VR & Free-Roam Experience
 * Authentication (Google & Email/Password), Cloud Firestore, and Cloud Storage.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  updateProfile,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  getDocs,
  getDocFromServer,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadString,
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
import { firebaseConfig } from './firebaseConfig';

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Initialize Firestore with the database ID specified in config
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Initialize Authentication
export const auth = getAuth(app);

// Initialize Storage
export const storage = getStorage(app);

// Google Auth Provider
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// ==========================================
// Error Handling Contract conforming to FirestoreErrorInfo
// ==========================================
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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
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

// ==========================================
// Connection Test
// ==========================================
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client appears to be offline.');
    }
    return false;
  }
}
// Connection test available on demand without triggering background requests during offline play

// ==========================================
// Authentication Functions (Register, Login, Logout)
// ==========================================

export async function loginWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  // Ensure profile exists in Firestore
  await ensureUserProfile(user);
  return user;
}

export async function registerWithEmail(email: string, pass: string, displayName: string): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email, pass);
  const user = credential.user;
  if (displayName) {
    await updateProfile(user, { displayName });
  }
  await ensureUserProfile(user, displayName);
  return user;
}

export async function loginWithEmail(email: string, pass: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email, pass);
  return credential.user;
}

export async function loginAsGuest(guestName = 'Tamu Nusantara'): Promise<User> {
  const credential = await signInAnonymously(auth);
  if (guestName && !credential.user.displayName) {
    await updateProfile(credential.user, { displayName: guestName }).catch(() => {});
  }
  return credential.user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ==========================================
// User Profile Operations (Firestore CRUD)
// ==========================================

export interface UserProfileData {
  userId: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export async function ensureUserProfile(user: User, fallbackName?: string): Promise<void> {
  const userDocRef = doc(db, 'users', user.uid);
  try {
    const existing = await getDoc(userDocRef);
    if (!existing.exists()) {
      await setDoc(userDocRef, {
        userId: user.uid,
        displayName: user.displayName || fallbackName || 'Penjelajah Raja Ampat',
        email: user.email || '',
        photoURL: user.photoURL || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function getUserProfile(userId: string): Promise<UserProfileData | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (snap.exists()) {
      return snap.data() as UserProfileData;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updateUserProfile(userId: string, data: Partial<UserProfileData>): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      ...data,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ==========================================
// Conservation Pledges (Firestore CRUD)
// ==========================================

export interface StoredPledge {
  id: string;
  userId: string;
  userName: string;
  commitments: string[];
  certificateId: string;
  createdAt: string;
}

export async function savePledgeToCloud(
  userId: string,
  pledge: { id?: string; userName: string; commitments: string[]; certificateId: string }
): Promise<string> {
  const pledgeId = pledge.id || `pledge_${Date.now()}`;
  const path = `users/${userId}/pledges/${pledgeId}`;
  try {
    const docData: StoredPledge = {
      id: pledgeId,
      userId,
      userName: pledge.userName,
      commitments: pledge.commitments,
      certificateId: pledge.certificateId,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', userId, 'pledges', pledgeId), docData);
    return pledgeId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserPledges(userId: string): Promise<StoredPledge[]> {
  const path = `users/${userId}/pledges`;
  try {
    const q = query(collection(db, 'users', userId, 'pledges'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StoredPledge);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deletePledgeFromCloud(userId: string, pledgeId: string): Promise<void> {
  const path = `users/${userId}/pledges/${pledgeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'pledges', pledgeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ==========================================
// Expedition Photos & Field Journal (CRUD & Storage)
// ==========================================

export interface CloudExpeditionPhoto {
  id: string;
  userId: string;
  locationName: string;
  depth: number;
  imageUrl: string;
  storagePath?: string;
  notes?: string;
  createdAt: string;
}

/**
 * Uploads a base64 / dataUrl image to Firebase Storage,
 * returns public download URL and storage path.
 */
export async function uploadPhotoToStorage(
  userId: string,
  photoId: string,
  dataUrl: string
): Promise<{ downloadUrl: string; path: string }> {
  try {
    const filePath = `users/${userId}/photos/${photoId}.png`;
    const imageRef = storageRef(storage, filePath);
    await uploadString(imageRef, dataUrl, 'data_url');
    const downloadUrl = await getDownloadURL(imageRef);
    return { downloadUrl, path: filePath };
  } catch (storageError) {
    console.warn('Storage upload error or storage bucket disabled, falling back to dataUrl:', storageError);
    // Graceful fallback to dataUrl so app continues uninterrupted
    return { downloadUrl: dataUrl, path: '' };
  }
}

/**
 * Saves photo metadata to Firestore
 */
export async function saveExpeditionPhotoToCloud(
  userId: string,
  photo: {
    id: string;
    locationName: string;
    depth: number;
    imageUrl: string;
    storagePath?: string;
    notes?: string;
  }
): Promise<CloudExpeditionPhoto> {
  const path = `users/${userId}/photos/${photo.id}`;
  try {
    const record: CloudExpeditionPhoto = {
      id: photo.id,
      userId,
      locationName: photo.locationName,
      depth: photo.depth,
      imageUrl: photo.imageUrl,
      storagePath: photo.storagePath || '',
      notes: photo.notes || '',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', userId, 'photos', photo.id), record);
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchExpeditionPhotos(userId: string): Promise<CloudExpeditionPhoto[]> {
  const path = `users/${userId}/photos`;
  try {
    const q = query(collection(db, 'users', userId, 'photos'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudExpeditionPhoto);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updatePhotoNotes(userId: string, photoId: string, notes: string): Promise<void> {
  const path = `users/${userId}/photos/${photoId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'photos', photoId), { notes });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteExpeditionPhotoFromCloud(
  userId: string,
  photoId: string,
  storagePath?: string
): Promise<void> {
  const path = `users/${userId}/photos/${photoId}`;
  try {
    // Delete document in Firestore
    await deleteDoc(doc(db, 'users', userId, 'photos', photoId));

    // Delete file from Storage if exists
    if (storagePath) {
      try {
        const fileRef = storageRef(storage, storagePath);
        await deleteObject(fileRef);
      } catch (e) {
        console.warn('Storage file deletion error (ignorable):', e);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ==========================================
// ROBLOX CHARACTER & ADMIN AUDIT FIRESTORE
// ==========================================

import type { RobloxCharacter, CharacterHistoryEntry } from '../types/roblox';

/**
 * Fetch all Roblox characters from Firestore with fallback
 */
export async function fetchRobloxCharactersFromDb(): Promise<RobloxCharacter[]> {
  const path = 'roblox_characters';
  try {
    const q = query(collection(db, 'roblox_characters'));
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    } as RobloxCharacter));
  } catch (err) {
    console.warn('Could not fetch characters from Firestore (using local presets):', err);
    return [];
  }
}

/**
 * Save or update a Roblox Character in Firestore (Admin Only)
 */
export async function saveRobloxCharacterToDb(
  character: RobloxCharacter,
  adminUser: User | null
): Promise<{ success: boolean; error?: string }> {
  if (!adminUser) {
    return {
      success: false,
      error: 'Akses Ditolak: Hanya Admin terautentikasi yang dapat menyimpan perubahan karakter ke Cloud Firestore.'
    };
  }

  const path = `roblox_characters/${character.id}`;
  try {
    const charData = {
      ...character,
      lastModifiedBy: adminUser.uid,
      lastModifiedEmail: adminUser.email || 'Admin',
      lastModifiedAt: new Date().toISOString(),
      version: (character.version || 0) + 1
    };

    await setDoc(doc(db, 'roblox_characters', character.id), charData);

    // Record audit trail
    await logCharacterHistory({
      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      characterId: character.id,
      characterName: character.name,
      changedBy: adminUser.uid,
      changedByEmail: adminUser.email || adminUser.displayName || 'Admin',
      action: 'update',
      changeSummary: `Pembaruan karakter ${character.name} (Versi ${(character.version || 0) + 1})`,
      timestamp: new Date().toISOString()
    }, adminUser);

    return { success: true };
  } catch (err: any) {
    console.error('Failed to save character to Firestore:', err);
    return {
      success: false,
      error: err.message || 'Gagal menyimpan ke server Firestore.'
    };
  }
}

/**
 * Delete a Roblox Character from Firestore (Admin Only)
 */
export async function deleteRobloxCharacterFromDb(
  characterId: string,
  adminUser: User | null
): Promise<{ success: boolean; error?: string }> {
  if (!adminUser) {
    return {
      success: false,
      error: 'Akses Ditolak: Hanya Admin terautentikasi yang dapat menghapus karakter.'
    };
  }

  const path = `roblox_characters/${characterId}`;
  try {
    await deleteDoc(doc(db, 'roblox_characters', characterId));
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Gagal menghapus karakter dari server.'
    };
  }
}

/**
 * Fetch character modification audit logs
 */
export async function fetchCharacterHistoryFromDb(characterId?: string): Promise<CharacterHistoryEntry[]> {
  try {
    const q = query(collection(db, 'character_history'));
    const snap = await getDocs(q);
    let items = snap.docs.map(d => d.data() as CharacterHistoryEntry);
    if (characterId) {
      items = items.filter(i => i.characterId === characterId);
    }
    // Sort descending by timestamp
    return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (err) {
    console.warn('Could not fetch audit history:', err);
    return [];
  }
}

/**
 * Log an audit history entry in Firestore
 */
export async function logCharacterHistory(
  entry: CharacterHistoryEntry,
  adminUser: User | null
): Promise<void> {
  if (!adminUser) return;
  try {
    await setDoc(doc(db, 'character_history', entry.id), entry);
  } catch (err) {
    console.warn('History log recording failed (non-blocking):', err);
  }
}

// ==========================================
// Tourism Missions & Quests (Firestore CRUD)
// ==========================================

export interface StoredMissionProgress {
  missionId: string;
  userId: string;
  title: string;
  isCompleted: boolean;
  currentCount: number;
  xpReward: number;
  completedAt?: string;
  updatedAt: string;
}

export async function saveMissionProgressToCloud(
  userId: string,
  missionId: string,
  missionData: {
    title: string;
    isCompleted: boolean;
    currentCount: number;
    xpReward: number;
    completedAt?: string;
  }
): Promise<void> {
  const path = `users/${userId}/missions/${missionId}`;
  try {
    const data: StoredMissionProgress = {
      missionId,
      userId,
      title: missionData.title,
      isCompleted: missionData.isCompleted,
      currentCount: missionData.currentCount,
      xpReward: missionData.xpReward,
      completedAt: missionData.completedAt || (missionData.isCompleted ? new Date().toISOString() : undefined),
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'users', userId, 'missions', missionId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserMissions(userId: string): Promise<StoredMissionProgress[]> {
  const path = `users/${userId}/missions`;
  try {
    const q = query(collection(db, 'users', userId, 'missions'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StoredMissionProgress);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ==========================================
// Nusantara Adventure Real-Time Player Data (`players/{userId}`)
// ==========================================

export interface PlayerCloudPosition {
  x: number;
  y: number;
  z: number;
}

export interface PlayerCloudDocument {
  username: string;
  score: number;
  collectedItems: string[];
  completedMissions: string[];
  lastPosition: PlayerCloudPosition;
  updatedAt?: string;
}

export const DEFAULT_PLAYER_POSITION: PlayerCloudPosition = { x: -198.6, y: 5.2, z: 463.0 };

export function sanitizePlayerDocument(
  raw: Partial<PlayerCloudDocument>,
  fallbackUsername = 'Penjelajah Nusantara'
): PlayerCloudDocument {
  const safeUsername = String(raw.username || fallbackUsername).trim().slice(0, 64) || fallbackUsername;
  const safeScore = Math.max(0, Math.min(1000000, Math.round(Number(raw.score) || 0)));
  const safeItems = Array.isArray(raw.collectedItems)
    ? Array.from(new Set(raw.collectedItems.filter((x): x is string => typeof x === 'string'))).slice(0, 50)
    : [];

  const safeMissions = Array.isArray(raw.completedMissions)
    ? Array.from(new Set(raw.completedMissions.filter((x): x is string => typeof x === 'string'))).slice(0, 40)
    : [];

  const pos = raw.lastPosition;
  const safePos: PlayerCloudPosition =
    pos && typeof pos.x === 'number' && typeof pos.y === 'number' && typeof pos.z === 'number' && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z)
      ? {
          x: Number(pos.x.toFixed(2)),
          y: Number(pos.y.toFixed(2)),
          z: Number(pos.z.toFixed(2))
        }
      : { ...DEFAULT_PLAYER_POSITION };

  return {
    username: safeUsername,
    score: safeScore,
    collectedItems: safeItems,
    completedMissions: safeMissions,
    lastPosition: safePos,
    updatedAt: new Date().toISOString()
  };
}

export async function initOrLoadPlayerProgress(
  user: User,
  fallbackName?: string
): Promise<{ data: PlayerCloudDocument; isOfflineFallback: boolean; error?: string }> {
  const path = `players/${user.uid}`;
  const docRef = doc(db, 'players', user.uid);
  const displayName = user.displayName || fallbackName || (user.isAnonymous ? 'Tamu Nusantara' : 'Penjelajah Nusantara');

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const sanitized = sanitizePlayerDocument(snap.data() as Partial<PlayerCloudDocument>, displayName);
      return { data: sanitized, isOfflineFallback: false };
    }
    const freshDoc = sanitizePlayerDocument({ username: displayName, score: 0, collectedItems: [], completedMissions: [], lastPosition: DEFAULT_PLAYER_POSITION }, displayName);
    await setDoc(docRef, freshDoc);
    return { data: freshDoc, isOfflineFallback: false };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[Firestore] Gagal memuat ${path}:`, message);
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch {
      // Structured log emitted; return safe fallback message for UI error banner
    }
    const cached = loadLocalPlayerBackup(user.uid, displayName);
    return {
      data: cached,
      isOfflineFallback: true,
      error: `Koneksi Cloud Firestore gagal saat memuat progres: ${message}`
    };
  }
}

export async function savePlayerProgress(
  userId: string,
  progress: Partial<PlayerCloudDocument> & { username: string }
): Promise<{ ok: boolean; error?: string }> {
  const path = `players/${userId}`;
  const sanitized = sanitizePlayerDocument(progress, progress.username);
  saveLocalPlayerBackup(userId, sanitized);

  try {
    await setDoc(doc(db, 'players', userId), sanitized, { merge: true });
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      // Structured log emitted
    }
    return {
      ok: false,
      error: `Gagal menyimpan progres ke Firestore (${path}): ${message}`
    };
  }
}

export function subscribeToPlayerProgress(
  userId: string,
  fallbackUsername: string,
  onData: (data: PlayerCloudDocument) => void,
  onError: (errMsg: string) => void
): Unsubscribe {
  const path = `players/${userId}`;
  return onSnapshot(
    doc(db, 'players', userId),
    (snapshot) => {
      if (snapshot.exists()) {
        const sanitized = sanitizePlayerDocument(
          snapshot.data() as Partial<PlayerCloudDocument>,
          fallbackUsername
        );
        saveLocalPlayerBackup(userId, sanitized);
        onData(sanitized);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Structured log emitted
      }
      onError(`Sinkronisasi real-time Firestore terputus: ${error.message}`);
    }
  );
}

export function loadLocalPlayerBackup(uid: string, fallbackUsername = 'Tamu Nusantara'): PlayerCloudDocument {
  try {
    const raw = localStorage.getItem(`nusantara_player_${uid}`);
    if (raw) {
      return sanitizePlayerDocument(JSON.parse(raw) as Partial<PlayerCloudDocument>, fallbackUsername);
    }
  } catch {
    // ignore storage errors
  }
  return sanitizePlayerDocument(
    {
      username: fallbackUsername,
      score: 0,
      collectedItems: [],
      completedMissions: [],
      lastPosition: DEFAULT_PLAYER_POSITION
    },
    fallbackUsername
  );
}

export function saveLocalPlayerBackup(uid: string, data: PlayerCloudDocument): void {
  try {
    localStorage.setItem(`nusantara_player_${uid}`, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}



