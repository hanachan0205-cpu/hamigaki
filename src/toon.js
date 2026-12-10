import * as THREE from 'three';

let sharedGradientMap = null;
const outlineMaterialCache = new Map();

/**
 * ./rat.jpg のようなパキッと明暗が分かれる4階調トゥーン用 DataTexture を生成
 */
export function getToonGradientMap() {
  if (sharedGradientMap) return sharedGradientMap;

  // 4階調（暗すぎず彩度をしっかり残すポップな明暗バランス）
  const shades = [108, 162, 216, 255];
  const data = new Uint8Array(shades.length * 4);
  for (let i = 0; i < shades.length; i++) {
    const v = shades[i];
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }

  const texture = new THREE.DataTexture(data, shades.length, 1, THREE.RGBAFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  sharedGradientMap = texture;
  return sharedGradientMap;
}

/**
 * 共通の MeshToonMaterial を生成
 */
export function createToonMaterial(color, options = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...options
  });
}

/**
 * 背面法（THREE.BackSide）で法線方向に均一な太さで押し出す黒アウトライン用 ShaderMaterial
 */
export function getOutlineMaterial(thickness = 0.045, colorHex = 0x18151f) {
  const key = `${thickness.toFixed(4)}_${colorHex}`;
  if (outlineMaterialCache.has(key)) {
    return outlineMaterialCache.get(key);
  }

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) }
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec3 displaced = position + normal * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true
  });

  outlineMaterialCache.set(key, mat);
  return mat;
}

/**
 * 指定したメッシュに背面法の黒アウトラインを子メッシュとして付与
 */
export function addOutline(mesh, thickness = 0.045, colorHex = 0x18151f) {
  const outlineMat = getOutlineMaterial(thickness, colorHex);
  const outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
  outlineMesh.name = 'toon-outline';
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  outlineMesh.frustumCulled = mesh.frustumCulled;
  mesh.add(outlineMesh);
  return outlineMesh;
}

/**
 * トゥーンメッシュ＋アウトラインをまとめて作成するヘルパー
 */
export function createToonMesh(geometry, colorOrMaterial, options = {}) {
  const {
    outline = 0.045,
    outlineColor = 0x18151f,
    castShadow = true,
    receiveShadow = true,
    materialOptions = {}
  } = options;

  const material =
    colorOrMaterial instanceof THREE.Material
      ? colorOrMaterial
      : createToonMaterial(colorOrMaterial, materialOptions);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;

  if (outline > 0) {
    addOutline(mesh, outline, outlineColor);
  }

  return mesh;
}
