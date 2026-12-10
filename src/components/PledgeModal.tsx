import React, { useState, useEffect } from 'react';
import { Language } from '../types/tour';
import { X, Award, CheckSquare, Square, Download, Share2, Sparkles, ShieldCheck, Cloud, CheckCircle2 } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import { savePledgeToCloud } from '../services/firebase';
import { User } from 'firebase/auth';

interface PledgeModalProps {
  isOpen: boolean;
  currentUser?: User | null;
  language: Language;
  onClose: () => void;
  onOpenAuth?: () => void;
  onPledgeSigned?: () => void;
}

export const PledgeModal: React.FC<PledgeModalProps> = ({
  isOpen,
  currentUser,
  language,
  onClose,
  onOpenAuth,
  onPledgeSigned
}) => {
  const [userName, setUserName] = useState<string>(currentUser?.displayName || '');
  const [pledges, setPledges] = useState<{ [key: string]: boolean }>({
    noPlastic: true,
    reefSafeSunscreen: true,
    noTouchCoral: true,
    respectCustomary: true,
    supportEcotourism: true
  });
  const [isSigned, setIsSigned] = useState<boolean>(false);
  const [isCloudSaved, setIsCloudSaved] = useState<boolean>(false);

  useEffect(() => {
    if (currentUser?.displayName && !userName) {
      setUserName(currentUser.displayName);
    }
  }, [currentUser, userName]);

  if (!isOpen) return null;

  const togglePledge = (key: string) => {
    setPledges((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allChecked = Object.values(pledges).every(Boolean);

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !allChecked) return;
    soundEngine.playChime();
    setIsSigned(true);
    if (onPledgeSigned) onPledgeSigned();

    const certificateId = `CERT-RA-${Math.floor(100000 + Math.random() * 900000)}`;

    if (currentUser) {
      try {
        const activeCommitments = Object.keys(pledges).filter((k) => pledges[k]);
        await savePledgeToCloud(currentUser.uid, {
          userName: userName.trim(),
          commitments: activeCommitments,
          certificateId
        });
        setIsCloudSaved(true);
      } catch (err) {
        console.warn('Pledge cloud save error:', err);
      }
    }
  };

  const handleReset = () => {
    setIsSigned(false);
  };

  const todayDate = new Date().toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl p-6 md:p-8 text-white space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close pledge modal"
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!isSigned ? (
          /* Form Input */
          <form onSubmit={handleSign} className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xl font-bold tracking-tight text-white">
                  {language === 'id' ? 'Ikrar Pelindung Kelestarian Raja Ampat' : 'Raja Ampat Ocean Guardian Pledge'}
                </h3>
                <p className="text-xs text-emerald-300">
                  {language === 'id'
                    ? 'Komitmen Nyata Wisatawan Bertanggung Jawab'
                    : 'A Real Commitment to Responsible & Regenerative Travel'}
                </p>
              </div>
            </div>

            <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
              {language === 'id'
                ? 'Raja Ampat adalah rumah bagi 75% spesies karang dunia. Keindahan ini hanya dapat bertahan jika kita bersama-sama berkomitmen melindungi alam dan menghargai masyarakat adat Papua.'
                : 'Raja Ampat shelters 75% of Earth’s coral species. This natural wonder can only endure if we collectively pledge to protect the reef and honor indigenous Papuan custody.'}
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-200">
                {language === 'id' ? 'Nama Lengkap Anda' : 'Your Full Name'}
              </label>
              <input
                type="text"
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder={language === 'id' ? 'Contoh: Budi Santoso' : 'e.g. Elena Rostova'}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 text-sm text-white placeholder-slate-500 outline-hidden transition-colors"
              />
            </div>

            {/* Commitments checklist */}
            <div className="space-y-2.5 pt-1">
              <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {language === 'id' ? '5 Prinsip Komitmen Konservasi:' : '5 Conservation Commitments:'}
              </span>

              {[
                {
                  id: 'noPlastic',
                  text: {
                    id: 'Tidak membuang sampah sembarangan dan mengurangi plastik sekali pakai.',
                    en: 'Never litter and eliminate single-use plastics.'
                  }
                },
                {
                  id: 'reefSafeSunscreen',
                  text: {
                    id: 'Hanya memakai tabir surya aman karang (bebas oxybenzone/octinoxate).',
                    en: 'Use only mineral reef-safe sunscreen free of toxic chemicals.'
                  }
                },
                {
                  id: 'noTouchCoral',
                  text: {
                    id: 'Tidak menyentuh, menginjak terumbu karang, atau mengganggu satwa laut.',
                    en: 'Never touch or step on living corals or chase marine animals.'
                  }
                },
                {
                  id: 'respectCustomary',
                  text: {
                    id: 'Menghargai kearifan adat Sasi Laut dan hak ulayat masyarakat Papua.',
                    en: 'Respect customary Sasi Laut laws and indigenous tribal sovereignty.'
                  }
                },
                {
                  id: 'supportEcotourism',
                  text: {
                    id: 'Mendukung ekonomi warga lokal, homestay, dan ekowisata berkelanjutan.',
                    en: 'Support local homestays, community guides, and sustainable tourism.'
                  }
                }
              ].map((item) => (
                <div
                  key={item.id}
                  onClick={() => togglePledge(item.id)}
                  className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-950/40 hover:bg-slate-950/70 border border-white/5 cursor-pointer text-xs text-slate-300 transition-colors"
                >
                  <button type="button" className="mt-0.5 text-emerald-400">
                    {pledges[item.id] ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  <span>{item.text[language]}</span>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={!userName.trim() || !allChecked}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
            >
              {language === 'id' ? 'Tandatangani Ikrar & Buat Sertifikat' : 'Sign Pledge & Generate Certificate'}
            </button>
          </form>
        ) : (
          /* Certificate View */
          <div className="space-y-5">
            {/* Certificate Box */}
            <div className="relative p-6 md:p-8 rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-2 border-emerald-400/50 shadow-2xl text-center space-y-4">
              <div className="inline-flex p-3 rounded-full bg-emerald-500/20 text-emerald-300 mb-1">
                <Award className="w-10 h-10" />
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-widest text-emerald-400 font-semibold">
                  {language === 'id' ? 'Sertifikat Kehormatan Konservasi' : 'Honorary Conservation Certificate'}
                </p>
                <h2 className="text-2xl font-extrabold text-white tracking-tight mt-1">
                  DUTA KELESTARIAN LAUT RAJA AMPAT
                </h2>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  {language === 'id' ? 'Diberikan dengan hormat kepada:' : 'Proudly presented to:'}
                </p>
              </div>

              <div className="py-2 border-y border-emerald-500/30">
                <span className="text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300">
                  {userName}
                </span>
              </div>

              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                {language === 'id'
                  ? 'Atas dedikasi dan komitmen menjaga kelestarian ekosistem terumbu karang, suaka pari manta, dan kearifan masyarakat adat Papua di Kepulauan Raja Ampat, Indonesia.'
                  : 'In recognition of steadfast commitment to preserving the coral reef biodiversity, manta ray sanctuaries, and indigenous wisdom across the Raja Ampat Archipelago, Indonesia.'}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-white/10 text-[11px] text-slate-400 font-mono">
                <div>
                  <span>{todayDate}</span>
                </div>
                <div className="text-emerald-300 font-bold">
                  <span>RESMI · PAPUA BARAT DAYA</span>
                </div>
              </div>
            </div>

            {/* Cloud Sync Status */}
            {currentUser && isCloudSaved ? (
              <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  {language === 'id'
                    ? 'Tersimpan otomatis di Cloud Firestore ke akun Anda!'
                    : 'Automatically saved to Cloud Firestore under your account!'}
                </span>
              </div>
            ) : !currentUser ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-cyan-200">
                <span className="flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-cyan-300" />
                  <span>{language === 'id' ? 'Ingin simpan sertifikat ke Cloud?' : 'Want to save to Cloud?'}</span>
                </span>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold text-[11px] hover:bg-cyan-400 cursor-pointer"
                  >
                    {language === 'id' ? 'Masuk / Daftar' : 'Sign In'}
                  </button>
                )}
              </div>
            ) : null}

            {/* Certificate Action Buttons */}
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={handleReset}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                {language === 'id' ? 'Ubah Nama' : 'Edit Name'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shadow-md transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{language === 'id' ? 'Cetak / Unduh' : 'Print / Download'}</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs transition-colors cursor-pointer"
                >
                  {language === 'id' ? 'Selesai' : 'Done'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
