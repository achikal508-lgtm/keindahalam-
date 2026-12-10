import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { buildRajaAmpatWorld, WorldCollisionData } from '../services/freeRoamWorldBuilder';
import { createWildlifeSystem } from '../services/wildlifeController';
import { InspectableEntity, Language, MovementStyle, PlayerLocomotionState } from '../types/tour';
import { INSPECTABLE_ENTITIES } from '../data/freeRoamData';
import { soundEngine } from '../services/soundEngine';
import { VFXSettings } from '../types/visualArt';

interface FreeRoamCanvasProps {
  movementStyle: MovementStyle;
  isMaskEquipped: boolean;
  isCameraViewfinderActive: boolean;
  language: Language;
  onInspectEntity: (entity: InspectableEntity) => void;
  onLocomotionStateChange: (state: PlayerLocomotionState, depth: number) => void;
  onPhotoSnapped?: (dataUrl: string, locationName: string, depth: number) => void;
  snapPhotoTrigger?: number;
  teleportTargetCoords?: [number, number, number] | null;
  onTeleportComplete?: () => void;
  isVirtualJoystickActive?: boolean;
  joystickVector?: { x: number; y: number };
  lookDeltaVector?: { x: number; y: number }; // From on-screen look controls
  isPointerLockActive?: boolean;
  onPointerLockChange?: (isLocked: boolean) => void;
  trackedMissionCoords?: [number, number, number] | null;
  trackedMissionTitle?: string;
  onPlayerPositionUpdate?: (coords: [number, number, number]) => void;
  onArriveAtMissionWaypoint?: (coords: [number, number, number]) => void;
  vfxSettings?: VFXSettings;
}

export const FreeRoamCanvas: React.FC<FreeRoamCanvasProps> = ({
  movementStyle,
  isMaskEquipped,
  isCameraViewfinderActive,
  language,
  onInspectEntity,
  onLocomotionStateChange,
  onPhotoSnapped,
  snapPhotoTrigger,
  teleportTargetCoords,
  onTeleportComplete,
  isVirtualJoystickActive = false,
  joystickVector = { x: 0, y: 0 },
  lookDeltaVector = { x: 0, y: 0 },
  isPointerLockActive = false,
  onPointerLockChange,
  trackedMissionCoords,
  trackedMissionTitle,
  onPlayerPositionUpdate,
  onArriveAtMissionWaypoint,
  vfxSettings
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Three.js instances
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const collisionRef = useRef<WorldCollisionData | null>(null);
  const interactiveObjectsRef = useRef<THREE.Object3D[]>([]);

  // Player position and kinematics
  const playerPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 3.9, 50)); // Starting on wooden jetty
  const playerVelocityRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const cameraEulerRef = useRef<THREE.Euler>(new THREE.Euler(0, Math.PI, 0, 'YXZ'));
  const isSprintingRef = useRef<boolean>(false);
  const locomotionStateRef = useRef<PlayerLocomotionState>('walking');

  // Input states
  const keysPressedRef = useRef<{ [key: string]: boolean }>({});
  const isMouseDownRef = useRef<boolean>(false);
  const prevMousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Raycaster & interaction
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseScreenCoordsRef = useRef<THREE.Vector2>(new THREE.Vector2(0, 0));
  const hoveredEntityRef = useRef<InspectableEntity | null>(null);
  const [hoveredEntity, setHoveredEntity] = useState<InspectableEntity | null>(null);

  // Teleportation pointer visualization
  const teleportRingRef = useRef<THREE.Mesh | null>(null);
  const [teleportTargetPos, setTeleportTargetPos] = useState<THREE.Vector3 | null>(null);

  // Footstep audio timing
  const lastFootstepTimeRef = useRef<number>(0);

  // Motion sickness vignette factor
  const [vignetteIntensity, setVignetteIntensity] = useState<number>(0);
  const [boundaryWarning, setBoundaryWarning] = useState<boolean>(false);

  // External look vector ref
  const lookDeltaVectorRef = useRef<{ x: number; y: number }>(lookDeltaVector);
  useEffect(() => {
    lookDeltaVectorRef.current = lookDeltaVector;
  }, [lookDeltaVector]);

  // Mission Beacon and Tracking Refs
  const missionBeaconRef = useRef<THREE.Group | null>(null);
  const diamondMarkerRef = useRef<THREE.Mesh | null>(null);
  const beaconRingRef = useRef<THREE.Mesh | null>(null);
  const beaconRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const trackedCoordsRef = useRef<[number, number, number] | null>(trackedMissionCoords || null);
  const onPlayerPosUpdateRef = useRef(onPlayerPositionUpdate);
  const onArriveWaypointRef = useRef(onArriveAtMissionWaypoint);
  const lastPosReportTickRef = useRef<number>(0);

  useEffect(() => {
    trackedCoordsRef.current = trackedMissionCoords || null;
  }, [trackedMissionCoords]);

  useEffect(() => {
    onPlayerPosUpdateRef.current = onPlayerPositionUpdate;
  }, [onPlayerPositionUpdate]);

  useEffect(() => {
    onArriveWaypointRef.current = onArriveAtMissionWaypoint;
  }, [onArriveAtMissionWaypoint]);

  // Pointer lock change handler
  useEffect(() => {
    const handlePointerLockChange = () => {
      const isLocked = document.pointerLockElement === containerRef.current;
      if (onPointerLockChange) onPointerLockChange(isLocked);
    };
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
    };
  }, [onPointerLockChange]);

  // Request / Exit pointer lock when prop toggles
  useEffect(() => {
    if (containerRef.current) {
      if (isPointerLockActive && document.pointerLockElement !== containerRef.current) {
        containerRef.current.requestPointerLock?.();
      } else if (!isPointerLockActive && document.pointerLockElement === containerRef.current) {
        document.exitPointerLock?.();
      }
    }
  }, [isPointerLockActive]);

  // ==========================================
  // INITIALIZE THREE.JS SCENE & SYSTEMS
  // ==========================================
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // 1. Scene & Atmosphere Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc); // Tropical light sky
    scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0035);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 800);
    camera.position.copy(playerPosRef.current);
    cameraRef.current = camera;

    // 3. Renderer with antialiasing, high pixel ratio, and soft shadow maps
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true // Required for virtual camera snapshots
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    rendererRef.current = renderer;

    // 4. Lighting (Sun & Tropical Ambient)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x14b8a6, 0.9); // Sky light + turquoise ocean reflection
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const sunLight = new THREE.DirectionalLight(0xfef08a, 1.45); // Morning warm sunlight
    sunLight.position.set(60, 100, 40);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 400;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    // 5. Build 3D World (terrain, pier, houses, karst, corals)
    const { collision, waterMesh, interactiveMeshes, updateWorld } = buildRajaAmpatWorld(scene);
    collisionRef.current = collision;

    // 6. Build Wildlife Ecosystem (manta, turtle, shark, fish, crab, cendrawasih)
    const wildlife = createWildlifeSystem(scene);

    // Aggregate interactive inspectable meshes
    interactiveObjectsRef.current = [...interactiveMeshes, ...wildlife.interactiveEntities];

    // 7. Teleport Target Ring Mesh
    const ringGeo = new THREE.RingGeometry(0.8, 1.1, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const teleportRing = new THREE.Mesh(ringGeo, ringMat);
    teleportRing.visible = false;
    scene.add(teleportRing);
    teleportRingRef.current = teleportRing;

    // 8. Interactive 3D Waypoint Beacon for Tourism Missions
    const beaconGroup = new THREE.Group();
    beaconGroup.name = 'MissionWaypointBeacon';

    // Glowing vertical light pillar
    const pillarGeo = new THREE.CylinderGeometry(0.25, 0.45, 32, 16);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 16;
    beaconGroup.add(pillar);

    // Floating Golden Diamond / Crystal Marker
    const diamondGeo = new THREE.OctahedronGeometry(1.3, 0);
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.75
    });
    const diamondMarker = new THREE.Mesh(diamondGeo, diamondMat);
    diamondMarker.position.y = 6;
    beaconGroup.add(diamondMarker);
    diamondMarkerRef.current = diamondMarker;

    // Pulsing Ground Ring
    const bRingGeo = new THREE.RingGeometry(1.2, 1.8, 32);
    bRingGeo.rotateX(-Math.PI / 2);
    const bRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const bRing = new THREE.Mesh(bRingGeo, bRingMat);
    bRing.position.y = 0.2;
    beaconGroup.add(bRing);
    beaconRingRef.current = bRing;
    beaconRingMatRef.current = bRingMat;

    beaconGroup.visible = false;
    scene.add(beaconGroup);
    missionBeaconRef.current = beaconGroup;

    // Resize Handler with DPR preservation
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      const currentDpr = Math.min(window.devicePixelRatio || 1, 2.5);
      rendererRef.current.setPixelRatio(currentDpr);
      rendererRef.current.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    // Keyboard Listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        isSprintingRef.current = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        isSprintingRef.current = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Global Window Mouse Up listener so drag doesn't stick
    const handleGlobalMouseUp = () => {
      isMouseDownRef.current = false;
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);

    // Animation & Physics Loop
    let animationFrameId: number;
    let lastTime = performance.now();

    const animate = (timeNow: number) => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = Math.min((timeNow - lastTime) / 1000, 0.1);
      lastTime = timeNow;

      // Update procedural world waves & plankton
      updateWorld(timeNow * 0.001);

      // Update autonomous wildlife
      wildlife.update(delta, timeNow * 0.001, playerPosRef.current);

      // Run player physics, look around, and locomotion
      updatePlayerLocomotion(delta, timeNow);

      // Render
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      renderer.dispose();
    };
  }, []);

  // Handle external teleport request (from minimap quick travel)
  useEffect(() => {
    if (teleportTargetCoords) {
      playerPosRef.current.set(
        teleportTargetCoords[0],
        teleportTargetCoords[1],
        teleportTargetCoords[2]
      );
      soundEngine.playTeleportSound();
      if (onTeleportComplete) onTeleportComplete();
    }
  }, [teleportTargetCoords, onTeleportComplete]);

  // Handle snapshot trigger from Camera Viewfinder
  useEffect(() => {
    if (snapPhotoTrigger && rendererRef.current && canvasRef.current && onPhotoSnapped) {
      soundEngine.playCameraShutter();
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const depth = playerPosRef.current.y < 0 ? playerPosRef.current.y : 0;
      const locationLabel =
        playerPosRef.current.y < -1
          ? language === 'id' ? 'Bawah Laut Raja Ampat' : 'Raja Ampat Underwater Reef'
          : playerPosRef.current.y > 20
            ? language === 'id' ? 'Puncak Bukit Pianemo' : 'Pianemo Karst Summit'
            : language === 'id' ? 'Pesisir Arborek & Laguna' : 'Arborek Coast & Lagoon';

      onPhotoSnapped(dataUrl, locationLabel, depth);
    }
  }, [snapPhotoTrigger, language, onPhotoSnapped]);

  // Synchronize dynamic lighting, atmosphere fog, and tone mapping with vfxSettings
  useEffect(() => {
    if (!vfxSettings || !sceneRef.current || !rendererRef.current) return;
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const hemiLight = hemiLightRef.current;
    const sunLight = sunLightRef.current;

    // Time of Day & Atmosphere
    if (vfxSettings.timeOfDay === 'golden_sunset') {
      scene.background = new THREE.Color(0xfdba74);
      scene.fog = new THREE.FogExp2(0xfdba74, 0.004);
      if (hemiLight) {
        hemiLight.color.setHex(0xffedd5);
        hemiLight.groundColor.setHex(0xf97316);
      }
      if (sunLight) {
        sunLight.color.setHex(0xf97316);
        sunLight.intensity = 1.8;
        sunLight.position.set(-90, 35, -70);
      }
    } else if (vfxSettings.timeOfDay === 'bioluminescent_night') {
      scene.background = new THREE.Color(0x020617);
      scene.fog = new THREE.FogExp2(0x020617, 0.005);
      if (hemiLight) {
        hemiLight.color.setHex(0x1e1b4b);
        hemiLight.groundColor.setHex(0x064e3b);
      }
      if (sunLight) {
        sunLight.color.setHex(0x38bdf8);
        sunLight.intensity = 0.45;
        sunLight.position.set(40, 80, 40);
      }
    } else {
      scene.background = new THREE.Color(0x7dd3fc);
      scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0035);
      if (hemiLight) {
        hemiLight.color.setHex(0xffffff);
        hemiLight.groundColor.setHex(0x14b8a6);
      }
      if (sunLight) {
        sunLight.color.setHex(0xfef08a);
        sunLight.intensity = 1.45;
        sunLight.position.set(60, 100, 40);
      }
    }

    // Tone Mapping Style
    if (vfxSettings.visualStyle === 'stylized_celshade') {
      renderer.toneMapping = THREE.LinearToneMapping;
      renderer.toneMappingExposure = 1.35;
    } else if (vfxSettings.visualStyle === 'retro_arcade') {
      renderer.toneMapping = THREE.ReinhardToneMapping;
      renderer.toneMappingExposure = 0.95;
    } else {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }
  }, [vfxSettings]);

  // ==========================================
  // PLAYER LOCOMOTION & LOOK AROUND UPDATE
  // ==========================================
  const updatePlayerLocomotion = (delta: number, timeNow: number) => {
    if (!collisionRef.current || !cameraRef.current || !sceneRef.current) return;
    const collision = collisionRef.current;
    const camera = cameraRef.current;
    const keys = keysPressedRef.current;

    // ------------------------------------------
    // 1. KEYBOARD & ON-SCREEN LOOK CONTROLS
    // ------------------------------------------
    // Look Left & Right (Yaw)
    const turnSpeed = 1.9; // radians per second
    if (keys['ArrowLeft'] || keys['KeyQ']) {
      cameraEulerRef.current.y += turnSpeed * delta;
    }
    if (keys['ArrowRight'] || keys['KeyE']) {
      cameraEulerRef.current.y -= turnSpeed * delta;
    }

    // Look Up & Down (Pitch)
    const pitchSpeed = 1.4;
    if (keys['ArrowUp']) {
      cameraEulerRef.current.x = Math.min(1.4, cameraEulerRef.current.x + pitchSpeed * delta);
    }
    if (keys['ArrowDown']) {
      cameraEulerRef.current.x = Math.max(-1.4, cameraEulerRef.current.x - pitchSpeed * delta);
    }

    // Apply look delta from on-screen Look controls / Joystick
    if (lookDeltaVectorRef.current.x !== 0 || lookDeltaVectorRef.current.y !== 0) {
      cameraEulerRef.current.y -= lookDeltaVectorRef.current.x * turnSpeed * delta * 1.5;
      cameraEulerRef.current.x = Math.max(
        -1.4,
        Math.min(1.4, cameraEulerRef.current.x - lookDeltaVectorRef.current.y * pitchSpeed * delta * 1.5)
      );
    }

    // ------------------------------------------
    // 2. PLAYER MOVEMENT & COLLISION
    // ------------------------------------------
    const terrainH = collision.getTerrainHeight(playerPosRef.current.x, playerPosRef.current.z);
    const inWater = playerPosRef.current.y < 0.2;

    // Determine Locomotion State
    let nextState: PlayerLocomotionState = 'walking';
    if (playerPosRef.current.y < -0.6) {
      nextState = 'diving';
    } else if (inWater) {
      nextState = 'swimming_surface';
    } else {
      nextState = 'walking';
    }

    if (nextState !== locomotionStateRef.current) {
      locomotionStateRef.current = nextState;
      onLocomotionStateChange(nextState, playerPosRef.current.y);

      // Adjust Fog for Underwater vs Open Air
      if (nextState === 'diving') {
        sceneRef.current.background = new THREE.Color(0x0f766e); // Deep turquoise
        sceneRef.current.fog = new THREE.FogExp2(0x0f766e, 0.035);
        soundEngine.setUnderwaterMode(true);
      } else {
        sceneRef.current.background = new THREE.Color(0x7dd3fc); // Blue sky
        sceneRef.current.fog = new THREE.FogExp2(0x7dd3fc, 0.0035);
        soundEngine.setUnderwaterMode(false);
      }
    }

    // Input Movement Vector Calculation (WASD)
    const moveVector = new THREE.Vector3(0, 0, 0);

    if (keys['KeyW']) moveVector.z -= 1;
    if (keys['KeyS']) moveVector.z += 1;
    if (keys['KeyA']) moveVector.x -= 1;
    if (keys['KeyD']) moveVector.x += 1;

    // Merge Virtual Joystick Vector (for mobile touch)
    if (isVirtualJoystickActive) {
      moveVector.x += joystickVector.x;
      moveVector.z -= joystickVector.y; // Inverted Y for forward/back
    }

    // Ascend / Descend controls
    let verticalInput = 0;
    if (keys['Space']) verticalInput += 1;
    if (keys['KeyC']) verticalInput -= 1;

    // Movement Speeds (realistic, non-extreme speeds)
    const baseWalkSpeed = inWater ? 3.2 : 4.5;
    const speedMultiplier = isSprintingRef.current ? 1.7 : 1.0;
    const currentSpeed = baseWalkSpeed * speedMultiplier;

    const isMoving = moveVector.lengthSq() > 0.01;

    if (isMoving) {
      moveVector.normalize();

      // Transform move vector relative to camera yaw
      const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        cameraEulerRef.current.y
      );
      const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        cameraEulerRef.current.y
      );

      const targetVelocity = forward
        .clone()
        .multiplyScalar(-moveVector.z)
        .add(right.clone().multiplyScalar(moveVector.x))
        .multiplyScalar(currentSpeed);

      playerVelocityRef.current.x = targetVelocity.x;
      playerVelocityRef.current.z = targetVelocity.z;

      // 6-DOF Swimming when diving with mask
      if (locomotionStateRef.current === 'diving' && isMaskEquipped) {
        // Pitch-directed 3D swimming
        const pitchDirection = Math.sin(cameraEulerRef.current.x);
        playerVelocityRef.current.y = -moveVector.z * pitchDirection * currentSpeed + verticalInput * 3.5;
      }

      // Footstep sound cadence
      if (locomotionStateRef.current === 'walking' && timeNow - lastFootstepTimeRef.current > (isSprintingRef.current ? 320 : 520)) {
        const isWood = playerPosRef.current.z > 25 && playerPosRef.current.z < 90 && Math.abs(playerPosRef.current.x) < 4.5;
        soundEngine.playFootstep(isWood ? 'wood' : 'sand');
        lastFootstepTimeRef.current = timeNow;
      } else if (locomotionStateRef.current === 'swimming_surface' && timeNow - lastFootstepTimeRef.current > 750) {
        soundEngine.playSwimStroke();
        lastFootstepTimeRef.current = timeNow;
      }
    } else {
      playerVelocityRef.current.x *= 0.8;
      playerVelocityRef.current.z *= 0.8;
      if (locomotionStateRef.current === 'diving') {
        playerVelocityRef.current.y *= 0.8;
      }
    }

    // Apply movement delta
    const nextX = playerPosRef.current.x + playerVelocityRef.current.x * delta;
    const nextZ = playerPosRef.current.z + playerVelocityRef.current.z * delta;

    // Check collision and walkability
    if (collision.isWalkable(nextX, playerPosRef.current.y, nextZ)) {
      playerPosRef.current.x = nextX;
      playerPosRef.current.z = nextZ;
    }

    // Height Clamping & Gravity
    if (locomotionStateRef.current === 'walking') {
      const targetGroundY = terrainH + 1.7; // 1.7m eye-level
      playerPosRef.current.y += (targetGroundY - playerPosRef.current.y) * 0.25;
    } else if (locomotionStateRef.current === 'swimming_surface') {
      // Bob gently on water surface
      const surfaceBob = Math.sin(timeNow * 0.002) * 0.08;
      const targetSurfaceY = 0.3 + surfaceBob;
      playerPosRef.current.y += (targetSurfaceY - playerPosRef.current.y) * 0.2;
    } else if (locomotionStateRef.current === 'diving') {
      // Clamp between sea floor and surface
      const minDepth = terrainH + 0.8;
      const maxDepth = -0.2;
      playerPosRef.current.y += playerVelocityRef.current.y * delta;
      playerPosRef.current.y = Math.max(minDepth, Math.min(maxDepth, playerPosRef.current.y));
    }

    // Natural boundary warning (ocean deep currents / conservation border)
    const distFromCenter = Math.sqrt(playerPosRef.current.x ** 2 + playerPosRef.current.z ** 2);
    if (distFromCenter > 145) {
      setBoundaryWarning(true);
      // Gentle bounce back
      playerPosRef.current.x *= 0.98;
      playerPosRef.current.z *= 0.98;
    } else {
      setBoundaryWarning(false);
    }

    // Dynamic motion sickness vignette: increase intensity during fast motion
    const speed = playerVelocityRef.current.length();
    const targetVignette = Math.min(0.65, speed * 0.08);
    setVignetteIntensity((prev) => prev + (targetVignette - prev) * 0.1);

    // Apply camera transform
    camera.position.copy(playerPosRef.current);
    camera.quaternion.setFromEuler(cameraEulerRef.current);

    // Update Mission Objective Waypoint Beacon
    if (missionBeaconRef.current) {
      const targetCoords = trackedCoordsRef.current;
      if (targetCoords) {
        missionBeaconRef.current.visible = true;
        missionBeaconRef.current.position.set(targetCoords[0], targetCoords[1], targetCoords[2]);

        if (diamondMarkerRef.current) {
          diamondMarkerRef.current.rotation.y += delta * 1.8;
          diamondMarkerRef.current.rotation.x = Math.sin(timeNow * 0.002) * 0.2;
          diamondMarkerRef.current.position.y = 5.5 + Math.sin(timeNow * 0.003) * 0.8;
        }

        if (beaconRingRef.current && beaconRingMatRef.current) {
          const ringPulse = 1 + Math.sin(timeNow * 0.004) * 0.35;
          beaconRingRef.current.scale.set(ringPulse, ringPulse, ringPulse);
          beaconRingMatRef.current.opacity = 0.5 + Math.sin(timeNow * 0.004) * 0.25;
        }

        // Proximity detection for mission completion
        const dx = playerPosRef.current.x - targetCoords[0];
        const dz = playerPosRef.current.z - targetCoords[2];
        const distToTarget = Math.sqrt(dx * dx + dz * dz);
        if (distToTarget < 11 && onArriveWaypointRef.current) {
          onArriveWaypointRef.current(targetCoords);
        }
      } else {
        missionBeaconRef.current.visible = false;
      }
    }

    // Periodically report player coordinates for HUD compass / distance
    if (onPlayerPosUpdateRef.current && Math.floor(timeNow / 250) !== lastPosReportTickRef.current) {
      lastPosReportTickRef.current = Math.floor(timeNow / 250);
      onPlayerPosUpdateRef.current([
        Math.round(playerPosRef.current.x * 10) / 10,
        Math.round(playerPosRef.current.y * 10) / 10,
        Math.round(playerPosRef.current.z * 10) / 10
      ]);
    }

    // Update raycaster for entity inspection
    updateHoveredEntity();
  };

  // ==========================================
  // RAYCASTER HOVER & ENTITY INSPECTION
  // ==========================================
  const updateHoveredEntity = () => {
    if (!cameraRef.current || !sceneRef.current) return;
    raycasterRef.current.setFromCamera(mouseScreenCoordsRef.current, cameraRef.current);

    const intersects = raycasterRef.current.intersectObjects(interactiveObjectsRef.current, true);

    if (intersects.length > 0) {
      // Find parent object with entityId
      let currentObj: THREE.Object3D | null = intersects[0].object;
      let matchedEntityId: string | null = null;

      while (currentObj) {
        if (currentObj.userData && currentObj.userData.entityId) {
          matchedEntityId = currentObj.userData.entityId;
          break;
        }
        currentObj = currentObj.parent;
      }

      if (matchedEntityId) {
        const found = INSPECTABLE_ENTITIES.find((e) => e.id === matchedEntityId);
        if (found) {
          hoveredEntityRef.current = found;
          setHoveredEntity(found);
          return;
        }
      }
    }

    hoveredEntityRef.current = null;
    setHoveredEntity(null);
  };

  // ==========================================
  // MOUSE LOOK & TOUCH DRAG CONTROLS
  // ==========================================
  const handleMouseDown = (e: React.MouseEvent) => {
    isMouseDownRef.current = true;
    prevMousePosRef.current = { x: e.clientX, y: e.clientY };

    // In Teleport mode: execute instant comfortable jump to aimed ground point
    if (movementStyle === 'teleport' && teleportTargetPos) {
      playerPosRef.current.copy(teleportTargetPos);
      playerPosRef.current.y += 1.7; // Eye height
      soundEngine.playTeleportSound();
      setTeleportTargetPos(null);
      return;
    }

    // In inspect mode: if clicked an inspectable entity, open inspection card
    if (hoveredEntityRef.current) {
      soundEngine.playClickSound();
      onInspectEntity(hoveredEntityRef.current);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // Check if pointer lock is active (FPS mode)
    if (document.pointerLockElement === containerRef.current) {
      const movementX = e.movementX || 0;
      const movementY = e.movementY || 0;
      const sensitivity = 0.0022;

      cameraEulerRef.current.y -= movementX * sensitivity;
      cameraEulerRef.current.x -= movementY * sensitivity;
      cameraEulerRef.current.x = Math.max(-1.4, Math.min(1.4, cameraEulerRef.current.x));
      return;
    }

    // Update normalized mouse coordinates for raycasting
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      mouseScreenCoordsRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseScreenCoordsRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    // Look drag with mouse button held down
    if (isMouseDownRef.current) {
      const deltaX = e.clientX - prevMousePosRef.current.x;
      const deltaY = e.clientY - prevMousePosRef.current.y;
      prevMousePosRef.current = { x: e.clientX, y: e.clientY };

      const lookSensitivity = 0.0032;
      cameraEulerRef.current.y -= deltaX * lookSensitivity;
      cameraEulerRef.current.x -= deltaY * lookSensitivity;
      cameraEulerRef.current.x = Math.max(-1.4, Math.min(1.4, cameraEulerRef.current.x));
    }

    // In Teleport mode: raycast onto terrain to show landing circle ring
    if (movementStyle === 'teleport' && cameraRef.current && sceneRef.current) {
      raycasterRef.current.setFromCamera(mouseScreenCoordsRef.current, cameraRef.current);
      const groundIntersects = raycasterRef.current.intersectObjects(sceneRef.current.children, true);
      const hit = groundIntersects.find(
        (i) => i.point && i.object !== teleportRingRef.current
      );

      if (hit && teleportRingRef.current) {
        teleportRingRef.current.visible = true;
        teleportRingRef.current.position.set(hit.point.x, hit.point.y + 0.1, hit.point.z);
        setTeleportTargetPos(hit.point.clone());
      }
    }
  };

  const handleMouseUp = () => {
    isMouseDownRef.current = false;
  };

  // Touch look drag (supports dragging anywhere on screen or right trackpad)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length >= 1) {
      // Use the touch that is on the right side of screen or single touch
      const touch = e.touches[e.touches.length - 1];
      isMouseDownRef.current = true;
      prevMousePosRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isMouseDownRef.current && e.touches.length >= 1) {
      const touch = e.touches[e.touches.length - 1];
      const deltaX = touch.clientX - prevMousePosRef.current.x;
      const deltaY = touch.clientY - prevMousePosRef.current.y;
      prevMousePosRef.current = { x: touch.clientX, y: touch.clientY };

      const lookSensitivity = 0.0042;
      cameraEulerRef.current.y -= deltaX * lookSensitivity;
      cameraEulerRef.current.x -= deltaY * lookSensitivity;
      cameraEulerRef.current.x = Math.max(-1.4, Math.min(1.4, cameraEulerRef.current.x));
    }
  };

  const handleTouchEnd = () => {
    isMouseDownRef.current = false;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none cursor-grab active:cursor-grabbing"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{
          filter:
            vfxSettings?.visualStyle === 'stylized_celshade'
              ? 'contrast(1.08) saturate(1.22)'
              : vfxSettings?.visualStyle === 'retro_arcade'
              ? 'contrast(1.15) brightness(0.96) saturate(0.9)'
              : 'none'
        }}
      />

      {/* Retro Arcade 90s CRT Scanline & Grain Overlay */}
      {vfxSettings?.visualStyle === 'retro_arcade' && (
        <div className="absolute inset-0 pointer-events-none z-10 opacity-20 mix-blend-overlay bg-[radial-gradient(ellipse_at_center,_transparent_50%,_black_100%)]">
          <div className="w-full h-full bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.5)_50%)] bg-[length:100%_4px]" />
        </div>
      )}

      {/* Dynamic Anti-Motion-Sickness Peripheral Vignette */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-150"
        style={{
          boxShadow: `inset 0 0 100px rgba(0, 0, 0, ${vignetteIntensity})`,
          opacity: vignetteIntensity > 0.05 ? 1 : 0
        }}
      />

      {/* Snorkel / Scuba Mask Visor Frame Overlay */}
      {isMaskEquipped && (
        <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
          <div className="w-[96vw] h-[94vh] rounded-[48px] border-[16px] border-slate-950/90 shadow-2xl flex items-center justify-center relative overflow-hidden">
            <div className="absolute bottom-0 w-8 h-16 bg-slate-950/90 rounded-t-xl" />
            <div className="absolute top-0 right-0 w-full h-32 bg-gradient-to-b from-cyan-400/10 to-transparent pointer-events-none" />
          </div>
        </div>
      )}

      {/* Camera Viewfinder Overlay (When Photo Mode Active) */}
      {isCameraViewfinderActive && (
        <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-8 border-[6px] border-amber-400/40">
          <div className="absolute inset-0 flex justify-between pointer-events-none">
            <div className="w-px h-full bg-white/20 ml-[33.33%]" />
            <div className="w-px h-full bg-white/20 mr-[33.33%]" />
          </div>
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
            <div className="w-full h-px bg-white/20 mt-[33.33%]" />
            <div className="w-full h-px bg-white/20 mb-[33.33%]" />
          </div>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 border border-amber-400/80 rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-amber-400 rounded-full" />
            </div>
          </div>
        </div>
      )}

      {/* Natural Conservation Boundary Soft Warning */}
      {boundaryWarning && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-full bg-rose-950/90 border border-rose-500/40 text-rose-200 text-xs font-semibold shadow-xl backdrop-blur-md animate-pulse">
          ⚠️ {language === 'id' ? 'Batas Arus Kuat / Zona Inti Perlindungan Konservasi' : 'Strong Current Boundary / Strict Marine Sanctuary Zone'}
        </div>
      )}

      {/* Hovered Inspectable Entity Prompt */}
      {hoveredEntity && !isCameraViewfinderActive && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-950/85 backdrop-blur-md border border-cyan-400/40 shadow-xl text-white text-xs font-medium animate-in fade-in zoom-in-95">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>{language === 'id' ? 'Klik untuk Meneliti:' : 'Click to Inspect:'}</span>
            <span className="font-bold text-cyan-300">{hoveredEntity.name[language]}</span>
          </div>
        </div>
      )}
    </div>
  );
};
