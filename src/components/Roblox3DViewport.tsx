import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { NPCData, NPCAnimation } from '../types/roblox';
import { BASEPLATE_OBSTACLES } from '../services/robloxPathfinding';
import { Eye, RotateCcw, Play, Pause, Zap, Shield, Sparkles, Move, Compass } from 'lucide-react';

interface Roblox3DViewportProps {
  mode: 'inspector' | 'baseplate';
  selectedNPC?: NPCData;
  allNPCs: NPCData[];
  playerPos: { x: number; y: number; z: number };
  onInteractNPC?: (npc: NPCData) => void;
  activePathWaypoints?: { x: number; y: number; z: number }[];
  isMobileTouch?: boolean;
}

export const Roblox3DViewport: React.FC<Roblox3DViewportProps> = ({
  mode,
  selectedNPC,
  allNPCs,
  playerPos,
  onInteractNPC,
  activePathWaypoints = [],
  isMobileTouch = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Orbit control state
  const isDraggingRef = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const cameraAngle = useRef({ theta: Math.PI / 4, phi: Math.PI / 6, radius: 14 });

  // Animation & simulation state
  const [isPlayingAnim, setIsPlayingAnim] = useState(true);
  const [activeAnimation, setActiveAnimation] = useState<NPCAnimation>('idle');
  const animClock = useRef(0);

  // Group references
  const inspectorRigRef = useRef<THREE.Group | null>(null);
  const baseplateEntitiesRef = useRef<Map<string, THREE.Group>>(new Map());
  const playerRigRef = useRef<THREE.Group | null>(null);
  const pathNodesRef = useRef<THREE.Group | null>(null);

  // Sync active animation with selected NPC in inspector mode
  useEffect(() => {
    if (selectedNPC) {
      setActiveAnimation(selectedNPC.currentAnimation || 'idle');
    }
  }, [selectedNPC?.id, selectedNPC?.currentAnimation]);

  // Helper to create a procedural Roblox face texture
  const createFaceTexture = (preset: string, skinColor: string): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Background skin tone
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#0a0b10';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';

    if (preset === 'evil') {
      // Glowing red eyes
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(80, 110, 24, 0, Math.PI * 2);
      ctx.arc(176, 110, 24, 0, Math.PI * 2);
      ctx.fill();

      // Sharp fangs smile
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(70, 170);
      ctx.quadraticCurveTo(128, 220, 186, 170);
      ctx.stroke();
    } else if (preset === 'knight') {
      // Knight slit visor
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(60, 105, 136, 18);
      ctx.strokeStyle = '#38bdf8';
      ctx.strokeRect(58, 103, 140, 22);
    } else if (preset === 'cute') {
      // Big anime eyes with sparkles
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.ellipse(80, 110, 22, 30, 0, 0, Math.PI * 2);
      ctx.ellipse(176, 110, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(74, 98, 8, 0, Math.PI * 2);
      ctx.arc(170, 98, 8, 0, Math.PI * 2);
      ctx.fill();

      // Small cheerful mouth
      ctx.strokeStyle = '#0a0b10';
      ctx.beginPath();
      ctx.arc(128, 165, 20, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    } else {
      // Classic Roblox smile
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(80, 110, 16, 0, Math.PI * 2);
      ctx.arc(176, 110, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(128, 140, 48, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  // Helper to build a modular Roblox Rig in Three.js
  const buildRobloxRig = (
    npc: NPCData,
    isInspectorMode: boolean = false
  ): { group: THREE.Group; updateLimbs: (t: number, anim: NPCAnimation) => void } => {
    const rig = new THREE.Group();
    rig.name = npc.id;

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(npc.appearance.skinColor || '#fcd34d'),
      roughness: 0.3,
      metalness: 0.1,
    });

    const torsoMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(npc.appearance.torsoColor || '#0284c7'),
      roughness: 0.4,
      metalness: 0.15,
    });

    const limbMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(npc.appearance.limbColor || '#1e293b'),
      roughness: 0.4,
      metalness: 0.1,
    });

    const neonAccentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(
        npc.role === 'enemy' ? '#ef4444' : npc.role === 'guide' ? '#00f0ff' : '#a855f7'
      ),
      emissive: new THREE.Color(
        npc.role === 'enemy' ? '#ef4444' : npc.role === 'guide' ? '#00f0ff' : '#a855f7'
      ),
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });

    // 1. Torso
    const torsoGeo = new THREE.BoxGeometry(2.0, 2.2, 1.1);
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.position.y = 2.4;
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    rig.add(torsoMesh);

    // 2. Head
    const headGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
    const facePreset = npc.appearance.facePreset || npc.appearance.faceStyle || 'smile';
    const faceTex = createFaceTexture(facePreset, npc.appearance.skinColor || '#fed7aa');
    const headMaterials = [
      skinMat, // right
      skinMat, // left
      skinMat, // top
      skinMat, // bottom
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.3 }), // front
      skinMat, // back
    ];
    const headMesh = new THREE.Mesh(headGeo, headMaterials);
    headMesh.position.y = 1.85;
    headMesh.castShadow = true;
    torsoMesh.add(headMesh);

    // 3. Hair / Hat Accessory
    if (npc.appearance.hairStyle === 'tophat') {
      const brimGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.1, 16);
      const brimMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
      const brim = new THREE.Mesh(brimGeo, brimMat);
      brim.position.y = 0.7;
      headMesh.add(brim);

      const crownGeo = new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16);
      const crown = new THREE.Mesh(crownGeo, brimMat);
      crown.position.y = 1.3;
      headMesh.add(crown);

      // Hat neon ribbon
      const ribbonGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.2, 16);
      const ribbon = new THREE.Mesh(ribbonGeo, neonAccentMat);
      ribbon.position.y = 0.85;
      headMesh.add(ribbon);
    } else if (npc.appearance.hairStyle === 'spikey') {
      const hairMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(npc.appearance.hairColor || '#38bdf8'),
        roughness: 0.3,
      });
      const hairBase = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const spikeGeo = new THREE.ConeGeometry(0.28, 0.8, 4);
        const spike = new THREE.Mesh(spikeGeo, hairMat);
        spike.position.set((i - 3) * 0.22, 0.9, (Math.random() - 0.5) * 0.4);
        spike.rotation.z = (i - 3) * -0.15;
        hairBase.add(spike);
      }
      headMesh.add(hairBase);
    } else if (npc.appearance.hairStyle === 'helmet') {
      const helmetGeo = new THREE.BoxGeometry(1.45, 1.4, 1.45);
      const helmetMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.8,
        roughness: 0.2,
      });
      const helmet = new THREE.Mesh(helmetGeo, helmetMat);
      helmet.position.y = 0.05;
      headMesh.add(helmet);
    } else if (npc.appearance.hairStyle === 'crown') {
      const crownGeo = new THREE.CylinderGeometry(0.8, 0.7, 0.5, 6);
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.85,
        roughness: 0.15,
      });
      const crownMesh = new THREE.Mesh(crownGeo, crownMat);
      crownMesh.position.y = 0.95;
      headMesh.add(crownMesh);
    }

    // 4. Arms (Pivots at shoulder)
    const armGeo = new THREE.BoxGeometry(0.9, 2.1, 0.9);

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-1.5, 0.9, 0);
    const leftArmMesh = new THREE.Mesh(armGeo, limbMat);
    leftArmMesh.position.y = -0.9;
    leftArmMesh.castShadow = true;
    leftArmPivot.add(leftArmMesh);
    torsoMesh.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(1.5, 0.9, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, limbMat);
    rightArmMesh.position.y = -0.9;
    rightArmMesh.castShadow = true;
    rightArmPivot.add(rightArmMesh);
    torsoMesh.add(rightArmPivot);

    // 5. Weapon / Shield Equipment
    if (npc.appearance.accessory === 'katana') {
      const swordPivot = new THREE.Group();
      const bladeGeo = new THREE.BoxGeometry(0.12, 2.8, 0.35);
      const blade = new THREE.Mesh(bladeGeo, neonAccentMat);
      blade.position.y = 1.0;
      swordPivot.add(blade);

      const hiltGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.8, 8);
      const hiltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 });
      const hilt = new THREE.Mesh(hiltGeo, hiltMat);
      hilt.position.y = -0.5;
      swordPivot.add(hilt);

      swordPivot.position.set(0, -0.9, 0.5);
      swordPivot.rotation.x = Math.PI / 3;
      rightArmMesh.add(swordPivot);
    } else if (npc.appearance.accessory === 'shield') {
      const shieldGeo = new THREE.BoxGeometry(0.15, 2.0, 1.8);
      const shieldMesh = new THREE.Mesh(shieldGeo, neonAccentMat);
      shieldMesh.position.set(-0.6, -0.6, 0.3);
      leftArmMesh.add(shieldMesh);
    } else if (npc.appearance.accessory === 'wings') {
      const wingMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(npc.role === 'enemy' ? 0xdc2626 : 0x00f0ff),
        emissive: new THREE.Color(npc.role === 'enemy' ? 0x991b1b : 0x0284c7),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const wingGeo = new THREE.PlaneGeometry(2.5, 2.0);
      const leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.set(-1.8, 0.5, -0.7);
      leftWing.rotation.y = Math.PI / 4;
      torsoMesh.add(leftWing);

      const rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.set(1.8, 0.5, -0.7);
      rightWing.rotation.y = -Math.PI / 4;
      torsoMesh.add(rightWing);
    }

    // 6. Legs (Pivots at hip)
    const legGeo = new THREE.BoxGeometry(0.9, 2.2, 0.9);

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.55, 1.3, 0);
    const leftLegMesh = new THREE.Mesh(legGeo, limbMat);
    leftLegMesh.position.y = -1.1;
    leftLegMesh.castShadow = true;
    leftLegMesh.receiveShadow = true;
    leftLegPivot.add(leftLegMesh);
    rig.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.55, 1.3, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, limbMat);
    rightLegMesh.position.y = -1.1;
    rightLegMesh.castShadow = true;
    rightLegMesh.receiveShadow = true;
    rightLegPivot.add(rightLegMesh);
    rig.add(rightLegPivot);

    // 7. Overhead Billboard in 3D Baseplate
    if (!isInspectorMode) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 80;
      const ctx = canvas.getContext('2d')!;

      // Background rounded pill
      ctx.fillStyle = 'rgba(10, 11, 16, 0.85)';
      ctx.fillRect(0, 0, 256, 80);

      ctx.font = 'bold 24px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(npc.name, 128, 34);

      ctx.font = 'bold 18px sans-serif';
      const roleStr = npc.role || npc.archetype || 'guide';
      ctx.fillStyle =
        roleStr === 'merchant'
          ? '#f59e0b'
          : roleStr === 'guard'
          ? '#3b82f6'
          : roleStr === 'guide'
          ? '#00f0ff'
          : '#ef4444';
      ctx.fillText(`[${roleStr.toUpperCase()}] HP: ${npc.health}/${npc.maxHealth}`, 128, 64);

      const billboardTex = new THREE.CanvasTexture(canvas);
      const billboardMat = new THREE.SpriteMaterial({ map: billboardTex });
      const sprite = new THREE.Sprite(billboardMat);
      sprite.scale.set(3.2, 1.0, 1);
      sprite.position.y = 4.8;
      rig.add(sprite);
    }

    // Joint Animator Function
    const updateLimbs = (t: number, anim: NPCAnimation) => {
      if (anim === 'walk') {
        const speed = 8;
        const angle = Math.sin(t * speed) * 0.6;
        leftLegPivot.rotation.x = angle;
        rightLegPivot.rotation.x = -angle;
        leftArmPivot.rotation.x = -angle;
        rightArmPivot.rotation.x = angle;
        torsoMesh.position.y = 2.4 + Math.abs(Math.sin(t * speed)) * 0.15;
      } else if (anim === 'attack') {
        const attackCycle = (t * 6) % (Math.PI * 2);
        rightArmPivot.rotation.x = -Math.PI / 2 + Math.sin(attackCycle) * 0.8;
        rightArmPivot.rotation.y = Math.cos(attackCycle) * 0.4;
        leftArmPivot.rotation.x = 0.3;
        leftLegPivot.rotation.x = 0.2;
        rightLegPivot.rotation.x = -0.2;
      } else if (anim === 'wave') {
        rightArmPivot.rotation.x = -Math.PI * 0.75;
        rightArmPivot.rotation.z = Math.sin(t * 10) * 0.4 - 0.2;
        leftArmPivot.rotation.x = 0;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
      } else if (anim === 'dance') {
        torsoMesh.rotation.y = Math.sin(t * 8) * 0.5;
        torsoMesh.position.y = 2.4 + Math.abs(Math.sin(t * 8)) * 0.3;
        leftArmPivot.rotation.z = Math.sin(t * 8) * 0.6 + 0.3;
        rightArmPivot.rotation.z = -(Math.sin(t * 8) * 0.6 + 0.3);
      } else if (anim === 'guard') {
        leftArmPivot.rotation.x = -0.4;
        rightArmPivot.rotation.x = -0.4;
        headMesh.rotation.y = Math.sin(t * 1.5) * 0.3;
      } else {
        // Idle breathing
        torsoMesh.position.y = 2.4 + Math.sin(t * 2) * 0.05;
        leftArmPivot.rotation.x = Math.sin(t * 2) * 0.08;
        rightArmPivot.rotation.x = -Math.sin(t * 2) * 0.08;
        headMesh.rotation.y = Math.sin(t * 1) * 0.1;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
      }
    };

    return { group: rig, updateLimbs };
  };

  // Main Three.js Scene Setup
  useEffect(() => {
    if (!mountRef.current) return;

    const width = mountRef.current.clientWidth || 800;
    const height = mountRef.current.clientHeight || 500;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080d);
    scene.fog = new THREE.FogExp2(0x07080d, 0.015);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x00f0ff, 1.4);
    dirLight.position.set(15, 25, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);

    const purpleLight = new THREE.DirectionalLight(0xa855f7, 1.2);
    purpleLight.position.set(-15, 20, -15);
    scene.add(purpleLight);

    // 5. Environment Content
    if (mode === 'baseplate') {
      // Classic Roblox Baseplate with grid
      const gridHelper = new THREE.GridHelper(60, 30, 0x00f0ff, 0x1e293b);
      gridHelper.position.y = 0.01;
      scene.add(gridHelper);

      const baseplateGeo = new THREE.PlaneGeometry(60, 60);
      const baseplateMat = new THREE.MeshStandardMaterial({
        color: 0x0a0c16,
        roughness: 0.8,
        metalness: 0.2,
      });
      const baseplate = new THREE.Mesh(baseplateGeo, baseplateMat);
      baseplate.rotation.x = -Math.PI / 2;
      baseplate.receiveShadow = true;
      scene.add(baseplate);

      // Neon Border Perimeter
      const borderGeo = new THREE.BoxGeometry(60.4, 0.4, 0.4);
      const borderMat = new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        emissive: 0x00f0ff,
        emissiveIntensity: 0.6,
      });

      const b1 = new THREE.Mesh(borderGeo, borderMat);
      b1.position.set(0, 0.2, 30);
      scene.add(b1);
      const b2 = new THREE.Mesh(borderGeo, borderMat);
      b2.position.set(0, 0.2, -30);
      scene.add(b2);
      const b3 = new THREE.Mesh(borderGeo, borderMat);
      b3.rotation.y = Math.PI / 2;
      b3.position.set(30, 0.2, 0);
      scene.add(b3);
      const b4 = new THREE.Mesh(borderGeo, borderMat);
      b4.rotation.y = Math.PI / 2;
      b4.position.set(-30, 0.2, 0);
      scene.add(b4);

      // Static Obstacles (Blocks and Pillars) for Pathfinding visualization
      BASEPLATE_OBSTACLES.forEach((obs) => {
        const pillarGeo = new THREE.BoxGeometry(obs.width, 4, obs.depth);
        const pillarMat = new THREE.MeshStandardMaterial({
          color: 0x1e1e2f,
          roughness: 0.3,
          metalness: 0.5,
        });
        const pillar = new THREE.Mesh(pillarGeo, pillarMat);
        pillar.position.set(obs.x, 2, obs.z);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        scene.add(pillar);

        // Neon trim on top
        const trimGeo = new THREE.BoxGeometry(obs.width + 0.1, 0.2, obs.depth + 0.1);
        const trimMat = new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0xa855f7,
          emissiveIntensity: 0.8,
        });
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.set(obs.x, 4.05, obs.z);
        scene.add(trim);
      });

      // Path Waypoint Container
      const pathGroup = new THREE.Group();
      pathNodesRef.current = pathGroup;
      scene.add(pathGroup);

      // Spawn Player Character
      const playerNPCData: NPCData = {
        id: 'player-local',
        name: 'Player (You)',
        title: 'Penguji Sistem',
        role: 'guide',
        isSpawned: true,
        position: playerPos,
        rotation: 0,
        walkSpeed: 16,
        health: 100,
        maxHealth: 100,
        behavior: 'idle',
        patrolWaypoints: [],
        guardRadius: 0,
        aggroRadius: 0,
        attackDamage: 0,
        attackCooldown: 1,
        respawnTime: 5,
        appearance: {
          skinColor: '#fcd34d',
          torsoColor: '#10b981',
          limbColor: '#064e3b',
          facePreset: 'determined',
          hairStyle: 'spikey',
          hairColor: '#38bdf8',
          accessory: 'katana',
          rigType: 'R15',
        },
        currentAnimation: 'idle',
        proximityPrompt: {
          enabled: false,
          actionText: '',
          objectText: '',
          holdDuration: 0,
          maxActivationDistance: 0,
          requiresLineOfSight: false,
          keyCode: 'E',
        },
        dialogue: [],
      };

      const { group: pGroup } = buildRobloxRig(playerNPCData, false);
      pGroup.position.set(playerPos.x, 0, playerPos.z);
      playerRigRef.current = pGroup;
      scene.add(pGroup);

      cameraAngle.current = { theta: Math.PI / 4, phi: Math.PI / 4, radius: 36 };
    } else {
      // Inspector Mode Turntable Pedestal
      const pedestalGeo = new THREE.CylinderGeometry(4.5, 5.0, 0.6, 32);
      const pedestalMat = new THREE.MeshStandardMaterial({
        color: 0x0f111a,
        roughness: 0.2,
        metalness: 0.8,
      });
      const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
      pedestal.position.y = -0.3;
      pedestal.receiveShadow = true;
      scene.add(pedestal);

      // Pedestal Neon Ring
      const ringGeo = new THREE.TorusGeometry(4.7, 0.08, 16, 64);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        emissive: 0x00f0ff,
        emissiveIntensity: 1.0,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.01;
      scene.add(ring);

      cameraAngle.current = { theta: 0.8, phi: 0.2, radius: 10 };
    }

    // 6. Animation Loop
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);

      if (isPlayingAnim) {
        animClock.current += 0.016;
      }

      // Update camera position from spherical coordinates
      const { theta, phi, radius } = cameraAngle.current;
      const targetCenter = mode === 'baseplate' && playerRigRef.current
        ? playerRigRef.current.position
        : new THREE.Vector3(0, 2.0, 0);

      camera.position.x = targetCenter.x + radius * Math.sin(theta) * Math.cos(phi);
      camera.position.y = targetCenter.y + radius * Math.sin(phi);
      camera.position.z = targetCenter.z + radius * Math.cos(theta) * Math.cos(phi);
      camera.lookAt(targetCenter);

      renderer.render(scene, camera);
    };

    animate();

    // 7. Resize Observer
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (rendererRef.current && rendererRef.current.domElement) {
        rendererRef.current.dispose();
        mountRef.current?.removeChild(rendererRef.current.domElement);
      }
    };
  }, [mode]);

  // Synchronize Player Position in Baseplate Mode
  useEffect(() => {
    if (mode === 'baseplate' && playerRigRef.current) {
      playerRigRef.current.position.set(playerPos.x, 0, playerPos.z);
    }
  }, [playerPos, mode]);

  // Synchronize Inspector Rig when selected NPC changes
  useEffect(() => {
    if (mode !== 'inspector' || !sceneRef.current) return;

    if (inspectorRigRef.current) {
      sceneRef.current.remove(inspectorRigRef.current);
      inspectorRigRef.current = null;
    }

    if (selectedNPC) {
      const { group, updateLimbs } = buildRobloxRig(selectedNPC, true);
      inspectorRigRef.current = group;
      sceneRef.current.add(group);

      // Animation tick runner for inspector
      const interval = setInterval(() => {
        updateLimbs(animClock.current, activeAnimation);
      }, 16);

      return () => clearInterval(interval);
    }
  }, [selectedNPC, activeAnimation, mode]);

  // Synchronize Baseplate Entities when allNPCs changes
  useEffect(() => {
    if (mode !== 'baseplate' || !sceneRef.current) return;

    // Remove old NPCs
    baseplateEntitiesRef.current.forEach((grp) => sceneRef.current?.remove(grp));
    baseplateEntitiesRef.current.clear();

    const animUpdaters: Array<(t: number) => void> = [];

    allNPCs.forEach((npc) => {
      if (!npc.isSpawned) return;
      const { group, updateLimbs } = buildRobloxRig(npc, false);
      group.position.set(npc.position.x, 0, npc.position.z);
      group.rotation.y = (npc.rotation * Math.PI) / 180;
      sceneRef.current?.add(group);
      baseplateEntitiesRef.current.set(npc.id, group);

      animUpdaters.push((t) => updateLimbs(t, npc.currentAnimation || 'idle'));
    });

    const interval = setInterval(() => {
      animUpdaters.forEach((update) => update(animClock.current));
    }, 16);

    return () => clearInterval(interval);
  }, [allNPCs, mode]);

  // Synchronize Active Path Waypoints (Pathfinding Visualization)
  useEffect(() => {
    if (mode !== 'baseplate' || !pathNodesRef.current) return;
    const group = pathNodesRef.current;

    // Clear old waypoints
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    // Render path spheres with glowing neon green
    if (activePathWaypoints.length > 1) {
      const points: THREE.Vector3[] = [];
      activePathWaypoints.forEach((wp, idx) => {
        points.push(new THREE.Vector3(wp.x, 0.4, wp.z));

        const sphereGeo = new THREE.SphereGeometry(0.35, 12, 12);
        const sphereMat = new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 0.9,
        });
        const sphere = new THREE.Mesh(sphereGeo, sphereMat);
        sphere.position.set(wp.x, 0.4, wp.z);
        group.add(sphere);
      });

      // Line connecting waypoints
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, linewidth: 2 });
      const line = new THREE.Line(lineGeo, lineMat);
      group.add(line);
    }
  }, [activePathWaypoints, mode]);

  // Mouse & Touch Orbit Controls Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - previousMousePosition.current.x;
    const deltaY = e.clientY - previousMousePosition.current.y;

    cameraAngle.current.theta -= deltaX * 0.008;
    cameraAngle.current.phi = Math.max(
      0.05,
      Math.min(Math.PI / 2.2, cameraAngle.current.phi + deltaY * 0.008)
    );

    previousMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    const minR = mode === 'inspector' ? 6 : 15;
    const maxR = mode === 'inspector' ? 20 : 60;
    cameraAngle.current.radius = Math.max(
      minR,
      Math.min(maxR, cameraAngle.current.radius + e.deltaY * 0.02)
    );
  };

  // Touch handlers for Android / Mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDraggingRef.current = true;
      previousMousePosition.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || e.touches.length !== 1) return;
    const deltaX = e.touches[0].clientX - previousMousePosition.current.x;
    const deltaY = e.touches[0].clientY - previousMousePosition.current.y;

    cameraAngle.current.theta -= deltaX * 0.01;
    cameraAngle.current.phi = Math.max(
      0.05,
      Math.min(Math.PI / 2.2, cameraAngle.current.phi + deltaY * 0.01)
    );

    previousMousePosition.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const resetCamera = () => {
    if (mode === 'inspector') {
      cameraAngle.current = { theta: 0.8, phi: 0.2, radius: 10 };
    } else {
      cameraAngle.current = { theta: Math.PI / 4, phi: Math.PI / 4, radius: 36 };
    }
  };

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-slate-950">
      {/* 3D Canvas Mount Point */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
      />

      {/* Floating Viewport Overlays */}
      <div className="absolute top-4 left-4 flex items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/90 backdrop-blur-md border border-cyan-500/30 rounded-lg text-xs font-mono text-cyan-400 shadow-lg shadow-cyan-950/40">
          <Eye className="w-3.5 h-3.5 animate-pulse text-cyan-300" />
          <span>
            {mode === 'inspector'
              ? `NPC 360° Studio: ${selectedNPC?.name || 'Pilih NPC'}`
              : 'Roblox Baseplate 3D Simulator'}
          </span>
        </div>
      </div>

      {/* Camera Reset & Controls */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        <button
          onClick={resetCamera}
          title="Reset Sudut Kamera"
          className="p-2 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-cyan-400 border border-slate-700/60 rounded-lg transition-colors shadow-md"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Inspector Animation Testing Toolbar */}
      {mode === 'inspector' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1.5 bg-slate-900/90 backdrop-blur-md border border-purple-500/30 rounded-xl shadow-xl pointer-events-auto max-w-[95vw] overflow-x-auto">
          <button
            onClick={() => setIsPlayingAnim(!isPlayingAnim)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
              isPlayingAnim
                ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {isPlayingAnim ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlayingAnim ? 'Pause' : 'Play'}</span>
          </button>

          {(['idle', 'walk', 'attack', 'dance', 'wave', 'guard'] as NPCAnimation[]).map((anim) => (
            <button
              key={anim}
              onClick={() => setActiveAnimation(anim)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                activeAnimation === anim
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {anim}
            </button>
          ))}
        </div>
      )}

      {/* Baseplate Status HUD */}
      {mode === 'baseplate' && (
        <div className="absolute bottom-4 left-4 p-3 bg-slate-900/90 backdrop-blur-md border border-cyan-500/30 rounded-xl pointer-events-auto text-xs space-y-1 shadow-lg max-w-xs">
          <div className="flex items-center justify-between text-slate-400 font-mono">
            <span>Posisi Karakter</span>
            <span className="text-cyan-300 font-bold">
              X:{playerPos.x.toFixed(1)} Z:{playerPos.z.toFixed(1)}
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            {isMobileTouch
              ? 'Gunakan stik virtual di pojok kiri bawah untuk bergerak.'
              : 'Gunakan WASD untuk berjalan. Tekan [E] saat mendekati NPC.'}
          </div>
          {activePathWaypoints.length > 0 && (
            <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-mono">
              <Zap className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span>PathfindingService: {activePathWaypoints.length} waypoints aktif</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
