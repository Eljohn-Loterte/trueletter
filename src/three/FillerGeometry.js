import * as THREE from 'three';

/**
 * Creates a delicate sprig of Baby's Breath (Gypsophila)
 * Features branched green stems ending in tiny white florets
 */
export function createBabysBreathSprig() {
  const sprigGroup = new THREE.Group();
  sprigGroup.name = 'babysBreath';

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x487538,
    roughness: 0.8
  });

  const floretMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.05,
    emissive: 0x111111 // Subtle pearly glow
  });

  // Base stem
  const mainStemGeo = new THREE.CylinderGeometry(0.02, 0.03, 1.8, 5);
  const mainStem = new THREE.Mesh(mainStemGeo, stemMat);
  mainStem.position.y = 0.9;
  sprigGroup.add(mainStem);

  // Small floret geometry (tiny clustered sphere/star)
  const floretGeo = new THREE.DodecahedronGeometry(0.065, 0);

  // Generate 8-14 branchlets
  const branchCount = 10;
  for (let b = 0; b < branchCount; b++) {
    const branchGroup = new THREE.Group();
    const branchLength = 0.5 + Math.random() * 0.4;

    const bStemGeo = new THREE.CylinderGeometry(0.012, 0.018, branchLength, 4);
    const bStem = new THREE.Mesh(bStemGeo, stemMat);
    bStem.position.y = branchLength / 2;
    branchGroup.add(bStem);

    // End floret cluster (2-3 tiny florets)
    const clusterCount = 2 + Math.floor(Math.random() * 2);
    for (let c = 0; c < clusterCount; c++) {
      const floret = new THREE.Mesh(floretGeo, floretMat);
      floret.position.set(
        (Math.random() - 0.5) * 0.1,
        branchLength + (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.1
      );
      const s = 0.75 + Math.random() * 0.5;
      floret.scale.set(s, s, s);
      branchGroup.add(floret);
    }

    // Position and angle the branch along the main stem
    const branchHeight = 0.8 + (b / branchCount) * 1.0;
    const angleY = (b * 2.4) + (Math.random() - 0.5) * 0.4;
    const angleTilt = 0.4 + Math.random() * 0.5;

    branchGroup.position.set(0, branchHeight, 0);
    branchGroup.rotation.y = angleY;
    branchGroup.rotation.z = angleTilt;

    sprigGroup.add(branchGroup);
  }

  return sprigGroup;
}

/**
 * Creates a modern silvery-sage Silver Dollar Eucalyptus sprig
 * Rounded coin-shaped leaves on a slender branching stem
 */
export function createEucalyptusSprig() {
  const group = new THREE.Group();
  group.name = 'eucalyptus';

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x6f8573,
    roughness: 0.78
  });

  const leafColors = [0x829c8b, 0x769180, 0x91aa99, 0x6c8675];
  const leafMats = leafColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.62,
        metalness: 0.02,
        side: THREE.DoubleSide
      })
  );
  const leafGeo = new THREE.CircleGeometry(0.20, 12);

  const stemLen = 2.0;
  const stemGeo = new THREE.CylinderGeometry(0.015, 0.025, stemLen, 5);
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = stemLen * 0.5;
  group.add(stem);

  const pairs = 7;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = 0.52 + t * 1.38;
    const scale = 1.08 - t * 0.48;
    const rotY = i * (Math.PI * 0.46);

    for (const side of [-1, 1]) {
      const mat = leafMats[(i + (side > 0 ? 1 : 0)) % leafMats.length];
      const leaf = new THREE.Mesh(leafGeo, mat);
      const pivot = new THREE.Group();
      pivot.position.y = y;
      pivot.rotation.y = rotY;
      leaf.position.set(side * (0.14 * scale + 0.04), 0.02, 0.02);
      leaf.rotation.x = -0.35 + (Math.random() - 0.5) * 0.2;
      leaf.rotation.z = side * 0.28;
      leaf.scale.set(scale, scale * 0.92, scale);
      pivot.add(leaf);
      group.add(pivot);
    }
  }

  return group;
}

