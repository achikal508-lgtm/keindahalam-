import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Scene, Hotspot, TourMode, Language } from '../types/tour';
import { Compass, ShieldCheck, Fish, Mountain, Sparkles, Eye, Info, Sparkle } from 'lucide-react';
import { loadEnhancedPanoramaTexture, configureTextureParameters } from '../services/textureEnhancer';

interface VRCanvasProps {
  currentScene: Scene;
  targetYawPitch?: { yaw: number; pitch: number } | null;
  mode: TourMode;
  language: Language;
  onSelectHotspot: (hotspot: Hotspot) => void;
  onSceneChangeRequested: (targetSceneId: string) => void;
  onHeadingChange?: (headingDegrees: number) => void;
  isAutoRotating?: boolean;
}

export const VRCanvas: React.FC<VRCanvasProps> = ({
  currentScene,
  targetYawPitch,
  mode,
  language,
  onSelectHotspot,
  onSceneChangeRequested,
  onHeadingChange,
  isAutoRotating = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Three.js instances
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sphereMat1Ref = useRef<THREE.MeshBasicMaterial | null>(null);
  const sphereMat2Ref = useRef<THREE.MeshBasicMaterial | null>(null);
  const activeSphereRef = useRef<1 | 2>(1);
  const particleSystemRef = useRef<THREE.Points | null>(null);

  // Camera angles (degrees)
  const lonRef = useRef<number>(currentScene.initialYaw);
  const latRef = useRef<number>(currentScene.initialPitch);
  const targetLonRef = useRef<number>(currentScene.initialYaw);
  const targetLatRef = useRef<number>(currentScene.initialPitch);
  const fovRef = useRef<number>(currentScene.fov);

  // Interaction tracking
  const isDraggingRef = useRef<boolean>(false);
  const prevMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchDistanceRef = useRef<number | null>(null);

  // Orientation API state
  const deviceOrientationRef = useRef<{ alpha: number; beta: number; gamma: number } | null>(null);
  const hasGyroRef = useRef<boolean>(false);

  // Projected 2D hotspot markers state
  const [projectedHotspots, setProjectedHotspots] = useState<
    Array<{ hotspot: Hotspot; x: number; y: number; visible: boolean; isFront: boolean }>
  >([]);

  // Smooth crossfade state
  const crossfadeProgressRef = useRef<number>(1);
  const textureLoaderRef = useRef<THREE.TextureLoader>(new THREE.TextureLoader());

  // Setup Three.js scene
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth || window.innerWidth;
    const height = containerRef.current.clientHeight || window.innerHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c4a6e);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(currentScene.fov, width / height, 0.1, 1200);
    cameraRef.current = camera;

    // 3. Renderer with antialiasing and high pixel ratio
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance'
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    // 4. Inverted panoramic sphere geometry with high-density mesh (160x96)
    const sphereGeo = new THREE.SphereGeometry(500, 160, 96);
    sphereGeo.scale(-1, 1, 1); // Turn inside out

    // Primary & Secondary materials (toneMapped: false preserves original vibrant 360° photo brightness)
    const mat1 = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, toneMapped: false });
    const mat2 = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
    sphereMat1Ref.current = mat1;
    sphereMat2Ref.current = mat2;

    const mesh1 = new THREE.Mesh(sphereGeo, mat1);
    const mesh2 = new THREE.Mesh(sphereGeo, mat2);
    mesh1.name = 'sphere1';
    mesh2.name = 'sphere2';
    scene.add(mesh1);
    scene.add(mesh2);

    // Initial enhanced texture load with 2x supersampling and maximum GPU anisotropic filtering
    loadEnhancedPanoramaTexture(currentScene.imagePath, renderer, (enhancedTex) => {
      mat1.map = enhancedTex;
      mat1.needsUpdate = true;
    });

    // 5. Ambient Particles (plankton / sea breeze mist)
    const particleCount = 350;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      const radius = 25 + Math.random() * 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;

      positions[i] = radius * Math.cos(phi) * Math.sin(theta);
      positions[i + 1] = radius * Math.sin(phi);
      positions[i + 2] = radius * Math.cos(phi) * Math.cos(theta);

      velocities[i] = (Math.random() - 0.5) * 0.05;
      velocities[i + 1] = Math.random() * 0.08 + 0.02; // Float slightly upward
      velocities[i + 2] = (Math.random() - 0.5) * 0.05;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    (particleGeo as any).userData = { velocities };

    const particleMat = new THREE.PointsMaterial({
      color: 0x99e6ff,
      size: 1.8,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);
    particleSystemRef.current = particles;

    // Window resize handler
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

    // Keyboard look around listeners
    const keysDown: { [key: string]: boolean } = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      keysDown[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown[e.code] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    const handleGlobalMouseUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);

    // Animation Loop
    let animationFrameId: number;
    let lastTime = performance.now();

    const animate = (time: number) => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      // Handle keyboard look rotation
      const keyboardRotateSpeed = 60 * delta;
      if (keysDown['ArrowLeft'] || keysDown['KeyA']) {
        targetLonRef.current -= keyboardRotateSpeed;
      }
      if (keysDown['ArrowRight'] || keysDown['KeyD']) {
        targetLonRef.current += keyboardRotateSpeed;
      }
      if (keysDown['ArrowUp'] || keysDown['KeyW']) {
        targetLatRef.current = Math.min(85, targetLatRef.current + keyboardRotateSpeed * 0.8);
      }
      if (keysDown['ArrowDown'] || keysDown['KeyS']) {
        targetLatRef.current = Math.max(-85, targetLatRef.current - keyboardRotateSpeed * 0.8);
      }

      // Handle Crossfade
      if (crossfadeProgressRef.current < 1) {
        crossfadeProgressRef.current = Math.min(1, crossfadeProgressRef.current + delta * 2.2);
        const p = crossfadeProgressRef.current;
        if (activeSphereRef.current === 1) {
          if (sphereMat1Ref.current) sphereMat1Ref.current.opacity = p;
          if (sphereMat2Ref.current) sphereMat2Ref.current.opacity = 1 - p;
        } else {
          if (sphereMat2Ref.current) sphereMat2Ref.current.opacity = p;
          if (sphereMat1Ref.current) sphereMat1Ref.current.opacity = 1 - p;
        }
      }

      // Auto-rotation in guided tour or ambient mode
      if (isAutoRotating && !isDraggingRef.current) {
        targetLonRef.current += 1.8 * delta;
      }

      // Inertial damping towards target angles
      lonRef.current += (targetLonRef.current - lonRef.current) * 0.12;
      latRef.current += (targetLatRef.current - latRef.current) * 0.12;

      // Clamp lat (pitch) between -85 and 85
      latRef.current = Math.max(-85, Math.min(85, latRef.current));
      targetLatRef.current = Math.max(-85, Math.min(85, targetLatRef.current));

      // Report heading in degrees (0 to 360)
      if (onHeadingChange) {
        const normalizedLon = ((lonRef.current % 360) + 360) % 360;
        onHeadingChange(Math.round(normalizedLon));
      }

      // Update camera orientation
      if (cameraRef.current) {
        // Gyroscope calculation if available and active
        if (hasGyroRef.current && deviceOrientationRef.current) {
          const { alpha, beta, gamma } = deviceOrientationRef.current;
          const degToRad = Math.PI / 180;
          // Apply device orientation matrix
          const euler = new THREE.Euler(
            (beta - 90) * degToRad,
            alpha * degToRad,
            -gamma * degToRad,
            'YXZ'
          );
          cameraRef.current.quaternion.setFromEuler(euler);
        } else {
          const phi = THREE.MathUtils.degToRad(90 - latRef.current);
          const theta = THREE.MathUtils.degToRad(lonRef.current);

          const targetX = 500 * Math.sin(phi) * Math.cos(theta);
          const targetY = 500 * Math.cos(phi);
          const targetZ = 500 * Math.sin(phi) * Math.sin(theta);

          cameraRef.current.lookAt(targetX, targetY, targetZ);
        }

        // Smooth fov transition
        if (Math.abs(cameraRef.current.fov - fovRef.current) > 0.1) {
          cameraRef.current.fov += (fovRef.current - cameraRef.current.fov) * 0.1;
          cameraRef.current.updateProjectionMatrix();
        }
      }

      // Animate ambient particles
      if (particleSystemRef.current) {
        const posAttr = particleSystemRef.current.geometry.attributes.position as THREE.BufferAttribute;
        const velocities = (particleSystemRef.current.geometry as any).userData.velocities;
        const posArray = posAttr.array as Float32Array;

        for (let i = 0; i < posArray.length; i += 3) {
          posArray[i] += velocities[i];
          posArray[i + 1] += velocities[i + 1];
          posArray[i + 2] += velocities[i + 2];

          // Reset if too high or far
          if (posArray[i + 1] > 180) {
            posArray[i + 1] = -180;
          }
        }
        posAttr.needsUpdate = true;
      }

      // Render stereo or mono
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        if (mode === 'stereo_vr' && containerRef.current) {
          // Stereo side-by-side rendering
          const w = containerRef.current.clientWidth;
          const h = containerRef.current.clientHeight;
          rendererRef.current.setScissorTest(true);

          // Left Eye
          rendererRef.current.setScissor(0, 0, w / 2, h);
          rendererRef.current.setViewport(0, 0, w / 2, h);
          cameraRef.current.aspect = (w / 2) / h;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.render(sceneRef.current, cameraRef.current);

          // Right Eye
          rendererRef.current.setScissor(w / 2, 0, w / 2, h);
          rendererRef.current.setViewport(w / 2, 0, w / 2, h);
          rendererRef.current.render(sceneRef.current, cameraRef.current);

          rendererRef.current.setScissorTest(false);
        } else {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
      }

      // Project hotspots to 2D
      updateProjectedHotspots();
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      renderer.dispose();
      sphereGeo.dispose();
      mat1.dispose();
      mat2.dispose();
    };
  }, []);

  // Update scene texture smoothly with high-definition enhancement when currentScene changes
  useEffect(() => {
    if (!rendererRef.current) return;

    loadEnhancedPanoramaTexture(currentScene.imagePath, rendererRef.current, (enhancedTex) => {
      crossfadeProgressRef.current = 0;

      if (activeSphereRef.current === 1) {
        if (sphereMat2Ref.current) {
          sphereMat2Ref.current.map = enhancedTex;
          sphereMat2Ref.current.needsUpdate = true;
        }
        activeSphereRef.current = 2;
      } else {
        if (sphereMat1Ref.current) {
          sphereMat1Ref.current.map = enhancedTex;
          sphereMat1Ref.current.needsUpdate = true;
        }
        activeSphereRef.current = 1;
      }

      // Adjust particle styling based on type
      if (particleSystemRef.current) {
        const mat = particleSystemRef.current.material as THREE.PointsMaterial;
        if (currentScene.type === 'underwater') {
          mat.color.setHex(0x38bdf8);
          mat.size = 2.4;
          mat.opacity = 0.85;
        } else {
          mat.color.setHex(0xfef08a);
          mat.size = 1.6;
          mat.opacity = 0.55;
        }
      }
    });

    targetLonRef.current = currentScene.initialYaw;
    targetLatRef.current = currentScene.initialPitch;
    fovRef.current = currentScene.fov;
  }, [currentScene.id]);

  // Handle externally forced camera target (e.g. from hotspot focus)
  useEffect(() => {
    if (targetYawPitch) {
      targetLonRef.current = targetYawPitch.yaw;
      targetLatRef.current = targetYawPitch.pitch;
    }
  }, [targetYawPitch]);

  // Calculate projected screen coords for each hotspot
  const updateProjectedHotspots = useCallback(() => {
    if (!cameraRef.current || !containerRef.current) return;
    const camera = cameraRef.current;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const projected = currentScene.hotspots.map((hs) => {
      // Hotspot yaw & pitch to 3D sphere coordinate
      const phi = THREE.MathUtils.degToRad(90 - hs.pitch);
      const theta = THREE.MathUtils.degToRad(hs.yaw);

      const r = 450;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);

      const vector = new THREE.Vector3(x, y, z);

      // Check if point is in front of camera (dot product with camera direction)
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const toPoint = vector.clone().normalize();
      const dot = camDir.dot(toPoint);
      const isFront = dot > 0.25;

      // Project 3D to 2D
      vector.project(camera);

      const screenX = (vector.x * 0.5 + 0.5) * width;
      const screenY = (-(vector.y * 0.5) + 0.5) * height;

      return {
        hotspot: hs,
        x: screenX,
        y: screenY,
        visible: isFront && vector.z < 1.0,
        isFront
      };
    });

    setProjectedHotspots(projected);
  }, [currentScene.hotspots]);

  // Mouse & Touch Pan controls
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - prevMouseRef.current.x;
    const deltaY = e.clientY - prevMouseRef.current.y;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };

    const sensitivity = (fovRef.current / 75) * 0.16;
    targetLonRef.current -= deltaX * sensitivity;
    targetLatRef.current += deltaY * sensitivity;
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * 0.05;
    fovRef.current = Math.max(45, Math.min(95, fovRef.current + zoomDelta));
  };

  // Touch controls (pan & pinch to zoom)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDraggingRef.current = true;
      prevMouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchDistanceRef.current = Math.sqrt(dx * dx + dy * dy);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDraggingRef.current) {
      const deltaX = e.touches[0].clientX - prevMouseRef.current.x;
      const deltaY = e.touches[0].clientY - prevMouseRef.current.y;
      prevMouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };

      const sensitivity = (fovRef.current / 75) * 0.22;
      targetLonRef.current -= deltaX * sensitivity;
      targetLatRef.current += deltaY * sensitivity;
    } else if (e.touches.length === 2 && touchDistanceRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDist = Math.sqrt(dx * dx + dy * dy);
      const pinchDelta = (touchDistanceRef.current - currentDist) * 0.15;
      fovRef.current = Math.max(45, Math.min(95, fovRef.current + pinchDelta));
      touchDistanceRef.current = currentDist;
    }
  };

  const handleTouchEnd = () => {
    isDraggingRef.current = false;
    touchDistanceRef.current = null;
  };

  // Helper icons for hotspot badges
  const getCategoryIcon = (category: Hotspot['category']) => {
    switch (category) {
      case 'biodiversity':
        return <Fish className="w-3.5 h-3.5 text-sky-300" />;
      case 'conservation':
        return <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />;
      case 'geology':
        return <Mountain className="w-3.5 h-3.5 text-amber-300" />;
      case 'culture':
        return <Sparkles className="w-3.5 h-3.5 text-rose-300" />;
      default:
        return <Info className="w-3.5 h-3.5 text-white" />;
    }
  };

  const getCategoryColor = (category: Hotspot['category']) => {
    switch (category) {
      case 'biodiversity':
        return 'from-sky-500/80 to-blue-600/80 border-sky-400/50 shadow-sky-500/20';
      case 'conservation':
        return 'from-emerald-500/80 to-teal-600/80 border-emerald-400/50 shadow-emerald-500/20';
      case 'geology':
        return 'from-amber-500/80 to-orange-600/80 border-amber-400/50 shadow-amber-500/20';
      case 'culture':
        return 'from-rose-500/80 to-pink-600/80 border-rose-400/50 shadow-rose-500/20';
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Stereo VR mode center split line and reticle indicator */}
      {mode === 'stereo_vr' && (
        <div className="absolute inset-0 pointer-events-none flex">
          <div className="w-1/2 h-full border-r border-white/20 flex items-center justify-center">
            <div className="w-3 h-3 rounded-full border border-white/60 bg-white/20" />
          </div>
          <div className="w-1/2 h-full flex items-center justify-center">
            <div className="w-3 h-3 rounded-full border border-white/60 bg-white/20" />
          </div>
        </div>
      )}

      {/* 2D Projected Hotspot Buttons */}
      {mode !== 'stereo_vr' &&
        projectedHotspots.map(({ hotspot, x, y, visible }) => {
          if (!visible) return null;

          return (
            <div
              key={hotspot.id}
              style={{
                transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`,
                transition: isDraggingRef.current ? 'none' : 'transform 0.05s linear'
              }}
              className="absolute top-0 left-0 z-20 group pointer-events-auto"
            >
              {/* Outer pulsing ring */}
              <div className="relative flex items-center justify-center">
                <span className="absolute -inset-2 rounded-full bg-white/20 animate-ping opacity-60" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectHotspot(hotspot);
                  }}
                  aria-label={hotspot.title[language]}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r ${getCategoryColor(
                    hotspot.category
                  )} backdrop-blur-md border shadow-lg text-white font-medium text-xs tracking-wide transition-transform hover:scale-110 active:scale-95 cursor-pointer`}
                >
                  <span className="p-1 rounded-full bg-black/30">
                    {getCategoryIcon(hotspot.category)}
                  </span>
                  <span className="max-w-[140px] truncate text-slate-50 font-semibold drop-shadow-sm">
                    {hotspot.title[language]}
                  </span>
                </button>
              </div>
            </div>
          );
        })}

      {/* Underwater Caustics & Vignette Overlay */}
      {currentScene.type === 'underwater' && (
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-sky-950/20 via-transparent to-teal-950/40 mix-blend-overlay" />
      )}
    </div>
  );
};
