/**
 * Konfigurasi Kredensial Firebase (Terpisah)
 *
 * CARA PENGGUNAAN KREDENSIAL PRIBADI:
 * Ganti nilai placeholder di bawah ini dengan kredensial proyek Firebase Anda sendiri
 * (dari Firebase Console -> Project Settings -> Your Apps -> SDK setup & configuration),
 * atau gunakan environment variables (.env) VITE_FIREBASE_*.
 *
 * Jika dibiarkan placeholder ('PASTE_YOUR_API_KEY_HERE'), aplikasi otomatis menggunakan
 * konfigurasi proyek bawaan dari `firebase-applet-config.json` agar langsung berjalan.
 */

import appletConfig from '../../firebase-applet-config.json';

export interface NusantaraFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

// Tempelkan kredensial Firebase Anda di sini jika ingin mengganti proyek default:
export const USER_CUSTOM_FIREBASE_CONFIG: NusantaraFirebaseConfig = {
  apiKey: 'PASTE_YOUR_API_KEY_HERE',
  authDomain: 'PASTE_YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'PASTE_YOUR_PROJECT_ID',
  storageBucket: 'PASTE_YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'PASTE_YOUR_MESSAGING_SENDER_ID',
  appId: 'PASTE_YOUR_APP_ID',
  firestoreDatabaseId: '(default)'
};

const isCustomConfigured =
  USER_CUSTOM_FIREBASE_CONFIG.apiKey !== 'PASTE_YOUR_API_KEY_HERE' &&
  !USER_CUSTOM_FIREBASE_CONFIG.projectId.startsWith('PASTE_YOUR_');

export const firebaseConfig: NusantaraFirebaseConfig = isCustomConfigured
  ? USER_CUSTOM_FIREBASE_CONFIG
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletConfig.apiKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket,
      messagingSenderId:
        import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig.messagingSenderId,
      appId: import.meta.env.VITE_FIREBASE_APP_ID || appletConfig.appId,
      firestoreDatabaseId:
        import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || appletConfig.firestoreDatabaseId
    };
