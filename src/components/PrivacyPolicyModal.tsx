import React from 'react';
import { Language } from '../types/tour';
import { X, ShieldCheck, Lock, Eye, Database, Trash2, FileText, CheckCircle2, Globe } from 'lucide-react';
import appletConfig from '../../firebase-applet-config.json';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  language,
  onClose
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-slate-900 border border-emerald-500/40 rounded-3xl shadow-2xl p-5 sm:p-7 md:p-8 text-white space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close privacy policy modal"
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {language === 'id' ? 'Kebijakan Privasi & Perlindungan Data' : 'Privacy Policy & Data Protection'}
              </h3>
            </div>
            <p className="text-xs text-emerald-300 font-mono mt-0.5">
              {language === 'id'
                ? 'Standar Kepatuhan UU PDP No. 27/2022 & Keamanan Cloud Firebase'
                : 'Compliant with Personal Data Protection Laws & Zero-Trust Cloud Standards'}
            </p>
          </div>
        </div>

        {/* Privacy Principles Quick Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
              <Lock className="w-4 h-4 text-cyan-400" />
              <span>{language === 'id' ? 'Enkripsi Penuh' : 'Full Encryption'}</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {language === 'id'
                ? 'Kredensial & data tersimpan dengan enkripsi SSL/TLS transit dan AES-256 rest di Cloud Firestore.'
                : 'Data encrypted in-transit with TLS and at-rest with AES-256 in Cloud Firestore.'}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>{language === 'id' ? 'Tanpa Pelacak Iklan' : 'Zero Ad Trackers'}</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {language === 'id'
                ? 'Bebas iklan, tanpa pelacak perilaku pihak ketiga, dan tidak ada penjualan data ke pihak lain.'
                : 'No third-party trackers, no behavioral ads, and strictly zero data monetization.'}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Trash2 className="w-4 h-4 text-amber-400" />
              <span>{language === 'id' ? 'Kontrol Mandiri' : 'Self Control'}</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {language === 'id'
                ? 'Anda bebas melihat, mengedit catatan foto, atau menghapus foto ekspedisi kapan saja.'
                : 'You have full autonomy to inspect, edit notes, or delete your expedition photos anytime.'}
            </p>
          </div>
        </div>

        {/* Detailed Policy Sections */}
        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
          {/* Section 1 */}
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/5 space-y-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-mono font-bold">1</span>
              <span>{language === 'id' ? 'Data yang Kami Kumpulkan' : 'Data We Collect'}</span>
            </h4>
            <p>
              {language === 'id'
                ? 'Ketika Anda mendaftar atau masuk ke Raja Ampat 360° VR & Free-Roam, kami mengumpulkan data terbatas yang diperlukan semata-mata untuk fungsionalitas penjelajahan:'
                : 'When you register or log in to Raja Ampat 360° VR, we collect minimal data strictly required for the exploration experience:'}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
              <li>
                <strong className="text-slate-200">{language === 'id' ? 'Informasi Autentikasi: ' : 'Authentication Info: '}</strong>
                {language === 'id'
                  ? 'Alamat email, nama tampilan (display name), dan ID Pengguna unik (UID) dari Google Sign-In atau Email/Password.'
                  : 'Email address, display name, and unique User ID (UID) provided via Google Sign-In or email credentials.'}
              </li>
              <li>
                <strong className="text-slate-200">{language === 'id' ? 'Jurnal & Foto Bawah Laut: ' : 'Journal & Underwater Photos: '}</strong>
                {language === 'id'
                  ? 'Tangkapan foto virtual yang Anda ambil dari HUD kamera, koordinat lokasi/kedalaman, dan catatan lapangan yang Anda tulis.'
                  : 'Virtual snapshots taken with the in-game camera, location/depth metadata, and field notes you author.'}
              </li>
              <li>
                <strong className="text-slate-200">{language === 'id' ? 'Ikrar Konservasi & Misi Wisata: ' : 'Conservation Pledge & Quests: '}</strong>
                {language === 'id'
                  ? 'Data tanda tangan komitmen ekowisata, tanggal ikrar, dan status penyelesaian misi wisata berwawasan lingkungan.'
                  : 'Eco-pledge signature, pledge date, and eco-quest progression status.'}
              </li>
            </ul>
          </div>

          {/* Section 2 */}
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/5 space-y-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-mono font-bold">2</span>
              <span>{language === 'id' ? 'Tujuan Penggunaan Data' : 'Purpose of Data Usage'}</span>
            </h4>
            <p>
              {language === 'id'
                ? 'Data Anda digunakan khusus untuk:'
                : 'Your data is utilized exclusively to:'}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
              <li>
                {language === 'id'
                  ? 'Menyinkronkan progres jelajah, foto ekspedisi, dan sertifikat kelestarian antar perangkat pengguna.'
                  : 'Synchronize expedition progress, saved photos, and conservation certificates across your devices.'}
              </li>
              <li>
                {language === 'id'
                  ? 'Memverifikasi status penyelesaian Misi Wisata dan penerbitan Cap Paspor Wisatawan resmi.'
                  : 'Verify completion status of Eco-Quests and generate verified Travel Passport stamps.'}
              </li>
              <li>
                {language === 'id'
                  ? 'Menyediakan sertifikat ikrar beresolusi tinggi yang dapat diunduh pengguna.'
                  : 'Provide high-fidelity downloadable conservation certificates for users.'}
              </li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/5 space-y-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-mono font-bold">3</span>
              <span>{language === 'id' ? 'Arsitektur Keamanan Cloud Firestore' : 'Cloud Firestore Security Architecture'}</span>
            </h4>
            <p>
              {language === 'id'
                ? `Basis data di-hosting pada Google Cloud Firebase (Project ID: ${appletConfig.projectId}). Akses dilindungi oleh aturan keamanan ketat (Firestore Security Rules):`
                : `Data is hosted securely on Google Cloud Firebase (Project ID: ${appletConfig.projectId}), governed by granular Firestore Security Rules:`}
            </p>
            <div className="p-2.5 rounded-xl bg-slate-900 border border-white/10 font-mono text-[10px] text-cyan-300">
              <code>allow read, write: if request.auth != null &amp;&amp; request.auth.uid == userId;</code>
            </div>
            <p className="text-[11px] text-slate-400">
              {language === 'id'
                ? 'Hanya Anda yang dapat membaca, menulis, atau menghapus data foto dan misi pribadi Anda. Pengguna lain tidak memiliki akses ke direktori akun Anda.'
                : 'Only your authenticated session can access, modify, or delete your personal photos and quest records.'}
            </p>
          </div>

          {/* Section 4 */}
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/5 space-y-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 text-[11px] font-mono font-bold">4</span>
              <span>{language === 'id' ? 'Hak Akses & Penghapusan Data Pengguna' : 'Your Data Access & Deletion Rights'}</span>
            </h4>
            <p>
              {language === 'id'
                ? 'Sesuai dengan Undang-Undang Perlindungan Data Pribadi (UU PDP), Anda memiliki hak penuh untuk:'
                : 'In accordance with privacy regulations, you retain full rights to:'}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-400 text-[11px]">
              <li>{language === 'id' ? 'Mengunduh seluruh foto yang telah diambil ke penyimpanan lokal perangkat Anda.' : 'Download all captured virtual photos to local device storage.'}</li>
              <li>{language === 'id' ? 'Menghapus foto individu beserta catatannya dari Cloud Storage dan Firestore secara permanen.' : 'Permanently erase individual photos and notes from Cloud Storage and Firestore.'}</li>
              <li>{language === 'id' ? 'Keluar (Logout) kapan saja untuk mengakhiri sesi autentikasi pada perangkat.' : 'Log out at any moment to invalidate active authentication sessions.'}</li>
            </ul>
          </div>
        </div>

        {/* Footer Confirmation */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{language === 'id' ? 'Terakhir diperbarui: November 2026' : 'Last updated: November 2026'}</span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            {language === 'id' ? 'Saya Mengerti & Setuju' : 'I Understand & Agree'}
          </button>
        </div>
      </div>
    </div>
  );
};
