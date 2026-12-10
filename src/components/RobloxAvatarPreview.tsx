import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { NpcData, NpcAnimationState } from '../types/roblox';
import { RotateCw, Play, Pause, Sparkles, Shield, User, Heart, Zap, Crosshair } from 'lucide-react';

interface RobloxAvatarPreviewProps {
  npc: NpcData;
  animationState?: NpcAnimationState;
  onAnimationChange?: (anim: NpcAnimationState) => void;
}

export const RobloxAvatarPreview: React.FC<RobloxAvatarPreviewProps> = ({
  npc,
  animationState = 'idle',
  onAnimationChange
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Three.js refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const characterGroupRef = useRef<THREE.Group | null>(null);

  // Character body parts refs for animation
  const partsRef = useRef<{
    head?: THREE.Mesh;
    torso?: THREE.Mesh;
    leftArm?: THREE.Group;
    rightArm?: THREE.Group;
    leftLeg?: THREE.Group;
    rightLeg?: THREE.Group;
    accessoryGroup?: THREE.Group;
  }>({});

  // Orbital controls state
  const isDraggingRef = useRef<boolean>(false);
  const prevMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cameraAngleRef = useRef<{ theta: number; phi: number; radius: number }>({
    theta: Math.PI / 4,
    phi: Math.PI / 2.4,
    radius: 9.5
  });
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(true);
  const [activeAnim, setActiveAnim] = useState<NpcAnimationState>(animationState);

  // ProximityPrompt test state
  const [promptHoldProgress, setPromptHoldProgress] = useState<number>(0);
  const [isPromptTriggered, setIsPromptTriggered] = useState<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveAnim(animationState);
  }, [animationState]);

  // ==========================================
  // INITIALIZE 3D ROBLOX CHARACTER SCENE
  // ==========================================
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth || 400;
    const height = containerRef.current.clientHeight || 400;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090e); // Deep cyber black
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    cameraRef.current = camera;

    // 3. Renderer with antialiasing and high pixel ratio
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // 4. Lighting: Neon Cyber Rim Lighting (Cyan Key + Purple Fill + Warm Ambient)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const cyanKeyLight = new THREE.DirectionalLight(0x00f0ff, 1.6);
    cyanKeyLight.position.set(5, 8, 6);
    cyanKeyLight.castShadow = true;
    scene.add(cyanKeyLight);

    const purpleRimLight = new THREE.DirectionalLight(0xa855f7, 1.8);
    purpleRimLight.position.set(-6, 5, -5);
    scene.add(purpleRimLight);

    // 5. Cyber Hologram Ground Platform
    const floorGeo = new THREE.CylinderGeometry(4.2, 4.5, 0.3, 32);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.8,
      metalness: 0.2
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    scene.add(floor);

    // Neon glowing rings on platform
    const ringGeo = new THREE.RingGeometry(3.6, 3.8, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide
    });
    const neonRing = new THREE.Mesh(ringGeo, ringMat);
    neonRing.position.y = 0.02;
    scene.add(neonRing);

    const innerRingGeo = new THREE.RingGeometry(2.0, 2.1, 32);
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = 0.02;
    scene.add(innerRing);

    // Grid pattern
    const grid = new THREE.GridHelper(8, 16, 0x00f0ff, 0x334155);
    grid.position.y = 0.03;
    scene.add(grid);

    // 6. Character Group
    const charGroup = new THREE.Group();
    charGroup.position.y = 0.0;
    scene.add(charGroup);
    characterGroupRef.current = charGroup;

    // Build the Roblox Character Mesh hierarchy
    buildCharacter(charGroup, npc);

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation & Render Loop
    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Auto rotation
      if (isAutoRotating && !isDraggingRef.current) {
        cameraAngleRef.current.theta += 0.008;
      }

      // Update camera position from spherical angles
      const { theta, phi, radius } = cameraAngleRef.current;
      const camX = radius * Math.sin(phi) * Math.sin(theta);
      const camY = radius * Math.cos(phi) + 2.2;
      const camZ = radius * Math.sin(phi) * Math.cos(theta);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, 2.3, 0);

      // Animate Character Body Parts based on activeAnim
      animateCharacterParts(elapsedTime, activeAnim);

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update Character appearance whenever NPC props change
  useEffect(() => {
    if (characterGroupRef.current) {
      // Clear old meshes
      while (characterGroupRef.current.children.length > 0) {
        const obj = characterGroupRef.current.children[0];
        characterGroupRef.current.remove(obj);
      }
      buildCharacter(characterGroupRef.current, npc);
    }
  }, [npc]);

  // ==========================================
  // BUILD ROBLOX MESH HIERARCHY
  // ==========================================
  const buildCharacter = (group: THREE.Group, data: NpcData) => {
    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(data.appearance.skinColor),
      roughness: 0.6
    });

    const torsoMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(data.appearance.torsoColor),
      roughness: 0.5,
      metalness: 0.1
    });

    const legsMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(data.appearance.legsColor),
      roughness: 0.6
    });

    const armsMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(data.appearance.armsColor || data.appearance.skinColor),
      roughness: 0.6
    });

    // 1. Torso (2 x 2 x 1)
    const torsoGeo = new THREE.BoxGeometry(2.0, 2.0, 1.0);
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.set(0, 3.0, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    group.add(torso);
    partsRef.current.torso = torso;

    // 2. Head (1.2 x 1.2 x 1.2 cylinder or beveled box)
    const headGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.6, 0);
    head.castShadow = true;
    torso.add(head);
    partsRef.current.head = head;

    // Face Decal details (Expressive eyes & mouth)
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 128;
    faceCanvas.height = 128;
    const fctx = faceCanvas.getContext('2d');
    if (fctx) {
      fctx.fillStyle = data.appearance.skinColor;
      fctx.fillRect(0, 0, 128, 128);

      // Draw eyes
      fctx.fillStyle = '#0a0a0a';
      if (data.appearance.faceStyle === 'smile') {
        fctx.beginPath();
        fctx.arc(38, 48, 8, 0, Math.PI * 2);
        fctx.arc(90, 48, 8, 0, Math.PI * 2);
        fctx.fill();

        // White specular eye dots
        fctx.fillStyle = '#ffffff';
        fctx.beginPath();
        fctx.arc(35, 45, 3, 0, Math.PI * 2);
        fctx.arc(87, 45, 3, 0, Math.PI * 2);
        fctx.fill();

        // Smile mouth
        fctx.strokeStyle = '#0a0a0a';
        fctx.lineWidth = 4;
        fctx.beginPath();
        fctx.arc(64, 76, 24, 0.2, Math.PI - 0.2);
        fctx.stroke();
      } else if (data.appearance.faceStyle === 'demon') {
        // Red glowing demon eyes
        fctx.fillStyle = '#ef4444';
        fctx.beginPath();
        fctx.moveTo(25, 42);
        fctx.lineTo(50, 52);
        fctx.lineTo(30, 56);
        fctx.fill();

        fctx.beginPath();
        fctx.moveTo(103, 42);
        fctx.lineTo(78, 52);
        fctx.lineTo(98, 56);
        fctx.fill();

        // Fangs mouth
        fctx.fillStyle = '#ffffff';
        fctx.fillRect(52, 78, 8, 14);
        fctx.fillRect(68, 78, 8, 14);
      } else if (data.appearance.faceStyle === 'guard') {
        // Stoic guard visor
        fctx.fillStyle = '#00f0ff';
        fctx.fillRect(20, 42, 88, 16);
      } else {
        // Normal neutral
        fctx.fillStyle = '#0a0a0a';
        fctx.fillRect(34, 46, 12, 12);
        fctx.fillRect(82, 46, 12, 12);
        fctx.fillRect(48, 82, 32, 4);
      }
    }

    const faceTex = new THREE.CanvasTexture(faceCanvas);
    const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });
    const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), faceMat);
    facePlane.position.set(0, 0, 0.61);
    head.add(facePlane);

    // Hair Style
    if (data.appearance.hairStyle !== 'none') {
      const hairMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(data.appearance.hairColor || '#171717'),
        roughness: 0.7
      });

      if (data.appearance.hairStyle === 'spiky') {
        const hairGroup = new THREE.Group();
        for (let i = -2; i <= 2; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 4), hairMat);
          spike.position.set(i * 0.24, 0.75, (Math.abs(i) % 2) * 0.1);
          spike.rotation.z = -i * 0.2;
          hairGroup.add(spike);
        }
        head.add(hairGroup);
      } else if (data.appearance.hairStyle === 'dreadlocks') {
        const dreadGroup = new THREE.Group();
        for (let d = 0; d < 8; d++) {
          const angle = (d / 8) * Math.PI;
          const dread = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), hairMat);
          dread.position.set(Math.cos(angle) * 0.65, 0.1, Math.sin(angle) * 0.65);
          dread.rotation.x = 0.2;
          dreadGroup.add(dread);
        }
        head.add(dreadGroup);
      } else if (data.appearance.hairStyle === 'hood') {
        const hoodGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
        const hood = new THREE.Mesh(hoodGeo, torsoMat);
        hood.position.set(0, 0.05, -0.05);
        head.add(hood);
      }
    }

    // 3. Left Arm with Pivot Group (1.0 x 2.0 x 1.0)
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-1.5, 0.9, 0); // Shoulder pivot
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 1.0), armsMat);
    leftArm.position.set(0, -1.0, 0);
    leftArm.castShadow = true;
    leftArmGroup.add(leftArm);
    torso.add(leftArmGroup);
    partsRef.current.leftArm = leftArmGroup;

    // 4. Right Arm with Pivot Group (1.0 x 2.0 x 1.0)
    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(1.5, 0.9, 0); // Shoulder pivot
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 1.0), armsMat);
    rightArm.position.set(0, -1.0, 0);
    rightArm.castShadow = true;
    rightArmGroup.add(rightArm);
    torso.add(rightArmGroup);
    partsRef.current.rightArm = rightArmGroup;

    // 5. Left Leg with Hip Pivot Group (1.0 x 2.0 x 1.0)
    const leftLegGroup = new THREE.Group();
    leftLegGroup.position.set(-0.5, 2.0, 0); // Hip pivot
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 1.0), legsMat);
    leftLeg.position.set(0, -1.0, 0);
    leftLeg.castShadow = true;
    leftLegGroup.add(leftLeg);
    group.add(leftLegGroup);
    partsRef.current.leftLeg = leftLegGroup;

    // 6. Right Leg with Hip Pivot Group (1.0 x 2.0 x 1.0)
    const rightLegGroup = new THREE.Group();
    rightLegGroup.position.set(0.5, 2.0, 0); // Hip pivot
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 1.0), legsMat);
    rightLeg.position.set(0, -1.0, 0);
    rightLeg.castShadow = true;
    rightLegGroup.add(rightLeg);
    group.add(rightLegGroup);
    partsRef.current.rightLeg = rightLegGroup;

    // 7. Accessories
    if (data.appearance.accessory === 'merchant_backpack') {
      const packMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.8), packMat);
      pack.position.set(0, 0, -0.9);
      torso.add(pack);
    } else if (data.appearance.accessory === 'sword_back') {
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.1), bladeMat);
      blade.position.set(0.3, 0.4, -0.7);
      blade.rotation.z = Math.PI / 4;
      torso.add(blade);
    } else if (data.appearance.accessory === 'shield_guard') {
      const shieldMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.8, roughness: 0.3 });
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.2), shieldMat);
      shield.position.set(-0.7, -0.2, 0.4);
      leftArm.add(shield);
    } else if (data.appearance.accessory === 'crown') {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.3, 8), goldMat);
      crown.position.set(0, 0.75, 0);
      head.add(crown);
    }
  };

  // ==========================================
  // PROCEDURAL ANIMATION CONTROLLER
  // ==========================================
  const animateCharacterParts = (time: number, anim: NpcAnimationState) => {
    const { leftArm, rightArm, leftLeg, rightLeg, head, torso } = partsRef.current;
    if (!leftArm || !rightArm || !leftLeg || !rightLeg || !head || !torso) return;

    if (anim === 'idle') {
      // Subtle rhythmic breathing
      torso.position.y = 3.0 + Math.sin(time * 2.5) * 0.04;
      head.position.y = 1.6 + Math.sin(time * 2.5 + 0.3) * 0.02;
      leftArm.rotation.x = Math.sin(time * 2.5) * 0.06;
      rightArm.rotation.x = -Math.sin(time * 2.5) * 0.06;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftArm.rotation.z = -0.05;
      rightArm.rotation.z = 0.05;
    } else if (anim === 'walk') {
      const speed = 7.0;
      leftLeg.rotation.x = Math.sin(time * speed) * 0.6;
      rightLeg.rotation.x = -Math.sin(time * speed) * 0.6;
      leftArm.rotation.x = -Math.sin(time * speed) * 0.6;
      rightArm.rotation.x = Math.sin(time * speed) * 0.6;
      torso.position.y = 3.0 + Math.abs(Math.sin(time * speed)) * 0.1;
    } else if (anim === 'run') {
      const speed = 12.0;
      leftLeg.rotation.x = Math.sin(time * speed) * 0.9;
      rightLeg.rotation.x = -Math.sin(time * speed) * 0.9;
      leftArm.rotation.x = -Math.sin(time * speed) * 0.9;
      rightArm.rotation.x = Math.sin(time * speed) * 0.9;
      torso.position.y = 3.0 + Math.abs(Math.sin(time * speed)) * 0.18;
      torso.rotation.x = 0.15; // Leaning forward
    } else if (anim === 'wave') {
      torso.position.y = 3.0;
      leftArm.rotation.x = 0;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      // Raise right arm and wave forearm
      rightArm.rotation.z = Math.PI - 0.4;
      rightArm.rotation.y = Math.sin(time * 8.0) * 0.3;
      rightArm.rotation.x = 0;
    } else if (anim === 'attack') {
      const swingSpeed = time * 8.0;
      rightArm.rotation.x = -Math.PI / 2 + Math.sin(swingSpeed) * 0.9;
      rightArm.rotation.y = Math.cos(swingSpeed) * 0.4;
      torso.rotation.y = Math.sin(swingSpeed) * 0.25;
      leftArm.rotation.x = 0.3;
    } else if (anim === 'dance') {
      torso.position.y = 3.0 + Math.abs(Math.sin(time * 8)) * 0.3;
      torso.rotation.z = Math.sin(time * 4) * 0.2;
      leftArm.rotation.z = -Math.PI / 2 + Math.sin(time * 6) * 0.5;
      rightArm.rotation.z = Math.PI / 2 - Math.sin(time * 6) * 0.5;
      leftLeg.rotation.z = Math.sin(time * 4) * 0.2;
      rightLeg.rotation.z = -Math.sin(time * 4) * 0.2;
    }
  };

  // ==========================================
  // ORBITAL MOUSE & TOUCH CONTROLS
  // ==========================================
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - prevMouseRef.current.x;
    const dy = e.clientY - prevMouseRef.current.y;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };

    cameraAngleRef.current.theta -= dx * 0.01;
    cameraAngleRef.current.phi = Math.max(
      0.2,
      Math.min(Math.PI / 2 - 0.05, cameraAngleRef.current.phi - dy * 0.01)
    );
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    cameraAngleRef.current.radius = Math.max(
      5.0,
      Math.min(16.0, cameraAngleRef.current.radius + e.deltaY * 0.01)
    );
  };

  // ProximityPrompt Hold Simulation
  const handlePromptMouseDown = () => {
    if (!npc.proximityPrompt.enabled) return;
    setIsPromptTriggered(false);
    const duration = (npc.proximityPrompt.holdDuration || 0.5) * 1000;
    const startTime = Date.now();

    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, (elapsed / duration) * 100);
      setPromptHoldProgress(progress);

      if (progress >= 100) {
        clearInterval(holdTimerRef.current!);
        setIsPromptTriggered(true);
      }
    }, 20);
  };

  const handlePromptMouseUp = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setPromptHoldProgress(0);
  };

  const archetypeKey = (npc.archetype || npc.role || 'guide') as string;
  const badgeColors: Record<string, string> = {
    merchant: 'from-amber-500 to-yellow-600 border-amber-400 text-amber-200',
    guard: 'from-purple-600 to-indigo-600 border-purple-400 text-purple-200',
    guide: 'from-cyan-500 to-blue-600 border-cyan-400 text-cyan-200',
    enemy: 'from-rose-600 to-red-700 border-rose-400 text-rose-200',
    quest_giver: 'from-emerald-500 to-teal-600 border-emerald-400 text-emerald-200'
  };
  const archetypeBadgeColor = badgeColors[archetypeKey] || 'from-cyan-500 to-blue-600 border-cyan-400 text-cyan-200';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[380px] md:h-[450px] rounded-2xl overflow-hidden bg-slate-950 border border-cyan-500/30 shadow-2xl select-none group"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

      {/* Overhead Roblox BillboardGui Simulation */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center gap-1.5 z-10 animate-in fade-in">
        {/* Name and Archetype Badge */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 shadow-lg text-xs font-bold text-white">
          <span>{npc.name}</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-mono tracking-wider bg-gradient-to-r border ${archetypeBadgeColor}`}
          >
            {npc.archetype}
          </span>
        </div>

        {/* Health Bar */}
        <div className="w-36 h-2 rounded-full bg-slate-900 border border-white/20 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
            style={{ width: `${Math.min(100, (npc.health / npc.maxHealth) * 100)}%` }}
          />
        </div>
      </div>

      {/* ProximityPrompt Interactive Simulation Overlay */}
      {npc.proximityPrompt.enabled && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20">
          <button
            onMouseDown={handlePromptMouseDown}
            onMouseUp={handlePromptMouseUp}
            onTouchStart={handlePromptMouseDown}
            onTouchEnd={handlePromptMouseUp}
            className="group/prompt relative flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-950/90 hover:bg-slate-900 border-2 border-cyan-400/80 shadow-2xl shadow-cyan-500/30 text-white cursor-pointer active:scale-95 transition-all"
          >
            {/* Hold progress circular dial */}
            <div className="relative w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center border border-cyan-400/40">
              <span className="font-mono font-bold text-xs text-cyan-300">[E]</span>
              {promptHoldProgress > 0 && (
                <div
                  className="absolute inset-0 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin"
                  style={{ animationDuration: '0.6s' }}
                />
              )}
            </div>

            <div className="text-left">
              <span className="text-xs text-slate-400 block font-medium leading-none">
                {npc.proximityPrompt.objectText}
              </span>
              <span className="text-sm font-bold text-cyan-200 block mt-1 leading-none">
                {npc.proximityPrompt.actionText}
              </span>
            </div>
          </button>

          {isPromptTriggered && (
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-emerald-950 border border-emerald-400 text-emerald-300 text-xs font-semibold whitespace-nowrap animate-in fade-in zoom-in">
              ✓ ProximityPrompt Berhasil Dipicu!
            </div>
          )}
        </div>
      )}

      {/* Bottom Controls Bar: Animations & Orbit Toggle */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 p-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 z-10">
        {/* Animation Selector */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['idle', 'walk', 'run', 'wave', 'attack', 'dance'] as NpcAnimationState[]).map((anim) => (
            <button
              key={anim}
              onClick={() => {
                setActiveAnim(anim);
                if (onAnimationChange) onAnimationChange(anim);
              }}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg capitalize transition-colors whitespace-nowrap cursor-pointer ${
                activeAnim === anim
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
              }`}
            >
              {anim}
            </button>
          ))}
        </div>

        {/* 360 Auto-Rotate Toggle */}
        <button
          onClick={() => setIsAutoRotating(!isAutoRotating)}
          title="Toggle 360 Auto-Rotate"
          className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
            isAutoRotating
              ? 'bg-cyan-950 text-cyan-300 border-cyan-400/50'
              : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
          }`}
        >
          <RotateCw className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
          <span className="hidden sm:inline">360° Orbit</span>
        </button>
      </div>
    </div>
  );
};
