import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';

/**
 * ./rat.jpg の草原のような鮮やかな黄緑＋芝の濃淡テクスチャをプロシージャル生成
 */
function createGrassTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 鮮やかな黄緑ベース
  ctx.fillStyle = '#6ad43b';
  ctx.fillRect(0, 0, size, size);

  // 柔らかい濃淡パッチ（./rat.jpgの明るい芝と深い芝の斑模様）
  const patches = [
    { color: '#7de349', count: 55, rMin: 18, rMax: 52 },
    { color: '#58bf30', count: 48, rMin: 16, rMax: 46 },
    { color: '#90eb59', count: 24, rMin: 10, rMax: 28 }
  ];
  for (const p of patches) {
    ctx.fillStyle = p.color;
    for (let i = 0; i < p.count; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = p.rMin + Math.random() * (p.rMax - p.rMin);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 芝のストローク模様
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const h = 5 + Math.random() * 9;
    ctx.strokeStyle = i % 2 === 0 ? '#4ca828' : '#8ef056';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 爽やかな青空のスカイドーム
 */
function createSkyDome() {
  const geo = new THREE.SphereGeometry(140, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#47b2ff') },
      uMidColor: { value: new THREE.Color('#8be0ff') },
      uBottomColor: { value: new THREE.Color('#d4f6e2') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.05, 0.25, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * モコモコしたデフォルメ広葉樹
 */
function createBroadleafTree(scale = 1, paletteIndex = 0) {
  const group = new THREE.Group();
  const trunkMat = createToonMaterial(0x8a5837);
  const leafColors = [0x38b54a, 0x4fcb44, 0x2d9b49, 0x62d63f];
  const leafMat = createToonMaterial(leafColors[paletteIndex % leafColors.length]);

  const trunk = createToonMesh(new THREE.CylinderGeometry(0.45, 0.72, 3.2, 10), trunkMat, {
    outline: 0.06
  });
  trunk.position.y = 1.6;
  group.add(trunk);

  // モコモコ冠（球体の集合）
  const puffs = [
    [0, 4.1, 0, 1.95],
    [-1.15, 3.55, 0.55, 1.35],
    [1.15, 3.6, 0.45, 1.38],
    [0.2, 3.5, -1.15, 1.4],
    [-0.65, 4.75, -0.35, 1.25],
    [0.75, 4.65, 0.25, 1.2]
  ];
  for (const [x, y, z, r] of puffs) {
    const puff = createToonMesh(new THREE.SphereGeometry(r, 12, 10), leafMat, {
      outline: 0.065
    });
    puff.position.set(x, y, z);
    group.add(puff);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * 丸みのあるデフォルメ針葉樹
 */
function createPineTree(scale = 1, paletteIndex = 0) {
  const group = new THREE.Group();
  const trunkMat = createToonMaterial(0x7a4c30);
  const leafColors = [0x248f52, 0x2ea658, 0x1e7d4a];
  const leafMat = createToonMaterial(leafColors[paletteIndex % leafColors.length]);

  const trunk = createToonMesh(new THREE.CylinderGeometry(0.35, 0.55, 2.2, 9), trunkMat, {
    outline: 0.055
  });
  trunk.position.y = 1.1;
  group.add(trunk);

  const tiers = [
    { y: 2.6, r: 2.1, h: 2.5 },
    { y: 4.1, r: 1.65, h: 2.3 },
    { y: 5.4, r: 1.15, h: 2.0 }
  ];
  for (const t of tiers) {
    const cone = createToonMesh(new THREE.ConeGeometry(t.r, t.h, 11), leafMat, {
      outline: 0.06
    });
    cone.position.y = t.y;
    group.add(cone);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * ./rat.jpg 風の赤いキノコ（白い水玉付き）
 */
function createRedMushroom(scale = 1) {
  const group = new THREE.Group();
  const stemMat = createToonMaterial(0xfff1d6);
  const capMat = createToonMaterial(0xf03a3a);
  const spotMat = createToonMaterial(0xffffff);

  const stem = createToonMesh(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 10), stemMat, {
    outline: 0.032
  });
  stem.position.y = 0.27;
  group.add(stem);

  const cap = createToonMesh(
    new THREE.SphereGeometry(0.58, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    capMat,
    { outline: 0.04 }
  );
  cap.position.y = 0.48;
  cap.scale.set(1, 0.72, 1);
  group.add(cap);

  // 白い水玉
  const spotGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const spotOffsets = [
    [0.24, 0.76, 0.2],
    [-0.28, 0.72, 0.16],
    [0.04, 0.84, -0.22],
    [-0.12, 0.74, -0.32],
    [0.32, 0.67, -0.15]
  ];
  for (const [x, y, z] of spotOffsets) {
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.position.set(x, y, z);
    spot.scale.set(1, 0.55, 1);
    group.add(spot);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * 切り株
 */
function createStump(scale = 1) {
  const group = new THREE.Group();
  const barkMat = createToonMaterial(0x805134);
  const topMat = createToonMaterial(0xe7c28a);

  const body = createToonMesh(new THREE.CylinderGeometry(0.68, 0.86, 0.9, 11), barkMat, {
    outline: 0.045
  });
  body.position.y = 0.45;
  group.add(body);

  const top = new THREE.Mesh(new THREE.CircleGeometry(0.64, 14), topMat);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.91;
  group.add(top);

  group.scale.setScalar(scale);
  return group;
}

/**
 * モコモコ茂み
 */
function createBush(scale = 1) {
  const group = new THREE.Group();
  const mat = createToonMaterial(Math.random() > 0.5 ? 0x3eb844 : 0x56cc3e);
  const parts = [
    [0, 0.55, 0, 0.8],
    [-0.58, 0.42, 0.2, 0.58],
    [0.6, 0.44, -0.15, 0.62],
    [0.12, 0.48, 0.5, 0.52]
  ];
  for (const [x, y, z, r] of parts) {
    const m = createToonMesh(new THREE.SphereGeometry(r, 10, 8), mat, { outline: 0.045 });
    m.position.set(x, y, z);
    group.add(m);
  }
  group.scale.setScalar(scale);
  return group;
}

/**
 * 丸い小石・岩
 */
function createRock(scale = 1) {
  const mat = createToonMaterial(0x9ca4b3);
  const rock = createToonMesh(new THREE.DodecahedronGeometry(0.65, 1), mat, {
    outline: 0.045
  });
  rock.scale.set(1.25 * scale, 0.72 * scale, 1.0 * scale);
  rock.position.y = 0.28 * scale;
  return rock;
}

/**
 * 小さなカートゥーン花
 */
function createFlower(colorHex) {
  const group = new THREE.Group();
  const petalMat = createToonMaterial(colorHex);
  const centerMat = createToonMaterial(0xffe14a);
  const stemMat = createToonMaterial(0x3ba635);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.28, 6), stemMat);
  stem.position.y = 0.14;
  group.add(stem);

  const head = createToonMesh(new THREE.SphereGeometry(0.14, 8, 6), petalMat, {
    outline: 0.022,
    castShadow: false
  });
  head.position.y = 0.29;
  head.scale.set(1.2, 0.55, 1.2);
  group.add(head);

  const center = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), centerMat);
  center.position.y = 0.34;
  group.add(center);

  return group;
}

/**
 * ぷかぷか浮かぶカートゥーン雲
 */
function createCloud(scale = 1) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blobs = [
    [0, 0, 0, 2.2],
    [-2.0, -0.35, 0.2, 1.55],
    [2.1, -0.25, -0.2, 1.65],
    [0.8, 0.85, 0.2, 1.35]
  ];
  for (const [x, y, z, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    group.add(m);
  }
  group.scale.setScalar(scale);
  return group;
}

/**
 * 深い森の中の広いはらっぱを構築
 */
export function buildForestWorld(scene) {
  // 爽やかな青空 + 遠い森のフォグ
  scene.fog = new THREE.FogExp2(0x9be2e8, 0.0115);
  scene.add(createSkyDome());

  // ライティング（明るい太陽光 + 柔らかな影 + 環境光）
  const hemiLight = new THREE.HemisphereLight(0xc2ecff, 0x62bd3a, 1.05);
  hemiLight.position.set(0, 40, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbe8, 1.65);
  sunLight.position.set(18, 32, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 95;
  const d = 32;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // 鮮やかな黄緑色の草原地面
  const grassTex = createGrassTexture();
  const groundMat = new THREE.MeshToonMaterial({
    map: grassTex,
    color: 0xffffff,
    gradientMap: createToonMaterial(0xffffff).gradientMap
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(95, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const colliders = [];

  // 広場の外周をぐるりと多層的に囲む深い森
  const rings = [
    { radius: 24.5, count: 24, scaleMin: 1.05, scaleMax: 1.45, hasCollider: true },
    { radius: 31.5, count: 32, scaleMin: 1.3, scaleMax: 1.85, hasCollider: false },
    { radius: 40.5, count: 40, scaleMin: 1.55, scaleMax: 2.25, hasCollider: false }
  ];

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count) * Math.PI * 2 + (rand() - 0.5) * 0.18;
      const r = ring.radius + (rand() - 0.5) * 3.2;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const scale = ring.scaleMin + rand() * (ring.scaleMax - ring.scaleMin);

      const isPine = i % 3 === 0;
      const tree = isPine
        ? createPineTree(scale, i)
        : createBroadleafTree(scale, i);
      tree.position.set(x, 0, z);
      tree.rotation.y = rand() * Math.PI * 2;
      scene.add(tree);

      if (ring.hasCollider) {
        colliders.push({ x, z, radius: 1.2 * scale });
      }
    }
  }

  // 外周付近の茂み・切り株・赤いキノコ・丸い岩
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2 + 0.12;
    const r = 19.5 + rand() * 5.0;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    const bush = createBush(0.95 + rand() * 0.75);
    bush.position.set(x, 0, z);
    bush.rotation.y = rand() * Math.PI * 2;
    scene.add(bush);
    colliders.push({ x, z, radius: 1.05 });
  }

  // 赤いキノコ（./rat.jpgのキノコのようにポップなアクセント）
  const mushroomSpots = [
    [-12.5, 11.2, 1.05],
    [-11.2, 12.1, 0.72],
    [13.4, 9.8, 1.15],
    [14.5, 8.6, 0.78],
    [-16.2, -2.5, 1.0],
    [15.8, -5.2, 1.1],
    [7.2, 15.6, 0.95],
    [-8.5, 16.4, 0.85]
  ];
  for (const [x, z, s] of mushroomSpots) {
    const m = createRedMushroom(s);
    m.position.set(x, 0, z);
    m.rotation.y = rand() * Math.PI * 2;
    scene.add(m);
  }

  // 切り株と岩
  const stumpSpots = [
    [-14.5, 6.8, 1.15],
    [15.2, 4.2, 1.0],
    [-10.2, 15.8, 1.2]
  ];
  for (const [x, z, s] of stumpSpots) {
    const stump = createStump(s);
    stump.position.set(x, 0, z);
    scene.add(stump);
    colliders.push({ x, z, radius: 0.95 * s });
  }

  const rockSpots = [
    [-9.5, 10.5, 1.0],
    [10.8, 12.0, 1.2],
    [-15.5, 1.2, 1.35],
    [14.2, -1.5, 1.15]
  ];
  for (const [x, z, s] of rockSpots) {
    const rock = createRock(s);
    rock.position.set(x, 0, z);
    rock.rotation.y = rand() * Math.PI * 2;
    scene.add(rock);
    colliders.push({ x, z, radius: 0.85 * s });
  }

  // 広場に点在する小さな花と丸い小石（クマの体や口元を避けて配置）
  const flowerColors = [0xff639b, 0xffe44d, 0xffffff, 0xff8a47, 0x89d6ff];
  for (let i = 0; i < 65; i++) {
    const angle = rand() * Math.PI * 2;
    const r = 7.5 + rand() * 14.5;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    // クマの胴体エリア（z < 4 && |x| < 11）は避ける
    if (z < 5.5 && z > -22 && Math.abs(x) < 11.5) continue;

    const flower = createFlower(flowerColors[i % flowerColors.length]);
    flower.position.set(x, 0, z);
    flower.rotation.y = rand() * Math.PI * 2;
    scene.add(flower);
  }

  // 草原の小さな丸小石（./rat.jpgの踏み石風）
  const pebbleMat = createToonMaterial(0xcbd3dc);
  const steppingStones = [
    [0, 11.8, 1.05],
    [0.5, 9.6, 0.9],
    [-0.35, 7.5, 0.95],
    [0.25, 5.5, 0.85]
  ];
  for (const [x, z, s] of steppingStones) {
    const stone = createToonMesh(new THREE.CylinderGeometry(0.75 * s, 0.82 * s, 0.1, 12), pebbleMat, {
      outline: 0.032,
      castShadow: false
    });
    stone.position.set(x, 0.02, z);
    stone.scale.set(1.25, 1, 0.88);
    scene.add(stone);
  }

  // 草の束（立体的な芝アクセント）
  const tuftMat = createToonMaterial(0x52c431);
  const tuftGeo = new THREE.ConeGeometry(0.11, 0.42, 5);
  for (let i = 0; i < 75; i++) {
    const angle = rand() * Math.PI * 2;
    const r = 6.5 + rand() * 16.0;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    if (z < 5.2 && z > -21 && Math.abs(x) < 11.0) continue;

    const tuft = new THREE.Mesh(tuftGeo, tuftMat);
    tuft.position.set(x, 0.18, z);
    tuft.rotation.z = (rand() - 0.5) * 0.35;
    tuft.rotation.x = (rand() - 0.5) * 0.35;
    scene.add(tuft);
  }

  // 青空に浮かぶ雲
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const cloud = createCloud(1.6 + rand() * 1.4);
    cloud.position.set(
      Math.cos(angle) * (42 + rand() * 18),
      24 + rand() * 10,
      Math.sin(angle) * (42 + rand() * 18)
    );
    scene.add(cloud);
    clouds.push({ mesh: cloud, angle, radius: Math.hypot(cloud.position.x, cloud.position.z), speed: 0.012 + rand() * 0.01 });
  }

  return {
    colliders,
    worldRadius: 21.5,
    update(dt) {
      for (const c of clouds) {
        c.angle += c.speed * dt;
        c.mesh.position.x = Math.cos(c.angle) * c.radius;
        c.mesh.position.z = Math.sin(c.angle) * c.radius;
      }
    }
  };
}
