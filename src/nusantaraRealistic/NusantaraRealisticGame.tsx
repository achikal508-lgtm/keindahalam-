import React, { useState, useCallback, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  IslandZoneId,
  RealisticPlayerStats,
  RealisticRelicState,
  MiniMapState,
  NearbyInteractable,
  FruitBasketCounts,
  DestinationDistanceInfo,
  TimeOfDayMode,
  VillageDialogueState,
  NUSANTARA_MISSIONS,
  getDestinationById,
  areAllLocationMissionsComplete
} from './types';
import {
  NusantaraRealisticCanvas,
  PlayerExplorationEvent
} from './NusantaraRealisticCanvas';
import { NusantaraRealisticHUD } from './NusantaraRealisticHUD';
import { JourneyMapModal } from './JourneyMapModal';
import { LocalAssetsModal } from './LocalAssetsModal';
import { GameConceptModal } from '../nusantaraCraft/GameConceptModal';
import { VRARTechnicalModal } from '../nusantaraCraft/VRARTechnicalModal';
import {
  PlayerCloudDocument,
  DEFAULT_PLAYER_POSITION,
  initOrLoadPlayerProgress,
  savePlayerProgress,
  subscribeToPlayerProgress,
  loadLocalPlayerBackup,
  saveLocalPlayerBackup
} from '../services/firebase';

interface NusantaraRealisticGameProps {
  currentUser: User | null;
  isGuestSession: boolean;
  onOpenLoginModal: () => void;
  onLogout: () => Promise<void>;
  onSwitchToVoxel: () => void;
  onSwitchToVRTour: () => void;
  onOpenLoadingScreen?: () => void;
}

const createEmptyPlayerDoc = (username = 'Penjelajah Nusantara'): PlayerCloudDocument => ({
  username,
  score: 0,
  collectedItems: [],
  completedMissions: [],
  lastPosition: { ...DEFAULT_PLAYER_POSITION }
});

const TIME_MODES: TimeOfDayMode[] = ['auto', 'pagi', 'siang', 'sore', 'malam'];

const BALI_DEST = getDestinationById('bali');
const JATIM_DEST = getDestinationById('jawa_timur');

export const NusantaraRealisticGame: React.FC<NusantaraRealisticGameProps> = ({
  currentUser,
  isGuestSession,
  onOpenLoginModal,
  onLogout,
  onSwitchToVoxel,
  onSwitchToVRTour,
  onOpenLoadingScreen
}) => {
  const [timeOfDayMode, setTimeOfDayMode] = useState<TimeOfDayMode>('auto');
  const [teleportTarget, setTeleportTarget] = useState<{
    biome: IslandZoneId;
    mode: 'boat' | 'plane';
    nonce: number;
  } | null>(null);
  const [navigateTarget, setNavigateTarget] = useState<{ biome: IslandZoneId; nonce: number } | null>(null);
  const [activeDestinationId, setActiveDestinationId] = useState<IslandZoneId | null>('jawa_timur');
  const [triggerInteract, setTriggerInteract] = useState(0);
  const [triggerKrisPulse, setTriggerKrisPulse] = useState(0);
  const [triggerEatFruit, setTriggerEatFruit] = useState(0);
  const [triggerCallHorse, setTriggerCallHorse] = useState(0);
  const [triggerCallPinisi, setTriggerCallPinisi] = useState(0);
  const [triggerCallPlane, setTriggerCallPlane] = useState(0);
  const [triggerToggleHorseView, setTriggerToggleHorseView] = useState(0);

  const xrStarterRef = useRef<((mode: 'vr' | 'ar') => void) | null>(null);
  const shopActionsRef = useRef<{
    buyItem: (npcId: string, itemId: string) => void;
    sellFruit: (fruitType: keyof FruitBasketCounts) => void;
  } | null>(null);

  const [stats, setStats] = useState<RealisticPlayerStats>({
    health: 100,
    stamina: 100,
    oxygen: 100,
    isInWater: false,
    isUnderwater: false,
    isSailingBoat: false,
    isRidingHorse: false,
    isFlyingPlane: false,
    horseViewMode: 'first_person',
    currentBiome: 'bali',
    activeZone: 'bali',
    timeOfDayMode: 'auto',
    timeOfDayLabel: 'Fajar / Pagi',
    basketTotal: 7,
    speedKmh: 0,
    altitudeMeters: 5,
    kerisUnlocked: false,
    xrMode: 'none',
    vrSupported: false,
    arSupported: false
  });

  const [miniMap, setMiniMap] = useState<MiniMapState>({
    playerX: BALI_DEST.trailheadPosition[0],
    playerZ: BALI_DEST.trailheadPosition[1],
    yawRadians: 0,
    horseX: JATIM_DEST.position[0] + 34,
    horseZ: JATIM_DEST.position[1] + 20,
    boatX: BALI_DEST.harborBoatPosition[0],
    boatZ: BALI_DEST.harborBoatPosition[1],
    planeX: BALI_DEST.airstripPosition[0],
    planeZ: BALI_DEST.airstripPosition[1],
    isRidingHorse: false,
    isSailingBoat: false,
    isFlyingPlane: false,
    activeDestinationId: 'jawa_timur',
    activeZone: 'bali',
    relics: []
  });

  const [distances, setDistances] = useState<DestinationDistanceInfo[]>([]);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [basket, setBasket] = useState<FruitBasketCounts>({
    salak: 2,
    manggis: 2,
    rambutan: 2,
    mangga: 1,
    pisang: 0,
    durian: 0,
    nangka: 0
  });
  const [relics, setRelics] = useState<RealisticRelicState[]>([]);
  const [portalAwakened, setPortalAwakened] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'warn' } | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isVRTechOpen, setIsVRTechOpen] = useState(false);
  const [isJourneyMapOpen, setIsJourneyMapOpen] = useState(false);
  const [isLocalAssetsOpen, setIsLocalAssetsOpen] = useState(false);
  const [villageDialogue, setVillageDialogue] = useState<VillageDialogueState | null>(null);

  // Firebase Cloud Player State (`players/{userId}`)
  const [playerDoc, setPlayerDoc] = useState<PlayerCloudDocument>(() =>
    createEmptyPlayerDoc(currentUser?.displayName || 'Penjelajah Nusantara')
  );
  const playerDocRef = useRef<PlayerCloudDocument>(playerDoc);
  useEffect(() => {
    playerDocRef.current = playerDoc;
  }, [playerDoc]);

  const [restoreNonce, setRestoreNonce] = useState(0);
  const lastRestoredSessionKeyRef = useRef<string>('');
  const hasLocalMovementRef = useRef<boolean>(false);
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const handleToast = useCallback((message: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ message, tone });
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  // Keyboard shortcut [M] to toggle Peta Nusantara
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.code === 'KeyM') {
        setIsJourneyMapOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Auto-load & subscribe to Cloud Firestore `players/{userId}`
  useEffect(() => {
    let isMounted = true;
    let unsubscribeSnapshot: (() => void) | null = null;
    const sessionKey = currentUser ? `user:${currentUser.uid}` : isGuestSession ? 'guest_local' : 'anon';

    if (currentUser) {
      const displayName =
        currentUser.displayName ||
        (currentUser.isAnonymous ? 'Tamu Nusantara' : currentUser.email?.split('@')[0] || 'Penjelajah Nusantara');

      initOrLoadPlayerProgress(currentUser, displayName).then((res) => {
        if (!isMounted) return;
        const prev = playerDocRef.current;
        const mergedInit: PlayerCloudDocument = hasLocalMovementRef.current
          ? {
              ...res.data,
              score: Math.max(prev.score, res.data.score),
              collectedItems: Array.from(new Set([...prev.collectedItems, ...res.data.collectedItems])).slice(0, 60),
              completedMissions: Array.from(new Set([...prev.completedMissions, ...res.data.completedMissions])).slice(0, 40),
              lastPosition: prev.lastPosition
            }
          : res.data;
        playerDocRef.current = mergedInit;
        setPlayerDoc(mergedInit);
        if (lastRestoredSessionKeyRef.current !== sessionKey) {
          lastRestoredSessionKeyRef.current = sessionKey;
          if (!hasLocalMovementRef.current) {
            setRestoreNonce((n) => n + 1);
          }
        }
        setIsCloudConnected(!res.isOfflineFallback);
        if (res.error) {
          setDbError(res.error);
        } else {
          setDbError(null);
          if (mergedInit.score > 0 || mergedInit.completedMissions.length > 0) {
            handleToast(
              `Progres dimuat: ${mergedInit.score} Poin · ${mergedInit.completedMissions.length} Misi Selesai`,
              'success'
            );
          }
        }
      });

      unsubscribeSnapshot = subscribeToPlayerProgress(
        currentUser.uid,
        displayName,
        (cloudData) => {
          if (!isMounted) return;
          const prev = playerDocRef.current;
          const mergedDoc: PlayerCloudDocument = {
            ...cloudData,
            score: hasLocalMovementRef.current ? prev.score : Math.max(prev.score, cloudData.score),
            collectedItems: Array.from(new Set([...prev.collectedItems, ...cloudData.collectedItems])).slice(0, 60),
            completedMissions: Array.from(new Set([...prev.completedMissions, ...cloudData.completedMissions])).slice(0, 40),
            lastPosition: prev.lastPosition
          };
          playerDocRef.current = mergedDoc;
          setPlayerDoc(mergedDoc);
          setIsCloudConnected(true);
        },
        (errMsg) => {
          if (!isMounted) return;
          setIsCloudConnected(false);
          setDbError(errMsg);
        }
      );
    } else if (isGuestSession) {
      const localGuest = loadLocalPlayerBackup('guest_local', 'Penjelajah Nusantara');
      playerDocRef.current = localGuest;
      setPlayerDoc(localGuest);
      if (lastRestoredSessionKeyRef.current !== sessionKey) {
        lastRestoredSessionKeyRef.current = sessionKey;
        setRestoreNonce((n) => n + 1);
      }
      setIsCloudConnected(false);
      setDbError(null);
    } else {
      lastRestoredSessionKeyRef.current = 'anon';
      const fresh = createEmptyPlayerDoc('Penjelajah Nusantara');
      playerDocRef.current = fresh;
      setPlayerDoc(fresh);
      setIsCloudConnected(false);
    }

    return () => {
      isMounted = false;
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, [currentUser, isGuestSession, handleToast]);

  const persistProgress = useCallback(
    async (nextDoc: PlayerCloudDocument) => {
      if (currentUser) {
        const res = await savePlayerProgress(currentUser.uid, nextDoc);
        if (!res.ok && res.error) {
          setIsCloudConnected(false);
          setDbError(res.error);
        } else {
          setIsCloudConnected(true);
        }
      } else {
        saveLocalPlayerBackup('guest_local', nextDoc);
      }
    },
    [currentUser]
  );

  const handlePlayerEvent = useCallback(
    (ev: PlayerExplorationEvent) => {
      hasLocalMovementRef.current = true;
      const prev = playerDocRef.current;
      let addedScore = ev.addScore ?? 0;

      const nextItems = [...prev.collectedItems];
      if (ev.addItemId && !nextItems.includes(ev.addItemId)) {
        nextItems.push(ev.addItemId);
      }

      const nextMissions = [...prev.completedMissions];
      if (ev.completeMissionId && !nextMissions.includes(ev.completeMissionId)) {
        nextMissions.push(ev.completeMissionId);
        const missionDef = NUSANTARA_MISSIONS.find((m) => m.id === ev.completeMissionId);
        if (missionDef) {
          addedScore += missionDef.rewardScore;
          handleToast(`Misi Selesai: ${missionDef.title} (+${missionDef.rewardScore} Poin)`, 'success');
        }
      }

      if (areAllLocationMissionsComplete(nextMissions) && !nextItems.includes('keris_pusaka')) {
        nextItems.push('keris_pusaka');
      }

      const nextDoc: PlayerCloudDocument = {
        ...prev,
        score: Math.max(0, prev.score + addedScore),
        collectedItems: nextItems,
        completedMissions: nextMissions,
        lastPosition: ev.position,
        updatedAt: new Date().toISOString()
      };

      playerDocRef.current = nextDoc;
      setPlayerDoc(nextDoc);
      void persistProgress(nextDoc);
    },
    [handleToast, persistProgress]
  );

  const handlePositionSync = useCallback(
    (pos: { x: number; y: number; z: number }) => {
      hasLocalMovementRef.current = true;
      const prev = playerDocRef.current;
      const nextDoc: PlayerCloudDocument = {
        ...prev,
        lastPosition: pos,
        updatedAt: new Date().toISOString()
      };
      playerDocRef.current = nextDoc;
      setPlayerDoc(nextDoc);
      void persistProgress(nextDoc);
    },
    [persistProgress]
  );

  const handleRelicsUpdate = useCallback((updated: RealisticRelicState[], awakened: boolean) => {
    setRelics(updated);
    setPortalAwakened(awakened);
  }, []);

  const handleSelectRoute = useCallback((island: IslandZoneId) => {
    setActiveDestinationId(island);
    setNavigateTarget({ biome: island, nonce: Date.now() });
  }, []);

  const handleFastTravel = useCallback((island: IslandZoneId, mode: 'boat' | 'plane' = 'boat') => {
    setActiveDestinationId(island);
    setTeleportTarget({ biome: island, mode, nonce: Date.now() });
  }, []);

  const handleCycleTimeMode = useCallback(() => {
    setTimeOfDayMode((prev) => {
      const idx = TIME_MODES.indexOf(prev);
      return TIME_MODES[(idx + 1) % TIME_MODES.length];
    });
  }, []);

  const handleStartXR = useCallback((mode: 'vr' | 'ar') => {
    xrStarterRef.current?.(mode);
  }, []);

  const bindXRStarter = useCallback((starter: (mode: 'vr' | 'ar') => void) => {
    xrStarterRef.current = starter;
  }, []);

  const bindShopActions = useCallback(
    (actions: { buyItem: (npcId: string, itemId: string) => void; sellFruit: (fruitType: keyof FruitBasketCounts) => void }) => {
      shopActionsRef.current = actions;
    },
    []
  );

  const handleBuyShopItem = useCallback((npcId: string, itemId: string) => {
    shopActionsRef.current?.buyItem(npcId, itemId);
  }, []);

  const handleSellFruitToVendor = useCallback((fruitType: keyof FruitBasketCounts) => {
    shopActionsRef.current?.sellFruit(fruitType);
  }, []);

  const displayPlayerName =
    playerDoc.username ||
    currentUser?.displayName ||
    (isGuestSession ? 'Tamu Nusantara' : 'Penjelajah');

  const kerisUnlocked =
    stats.kerisUnlocked || areAllLocationMissionsComplete(playerDoc.completedMissions);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      <NusantaraRealisticCanvas
        timeOfDayMode={timeOfDayMode}
        teleportTarget={teleportTarget}
        navigateTarget={navigateTarget}
        activeDestinationId={activeDestinationId}
        triggerInteract={triggerInteract}
        triggerKrisPulse={triggerKrisPulse}
        triggerEatFruit={triggerEatFruit}
        triggerCallHorse={triggerCallHorse}
        triggerCallPinisi={triggerCallPinisi}
        triggerCallPlane={triggerCallPlane}
        triggerToggleHorseView={triggerToggleHorseView}
        savedProgress={playerDoc}
        restoreNonce={restoreNonce}
        currentScore={playerDoc.score}
        onBindXRStarter={bindXRStarter}
        onBindShopActions={bindShopActions}
        onStatsUpdate={setStats}
        onMiniMapUpdate={setMiniMap}
        onDistancesUpdate={setDistances}
        onNearbyChange={setNearby}
        onBasketUpdate={setBasket}
        onRelicsUpdate={handleRelicsUpdate}
        onPlayerEvent={handlePlayerEvent}
        onPositionSync={handlePositionSync}
        onOpenJourneyMap={() => setIsJourneyMapOpen(true)}
        villageDialogueNpcId={villageDialogue?.npcId ?? null}
        onVillageDialogueChange={setVillageDialogue}
        onToast={handleToast}
      />

      <NusantaraRealisticHUD
        stats={stats}
        miniMap={miniMap}
        distances={distances}
        nearby={nearby}
        basket={basket}
        relics={relics}
        portalAwakened={portalAwakened}
        toast={toast}
        score={playerDoc.score}
        completedMissions={playerDoc.completedMissions}
        collectedItems={playerDoc.collectedItems}
        playerName={displayPlayerName}
        isAuthenticated={!!currentUser || isGuestSession}
        isCloudConnected={isCloudConnected}
        dbError={dbError}
        onOpenLoginModal={onOpenLoginModal}
        onLogout={() => {
          void onLogout();
        }}
        onDismissDbError={() => setDbError(null)}
        onCycleTimeMode={handleCycleTimeMode}
        onTeleport={handleFastTravel}
        onSelectRoute={handleSelectRoute}
        onOpenJourneyMap={() => setIsJourneyMapOpen(true)}
        onInteract={() => setTriggerInteract((n) => n + 1)}
        onCallHorse={() => setTriggerCallHorse((n) => n + 1)}
        onCallPinisi={() => setTriggerCallPinisi((n) => n + 1)}
        onCallPlane={() => setTriggerCallPlane((n) => n + 1)}
        onToggleHorseView={() => setTriggerToggleHorseView((n) => n + 1)}
        onKrisPulse={() => setTriggerKrisPulse((n) => n + 1)}
        onEatFruit={() => setTriggerEatFruit((n) => n + 1)}
        onStartXR={handleStartXR}
        onSwitchToVoxel={onSwitchToVoxel}
        onSwitchToVRTour={onSwitchToVRTour}
        onOpenGallery={() => setIsGalleryOpen(true)}
        onOpenVRTech={() => setIsVRTechOpen(true)}
        onOpenLocalAssets={() => setIsLocalAssetsOpen(true)}
        onOpenLoadingScreen={onOpenLoadingScreen}
        villageDialogue={villageDialogue}
        onCloseVillageDialogue={() => setVillageDialogue(null)}
        onBuyShopItem={handleBuyShopItem}
        onSellFruitToVendor={handleSellFruitToVendor}
      />

      <JourneyMapModal
        isOpen={isJourneyMapOpen}
        playerX={miniMap.playerX}
        playerZ={miniMap.playerZ}
        horseX={miniMap.horseX}
        horseZ={miniMap.horseZ}
        boatX={miniMap.boatX}
        boatZ={miniMap.boatZ}
        planeX={miniMap.planeX}
        planeZ={miniMap.planeZ}
        currentBiome={stats.currentBiome}
        activeZone={stats.activeZone}
        activeDestinationId={activeDestinationId}
        completedMissions={playerDoc.completedMissions}
        kerisUnlocked={kerisUnlocked}
        distances={distances}
        onSelectRoute={handleSelectRoute}
        onFastTravelBoat={(island) => handleFastTravel(island, 'boat')}
        onFastTravelPlane={(island) => handleFastTravel(island, 'plane')}
        onClose={() => setIsJourneyMapOpen(false)}
      />

      <GameConceptModal
        isOpen={isGalleryOpen}
        initialTab="ue5_pov"
        onClose={() => setIsGalleryOpen(false)}
      />

      <VRARTechnicalModal
        isOpen={isVRTechOpen}
        onClose={() => setIsVRTechOpen(false)}
      />

      <LocalAssetsModal
        isOpen={isLocalAssetsOpen}
        onClose={() => setIsLocalAssetsOpen(false)}
      />
    </div>
  );
};
