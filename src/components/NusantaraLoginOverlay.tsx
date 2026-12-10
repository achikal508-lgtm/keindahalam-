import React, { useState } from 'react';
import {
  Compass,
  LogIn,
  Mail,
  Lock,
  User as UserIcon,
  Sparkles,
  AlertCircle,
  X,
  Footprints,
  ShieldCheck
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  loginAsGuest
} from '../services/firebase';

interface NusantaraLoginOverlayProps {
  isOpen: boolean;
  canDismiss: boolean;
  onAuthSuccess: (user: User) => void;
  onContinueLocalGuest: (guestName: string) => void;
  onClose?: () => void;
}

function formatFirebaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('popup-closed-by-user')) {
    return 'Jendela masuk Google ditutup sebelum selesai.';
  }
  if (raw.includes('popup-blocked')) {
    return 'Popup browser diblokir. Izinkan popup untuk situs ini atau gunakan Email/Tamu.';
  }
  if (raw.includes('invalid-credential') || raw.includes('wrong-password') || raw.includes('user-not-found')) {
    return 'Email atau kata sandi salah. Silakan periksa kembali.';
  }
  if (raw.includes('email-already-in-use')) {
    return 'Email ini sudah terdaftar. Silakan gunakan tab Masuk.';
  }
  if (raw.includes('weak-password')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (raw.includes('operation-not-allowed') || raw.includes('admin-restricted-operation')) {
    return 'Metode login ini belum diaktifkan di Firebase Console (Authentication -> Sign-in method). Anda tetap dapat menggunakan Google Sign-In atau Mode Tamu Lokal.';
  }
  if (raw.includes('network-request-failed')) {
    return 'Gagal terhubung ke jaringan Firebase. Periksa koneksi internet atau konfigurasi firebaseConfig.';
  }
  return `Kesalahan autentikasi Firebase: ${raw}`;
}

export const NusantaraLoginOverlay: React.FC<NusantaraLoginOverlayProps> = ({
  isOpen,
  canDismiss,
  onAuthSuccess,
  onContinueLocalGuest,
  onClose
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGuestFallbackBtn, setShowGuestFallbackBtn] = useState(false);

  if (!isOpen) return null;

  const handleGoogle = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const user = await loginWithGoogle();
      onAuthSuccess(user);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    try {
      if (mode === 'register') {
        if (!username.trim()) {
          setErrorMsg('Harap isi nama penjelajah Anda.');
          setIsLoading(false);
          return;
        }
        const user = await registerWithEmail(email.trim(), password, username.trim());
        onAuthSuccess(user);
      } else {
        const user = await loginWithEmail(email.trim(), password);
        onAuthSuccess(user);
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const user = await loginAsGuest('Tamu Nusantara');
      onAuthSuccess(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed') || msg.includes('admin-restricted-operation')) {
        // Provider Anonim belum diaktifkan di Console -> langsung beri opsi atau masuk Tamu Lokal dengan pesan jelas
        setErrorMsg(
          'Anonymous Auth belum diaktifkan di Firebase Console (Build -> Authentication -> Sign-in method -> Anonymous). Klik tombol di bawah untuk langsung mencoba sebagai Tamu Lokal.'
        );
        setShowGuestFallbackBtn(true);
      } else {
        setErrorMsg(formatFirebaseAuthError(err));
        setShowGuestFallbackBtn(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 font-sans">
      <div className="relative w-full max-w-md rounded-2xl border border-amber-400/35 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Batik/Gold Header Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400" />

        {canDismiss && onClose && (
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="p-6 space-y-5">
          {/* Header Branding */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-amber-100">
                Gerbang Penjelajah Nusantara
              </h2>
              <p className="text-xs text-slate-400">
                Masuk untuk menyimpan skor, pusaka & misi ke Cloud Firestore
              </p>
            </div>
          </div>

          {/* Primary Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-lg cursor-pointer transition-colors disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Masuk dengan Akun Google</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-700 w-full" />
            <span className="bg-slate-900 px-3 text-[10px] uppercase tracking-widest text-slate-400 font-semibold whitespace-nowrap">
              Atau Email & Kata Sandi
            </span>
            <div className="border-t border-slate-700 w-full" />
          </div>

          {/* Login / Register Toggle */}
          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Masuk (Login)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'register' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Daftar Baru (Register)
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-xs text-rose-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
              {showGuestFallbackBtn && (
                <button
                  type="button"
                  onClick={() => onContinueLocalGuest('Tamu Nusantara')}
                  className="w-full py-1.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Lanjutkan sebagai Tamu Lokal (Tanpa Cloud)
                </button>
              )}
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-300">Nama Penjelajah</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: Garuda Nusantara"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-500 outline-hidden"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-300">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="penjelajah@nusantara.id"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-500 outline-hidden"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-300">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-500 outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {isLoading
                  ? 'Menghubungkan...'
                  : mode === 'register'
                    ? 'Daftar & Mulai Petualangan'
                    : 'Masuk & Muat Progres'}
              </span>
            </button>
          </form>

          {/* Guest Quick Play Option */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={isLoading}
              className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <Footprints className="w-4 h-4 text-amber-300" />
              <span>Coba Cepat sebagai Tamu (Guest)</span>
            </button>
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Progres tersimpan di Cloud Firestore koleksi players/{'{userId}'}</span>
              <Sparkles className="w-3 h-3 text-amber-300" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
