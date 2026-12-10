import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RAJA_AMPAT_SCENES } from './data/rajaAmpatScenes';
import { Scene, Hotspot, TourMode, Language, MovementStyle, PlayerLocomotionState, CapturedPhoto, InspectableEntity, FreeRoamLocation } from './types/tour';
import { VRCanvas } from './components/VRCanvas';
import { FreeRoamCanvas } from './components/FreeRoamCanvas';
import { FreeRoamHUD } from './components/FreeRoamHUD';
import { TopNavigation } from './components/TopNavigation';
import { HotspotModal } from './components/HotspotModal';
import { EntityInspectModal } from './components/EntityInspectModal';
import { PhotoGalleryModal } from './components/PhotoGalleryModal';
import { GuidedTourHUD } from './components/GuidedTourHUD';
import { Minimap } from './components/Minimap';
import { DiveTransition } from './components/DiveTransition';
import { PledgeModal } from './components/PledgeModal';
import { AuthModal } from './components/AuthModal';
import { MissionsModal } from './components/MissionsModal';
import { MissionTrackerHUD } from './components/MissionTrackerHUD';
import { LoadingScreen } from './components/LoadingScreen';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { PlayStoreCoverModal } from './components/PlayStoreCoverModal';
import { VisualArtStudioModal } from './components/VisualArtStudioModal';
import { NusantaraCraftGame } from './nusantaraCraft/NusantaraCraftGame';
import { NusantaraRealisticGame } from './nusantaraRealistic/NusantaraRealisticGame';
import { VFXSettings, DEFAULT_VFX_SETTINGS } from './types/visualArt';
import { RAJA_AMPAT_MISSIONS } from './data/missionsData';
import { TourismMission, UserMissionState } from './types/tour';
import { soundEngine } from './services/soundEngine';
import { onAuthChange, saveMissionProgressToCloud, fetchUserMissions, logoutUser } from './services/firebase';
import { NusantaraLoginOverlay } from './components/NusantaraLoginOverlay';
import { User } from 'firebase/auth';
import { Waves, Play, Footprints, Camera, Glasses, Sparkles, Compass } from 'lucide-react';

export default function App() {
  const [activeExperience, setActiveExperience] = useState<
    'nusantara_realistis' | 'nusantara_craft' | 'raja_ampat_vr'
  >('nusantara_realistis');
  // Mode: Default to 'free_roam' as requested by the user!
  const [tourMode, setTourMode] = useState<TourMode>('free_roam');
  const [currentSceneIndex, setCurrentSceneIndex] = useState<number>(0);
  const [language, setLanguage] = useState<Language>('id');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [headingDegrees, setHeadingDegrees] = useState<number>(180);

  // Free-Roam 3D Locomotion State
  const [movementStyle, setMovementStyle] = useState<MovementStyle>('smooth');
  const [locomotionState, setLocomotionState] = useState<PlayerLocomotionState>('walking');
  const [currentDepth, setCurrentDepth] = useState<number>(0);
  const [isMaskEquipped, setIsMaskEquipped] = useState<boolean>(false);

  // In-Game Virtual Camera State
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [snapPhotoTrigger, setSnapPhotoTrigger] = useState<number>(0);
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);

  // Interactive Inspection Modal
  const [selectedEntity, setSelectedEntity] = useState<InspectableEntity | null>(null);
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);

  // Teleportation & Destination
  const [teleportTargetCoords, setTeleportTargetCoords] = useState<[number, number, number] | null>(null);
  const [virtualJoystickVector, setVirtualJoystickVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lookDeltaVector, setLookDeltaVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);

  // Guided Tour progress state (for 360 mode)
  const [tourTimeElapsed, setTourTimeElapsed] = useState<number>(0);
  const [isTourPaused, setIsTourPaused] = useState<boolean>(false);
  const [targetYawPitch, setTargetYawPitch] = useState<{ yaw: number; pitch: number } | null>(null);

  // Transition state
  const [transitionState, setTransitionState] = useState<{
    isActive: boolean;
    type: 'dive' | 'surface';
    pendingSceneId: string;
  }>({
    isActive: false,
    type: 'dive',
    pendingSceneId: ''
  });

  const [isPledgeModalOpen, setIsPledgeModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isMissionsModalOpen, setIsMissionsModalOpen] = useState<boolean>(false);
  const [isPrivacyPolicyOpen, setIsPrivacyPolicyOpen] = useState<boolean>(false);
  const [isPlayStoreKitOpen, setIsPlayStoreKitOpen] = useState<boolean>(false);
  const [isVisualArtStudioOpen, setIsVisualArtStudioOpen] = useState<boolean>(false);
  const [vfxSettings, setVfxSettings] = useState<VFXSettings>(DEFAULT_VFX_SETTINGS);
  const [isAppLoading, setIsAppLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isGuestSession, setIsGuestSession] = useState<boolean>(false);
  const [isNusantaraLoginOpen, setIsNusantaraLoginOpen] = useState<boolean>(true);
  const [showWelcomeIntro, setShowWelcomeIntro] = useState<boolean>(false);

  // Tourism Missions State (initialized from localStorage with cloud sync)
  const [userMissions, setUserMissions] = useState<{ [missionId: string]: UserMissionState }>(() => {
    try {
      const saved = localStorage.getItem('raja_ampat_missions_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {};
  });
  const [recentCompletedMission, setRecentCompletedMission] = useState<TourismMission | null>(null);

  // Listen to Firebase Auth state & sync missions
  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      setCurrentUser(user);
      if (user) {
        setIsGuestSession(false);
        setIsNusantaraLoginOpen(false);
        fetchUserMissions(user.uid)
          .then((cloudMissions) => {
            if (cloudMissions && cloudMissions.length > 0) {
              setUserMissions((prev) => {
                const merged = { ...prev };
                cloudMissions.forEach((cm) => {
                  merged[cm.missionId] = {
                    missionId: cm.missionId,
                    currentCount: cm.currentCount,
                    isCompleted: cm.isCompleted,
                    completedAt: cm.completedAt,
                    syncedToCloud: true
                  };
                });
                try {
                  localStorage.setItem('raja_ampat_missions_v1', JSON.stringify(merged));
                } catch (e) {}
                return merged;
              });
            }
          })
          .catch((e) => console.warn('Could not fetch cloud missions:', e));
      }
    });
    return () => unsubscribe();
  }, []);

  // Complete a mission and trigger celebration & cloud saving
  const completeMission = useCallback((missionId: string) => {
    const missionDef = RAJA_AMPAT_MISSIONS.find((m) => m.id === missionId);
    if (!missionDef) return;

    setUserMissions((prev) => {
      if (prev[missionId]?.isCompleted) return prev; // already done

      const updated: UserMissionState = {
        missionId,
        currentCount: 1,
        isCompleted: true,
        completedAt: new Date().toISOString(),
        syncedToCloud: !!currentUser
      };

      const newMap = { ...prev, [missionId]: updated };
      try {
        localStorage.setItem('raja_ampat_missions_v1', JSON.stringify(newMap));
      } catch (e) {}

      soundEngine.playChime();
      setRecentCompletedMission(missionDef);

      if (currentUser) {
        saveMissionProgressToCloud(currentUser.uid, missionId, {
          title: missionDef.title.id,
          isCompleted: true,
          currentCount: 1,
          xpReward: missionDef.xpReward,
          completedAt: updated.completedAt
        }).catch((err) => console.warn('Could not sync mission to Firestore:', err));
      }

      return newMap;
    });
  }, [currentUser]);

  const currentScene = RAJA_AMPAT_SCENES[currentSceneIndex];
  const totalTourDuration = RAJA_AMPAT_SCENES.reduce((acc, sc) => acc + sc.durationSeconds, 0);

  // Sync sound engine underwater mode with current locomotion state
  useEffect(() => {
    if (tourMode === 'free_roam') {
      soundEngine.setUnderwaterMode(locomotionState === 'diving');
    } else {
      soundEngine.setUnderwaterMode(currentScene.type === 'underwater');
    }
  }, [tourMode, locomotionState, currentScene.type]);

  // Handle scene change for 360 mode
  const handleSceneChange = useCallback((targetSceneId: string) => {
    if (targetSceneId === 'pledge-modal') {
      setIsPledgeModalOpen(true);
      return;
    }

    const targetIdx = RAJA_AMPAT_SCENES.findIndex((s) => s.id === targetSceneId);
    if (targetIdx === -1) return;

    const targetScene = RAJA_AMPAT_SCENES[targetIdx];
    const isTransitioningToUnderwater = currentScene.type === 'surface' && targetScene.type === 'underwater';
    const isTransitioningToSurface = currentScene.type === 'underwater' && targetScene.type === 'surface';

    if (isTransitioningToUnderwater) {
      soundEngine.playDiveSplashSound();
      setTransitionState({
        isActive: true,
        type: 'dive',
        pendingSceneId: targetSceneId
      });
    } else if (isTransitioningToSurface) {
      soundEngine.playDiveSplashSound();
      setTransitionState({
        isActive: true,
        type: 'surface',
        pendingSceneId: targetSceneId
      });
    } else {
      soundEngine.playClickSound();
      setCurrentSceneIndex(targetIdx);
      setTargetYawPitch(null);
    }
  }, [currentScene.type]);

  // Photo Capture Callback
  const handlePhotoSnapped = (dataUrl: string, locationName: string, depth: number) => {
    const newPhoto: CapturedPhoto = {
      id: `${Date.now()}`,
      dataUrl,
      locationName,
      timestamp: new Date().toLocaleTimeString(language === 'id' ? 'id-ID' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      depth
    };
    setCapturedPhotos((prev) => [newPhoto, ...prev]);

    // Check mission objective: photograph marine life or dive photo
    if (depth < -1 || locationName.toLowerCase().includes('bawah laut') || locationName.toLowerCase().includes('manta')) {
      completeMission('mission_manta_photo');
    }
  };

  const handleDeletePhoto = (id: string) => {
    setCapturedPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  // Quick Travel Destination Selection in Free-Roam
  const handleSelectFreeRoamLocation = (location: FreeRoamLocation) => {
    soundEngine.playTeleportSound();
    setTeleportTargetCoords(location.position);
    if (location.state === 'diving') {
      setIsMaskEquipped(true);
    }
  };

  // Toggle Mode between Free-Roam 3D and 360 Panorama
  const handleToggleTourMode = () => {
    soundEngine.playClickSound();
    setTourMode((prev) => (prev === 'free_roam' ? 'explore' : 'free_roam'));
  };

  const handleToggleVRMode = () => {
    soundEngine.playClickSound();
    setTourMode((prev) => (prev === 'stereo_vr' ? 'free_roam' : 'stereo_vr'));
  };

  const handleToggleMute = () => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleLanguage = () => {
    soundEngine.playClickSound();
    setLanguage((prev) => (prev === 'id' ? 'en' : 'id'));
  };

  const handleStartExperience = () => {
    setShowWelcomeIntro(false);
    soundEngine.startAudio();
  };

  const handleNusantaraLogout = useCallback(async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.warn('Logout Firebase error:', err);
    }
    setCurrentUser(null);
    setIsGuestSession(false);
    setIsNusantaraLoginOpen(true);
  }, []);

  return (
    <>
      {activeExperience === 'nusantara_realistis' ? (
        <NusantaraRealisticGame
          currentUser={currentUser}
          isGuestSession={isGuestSession}
          onOpenLoginModal={() => setIsNusantaraLoginOpen(true)}
          onLogout={handleNusantaraLogout}
          onSwitchToVoxel={() => setActiveExperience('nusantara_craft')}
          onSwitchToVRTour={() => {
            setTourMode('explore');
            setActiveExperience('raja_ampat_vr');
          }}
          onOpenLoadingScreen={() => setIsAppLoading(true)}
        />
      ) : activeExperience === 'nusantara_craft' ? (
        <NusantaraCraftGame
          onSwitchToVRTour={() => {
            setTourMode('explore');
            setActiveExperience('raja_ampat_vr');
          }}
          onSwitchToRealistic={() => setActiveExperience('nusantara_realistis')}
        />
      ) : (
        <main className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans">
      {/* 1. FREE-ROAM 3D REAL-TIME INTERACTIVE WORLD */}
      {tourMode === 'free_roam' && (
        <>
          <FreeRoamCanvas
            movementStyle={movementStyle}
            isMaskEquipped={isMaskEquipped}
            isCameraViewfinderActive={isCameraActive}
            language={language}
            onInspectEntity={(entity) => {
              setSelectedEntity(entity);
              // Mission: Coral Research
              if (entity.id === 'coral_bommie' || entity.id === 'giant_clam') {
                completeMission('mission_coral_research');
              }
              // Mission: Turtle Spotter
              if (entity.id === 'hawksbill_turtle') {
                completeMission('mission_turtle_spotter');
              }
              // Mission: Cultural Sasi Longboat
              if (entity.id === 'traditional_longboat') {
                completeMission('mission_cultural_sasi');
              }
            }}
            onLocomotionStateChange={(state, depth) => {
              setLocomotionState(state);
              setCurrentDepth(depth);
              // Mission: Pianemo Karst Summit climb (height > 22 meters)
              if (depth > 22) {
                completeMission('mission_pianemo_summit');
              }
            }}
            onPhotoSnapped={handlePhotoSnapped}
            snapPhotoTrigger={snapPhotoTrigger}
            teleportTargetCoords={teleportTargetCoords}
            onTeleportComplete={() => setTeleportTargetCoords(null)}
            isVirtualJoystickActive={virtualJoystickVector.x !== 0 || virtualJoystickVector.y !== 0}
            joystickVector={virtualJoystickVector}
            lookDeltaVector={lookDeltaVector}
            isPointerLockActive={isPointerLocked}
            onPointerLockChange={(locked) => setIsPointerLocked(locked)}
            vfxSettings={vfxSettings}
          />

          <FreeRoamHUD
            locomotionState={locomotionState}
            currentDepth={currentDepth}
            movementStyle={movementStyle}
            isMaskEquipped={isMaskEquipped}
            isCameraActive={isCameraActive}
            photoCount={capturedPhotos.length}
            language={language}
            onToggleMovementStyle={() => {
              soundEngine.playClickSound();
              setMovementStyle((prev) => (prev === 'smooth' ? 'teleport' : 'smooth'));
            }}
            onToggleMask={() => setIsMaskEquipped(!isMaskEquipped)}
            onToggleCamera={() => setIsCameraActive(!isCameraActive)}
            onSnapPhoto={() => setSnapPhotoTrigger((prev) => prev + 1)}
            onOpenGallery={() => setIsGalleryOpen(true)}
            onSelectLocation={handleSelectFreeRoamLocation}
            onVirtualJoystickMove={(vec) => setVirtualJoystickVector(vec)}
            onLookDelta={(delta) => setLookDeltaVector(delta)}
            isPointerLocked={isPointerLocked}
            onTogglePointerLock={() => setIsPointerLocked(!isPointerLocked)}
          />
        </>
      )}

      {/* 2. 360° PANORAMIC VR CANOPY VIEW (When Toggled) */}
      {tourMode !== 'free_roam' && (
        <>
          <VRCanvas
            currentScene={currentScene}
            targetYawPitch={targetYawPitch}
            mode={tourMode}
            language={language}
            onSelectHotspot={(hs) => {
              soundEngine.playClickSound();
              setSelectedHotspot(hs);
            }}
            onSceneChangeRequested={handleSceneChange}
            onHeadingChange={setHeadingDegrees}
            isAutoRotating={tourMode === 'guided'}
          />

          {tourMode !== 'stereo_vr' && (
            <Minimap
              scenes={RAJA_AMPAT_SCENES}
              activeSceneId={currentScene.id}
              headingDegrees={headingDegrees}
              language={language}
              onSelectScene={handleSceneChange}
            />
          )}

          {tourMode !== 'stereo_vr' && (
            <GuidedTourHUD
              currentScene={currentScene}
              tourMode={tourMode}
              language={language}
              tourProgressPercent={Math.min(100, (tourTimeElapsed / totalTourDuration) * 100)}
              isTourPaused={isTourPaused}
              onTogglePause={() => setIsTourPaused(!isTourPaused)}
              onPrevScene={() => {
                if (currentSceneIndex > 0) {
                  handleSceneChange(RAJA_AMPAT_SCENES[currentSceneIndex - 1].id);
                }
              }}
              onNextScene={() => {
                if (currentSceneIndex < RAJA_AMPAT_SCENES.length - 1) {
                  handleSceneChange(RAJA_AMPAT_SCENES[currentSceneIndex + 1].id);
                }
              }}
              onActionPromptClick={(targetId) => handleSceneChange(targetId)}
              onResetView={() => {
                setTargetYawPitch({
                  yaw: currentScene.initialYaw,
                  pitch: currentScene.initialPitch
                });
              }}
            />
          )}

          <DiveTransition
            isActive={transitionState.isActive}
            type={transitionState.type}
            language={language}
            onTransitionComplete={() => {
              const targetIdx = RAJA_AMPAT_SCENES.findIndex((s) => s.id === transitionState.pendingSceneId);
              if (targetIdx !== -1) setCurrentSceneIndex(targetIdx);
              setTransitionState({ isActive: false, type: 'dive', pendingSceneId: '' });
            }}
          />
        </>
      )}

      {/* Top Bar Navigation Contract */}
      <TopNavigation
        scenes={RAJA_AMPAT_SCENES}
        activeSceneId={currentScene.id}
        tourMode={tourMode}
        language={language}
        isMuted={isMuted}
        currentUser={currentUser}
        completedMissionsCount={Object.values(userMissions).filter((m) => m.isCompleted).length}
        onSelectScene={(sceneId) => {
          setTourMode('explore');
          handleSceneChange(sceneId);
        }}
        onToggleTourMode={handleToggleTourMode}
        onToggleVRMode={handleToggleVRMode}
        onToggleMute={handleToggleMute}
        onToggleLanguage={handleToggleLanguage}
        onOpenPledge={() => setIsPledgeModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenMissions={() => setIsMissionsModalOpen(true)}
        onOpenPrivacy={() => setIsPrivacyPolicyOpen(true)}
        onOpenPlayStoreKit={() => setIsPlayStoreKitOpen(true)}
        onOpenLoadingScreen={() => setIsAppLoading(true)}
        onOpenVisualStudio={() => setIsVisualArtStudioOpen(true)}
        onOpenNusantaraCraft={() => setActiveExperience('nusantara_craft')}
        onOpenNusantaraRealistic={() => setActiveExperience('nusantara_realistis')}
      />

      {/* Floating In-Game Quest Tracker HUD & Achievement Toasts */}
      <MissionTrackerHUD
        userMissions={userMissions}
        language={language}
        onOpenMissionsModal={() => setIsMissionsModalOpen(true)}
        recentCompletedMission={recentCompletedMission}
        onDismissToast={() => setRecentCompletedMission(null)}
        onQuickTravel={(coords) => {
          soundEngine.playTeleportSound();
          setTeleportTargetCoords(coords);
          if (coords[1] < -2) setIsMaskEquipped(true);
        }}
      />

      {/* Tourism Quests & Eco-Challenges Modal */}
      <MissionsModal
        isOpen={isMissionsModalOpen}
        userMissions={userMissions}
        language={language}
        currentUser={currentUser}
        onClose={() => setIsMissionsModalOpen(false)}
        onQuickTravel={(coords) => {
          soundEngine.playTeleportSound();
          setTeleportTargetCoords(coords);
          if (coords[1] < -2) setIsMaskEquipped(true);
        }}
        onOpenPledge={() => setIsPledgeModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Inspectable 3D Wildlife & Cultural Object Modal */}
      <EntityInspectModal
        entity={selectedEntity}
        language={language}
        onClose={() => setSelectedEntity(null)}
      />

      {/* 360 Hotspot Modal */}
      <HotspotModal
        hotspot={selectedHotspot}
        language={language}
        onClose={() => setSelectedHotspot(null)}
      />

      {/* Photo Album Gallery Modal with Firebase Cloud Sync */}
      <PhotoGalleryModal
        isOpen={isGalleryOpen}
        photos={capturedPhotos}
        language={language}
        currentUser={currentUser}
        onClose={() => setIsGalleryOpen(false)}
        onDeletePhoto={handleDeletePhoto}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Digital Marine Conservation Pledge Modal with Cloud Firestore */}
      <PledgeModal
        isOpen={isPledgeModalOpen}
        currentUser={currentUser}
        language={language}
        onClose={() => setIsPledgeModalOpen(false)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onPledgeSigned={() => completeMission('mission_conservation_pledge')}
      />

      {/* Firebase Cloud Authentication & Profile Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        currentUser={currentUser}
        language={language}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* Dedicated Privacy Policy & Data Protection Modal */}
      <PrivacyPolicyModal
        isOpen={isPrivacyPolicyOpen}
        language={language}
        onClose={() => setIsPrivacyPolicyOpen(false)}
      />

      {/* Google Play Store Cover & Media Kit Modal */}
      <PlayStoreCoverModal
        isOpen={isPlayStoreKitOpen}
        language={language}
        onClose={() => setIsPlayStoreKitOpen(false)}
      />

      {/* Visual Art Direction, Color Palette & VFX Studio Modal */}
      <VisualArtStudioModal
        isOpen={isVisualArtStudioOpen}
        language={language}
        vfxSettings={vfxSettings}
        onUpdateVFXSettings={setVfxSettings}
        onClose={() => setIsVisualArtStudioOpen(false)}
      />

      {/* Welcome Onboard Free-Roam Intro Screen */}
      {showWelcomeIntro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full max-w-xl bg-slate-900/95 border border-cyan-500/30 rounded-3xl shadow-2xl p-6 md:p-8 text-white space-y-6 text-center">
            <div className="inline-flex p-3 rounded-2xl bg-cyan-500/10 text-cyan-300 ring-1 ring-cyan-500/30">
              <Footprints className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                {language === 'id' ? 'Eksplorasi Bebas 3D Virtual Reality' : '3D Free-Roam Virtual Reality'}
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Raja Ampat: Free-Roam 3D
              </h1>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
                {language === 'id'
                  ? 'Jelajahi pantai pasir putih, telusuri dermaga kayu Arborek, daki tangga bukit karst Pianemo, berenang di permukaan laut, dan kenakan masker selam untuk menyelam bebas 6-DOF bersama pari manta raksasa dan penyu sisik.'
                  : 'Walk freely across sandy shores, wander Arborek wooden jetty, climb Pianemo karst peak, swim across turquoise waters, and equip your dive mask to plunge 6-DOF into flourishing coral reefs alongside oceanic mantas and sea turtles.'}
              </p>
            </div>

            {/* Quick feature highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left text-xs bg-slate-950/50 p-3 rounded-2xl border border-white/5">
              <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                <span className="font-semibold text-cyan-300 block">🧭 Misi Wisata</span>
                <span className="text-[11px] text-slate-400 block">
                  {language === 'id' ? '13 Tantangan & Lencana' : '13 Eco-Quests & Badges'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                <span className="font-semibold text-teal-300 block">🚶 Free-Roam 3D</span>
                <span className="text-[11px] text-slate-400 block">
                  {language === 'id' ? 'WASD & Teleport' : 'WASD & Teleport'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                <span className="font-semibold text-emerald-300 block">🤿 Masker Selam</span>
                <span className="text-[11px] text-slate-400 block">
                  {language === 'id' ? 'Selam Bebas 6-DOF' : '6-DOF Free Dive'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
                <span className="font-semibold text-amber-300 block">📸 Kamera VR</span>
                <span className="text-[11px] text-slate-400 block">
                  {language === 'id' ? 'Foto & Cloud Sync' : 'Photo & Cloud Sync'}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={handleStartExperience}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-950 font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{language === 'id' ? 'Mulai Jelajah Bebas 3D' : 'Enter 3D Free-Roam'}</span>
              </button>

              <button
                onClick={() => setLanguage((prev) => (prev === 'id' ? 'en' : 'id'))}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                {language === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
              </button>

              <button
                onClick={() => setIsPlayStoreKitOpen(true)}
                className="text-xs text-emerald-300 hover:text-emerald-200 underline font-semibold cursor-pointer"
              >
                {language === 'id' ? 'Play Store Cover & Kit' : 'Play Store Assets'}
              </button>

              <button
                onClick={() => setIsPrivacyPolicyOpen(true)}
                className="text-xs text-slate-400 hover:text-cyan-300 underline font-medium cursor-pointer"
              >
                {language === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'}
              </button>
            </div>
          </div>
        </div>
      )}

        </main>
      )}

      {/* Interactive Loading Screen across Realistic, Voxel & VR modes */}
      {isAppLoading && (
        <LoadingScreen
          isLoading={isAppLoading}
          language={language}
          onFinishedLoading={() => {
            setIsAppLoading(false);
            soundEngine.startAudio();
          }}
          onToggleLanguage={() => setLanguage((prev) => (prev === 'id' ? 'en' : 'id'))}
        />
      )}

      {/* Nusantara Authentication Overlay (Google, Email/Password, Guest) */}
      {activeExperience === 'nusantara_realistis' && !isAppLoading && (
        <NusantaraLoginOverlay
          isOpen={isNusantaraLoginOpen}
          canDismiss={!!currentUser || isGuestSession}
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            setIsGuestSession(false);
            setIsNusantaraLoginOpen(false);
            soundEngine.startAudio();
          }}
          onContinueLocalGuest={() => {
            setIsGuestSession(true);
            setIsNusantaraLoginOpen(false);
            soundEngine.startAudio();
          }}
          onClose={() => setIsNusantaraLoginOpen(false)}
        />
      )}
    </>
  );
}
