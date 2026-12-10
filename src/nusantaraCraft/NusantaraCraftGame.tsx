import React, { useState, useCallback, useRef } from 'react';
import { BiomeId, BlockType, SurvivalStats, InventoryCounts, BiomeMissionState } from './types';
import { NusantaraCraftCanvas, NusantaraCraftAction } from './NusantaraCraftCanvas';
import { NusantaraCraftHUD } from './NusantaraCraftHUD';
import { GameConceptModal } from './GameConceptModal';
import { VRARTechnicalModal } from './VRARTechnicalModal';

interface NusantaraCraftGameProps {
  onSwitchToVRTour: () => void;
  onSwitchToRealistic?: () => void;
}

export const NusantaraCraftGame: React.FC<NusantaraCraftGameProps> = ({
  onSwitchToVRTour,
  onSwitchToRealistic
}) => {
  const [selectedBlock, setSelectedBlock] = useState<BlockType>('wood_ulin');
  const [timeOfDay, setTimeOfDay] = useState<'morning' | 'night'>('morning');
  const [teleportBiome, setTeleportBiome] = useState<{ biome: BiomeId; nonce: number } | null>(null);
  const [craftAction, setCraftAction] = useState<NusantaraCraftAction | null>(null);

  const [triggerMine, setTriggerMine] = useState(0);
  const [triggerPlace, setTriggerPlace] = useState(0);
  const [triggerJump, setTriggerJump] = useState(0);
  const [triggerInteract, setTriggerInteract] = useState(0);

  const [currentBiome, setCurrentBiome] = useState<BiomeId>('garuda_center');
  const [stats, setStats] = useState<SurvivalStats>({
    health: 100,
    hunger: 92,
    stamina: 100,
    oxygen: 100,
    temperature: 26,
    isInWater: false,
    isUnderwater: false,
    isNearCampfire: false,
    isInsideShelter: false,
    hasBoatEquipped: false,
    isOnBoat: false,
    isSandstormActive: false
  });
  const [inventory, setInventory] = useState<InventoryCounts>({});
  const [missions, setMissions] = useState<BiomeMissionState[]>([]);
  const [garudaUnlocked, setGarudaUnlocked] = useState(false);
  const [targetBlockInfo, setTargetBlockInfo] = useState<{ blockType: BlockType; name: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; tone: 'info' | 'success' | 'warn' } | null>(null);
  const [isConceptOpen, setIsConceptOpen] = useState(false);
  const [isVRTechOpen, setIsVRTechOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<'ue5_pov' | 'poster' | 'konsep'>('ue5_pov');

  const toastTimerRef = useRef<number | null>(null);

  const handleToast = useCallback((text: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToastMessage({ text, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4200);
  }, []);

  const handleStatsUpdate = useCallback((newStats: SurvivalStats, biome: BiomeId) => {
    setStats(newStats);
    setCurrentBiome(biome);
  }, []);

  const handleMissionsUpdate = useCallback((updatedMissions: BiomeMissionState[], isUnlocked: boolean) => {
    setMissions(updatedMissions);
    setGarudaUnlocked(isUnlocked);
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      <NusantaraCraftCanvas
        selectedBlock={selectedBlock}
        timeOfDay={timeOfDay}
        teleportBiome={teleportBiome}
        craftAction={craftAction}
        joystickVector={{ x: 0, y: 0 }}
        lookDelta={{ x: 0, y: 0 }}
        triggerMine={triggerMine}
        triggerPlace={triggerPlace}
        triggerJump={triggerJump}
        triggerInteract={triggerInteract}
        onStatsUpdate={handleStatsUpdate}
        onInventoryUpdate={setInventory}
        onMissionsUpdate={handleMissionsUpdate}
        onTargetBlockChange={setTargetBlockInfo}
        onToastMessage={handleToast}
      />

      <NusantaraCraftHUD
        stats={stats}
        currentBiome={currentBiome}
        inventory={inventory}
        selectedBlock={selectedBlock}
        missions={missions}
        garudaUnlocked={garudaUnlocked}
        timeOfDay={timeOfDay}
        targetBlockInfo={targetBlockInfo}
        toastMessage={toastMessage}
        onSelectBlock={setSelectedBlock}
        onToggleTimeOfDay={() => setTimeOfDay((t) => (t === 'morning' ? 'night' : 'morning'))}
        onTeleportBiome={(biome) => setTeleportBiome({ biome, nonce: Date.now() })}
        onPerformCraft={(type) => setCraftAction({ type, id: Date.now() })}
        onMine={() => setTriggerMine((n) => n + 1)}
        onPlace={() => setTriggerPlace((n) => n + 1)}
        onJump={() => setTriggerJump((n) => n + 1)}
        onInteract={() => setTriggerInteract((n) => n + 1)}
        onOpenPosterModal={() => {
          setModalInitialTab('ue5_pov');
          setIsConceptOpen(true);
        }}
        onOpenConceptModal={() => {
          setModalInitialTab('konsep');
          setIsConceptOpen(true);
        }}
        onOpenVRTechModal={() => setIsVRTechOpen(true)}
        onSwitchToVRTour={onSwitchToVRTour}
        onSwitchToRealistic={onSwitchToRealistic}
      />

      <GameConceptModal
        isOpen={isConceptOpen}
        initialTab={modalInitialTab}
        onClose={() => setIsConceptOpen(false)}
      />

      <VRARTechnicalModal
        isOpen={isVRTechOpen}
        onClose={() => setIsVRTechOpen(false)}
      />
    </div>
  );
};
