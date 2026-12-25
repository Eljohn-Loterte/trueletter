import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRoseHead, createDownwardStem } from './RoseGeometry.js';
import {
  createSunflowerHead,
  createHydrangeaHead,
  createPeonyHead,
  createDahliaHead,
  createAnemoneHead,
  createPoppyHead,
  createCraspediaStem,
  createPampasPlume
} from './FlowerGeometry.js';
import { createBabysBreathSprig, createEucalyptusSprig } from './FillerGeometry.js';
import { createBouquetWrapping } from './WrappingGeometry.js';
import { createRibbonBow } from './RibbonGeometry.js';
import { FaunaManager } from './Fauna.js';
import { AmbientParticles } from './Particles.js';
import { createGiftTag } from './GiftTag.js';
import { soundManager } from '../utils/audioSynth.js';

export class BouquetScene {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      roseColor: '#c8102e',    // Deep crimson red for the single accent rose
      wrapColor: '#faf8f3',    // Luminous pearl-ivory white silk linen cover
      accentColor: '#d4af5f',  // Champagne metallic gold borders & accents
      ribbonColor: '#b8926a',  // Warm latte-champagne satin ribbon
      roseCount: 14,           // 14 blooms (13 botanical + 1 red rose accent)
      showFauna: true,
      showParticles: false,    // Turned off intrusive floating flakes
      showGiftTag: true,       // Coffee invitation card pops out and is clickable!
      autoRotate: false,
      recipient: 'Bella',
      giftMessage: 'Legitly I want to invite you out for coffee or just hang out to places as part of wanting to get to know you more and having to hang out too, kasi  wala lng gusto ko bakit ba. So can I ask you out?',
      sender: 'Eljohn',
      onOpenLetter: null,
      ...options
    };

    this.roses = [];
    this.stems = [];
    this.fillers = [];
    this.leaves = [];
    this.isDisposed = false;
    this.clock = new THREE.Clock();

    this.initScene();
    this.initLights();
    this.buildBouquet();
    this.initFauna();
    this.initParticles();
    this.initRaycaster();
    this.animate();

    this.handleResize = this.onWindowResize.bind(this);
    window.addEventListener('resize', this.handleResize);
  }

  initScene() {
    this.scene = new THREE.Scene();

    // Studio background with soft gradient
    this.scene.background = new THREE.Color(0xdce3ea);
    this.scene.fog = new THREE.FogExp2(0xdce3ea, 0.020);

    const width = Math.max(1, this.container.clientWidth || window.innerWidth || 390);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight || 844);
    this.isMobile = width < 900 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'default',
      preserveDrawingBuffer: false
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.display = 'block';

    // Handle mobile WebGL context loss gracefully
    this.handleContextLost = (e) => {
      e.preventDefault();
    };
    this.handleContextRestored = () => {
      if (this.renderer && this.renderer.shadowMap) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.container.appendChild(this.renderer.domElement);

    // OrbitControls with touch support
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 22;
    this.controls.minDistance = 3.5;
    this.controls.target.set(0, 0.8, 0);
    this.controls.autoRotate = this.options.autoRotate;
    this.controls.autoRotateSpeed = 1.0;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    this.userHasMovedCamera = false;
    this.controls.addEventListener('start', () => {
      this.userHasMovedCamera = true;
    });

    // Frame camera responsively for mobile, tablet, or desktop
    this.updateCameraFraming(width, height, true);

    // Bouquet root group
    this.bouquetGroup = new THREE.Group();
    this.scene.add(this.bouquetGroup);
  }

  initLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    this.scene.add(ambientLight);

    // Directional Key light from front-top-right
    this.keyLight = new THREE.DirectionalLight(0xfff8ee, 2.0);
    this.keyLight.position.set(6.0, 9.5, 8.0);
    this.keyLight.castShadow = true;
    const shadowSize = this.isMobile ? 1024 : 2048;
    this.keyLight.shadow.mapSize.width = shadowSize;
    this.keyLight.shadow.mapSize.height = shadowSize;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.radius = 2.0;
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 30;
    this.keyLight.shadow.camera.left = -7;
    this.keyLight.shadow.camera.right = 7;
    this.keyLight.shadow.camera.top = 7;
    this.keyLight.shadow.camera.bottom = -7;
    this.scene.add(this.keyLight);

    // Soft fill light from left
    const fillLight = new THREE.DirectionalLight(0xdbe8ff, 1.15);
    fillLight.position.set(-6.5, 4.0, 4.5);
    this.scene.add(fillLight);

    // Rim light to highlight the gold edges and white petal contours
    const rimLight = new THREE.DirectionalLight(0xffffff, 1.50);
    rimLight.position.set(0, 7.5, -7.0);
    this.scene.add(rimLight);

    // Soft bounce light from beneath
    const bounceLight = new THREE.DirectionalLight(0xffeedd, 0.45);
    bounceLight.position.set(0, -6, 4);
    this.scene.add(bounceLight);
  }

  buildBouquet() {
    while (this.bouquetGroup.children.length > 0) {
      this.bouquetGroup.remove(this.bouquetGroup.children[0]);
    }
    this.roses = [];
    this.stems = [];
    this.lavenders = [];
    this.fillers = [];
    this.leaves = [];

    // 1. Super Grande Layered Onyx Silk Origami Wrapper with Gold Stripes
    this.wrappingMesh = createBouquetWrapping(this.options.wrapColor, this.options.accentColor);
    this.bouquetGroup.add(this.wrappingMesh);

    // 2. Cute Whitish Satin Ribbon at waist
    const waistRadius = this.wrappingMesh.userData.waistRadius || 0.98;
    const waistY = this.wrappingMesh.userData.waistY || -1.35;
    this.ribbonMesh = createRibbonBow(this.options.ribbonColor, waistRadius, waistY);
    this.bouquetGroup.add(this.ribbonMesh);

    // 3. Mixed Floral Masterpiece (Sunflowers, Tulips, Lilies, Red Roses, Daisies)
    this.arrangeRoses();

    // 4. Fragrant Lavender Spires framing the bouquet
    this.arrangeLavender();

    // 5. Prominent Green Leaves Framing the Bouquet
    this.arrangeFoliage();

    // 6. Fine Baby's Breath sprays
    this.arrangeFillers();

    // 7. Interactive 3D Coffee Invitation Card (Pops out in front, clickable!)
    this.giftTag = createGiftTag(
      this.options.recipient || 'Bella',
      this.options.giftMessage || 'Legitly I want to invite you out for coffee or just hang out to places as part of wanting to get to know you more and having to hang out too, kasi  wala lng gusto ko bakit ba. So can I ask you out?',
      this.options.sender || 'Eljohn'
    );
    this.giftTag.group.visible = this.options.showGiftTag !== false;
    this.bouquetGroup.add(this.giftTag.group);

    if (this.renderer && this.renderer.shadowMap) {
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  arrangeRoses() {
    // Refreshed luxury botanical bouquet keeping the hero Sunflowers,
    // replacing all other blooms with Hydrangeas, Peonies, Dahlias, Anemones, and Iceland Poppies!
    const waistY = this.wrappingMesh.userData.waistY || -1.35;
    const count = this.options.roseCount || 14;

    const flowerConfigs = [
      // --- TIER 5: TOP CROWN (Sunflowers kept in exact place!) ---
      { x: 0.0,   y: 4.15, z: -1.30, rx: 0.84, ry: 0.0,   scale: 1.42, type: 'sunflower' },

      // --- TIER 4: HIGH UPPER STEP (Lifted modestly, kept clear of both sunflowers) ---
      // High right powdery blue Hydrangea cloud
      { x: 1.50,  y: 3.48, z: -1.20, rx: 0.42, ry: 0.42,  scale: 1.15, type: 'hydrangea', color: '#7da6e6' },
      // High left soft periwinkle Hydrangea cloud (behind secondary sunflower so it never covers it)
      { x: -1.52, y: 3.38, z: -1.18, rx: 0.42, ry: -0.42, scale: 1.10, type: 'hydrangea', color: '#9ab7ea' },
      // Upper-mid left Radiant Sunflower (UNMOVED)
      { x: -1.00, y: 3.22, z: -0.70, rx: 0.78, ry: -0.26, scale: 1.24, type: 'sunflower' },
      // High editorial Ivory Anemone with dark navy velvet eye
      { x: 0.56,  y: 3.16, z: -0.68, rx: 0.48, ry: 0.16,  scale: 1.08, type: 'anemone' },

      // --- TIER 3: MID-UPPER TIER (Lifted slightly higher while staying below sunflowers) ---
      // Upper-right warm peach-blush Peony
      { x: 1.42,  y: 2.92, z: -0.70, rx: 0.45, ry: 0.45,  scale: 1.08, type: 'peony', color: '#f7b2a3' },
      // Mid-upper right burnt-terracotta Dahlia
      { x: 0.78,  y: 2.68, z: -0.38, rx: 0.50, ry: 0.25,  scale: 1.12, type: 'dahlia', color: '#c44d39' },
      // Mid-center creamy-blush centerpiece Peony
      { x: -0.05, y: 2.56, z: -0.15, rx: 0.48, ry: 0.0,   scale: 1.14, type: 'peony', color: '#fbd1c6' },
      // Mid-left velvety berry-terracotta Dahlia (tucked inside cover & below secondary sunflower)
      { x: -1.18, y: 2.38, z: -0.22, rx: 0.48, ry: -0.38, scale: 1.08, type: 'dahlia', color: '#a8424d' },

      // --- TIER 2: MID-FRONT TIER ---
      // Mid-right papery tangerine-apricot Iceland Poppy
      { x: 1.38,  y: 2.30, z: -0.08, rx: 0.52, ry: 0.48,  scale: 1.08, type: 'poppy', color: '#f28c4b' },

      // --- TIER 1: FRONT SHOWCASE STEP (Lifted nicely without blocking sunflowers) ---
      // Front center crisp Ivory Anemone
      { x: 0.0,   y: 1.98, z: 0.40,  rx: 0.56, ry: 0.0,   scale: 1.12, type: 'anemone' },
      // Front right soft coral-peach Iceland Poppy
      { x: 0.88,  y: 1.88, z: 0.40,  rx: 0.56, ry: 0.30,  scale: 1.04, type: 'poppy', color: '#eb9d7e' },
      // Front left mini sky-blue Hydrangea puff
      { x: -0.88, y: 1.86, z: 0.40,  rx: 0.56, ry: -0.30, scale: 1.08, type: 'hydrangea', color: '#a7c2ee' },
      // Single velvet crimson Red Rose focal accent tucked cleanly below secondary sunflower
      { x: -0.62, y: 2.38, z: 0.12,  rx: 0.50, ry: -0.20, scale: 1.04, type: 'red_rose', color: '#c8102e' }
    ];

    const actualCount = Math.min(count, flowerConfigs.length);

    for (let i = 0; i < actualCount; i++) {
      const cfg = flowerConfigs[i];
      const headPos = new THREE.Vector3(cfg.x, cfg.y, cfg.z);

      let flowerHead;
      if (cfg.type === 'sunflower') {
        flowerHead = createSunflowerHead();
      } else if (cfg.type === 'hydrangea') {
        flowerHead = createHydrangeaHead(cfg.color || '#7da6e6');
      } else if (cfg.type === 'peony') {
        flowerHead = createPeonyHead(cfg.color || '#f7b2a3');
      } else if (cfg.type === 'dahlia') {
        flowerHead = createDahliaHead(cfg.color || '#c44d39');
      } else if (cfg.type === 'anemone') {
        flowerHead = createAnemoneHead();
      } else if (cfg.type === 'poppy') {
        flowerHead = createPoppyHead(cfg.color || '#f28c4b');
      } else {
        flowerHead = createRoseHead(cfg.color || '#c8102e');
      }

      flowerHead.position.copy(headPos);
      flowerHead.rotation.x = cfg.rx;
      flowerHead.rotation.y = cfg.ry;
      flowerHead.rotation.z = (Math.random() - 0.5) * 0.06;

      const s = cfg.scale;
      flowerHead.scale.multiplyScalar(s);

      flowerHead.userData = {
        id: i,
        flowerType: cfg.type,
        baseScale: flowerHead.scale.x,
        isFlower: true
      };

      this.bouquetGroup.add(flowerHead);
      this.roses.push(flowerHead);

      // Downward Stem: connects flower base gracefully downward to waist and into lower stem bundle
      const startStem = headPos.clone().add(new THREE.Vector3(0, -0.15, 0));
      const endStem = new THREE.Vector3(cfg.x * 0.12, waistY - 0.15, cfg.z * 0.12);

      const stemMesh = createDownwardStem(startStem, endStem);
      this.bouquetGroup.add(stemMesh);
      this.stems.push(stemMesh);
    }
  }

  arrangeLavender() {
    // Replaces Lavender spires with airy Dried Pampas Plumes & Golden Billy Balls (Craspedia)
    this.lavenders = [];

    const pampasConfigs = [
      { x: -0.68, y: 2.38, z: -2.02, rx: 0.10, ry: -0.18, rz: -0.10, scale: 1.06 },
      { x: 0.68,  y: 2.42, z: -2.00, rx: 0.10, ry: 0.18,  rz: 0.10,  scale: 1.08 },
      { x: -1.32, y: 2.02, z: -1.80, rx: 0.14, ry: -0.35, rz: -0.20, scale: 0.98 },
      { x: 1.32,  y: 2.05, z: -1.80, rx: 0.14, ry: 0.35,  rz: 0.20,  scale: 0.98 },
      { x: 0.12,  y: 2.55, z: -2.18, rx: 0.08, ry: 0.05,  rz: 0.03,  scale: 1.10 }
    ];

    pampasConfigs.forEach((cfg) => {
      const plume = createPampasPlume();
      plume.position.set(cfg.x, cfg.y, cfg.z);
      plume.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      plume.scale.set(cfg.scale, cfg.scale, cfg.scale);
      this.bouquetGroup.add(plume);
      this.lavenders.push(plume);
    });

    const craspediaConfigs = [
      { x: -1.62, y: 1.72, z: -0.62, rx: 0.24, ry: -0.58, rz: -0.26, scale: 0.96 },
      { x: 1.62,  y: 1.74, z: -0.62, rx: 0.24, ry: 0.58,  rz: 0.26,  scale: 0.96 },
      { x: -0.62, y: 1.72, z: -0.38, rx: 0.28, ry: -0.20, rz: -0.10, scale: 0.94 },
      { x: 0.62,  y: 1.72, z: -0.38, rx: 0.28, ry: 0.20,  rz: 0.10,  scale: 0.94 },
      { x: 1.18,  y: 2.12, z: -1.08, rx: 0.16, ry: 0.38,  rz: 0.16,  scale: 1.00 }
    ];

    craspediaConfigs.forEach((cfg) => {
      const ball = createCraspediaStem();
      ball.position.set(cfg.x, cfg.y, cfg.z);
      ball.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      ball.scale.set(cfg.scale, cfg.scale, cfg.scale);
      this.bouquetGroup.add(ball);
      this.lavenders.push(ball);
    });
  }

  arrangeFoliage() {
    // Silvery-sage Silver Dollar Eucalyptus sprigs framing the white bouquet wrap
    const eucalyptusPlacements = [
      // Top crown framing behind the hero sunflower and hydrangeas
      { x: -0.28, y: 2.85, z: -1.95, rx: 0.14, ry: -0.20, rz: -0.12, scale: 1.18 },
      { x: 0.32,  y: 2.88, z: -1.95, rx: 0.14, ry: 0.20,  rz: 0.12,  scale: 1.18 },
      { x: -1.25, y: 2.40, z: -1.62, rx: 0.18, ry: -0.38, rz: -0.22, scale: 1.12 },
      { x: 1.25,  y: 2.42, z: -1.62, rx: 0.18, ry: 0.38,  rz: 0.22,  scale: 1.12 },

      // Side flank eucalyptus
      { x: -1.78, y: 1.60, z: -0.42, rx: 0.32, ry: -0.72, rz: -0.28, scale: 1.10 },
      { x: 1.78,  y: 1.60, z: -0.42, rx: 0.32, ry: 0.72,  rz: 0.28,  scale: 1.10 },

      // Soft inner collar accents
      { x: -0.58, y: 1.45, z: -0.72, rx: 0.26, ry: -0.25, rz: -0.14, scale: 0.92 },
      { x: 0.58,  y: 1.45, z: -0.72, rx: 0.26, ry: 0.25,  rz: 0.14,  scale: 0.92 }
    ];

    eucalyptusPlacements.forEach((ep) => {
      const sprig = createEucalyptusSprig();
      sprig.position.set(ep.x, ep.y, ep.z);
      sprig.rotation.set(ep.rx, ep.ry, ep.rz);
      sprig.scale.set(ep.scale, ep.scale, ep.scale);
      this.bouquetGroup.add(sprig);
      this.leaves.push(sprig);
    });
  }

  arrangeFillers() {
    // Delicate baby's breath tucked in the crevices between the staircase steps
    const fillerPlacements = [
      { x: -0.45, y: 3.24, z: -1.75, r: 0.85 },
      { x: 0.45,  y: 3.24, z: -1.75, r: 0.85 },
      { x: -0.55, y: 2.90, z: -1.25, r: 0.85 },
      { x: 0.55,  y: 2.90, z: -1.25, r: 0.85 },
      { x: -1.55, y: 2.62, z: -0.85, r: 0.85 },
      { x: 1.55,  y: 2.62, z: -0.85, r: 0.85 },
      { x: -0.60, y: 2.18, z: -0.10, r: 0.80 },
      { x: 0.60,  y: 2.18, z: -0.10, r: 0.80 },
      { x: -1.35, y: 1.98, z: 0.05,  r: 0.80 },
      { x: 1.35,  y: 1.98, z: 0.05,  r: 0.80 },
      { x: -0.45, y: 1.84, z: 0.32,  r: 0.75 },
      { x: 0.45,  y: 1.84, z: 0.32,  r: 0.75 }
    ];

    fillerPlacements.forEach((fp) => {
      const sprig = createBabysBreathSprig();
      sprig.position.set(fp.x, fp.y, fp.z);
      sprig.scale.set(fp.r, fp.r, fp.r);
      sprig.rotation.y = Math.random() * Math.PI * 2;
      sprig.rotation.x = 0.20 + Math.random() * 0.25;

      this.bouquetGroup.add(sprig);
      this.fillers.push(sprig);
    });
  }

  initFauna() {
    this.fauna = new FaunaManager(this.scene);
    this.fauna.setVisible(this.options.showFauna);
  }

  initParticles() {
    this.particles = new AmbientParticles(this.scene);
    this.particles.setVisible(this.options.showParticles);
  }

  initRaycaster() {
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownTime = 0;

    const onPointerDown = (e) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      pointerDownTime = performance.now();
    };

    const onPointerUp = (e) => {
      // Discard drag gestures (rotation/orbiting) so only clean taps trigger clicks
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      const duration = performance.now() - pointerDownTime;
      if (dist > 8 || duration > 600) return;

      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.mouse, this.camera);

      // 1. Check if the 3D Love Letter Envelope was tapped/clicked!
      if (this.giftTag && this.giftTag.group && this.giftTag.group.visible) {
        const letterIntersects = this.raycaster.intersectObjects([this.giftTag.group], true);
        if (letterIntersects.length > 0) {
          soundManager.playChime(784);
          if (this.options.onOpenLetter) {
            this.options.onOpenLetter();
          }
          return;
        }
      }

      // 2. Check if any flower was clicked
      const intersects = this.raycaster.intersectObjects(this.roses, true);
      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj && !(obj.userData && obj.userData.isFlower) && obj.parent) {
          obj = obj.parent;
        }

        if (obj && obj.userData && obj.userData.isFlower) {
          this.triggerFlowerPluckAnimation(obj);
          soundManager.playChime(660 + Math.random() * 300);
        }
      }
    };

    const onPointerMove = (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.mouse, this.camera);
      const isHoverLetter = this.giftTag && this.giftTag.group && this.giftTag.group.visible &&
        this.raycaster.intersectObjects([this.giftTag.group], true).length > 0;
      const isHoverRose = this.raycaster.intersectObjects(this.roses, true).length > 0;

      if (isHoverLetter) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.giftTag.group.scale.set(1.08, 1.08, 1.08);
      } else {
        if (this.giftTag && this.giftTag.group) {
          this.giftTag.group.scale.set(1.0, 1.0, 1.0);
        }
        this.renderer.domElement.style.cursor = isHoverRose ? 'pointer' : 'default';
      }
    };

    this.renderer.domElement.addEventListener('pointerdown', onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', onPointerUp);
    this.renderer.domElement.addEventListener('pointermove', onPointerMove);
  }

  triggerFlowerPluckAnimation(roseGroup) {
    const baseScale = roseGroup.userData.baseScale || 0.88;
    let t = 0;

    const anim = () => {
      t += 0.08;
      const pulse = 1 + Math.sin(t * Math.PI) * 0.20 * Math.exp(-t * 2);
      roseGroup.scale.set(baseScale * pulse, baseScale * pulse, baseScale * pulse);

      if (t < 1.5) {
        requestAnimationFrame(anim);
      } else {
        roseGroup.scale.set(baseScale, baseScale, baseScale);
      }
    };
    anim();
  }

  setRoseColor(hexColor) {
    this.options.roseColor = hexColor;
    const color = new THREE.Color(hexColor);
    this.roses.forEach((rose) => {
      if (!rose.userData || rose.userData.flowerType === 'red_rose' || rose.name === 'rose') {
        rose.traverse((child) => {
          if (child.isMesh && child.material) {
            if (child.material.color && child.material.roughness <= 0.46) {
              child.material.color.copy(color);
            }
          }
        });
      }
    });
  }

  setWrapColor(wrapHex, accentHex) {
    this.options.wrapColor = wrapHex;
    if (accentHex) this.options.accentColor = accentHex;
    if (this.wrappingMesh) {
      if (this.wrappingMesh.userData.outerMat) this.wrappingMesh.userData.outerMat.color.set(wrapHex);
      if (this.wrappingMesh.userData.innerMat && accentHex) this.wrappingMesh.userData.innerMat.color.set(accentHex);
    }
  }

  setRibbonColor(hexColor) {
    this.options.ribbonColor = hexColor;
    if (this.ribbonMesh && this.ribbonMesh.userData.ribbonMat) {
      this.ribbonMesh.userData.ribbonMat.color.set(hexColor);
    }
  }

  setRoseCount(count) {
    if (this.options.roseCount === count) return;
    this.options.roseCount = count;
    this.buildBouquet();
  }

  updateGiftTagText(recipient, message, sender) {
    this.options.recipient = recipient;
    this.options.giftMessage = message;
    this.options.sender = sender;
    if (this.giftTag) {
      this.giftTag.updateText(recipient, message, sender);
    }
  }

  toggleGiftTag(visible) {
    this.options.showGiftTag = visible;
    if (this.giftTag) {
      this.giftTag.group.visible = visible;
    }
  }

  toggleFauna(visible) {
    this.options.showFauna = visible;
    if (this.fauna) this.fauna.setVisible(visible);
  }

  toggleParticles(visible) {
    this.options.showParticles = visible;
    if (this.particles) this.particles.setVisible(visible);
  }

  toggleAutoRotate(enable) {
    this.options.autoRotate = enable;
    if (this.controls) this.controls.autoRotate = enable;
  }

  setCameraPreset(preset) {
    const duration = 1000;
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();

    let targetPos = new THREE.Vector3(0, 0.8, 12.0);
    let targetLook = new THREE.Vector3(0, 0.8, 0);

    if (preset === 'top') {
      targetPos = new THREE.Vector3(0, 9.8, 4.2);
      targetLook = new THREE.Vector3(0, 2.0, 0);
    } else if (preset === 'detail') {
      targetPos = new THREE.Vector3(0.9, 1.8, 5.5);
      targetLook = new THREE.Vector3(0.0, 1.8, -0.2);
    } else if (preset === 'ribbon') {
      targetPos = new THREE.Vector3(0, -1.35, 5.2);
      targetLook = new THREE.Vector3(0, -1.35, 0);
    } else if (preset === 'front') {
      this.userHasMovedCamera = false;
      const width = this.container ? this.container.clientWidth : window.innerWidth;
      const height = this.container ? this.container.clientHeight : window.innerHeight;
      const aspect = width / height;
      const baseDistance = 12.0;
      const targetZ = aspect < 1.0 
        ? baseDistance * Math.min(1.35, Math.max(1.0, 0.95 / aspect))
        : baseDistance;
      targetPos = new THREE.Vector3(0, 0.8, targetZ);
      targetLook = new THREE.Vector3(0, 0.8, 0);
    }

    const startTime = performance.now();
    const animateCamera = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1.0);
      const ease = progress < 0.5 
        ? 4 * progress * progress * progress 
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, targetLook, ease);
      this.controls.update();

      if (progress < 1.0) {
        requestAnimationFrame(animateCamera);
      }
    };
    requestAnimationFrame(animateCamera);
  }

  takeSnapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  onWindowResize() {
    if (!this.container || this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth || 390);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight || 844);

    this.updateCameraFraming(width, height, false);
  }

  updateCameraFraming(width, height, isInitial = false) {
    if (!this.camera || !this.renderer) return;
    const safeW = Math.max(1, width || window.innerWidth || 390);
    const safeH = Math.max(1, height || window.innerHeight || 844);
    const aspect = safeW / safeH;
    this.camera.aspect = aspect;

    const baseFov = 38;
    const baseDistance = 12.0;

    if (aspect < 1.0) {
      // Portrait mode on mobile phones and vertical tablets:
      // Dynamically widen FOV and adjust Z distance so the bouquet, wrapping wings, and card are never clipped horizontally
      const portraitMultiplier = Math.max(1.0, 0.88 / aspect);
      this.camera.fov = Math.min(52, baseFov * Math.sqrt(portraitMultiplier));

      if (isInitial || !this.userHasMovedCamera) {
        const targetZ = baseDistance * Math.min(1.35, Math.max(1.0, 0.95 / aspect));
        this.camera.position.set(0, 0.8, targetZ);
        if (this.controls) this.controls.target.set(0, 0.8, 0);
      }
    } else {
      // Landscape mode on desktop, laptop, or landscape tablet
      this.camera.fov = baseFov;
      if (isInitial || !this.userHasMovedCamera) {
        this.camera.position.set(0, 0.8, baseDistance);
        if (this.controls) this.controls.target.set(0, 0.8, 0);
      }
    }

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH);
  }

  animate() {
    if (this.isDisposed) return;

    requestAnimationFrame(this.animate.bind(this));

    const time = this.clock.getElapsedTime();

    this.controls.update();

    if (this.fauna) {
      this.fauna.update(time);
    }

    if (this.particles) {
      this.particles.update(time);
    }

    if (this.giftTag && this.giftTag.update) {
      this.giftTag.update(time);
    }

    if (this.bouquetGroup) {
      this.bouquetGroup.position.y = Math.sin(time * 0.8) * 0.025;
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.isDisposed = true;
    window.removeEventListener('resize', this.handleResize);

    if (this.controls) this.controls.dispose();
    if (this.renderer) {
      if (this.renderer.domElement) {
        this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
        this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
      }
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
  }
}
