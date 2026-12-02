// Three.js model of an industrial smart camera, shared by the hero and the
// "Inside an inspection system" scroll section. Units: the body is about 1.1 wide;
// the lens points along +Z.

type Three = typeof import("three");

export const LED_RING_Z = 0.935;

function createRoundedRectShape(THREE: Three, width: number, height: number, chamfer: number) {
  const hw = width / 2;
  const hh = height / 2;
  const c = chamfer;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hh);
  shape.lineTo(hw - c, -hh);
  shape.lineTo(hw, -hh + c);
  shape.lineTo(hw, hh - c);
  shape.lineTo(hw - c, hh);
  shape.lineTo(-hw + c, hh);
  shape.lineTo(-hw, hh - c);
  shape.lineTo(-hw, -hh + c);
  shape.closePath();
  return shape;
}

/**
 * Each part sits in its own group so the scroll section can pull the camera
 * apart along Z. The sensor and processing boards sit inside the housing, so
 * they are hidden while the camera is assembled.
 */
export function buildCameraRig(THREE: Three) {
  const root = new THREE.Group();
  const housing = new THREE.Group();
  const lens = new THREE.Group();
  const light = new THREE.Group();
  const sensor = new THREE.Group();
  const board = new THREE.Group();
  root.add(housing, lens, light, sensor, board);

  // Materials: machined graphite housing, anodized gunmetal lens, coated optics, brand teal LEDs
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3a3634, metalness: 0.62, roughness: 0.36 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x221f1e, metalness: 0.7, roughness: 0.38 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.85, roughness: 0.26 });
  const tealAccentMat = new THREE.MeshStandardMaterial({
    color: 0x14a49c,
    emissive: 0x0d9488,
    emissiveIntensity: 0.25,
    metalness: 0.5,
    roughness: 0.3,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x08272c,
    emissive: 0x0b3b42,
    emissiveIntensity: 0.35,
    metalness: 0.25,
    roughness: 0.06,
    transparent: true,
    opacity: 0.94,
  });
  const ledRingMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x14a49c,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.1,
  });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x134e4a, metalness: 0.2, roughness: 0.55 });
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.4, roughness: 0.4 });
  const sensorDieMat = new THREE.MeshStandardMaterial({
    color: 0x0b3b42,
    emissive: 0x0d9488,
    emissiveIntensity: 0.45,
    metalness: 0.6,
    roughness: 0.15,
  });

  // 1. Housing: chamfered body (Z from -0.78 to +0.26), fins, faceplate, bracket, connectors
  const bodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(THREE, 1.04, 0.92, 0.14), {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.center();
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.z = -0.26;
  housing.add(bodyMesh);

  const finGeo = new THREE.BoxGeometry(1.24, 0.05, 0.64);
  for (const yOffset of [-0.22, -0.08, 0.08, 0.22]) {
    const fin = new THREE.Mesh(finGeo, darkMetalMat);
    fin.position.set(0, yOffset, -0.32);
    housing.add(fin);
  }

  const plateGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(THREE, 0.98, 0.86, 0.12), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  plateGeo.center();
  const plateMesh = new THREE.Mesh(plateGeo, darkMetalMat);
  plateMesh.position.z = 0.26;
  housing.add(plateMesh);

  const statusLed = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 16), ledRingMat);
  statusLed.rotation.x = Math.PI / 2;
  statusLed.position.set(0.35, 0.29, 0.31);
  housing.add(statusLed);

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.42), brushedSteelMat);
  bracket.position.set(0, 0.54, -0.22);
  housing.add(bracket);

  const connLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.2, 20), brushedSteelMat);
  connLeft.rotation.x = Math.PI / 2;
  connLeft.position.set(-0.22, -0.1, -0.86);
  housing.add(connLeft);

  const connRight = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.18, 20), brushedSteelMat);
  connRight.rotation.x = Math.PI / 2;
  connRight.position.set(0.22, -0.1, -0.85);
  housing.add(connRight);

  // 2. Lens: stepped C-mount barrel along +Z, iris and curved front glass
  const addBarrelSegment = (
    rFront: number,
    rBack: number,
    length: number,
    zCenter: number,
    mat: import("three").Material
  ) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rFront, rBack, length, 36), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = zCenter;
    lens.add(mesh);
  };

  addBarrelSegment(0.39, 0.41, 0.14, 0.36, brushedSteelMat); // C-mount flange
  addBarrelSegment(0.36, 0.37, 0.22, 0.52, darkMetalMat); // focus barrel
  addBarrelSegment(0.375, 0.375, 0.055, 0.54, tealAccentMat); // brand teal machined ring
  addBarrelSegment(0.34, 0.35, 0.2, 0.72, bodyMat); // aperture barrel
  addBarrelSegment(0.41, 0.37, 0.14, 0.87, darkMetalMat); // ring-light housing shroud

  const irisRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.028, 12, 32), brushedSteelMat);
  irisRing.position.z = 0.84;
  lens.add(irisRing);

  const lensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.34),
    glassMat
  );
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.z = 0.68;
  lens.add(lensGlass);

  // 3. Light: brand teal LED ring and its metal retaining lip
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.036, 16, 48), ledRingMat);
  ledRing.position.z = LED_RING_Z;
  light.add(ledRing);

  const outerLip = new THREE.Mesh(new THREE.TorusGeometry(0.395, 0.022, 12, 48), brushedSteelMat);
  outerLip.position.z = 0.92;
  light.add(outerLip);

  // 4. Image sensor board, just behind the lens mount
  const sensorPcb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.04), pcbMat);
  sensorPcb.position.z = 0.12;
  sensor.add(sensorPcb);
  const sensorDie = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.03), sensorDieMat);
  sensorDie.position.z = 0.155;
  sensor.add(sensorDie);

  // 5. Processing board with its processor and support chips
  const boardPcb = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.74, 0.04), pcbMat);
  boardPcb.position.z = -0.52;
  board.add(boardPcb);
  const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.06), chipMat);
  cpu.position.set(-0.1, 0.06, -0.47);
  board.add(cpu);
  const cpuMark = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.01), tealAccentMat);
  cpuMark.position.set(-0.1, 0.06, -0.437);
  board.add(cpuMark);
  for (const [x, y] of [
    [0.24, 0.2],
    [0.24, -0.04],
    [0.24, -0.24],
  ]) {
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), chipMat);
    chip.position.set(x, y, -0.48);
    board.add(chip);
  }

  return { root, ledRingMat, parts: { housing, lens, light, sensor, board } };
}

/**
 * Renderer, scene, camera and the three-light setup both 3D cameras share.
 * Returns null when WebGL is unavailable.
 */
export function createCameraScene(
  THREE: Three,
  canvas: HTMLCanvasElement,
  fovDeg: number,
  cameraZ: number
) {
  let renderer: import("three").WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return null;
  }
  if (!renderer.getContext()) {
    renderer.dispose();
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fovDeg, 1, 0.1, 50);
  camera.position.set(0, 0, cameraZ);

  // Soft ambient, main key light, and a teal edge light
  const ambient = new THREE.AmbientLight(0xfafaf9, 1.35);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(1.5, 5.5, 9);
  const tealRim = new THREE.DirectionalLight(0x22d3ee, 2.4);
  tealRim.position.set(5, -2.5, -3);
  scene.add(ambient, keyLight, tealRim);

  const dispose = () => {
    scene.traverse((obj) => {
      const mesh = obj as import("three").Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    });
    renderer.dispose();
  };

  return { renderer, scene, camera, ambient, tealRim, dispose };
}
