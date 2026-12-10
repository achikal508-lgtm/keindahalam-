import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  loginWithGoogle,
  registerWithEmail,
  loginWithEmail,
  logoutUser,
  fetchUserPledges,
  fetchExpeditionPhotos,
  fetchUserMissions,
  StoredPledge,
  CloudExpeditionPhoto,
  StoredMissionProgress
} from '../services/firebase';
import { Language } from '../types/tour';
import {
  X,
  User as UserIcon,
  LogIn,
  LogOut,
  Mail,
  Lock,
  Sparkles,
  ShieldCheck,
  Camera,
  Database,
  Cloud,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import appletConfig from '../../firebase-applet-config.json';

interface AuthModalProps {
  isOpen: boolean;
  currentUser: User | null;
  language: Language;
  onClose: () => void;
  onAuthSuccess?: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  currentUser,
  language,
  onClose,
  onAuthSuccess
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [agreedToPrivacy, setAgreedToPrivacy] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);

  // User cloud stats
  const [cloudPledges, setCloudPledges] = useState<StoredPledge[]>([]);
  const [cloudPhotos, setCloudPhotos] = useState<CloudExpeditionPhoto[]>([]);
  const [cloudMissions, setCloudMissions] = useState<StoredMissionProgress[]>([]);

  useEffect(() => {
    if (currentUser) {
      fetchUserPledges(currentUser.uid)
        .then((pledges) => setCloudPledges(pledges))
        .catch(() => {});
      fetchExpeditionPhotos(currentUser.uid)
        .then((photos) => setCloudPhotos(photos))
        .catch(() => {});
      fetchUserMissions(currentUser.uid)
        .then((missions) => setCloudMissions(missions.filter((m) => m.isCompleted)))
        .catch(() => {});
    } else {
      setCloudPledges([]);
      setCloudPhotos([]);
      setCloudMissions([]);
    }
  }, [currentUser]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const user = await loginWithGoogle();
      if (onAuthSuccess) onAuthSuccess(user);
    } catch (err: unknown) {
      console.error('Google Sign-in failed:', err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setErrorMessage(
          language === 'id' ? 'Popup masuk ditutup sebelum selesai.' : 'Popup closed by user.'
        );
      } else {
        setErrorMessage(
          language === 'id'
            ? `Gagal masuk dengan Google: ${msg}. Pastikan Google Auth diaktifkan di Firebase Console.`
            : `Google sign-in error: ${msg}`
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (authMode === 'register') {
        if (!displayName.trim()) {
          setErrorMessage(language === 'id' ? 'Harap masukkan nama lengkap Anda.' : 'Please enter your name.');
          setIsLoading(false);
          return;
        }
        if (!agreedToPrivacy) {
          setErrorMessage(
            language === 'id'
              ? 'Harap centang persetujuan Kebijakan Privasi & Perlindungan Data untuk mendaftar.'
              : 'Please agree to the Privacy Policy & Data Protection terms to register.'
          );
          setIsLoading(false);
          return;
        }
        const user = await registerWithEmail(email, password, displayName.trim());
        if (onAuthSuccess) onAuthSuccess(user);
      } else {
        const user = await loginWithEmail(email, password);
        if (onAuthSuccess) onAuthSuccess(user);
      }
    } catch (err: unknown) {
      console.error('Email Auth error:', err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('user-not-found') || msg.includes('wrong-password') || msg.includes('invalid-credential')) {
        setErrorMessage(
          language === 'id'
            ? 'Email atau kata sandi tidak cocok. Silakan periksa kembali.'
            : 'Invalid email or password.'
        );
      } else if (msg.includes('email-already-in-use')) {
        setErrorMessage(
          language === 'id'
            ? 'Email ini sudah terdaftar. Silakan pilih Masuk.'
            : 'Email already registered. Please log in.'
        );
      } else if (msg.includes('weak-password')) {
        setErrorMessage(
          language === 'id'
            ? 'Kata sandi minimal 6 karakter.'
            : 'Password must be at least 6 characters.'
        );
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await logoutUser();
      onClose();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-slate-900 border border-cyan-500/30 rounded-2xl shadow-2xl p-6 md:p-8 text-white space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-300">
            <UserIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold tracking-tight text-white">
              {currentUser
                ? language === 'id'
                  ? 'Profil Penjelajah Bahari'
                  : 'Explorer Cloud Profile'
                : language === 'id'
                ? 'Akun & Sinkronisasi Cloud Firebase'
                : 'Firebase Cloud Account & Sync'}
            </h3>
            <p className="text-xs text-slate-400">
              {currentUser
                ? language === 'id'
                  ? 'Terhubung dengan Firebase Cloud Firestore & Storage'
                  : 'Connected to Firebase Cloud Firestore & Storage'
                : language === 'id'
                ? 'Simpan jurnal foto bawah laut & sertifikat ikrar ke Cloud'
                : 'Save underwater photos & pledge certificates to Cloud'}
            </p>
          </div>
        </div>

        {/* LOGGED IN USER VIEW */}
        {currentUser ? (
          <div className="space-y-6">
            {/* User Profile Card */}
            <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 flex items-center gap-4">
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'User'}
                  className="w-14 h-14 rounded-full border-2 border-cyan-400 object-cover"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-cyan-900/60 border-2 border-cyan-400/50 flex items-center justify-center text-cyan-300 font-bold text-lg">
                  {(currentUser.displayName || currentUser.email || 'P')[0].toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-bold text-white truncate">
                  {currentUser.displayName || (language === 'id' ? 'Penjelajah Raja Ampat' : 'Raja Ampat Explorer')}
                </h4>
                <p className="text-xs text-slate-400 truncate">{currentUser.email || 'Akun Terautentikasi'}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>UID: {currentUser.uid.slice(0, 10)}...</span>
                </div>
              </div>
            </div>

            {/* Cloud Sync Status Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-950/50 border border-emerald-500/20 space-y-1">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{language === 'id' ? 'Ikrar Lestari' : 'Pledges'}</span>
                </div>
                <div className="text-xl font-bold text-white">{cloudPledges.length}</div>
                <div className="text-[10px] text-slate-400">
                  {language === 'id' ? 'Tersimpan di Firestore' : 'Stored in Firestore'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/50 border border-teal-500/20 space-y-1">
                <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold">
                  <Camera className="w-4 h-4" />
                  <span>{language === 'id' ? 'Foto Cloud' : 'Cloud Photos'}</span>
                </div>
                <div className="text-xl font-bold text-white">{cloudPhotos.length}</div>
                <div className="text-[10px] text-slate-400">
                  {language === 'id' ? 'Sinkron ke Storage & DB' : 'Synced to Storage & DB'}
                </div>
              </div>
            </div>

            {/* Cloud Backend Details */}
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-cyan-300 font-semibold">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  <span>Firebase Project</span>
                </span>
                <span className="font-mono text-[11px] text-slate-300">{appletConfig.projectId}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Firestore DB ID</span>
                </span>
                <span className="font-mono truncate max-w-[200px]">{appletConfig.firestoreDatabaseId}</span>
              </div>
            </div>

            {/* View Privacy Policy button */}
            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="w-full py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-white/10 text-slate-300 hover:text-white text-xs font-medium transition-all flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2 text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-slate-200">
                  {language === 'id' ? 'Kebijakan Privasi & Hak Data' : 'Privacy Policy & Data Rights'}
                </span>
              </span>
              <span className="text-[10px] text-cyan-400 underline font-medium">{language === 'id' ? 'Lihat Dokumen' : 'View Policy'}</span>
            </button>

            {/* Logout Action */}
            <button
              onClick={handleLogout}
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{language === 'id' ? 'Keluar dari Akun' : 'Sign Out'}</span>
            </button>
          </div>
        ) : (
          /* NOT LOGGED IN VIEW */
          <div className="space-y-5">
            {/* 1-Click Google Sign-In */}
            <div className="space-y-2">
              <button
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl bg-white text-slate-900 font-bold text-xs md:text-sm hover:bg-slate-100 transition-all flex items-center justify-center gap-3 shadow-lg cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                <span>{language === 'id' ? 'Masuk dengan Akun Google' : 'Sign in with Google'}</span>
              </button>

              <div className="text-center text-[11px] text-slate-400">
                {language === 'id' ? (
                  <span>
                    Masuk dengan aman. Baca{' '}
                    <button
                      type="button"
                      onClick={() => setIsPrivacyModalOpen(true)}
                      className="text-cyan-400 hover:text-cyan-300 underline font-semibold cursor-pointer"
                    >
                      Kebijakan Privasi
                    </button>{' '}
                    kami.
                  </span>
                ) : (
                  <span>
                    Secure login. Read our{' '}
                    <button
                      type="button"
                      onClick={() => setIsPrivacyModalOpen(true)}
                      className="text-cyan-400 hover:text-cyan-300 underline font-semibold cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-white/10 w-full"></div>
              <span className="bg-slate-900 px-3 text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                {language === 'id' ? 'Atau Gunakan Email' : 'Or with Email'}
              </span>
              <div className="border-t border-white/10 w-full"></div>
            </div>

            {/* Mode Switcher */}
            <div className="flex rounded-lg bg-slate-950 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  authMode === 'login' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {language === 'id' ? 'Masuk' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  authMode === 'register' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {language === 'id' ? 'Daftar Akun Baru' : 'Register'}
              </button>
            </div>

            {/* Error banner */}
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleEmailAuth} className="space-y-3.5">
              {authMode === 'register' && (
                <div className="space-y-1">
                  <label className="block text-xs text-slate-300 font-medium">
                    {language === 'id' ? 'Nama Lengkap' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={language === 'id' ? 'Contoh: Ahmad Rifai' : 'e.g. John Doe'}
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-hidden"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs text-slate-300 font-medium">
                  {language === 'id' ? 'Alamat Email' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-hidden"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-300 font-medium">
                  {language === 'id' ? 'Kata Sandi' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Privacy Policy Checkbox (for Register Mode) */}
              {authMode === 'register' && (
                <div className="p-3 rounded-xl bg-slate-950/70 border border-white/10 space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={agreedToPrivacy}
                      onChange={(e) => setAgreedToPrivacy(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-cyan-500 bg-slate-900 border-slate-700 focus:ring-cyan-400 cursor-pointer"
                    />
                    <span className="leading-tight text-[11px] text-slate-300">
                      {language === 'id'
                        ? 'Saya menyetujui Kebijakan Privasi & Perlindungan Data Pengguna Raja Ampat.'
                        : 'I agree to the Raja Ampat Privacy Policy & Personal Data Protection terms.'}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsPrivacyModalOpen(true)}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 underline font-semibold flex items-center gap-1 pl-6.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{language === 'id' ? 'Baca Kebijakan Privasi Lengkap' : 'Read Full Privacy Policy'}</span>
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs tracking-wide shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {isLoading
                    ? language === 'id' ? 'Memproses...' : 'Processing...'
                    : authMode === 'register'
                    ? language === 'id' ? 'Buat Akun & Masuk' : 'Create Account & Sign In'
                    : language === 'id' ? 'Masuk ke Aplikasi' : 'Sign In'}
                </span>
              </button>

              {/* Privacy Policy Link in Login Mode */}
              {authMode === 'login' && (
                <div className="text-center text-[11px] text-slate-400 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsPrivacyModalOpen(true)}
                    className="text-slate-400 hover:text-cyan-300 underline text-[11px] cursor-pointer inline-flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span>{language === 'id' ? 'Kebijakan Privasi & Keamanan Data' : 'Privacy Policy & Data Security'}</span>
                  </button>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Collapsible Firebase Console Setup Instructions */}
        <div className="border-t border-white/10 pt-4">
          <button
            onClick={() => setShowConsoleGuide(!showConsoleGuide)}
            className="w-full flex items-center justify-between text-xs text-cyan-400 hover:text-cyan-300 font-medium py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{language === 'id' ? 'Langkah Setup Firebase Console' : 'Firebase Console Setup Steps'}</span>
            </span>
            {showConsoleGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showConsoleGuide && (
            <div className="mt-3 p-3.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-slate-300 space-y-3 animate-in fade-in">
              <div className="font-semibold text-white">Panduan Setup di Firebase Console:</div>
              <ol className="list-decimal pl-4 space-y-1.5 text-[11px] text-slate-300">
                <li>
                  <strong className="text-white">Buka Firebase Console:</strong> Kunjungi{' '}
                  <span className="text-cyan-400">console.firebase.google.com</span> dan pilih proyek{' '}
                  <code className="text-cyan-300 font-mono">{appletConfig.projectId}</code>.
                </li>
                <li>
                  <strong className="text-white">Aktifkan Authentication:</strong> Menu <em>Build &gt; Authentication &gt; Sign-in method</em>. Aktifkan provider <strong>Google</strong> dan <strong>Email/Password</strong>.
                </li>
                <li>
                  <strong className="text-white">Cloud Firestore:</strong> Menu <em>Build &gt; Firestore Database</em> sudah aktif. Aturan keamanan (Security Rules) telah dideploy otomatis sesuai skema <code>users/{'{userId}'}</code>.
                </li>
                <li>
                  <strong className="text-white">Cloud Storage:</strong> Menu <em>Build &gt; Storage</em>, klik <em>Get started</em> untuk bucket <code>{appletConfig.storageBucket}</code>.
                </li>
                <li>
                  <strong className="text-white">Environment Variables:</strong> Variabel <code>VITE_FIREBASE_*</code> sudah tercantum di <code>.env.example</code> dan konfigurasi aktif otomatis dimuat dari <code>firebase-applet-config.json</code>.
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Privacy Policy Modal */}
      <PrivacyPolicyModal
        isOpen={isPrivacyModalOpen}
        language={language}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
    </div>
  );
};
