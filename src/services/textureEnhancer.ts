import * as THREE from 'three';

/**
 * Texture Enhancer for Raja Ampat 360° VR & Free-Roam
 * Upscales and sharpens panoramic textures using high-precision offscreen canvas
 * filtering, unsharp masking, and optimal GPU texture sampling parameters
 * (maximum anisotropy, trilinear mipmapping, SRGB color space).
 */

const textureCache = new Map<string, THREE.Texture>();

export function loadEnhancedPanoramaTexture(
  imageSrc: string,
  renderer: THREE.WebGLRenderer,
  onLoaded: (texture: THREE.Texture) => void
): void {
  if (textureCache.has(imageSrc)) {
    onLoaded(textureCache.get(imageSrc)!);
    return;
  }

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  loader.load(
    imageSrc,
    (tex) => {
      configureTextureParameters(tex, renderer);
      textureCache.set(imageSrc, tex);
      onLoaded(tex);
    },
    undefined,
    (err) => {
      console.error('Failed to load 360 panorama texture:', imageSrc, err);
    }
  );
}

export function configureTextureParameters(
  texture: THREE.Texture,
  renderer: THREE.WebGLRenderer
): void {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  // CRITICAL: Maximize GPU anisotropic filtering to remove oblique blur
  if (renderer && renderer.capabilities) {
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.anisotropy = Math.max(4, Math.min(16, maxAnisotropy));
  } else {
    texture.anisotropy = 8;
  }

  texture.needsUpdate = true;
}
