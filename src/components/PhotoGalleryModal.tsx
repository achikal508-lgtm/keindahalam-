import React, { useState, useEffect } from 'react';
import { CapturedPhoto, Language } from '../types/tour';
import {
  X,
  Download,
  Trash2,
  Camera,
  Calendar,
  Waves,
  Cloud,
  CloudUpload,
  CheckCircle2,
  FileText,
  Save,
  Edit2
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  uploadPhotoToStorage,
  saveExpeditionPhotoToCloud,
  deleteExpeditionPhotoFromCloud,
  updatePhotoNotes,
  fetchExpeditionPhotos,
  CloudExpeditionPhoto
} from '../services/firebase';

interface PhotoGalleryModalProps {
  isOpen: boolean;
  photos: CapturedPhoto[];
  language: Language;
  currentUser?: User | null;
  onClose: () => void;
  onDeletePhoto: (id: string) => void;
  onOpenAuth?: () => void;
}

export const PhotoGalleryModal: React.FC<PhotoGalleryModalProps> = ({
  isOpen,
  photos,
  language,
  currentUser,
  onClose,
  onDeletePhoto,
  onOpenAuth
}) => {
  const [cloudSyncedMap, setCloudSyncedMap] = useState<{ [photoId: string]: CloudExpeditionPhoto }>({});
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');

  // Fetch already synced photos if user is logged in
  useEffect(() => {
    if (currentUser && isOpen) {
      fetchExpeditionPhotos(currentUser.uid)
        .then((cloudList) => {
          const map: { [id: string]: CloudExpeditionPhoto } = {};
          cloudList.forEach((item) => {
            map[item.id] = item;
          });
          setCloudSyncedMap(map);
        })
        .catch((err) => console.warn('Could not fetch cloud photos:', err));
    }
  }, [currentUser, isOpen]);

  if (!isOpen) return null;

  const handleDownload = (photo: CapturedPhoto) => {
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    link.download = `RajaAmpat_VR_${photo.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSyncToCloud = async (photo: CapturedPhoto) => {
    if (!currentUser) {
      if (onOpenAuth) onOpenAuth();
      return;
    }

    setIsSyncing(true);
    try {
      // 1. Upload image to Firebase Storage
      const { downloadUrl, path } = await uploadPhotoToStorage(currentUser.uid, photo.id, photo.dataUrl);

      // 2. Save metadata & journal notes to Cloud Firestore
      const savedDoc = await saveExpeditionPhotoToCloud(currentUser.uid, {
        id: photo.id,
        locationName: photo.locationName,
        depth: photo.depth,
        imageUrl: downloadUrl,
        storagePath: path,
        notes: cloudSyncedMap[photo.id]?.notes || 'Momen ekspedisi Raja Ampat'
      });

      setCloudSyncedMap((prev) => ({ ...prev, [photo.id]: savedDoc }));
    } catch (err) {
      console.error('Failed to sync photo to Firebase:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncAll = async () => {
    if (!currentUser) {
      if (onOpenAuth) onOpenAuth();
      return;
    }

    setIsSyncing(true);
    try {
      for (const photo of photos) {
        if (!cloudSyncedMap[photo.id]) {
          const { downloadUrl, path } = await uploadPhotoToStorage(currentUser.uid, photo.id, photo.dataUrl);
          const savedDoc = await saveExpeditionPhotoToCloud(currentUser.uid, {
            id: photo.id,
            locationName: photo.locationName,
            depth: photo.depth,
            imageUrl: downloadUrl,
            storagePath: path,
            notes: 'Momen ekspedisi Raja Ampat'
          });
          setCloudSyncedMap((prev) => ({ ...prev, [photo.id]: savedDoc }));
        }
      }
    } catch (err) {
      console.error('Batch sync error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSaveNotes = async (photoId: string) => {
    if (currentUser && cloudSyncedMap[photoId]) {
      try {
        await updatePhotoNotes(currentUser.uid, photoId, noteDraft);
        setCloudSyncedMap((prev) => ({
          ...prev,
          [photoId]: {
            ...prev[photoId],
            notes: noteDraft
          }
        }));
      } catch (err) {
        console.error('Failed to update notes:', err);
      }
    }
    setEditingNotesId(null);
  };

  const handleDelete = async (photoId: string) => {
    const synced = cloudSyncedMap[photoId];
    if (currentUser && synced) {
      try {
        await deleteExpeditionPhotoFromCloud(currentUser.uid, photoId, synced.storagePath);
        setCloudSyncedMap((prev) => {
          const copy = { ...prev };
          delete copy[photoId];
          return copy;
        });
      } catch (err) {
        console.error('Failed to delete cloud photo:', err);
      }
    }
    onDeletePhoto(photoId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[88vh] overflow-y-auto bg-slate-900 border border-white/15 rounded-2xl shadow-2xl p-6 md:p-8 text-white space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <span>{language === 'id' ? 'Galeri Jurnal Foto Ekspedisi' : 'Expedition Journal & Photo Album'}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                  Firebase Cloud
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {language === 'id'
                  ? `${photos.length} momen foto diabadikan · Terintegrasi Cloud Firestore & Storage`
                  : `${photos.length} captured moments · Integrated with Cloud Firestore & Storage`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {photos.length > 0 && (
              <button
                onClick={handleSyncAll}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>
                  {isSyncing
                    ? language === 'id' ? 'Menyinkronkan...' : 'Syncing...'
                    : language === 'id' ? 'Sinkronkan Semua ke Cloud' : 'Sync All to Cloud'}
                </span>
              </button>
            )}

            <button
              onClick={onClose}
              aria-label="Close photo gallery"
              className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* User login reminder if guest */}
        {!currentUser && photos.length > 0 && (
          <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-xs text-cyan-200">
            <span className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>
                {language === 'id'
                  ? 'Masuk ke akun Firebase Anda untuk menyimpan foto ekspedisi secara permanen di Cloud Firestore & Storage.'
                  : 'Sign in to your Firebase account to permanently store expedition snapshots in Cloud Firestore & Storage.'}
              </span>
            </span>
            {onOpenAuth && (
              <button
                onClick={onOpenAuth}
                className="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold text-[11px] hover:bg-cyan-400 transition-colors shrink-0 cursor-pointer"
              >
                {language === 'id' ? 'Masuk Sekarang' : 'Sign In'}
              </button>
            )}
          </div>
        )}

        {/* Photos Grid */}
        {photos.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
              <Camera className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-slate-400">
              {language === 'id'
                ? 'Belum ada foto yang diambil.'
                : 'No virtual photos captured yet.'}
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {language === 'id'
                ? 'Gunakan ikon kamera di pojok kanan bawah saat menjelajah untuk mengambil foto pemandangan, karang, dan satwa laut!'
                : 'Use the camera icon at the bottom right while free-roaming to capture landscapes, corals, and marine life!'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {photos.map((photo) => {
              const cloudDoc = cloudSyncedMap[photo.id];
              const isEditingNotes = editingNotesId === photo.id;

              return (
                <div
                  key={photo.id}
                  className="group relative rounded-xl overflow-hidden bg-slate-950 border border-white/10 shadow-lg flex flex-col"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                    <img
                      src={cloudDoc?.imageUrl || photo.dataUrl}
                      alt={photo.locationName}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    {photo.depth < 0 && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-teal-950/80 border border-teal-500/30 text-[10px] text-teal-300 font-mono flex items-center gap-1">
                        <Waves className="w-3 h-3" />
                        <span>{Math.round(Math.abs(photo.depth))}m Depth</span>
                      </div>
                    )}
                    {cloudDoc ? (
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-[10px] text-emerald-300 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Cloud Synced</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSyncToCloud(photo)}
                        title="Upload ke Firebase Cloud"
                        disabled={isSyncing}
                        className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/80 hover:bg-cyan-900 border border-white/20 text-[10px] text-slate-200 hover:text-cyan-300 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <CloudUpload className="w-3 h-3" />
                        <span>Sync Cloud</span>
                      </button>
                    )}
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between space-y-2 bg-slate-900/90">
                    <div>
                      <h4 className="text-xs font-semibold text-white truncate">
                        {photo.locationName}
                      </h4>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        <span>{photo.timestamp}</span>
                      </span>
                    </div>

                    {/* Field Notes / CRUD Update Section */}
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-white/5 text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-slate-400 text-[10px]">
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3 text-cyan-400" />
                          <span>{language === 'id' ? 'Catatan Ekspedisi' : 'Field Note'}</span>
                        </span>
                        {!isEditingNotes && (
                          <button
                            onClick={() => {
                              setEditingNotesId(photo.id);
                              setNoteDraft(cloudDoc?.notes || '');
                            }}
                            className="text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{language === 'id' ? 'Edit' : 'Edit'}</span>
                          </button>
                        )}
                      </div>

                      {isEditingNotes ? (
                        <div className="space-y-1.5 pt-1">
                          <textarea
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder={language === 'id' ? 'Tulis catatan satwa atau karang...' : 'Enter observation notes...'}
                            rows={2}
                            className="w-full p-1.5 rounded-md bg-slate-900 border border-cyan-500/40 text-[11px] text-white outline-hidden resize-none"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => setEditingNotesId(null)}
                              className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 hover:bg-slate-700 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              onClick={() => handleSaveNotes(photo.id)}
                              className="px-2 py-0.5 rounded bg-cyan-500 text-[10px] font-semibold text-slate-950 hover:bg-cyan-400 cursor-pointer flex items-center gap-1"
                            >
                              <Save className="w-3 h-3" />
                              Simpan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-300 italic text-[11px] line-clamp-2">
                          {cloudDoc?.notes || (language === 'id' ? 'Belum ada catatan jurnal.' : 'No notes recorded.')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      <button
                        onClick={() => handleDownload(photo)}
                        title="Download photo"
                        className="flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{language === 'id' ? 'Unduh' : 'Download'}</span>
                      </button>

                      <button
                        onClick={() => handleDelete(photo.id)}
                        title="Delete photo"
                        className="text-slate-500 hover:text-rose-400 transition-colors cursor-pointer p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
