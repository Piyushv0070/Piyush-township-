import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Plot, Site, PlotStatus } from '../types';
import {
  Box,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Sparkles,
  FileText,
  ArrowLeft,
  Grid,
  MapPin,
  Car,
  Home,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  X
} from 'lucide-react';

interface Props {
  site: Site;
  plots: Plot[];
  selectedPlot: Plot | null;
  onSelectPlot: (plot: Plot | null) => void;
  highlightedPlotIds?: string[];
  filterStatus?: string;
  onOpenAdvisor?: () => void;
  onOpenBookingModal?: () => void;
  onToggleConsole?: () => void;
  allSites?: Site[];
  onSelectSite?: (slug: string) => void;
  onBackToHome?: () => void;
}

interface StreetWaypoint {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  label: string;
  roadName: string;
}

export const Masterplan3DViewer: React.FC<Props> = ({
  site,
  plots,
  selectedPlot,
  onSelectPlot,
  highlightedPlotIds = [],
  filterStatus = 'ALL',
  onOpenAdvisor,
  onOpenBookingModal,
  onToggleConsole,
  allSites = [],
  onSelectSite,
  onBackToHome
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredPlot, setHoveredPlot] = useState<Plot | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | 'blueprint' | 'street'>('3d');
  const [roofOn, setRoofOn] = useState<boolean>(true);
  const [showSiteDropdown, setShowSiteDropdown] = useState(false);

  // Street view state
  const [streetIndex, setStreetIndex] = useState<number>(0);
  const [isAutoCruising, setIsAutoCruising] = useState<boolean>(false);
  const streetWaypointsRef = useRef<StreetWaypoint[]>([]);

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const plotMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const plotGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const baseShadowsRef = useRef<THREE.Mesh[]>([]);
  const pinMarkersRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const villaRoofsRef = useRef<THREE.Object3D[]>([]);
  const hoveredPlotIdRef = useRef<string | null>(null);
  const selectedPlotRef = useRef<Plot | null>(selectedPlot);
  const roofOnRef = useRef<boolean>(roofOn);

  useEffect(() => {
    selectedPlotRef.current = selectedPlot;
  }, [selectedPlot]);

  useEffect(() => {
    roofOnRef.current = roofOn;
    villaRoofsRef.current.forEach(roof => {
      roof.visible = roofOn;
    });
  }, [roofOn]);

  const targetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 520, 620));
  const targetLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const currentLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  // Controls state
  const isDraggingRef = useRef<boolean>(false);
  const previousMousePositionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cameraAngleRef = useRef<{ theta: number; phi: number; radius: number }>({
    theta: Math.PI / 4,
    phi: Math.PI / 3.2,
    radius: 780
  });

  // Calculate center of all plots to normalize 0,0,0
  const centerOffset = React.useMemo(() => {
    if (!plots || plots.length === 0) return { x: 450, y: 500, width: 1200, height: 800 };
    const allX = plots.flatMap(p => p.polygonCoords.map(pt => pt.x));
    const allY = plots.flatMap(p => p.polygonCoords.map(pt => pt.y));
    const minX = Math.min(...allX);
    const maxX = Math.max(...allX);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    return {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      width: (maxX - minX) || 1200,
      height: (maxY - minY) || 800
    };
  }, [plots]);

  // Dynamic counts
  const availableCount = plots.filter(p => p.status === 'AVAILABLE').length;
  const reservedCount = plots.filter(p => p.status === 'RESERVED').length;
  const soldCount = plots.filter(p => p.status === 'SOLD').length;

  // 1. Initialize Three.js Scene, Environment, Roads & Hills
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    // Soft pastel mint background matching reference screenshot
    scene.background = new THREE.Color(0xeefaf2);
    scene.fog = new THREE.FogExp2(0xeefaf2, 0.00030);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 1, 5000);
    camera.position.set(0, 520, 620);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    // 4. Lighting (Daylight architectural gallery setup with soft mint sky bounce)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdcfce7, 1.4);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.25);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfffbf2, 2.2);
    sunLight.position.set(380, 720, 460);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 50;
    sunLight.shadow.camera.far = 2000;
    const d = 750;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = 0.0001;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.7);
    fillLight.position.set(-320, 320, -320);
    scene.add(fillLight);

    // Infinite ground plane matching pastel mint landscape
    const floorGeo = new THREE.PlaneGeometry(5000, 5000);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeaf7ef,
      roughness: 0.95,
      metalness: 0.0
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -6.0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // 4B. Soft Rolling Pastel Mint Green Hills (matching screenshot 3D landscape background)
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0xdcfce7, // Soft pastel mint green
      roughness: 0.85,
      metalness: 0.02
    });
    const hillMat2 = new THREE.MeshStandardMaterial({
      color: 0xbbf7d0, // Subtle darker mint accent for layered depth
      roughness: 0.88,
      metalness: 0.02
    });

    const createRollingHill = (x: number, y: number, z: number, scaleX: number, scaleY: number, scaleZ: number, mat = hillMat) => {
      const hillGeo = new THREE.SphereGeometry(1, 32, 24);
      const hill = new THREE.Mesh(hillGeo, mat);
      hill.scale.set(scaleX, scaleY, scaleZ);
      hill.position.set(x, y, z);
      hill.receiveShadow = true;
      scene.add(hill);
    };

    // Rear rolling hills behind the township
    createRollingHill(-420, -110, -340, 480, 150, 320, hillMat);
    createRollingHill(40, -130, -420, 620, 180, 360, hillMat2);
    createRollingHill(510, -100, -320, 440, 140, 290, hillMat);
    // Left & right landscape swells
    createRollingHill(-560, -110, 120, 380, 130, 380, hillMat2);
    createRollingHill(580, -120, 160, 420, 130, 400, hillMat);
    // Foreground soft roll
    createRollingHill(-120, -170, 480, 680, 140, 360, hillMat);

    const isKanpur = site.slug === 'singhpur-kanpur-nagar' || site.mapImageUrl === '/singhpur-map.jpg';
    const scale = 0.78;

    // Helper to convert 2D pixel coordinates into 3D world coordinates
    const toWorld = (px: number, py: number) => ({
      x: (px - centerOffset.x) * scale,
      z: (py - centerOffset.y) * scale
    });

    if (isKanpur) {
      // 5A. High-Definition CAD Layout Survey Plan Texture Plane (1:1 aligned to plot polygons)
      const textureLoader = new THREE.TextureLoader();
      const cadTexture = textureLoader.load('/singhpur-map.jpg', () => {
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
      });
      cadTexture.colorSpace = THREE.SRGBColorSpace;
      cadTexture.minFilter = THREE.LinearFilter;
      cadTexture.magFilter = THREE.LinearFilter;

      const mapPlaneW = 1024 * scale;
      const mapPlaneH = 615 * scale;
      const imgCenterWorldX = (512 - centerOffset.x) * scale;
      const imgCenterWorldZ = (307.5 - centerOffset.y) * scale;

      // Clean, Sleek Porcelain Architectural Plinth (matching CAD drawing boundaries + 10px margin)
      const plinthW = mapPlaneW + 16;
      const plinthH = mapPlaneH + 16;
      const plinthThickness = 5.0;

      const plinthGeo = new THREE.BoxGeometry(plinthW, plinthThickness, plinthH);
      const plinthMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.02
      });
      const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
      plinthMesh.position.set(imgCenterWorldX, -plinthThickness / 2 - 0.2, imgCenterWorldZ);
      plinthMesh.receiveShadow = true;
      scene.add(plinthMesh);

      // Fine architectural bevel trim (soft metallic platinum-silver)
      const bevelTrimGeo = new THREE.BoxGeometry(plinthW + 3, 2.0, plinthH + 3);
      const bevelTrimMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.4,
        metalness: 0.25
      });
      const bevelTrimMesh = new THREE.Mesh(bevelTrimGeo, bevelTrimMat);
      bevelTrimMesh.position.set(imgCenterWorldX, -plinthThickness - 1.0, imgCenterWorldZ);
      bevelTrimMesh.receiveShadow = true;
      scene.add(bevelTrimMesh);

      // Map Blueprint Surface
      const mapGeo = new THREE.PlaneGeometry(mapPlaneW, mapPlaneH);
      const mapMat = new THREE.MeshStandardMaterial({
        map: cadTexture,
        roughness: 0.85,
        metalness: 0.02
      });
      const mapMesh = new THREE.Mesh(mapGeo, mapMat);
      mapMesh.rotation.x = -Math.PI / 2;
      mapMesh.position.set(imgCenterWorldX, 0.01, imgCenterWorldZ);
      mapMesh.receiveShadow = true;
      scene.add(mapMesh);

      // 5B. 3D CURVED ASPHALT ROADS WITH CRISP CURBS & DASHED MARKINGS
      const createCurvedRoad = (pts2D: Array<{ x: number; y: number }>, widthPx = 28) => {
        const roadGroup = new THREE.Group();
        const worldPts = pts2D.map(p => {
          const w = toWorld(p.x, p.y);
          return new THREE.Vector3(w.x, 0.35, w.z);
        });

        const curve = new THREE.CatmullRomCurve3(worldPts, false, 'centripetal', 0.2);
        const steps = pts2D.length * 6;
        const sampled = curve.getPoints(steps);
        const roadWidth = widthPx * scale;

        const vertices: number[] = [];
        const normals: number[] = [];
        const indices: number[] = [];

        const dashesGroup = new THREE.Group();
        const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // Raised curbs
        const curbMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.8 });
        const leftCurbVerts: number[] = [];
        const rightCurbVerts: number[] = [];
        const curbIndices: number[] = [];

        for (let i = 0; i <= steps; i++) {
          const pt = sampled[i];
          let tangent = new THREE.Vector3();
          if (i === 0) tangent.subVectors(sampled[1], sampled[0]).normalize();
          else if (i === steps) tangent.subVectors(sampled[steps], sampled[steps - 1]).normalize();
          else tangent.subVectors(sampled[i + 1], sampled[i - 1]).normalize();

          const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

          const left = pt.clone().addScaledVector(normal, roadWidth / 2);
          const right = pt.clone().addScaledVector(normal, -roadWidth / 2);

          vertices.push(left.x, 0.38, left.z);
          normals.push(0, 1, 0);

          vertices.push(right.x, 0.38, right.z);
          normals.push(0, 1, 0);

          // Curb vertices (elevated slightly)
          const leftOuter = pt.clone().addScaledVector(normal, roadWidth / 2 + 1.8);
          const rightOuter = pt.clone().addScaledVector(normal, -roadWidth / 2 - 1.8);
          leftCurbVerts.push(left.x, 0.38, left.z, leftOuter.x, 0.95, leftOuter.z);
          rightCurbVerts.push(right.x, 0.38, right.z, rightOuter.x, 0.95, rightOuter.z);

          if (i < steps) {
            const idx = i * 2;
            indices.push(idx, idx + 1, idx + 2);
            indices.push(idx + 1, idx + 3, idx + 2);

            const cIdx = i * 2;
            curbIndices.push(cIdx, cIdx + 1, cIdx + 2);
            curbIndices.push(cIdx + 1, cIdx + 3, cIdx + 2);

            // Dashed centerlines
            if (i % 3 === 0 && i < steps - 1) {
              const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 4.5), dashMat);
              dash.rotation.x = -Math.PI / 2;
              dash.rotation.z = Math.atan2(tangent.x, tangent.z);
              dash.position.set(pt.x, 0.44, pt.z);
              dashesGroup.add(dash);
            }
          }
        }

        const roadGeo = new THREE.BufferGeometry();
        roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        roadGeo.setIndex(indices);

        const roadMat = new THREE.MeshStandardMaterial({
          color: 0x1f2937, // Crisp dark asphalt
          roughness: 0.8,
          metalness: 0.1
        });
        const roadMesh = new THREE.Mesh(roadGeo, roadMat);
        roadMesh.receiveShadow = true;
        roadGroup.add(roadMesh);
        roadGroup.add(dashesGroup);

        const lCurbGeo = new THREE.BufferGeometry();
        lCurbGeo.setAttribute('position', new THREE.Float32BufferAttribute(leftCurbVerts, 3));
        lCurbGeo.setIndex(curbIndices);
        lCurbGeo.computeVertexNormals();
        const lCurbMesh = new THREE.Mesh(lCurbGeo, curbMat);
        roadGroup.add(lCurbMesh);

        const rCurbGeo = new THREE.BufferGeometry();
        rCurbGeo.setAttribute('position', new THREE.Float32BufferAttribute(rightCurbVerts, 3));
        rCurbGeo.setIndex(curbIndices);
        rCurbGeo.computeVertexNormals();
        const rCurbMesh = new THREE.Mesh(rCurbGeo, curbMat);
        roadGroup.add(rCurbMesh);

        scene.add(roadGroup);
        return { curve, sampled };
      };

      // Construct the 3 main roads from the CAD survey drawing
      // 1. Top Road: "ROAD WIDE-9.00 Mt."
      createCurvedRoad([
        { x: 35, y: 310 },
        { x: 80, y: 260 },
        { x: 140, y: 215 },
        { x: 215, y: 178 },
        { x: 310, y: 145 },
        { x: 420, y: 135 },
        { x: 535, y: 138 },
        { x: 655, y: 146 },
        { x: 775, y: 158 },
        { x: 865, y: 180 },
        { x: 940, y: 205 }
      ], 26);

      // 2. Bottom Road: "EXISTING ROAD WIDE-9.0 Mt."
      createCurvedRoad([
        { x: 255, y: 465 },
        { x: 330, y: 420 },
        { x: 420, y: 400 },
        { x: 520, y: 415 },
        { x: 630, y: 465 },
        { x: 740, y: 530 },
        { x: 835, y: 580 },
        { x: 900, y: 610 }
      ], 26);

      // 3. Left Diagonal Road: "EXISTING ROAD"
      createCurvedRoad([
        { x: 35, y: 310 },
        { x: 85, y: 365 },
        { x: 135, y: 440 },
        { x: 185, y: 515 },
        { x: 235, y: 585 }
      ], 26);

      // 5C. FLOATING DARK NAVY ROAD SIGN BADGES (matching reference screenshot exactly)
      const createRoadSignBadge = (text: string, px: number, py: number, hasArrow = false) => {
        const canvas = document.createElement('canvas');
        canvas.width = hasArrow ? 240 : 260;
        canvas.height = 56;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Pill background: Dark Navy (#0f172a / #1e293b)
          const r = 24;
          const w = canvas.width - 8;
          const h = canvas.height - 8;
          const x = 4;
          const y = 4;

          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;

          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Text: Crisp bold white uppercase
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

          if (hasArrow) {
            // Draw neat downward diagonal arrow on the left
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(24, 20);
            ctx.lineTo(24, 36);
            ctx.moveTo(24, 36);
            ctx.lineTo(32, 28);
            ctx.stroke();
          }
        }

        const texture = new THREE.CanvasTexture(canvas);
        const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
        const sprite = new THREE.Sprite(spriteMat);
        const wPos = toWorld(px, py);
        sprite.position.set(wPos.x, 18, wPos.z);
        sprite.scale.set(48, 11, 1);
        scene.add(sprite);
      };

      // Top road badges (3 badges)
      createRoadSignBadge('ROAD WIDE-9.00 Mt.', 200, 180);
      createRoadSignBadge('ROAD WIDE-9.00 Mt.', 480, 136);
      createRoadSignBadge('ROAD WIDE-9.00 Mt.', 740, 156);

      // Bottom road badges (2 badges)
      createRoadSignBadge('EXISTING ROAD WIDE-9.0 Mt.', 360, 420);
      createRoadSignBadge('EXISTING ROAD WIDE-9.0 Mt.', 720, 520);

      // Left diagonal road badge (1 badge with arrow)
      createRoadSignBadge('EXISTING ROAD', 95, 420, true);

      // 5D. MINIATURE 3D CARS ON ROADS (Blue car on top road, yellow on bottom, dark at bottom-left)
      const createMiniCar = (px: number, py: number, rotY: number, colorHex: number) => {
        const car = new THREE.Group();
        const carMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.5 });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.8 });
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

        // Lower body
        const body = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.0, 14), carMat);
        body.position.y = 1.6;
        body.castShadow = true;
        car.add(body);

        // Cabin
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 7.5), glassMat);
        cabin.position.set(0, 3.2, -0.6);
        cabin.castShadow = true;
        car.add(cabin);

        // Cabin roof
        const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.4, 6.8), carMat);
        roof.position.set(0, 4.2, -0.6);
        car.add(roof);

        // 4 Wheels
        const wPositions = [
          [-3.3, 0.9, 4.2],
          [3.3, 0.9, 4.2],
          [-3.3, 0.9, -4.2],
          [3.3, 0.9, -4.2]
        ];
        wPositions.forEach(pos => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.8, 12), wheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(pos[0], pos[1], pos[2]);
          car.add(wheel);
        });

        // Headlights
        const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const hl1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.2), headLightMat);
        hl1.position.set(-2.0, 1.8, 7.0);
        const hl2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.2), headLightMat);
        hl2.position.set(2.0, 1.8, 7.0);
        car.add(hl1);
        car.add(hl2);

        const wPos = toWorld(px, py);
        car.position.set(wPos.x, 0.38, wPos.z);
        car.rotation.y = rotY;
        scene.add(car);
      };

      // 1. Blue car on top road
      createMiniCar(245, 172, Math.PI / 3.4, 0x0284c7);
      // 2. Yellow car on bottom road
      createMiniCar(485, 415, -Math.PI / 8, 0xfacc15);
      // 3. Dark SUV on bottom-left road
      createMiniCar(72, 530, Math.PI / 1.7, 0x334155);

      // 5E. SLENDER MODERN STREETLIGHTS ALONG CURBS
      const createStreetLight = (px: number, py: number, rotY: number) => {
        const lightGroup = new THREE.Group();
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
        const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

        // Vertical pole
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 15, 8), poleMat);
        pole.position.y = 7.5;
        lightGroup.add(pole);

        // Overhang arm
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.5, 8), poleMat);
        arm.rotation.z = Math.PI / 3;
        arm.position.set(2.0, 14.5, 0);
        lightGroup.add(arm);

        // Lamp head
        const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.8), lampMat);
        head.position.set(3.6, 15.6, 0);
        lightGroup.add(head);

        const wPos = toWorld(px, py);
        lightGroup.position.set(wPos.x, 0.05, wPos.z);
        lightGroup.rotation.y = rotY;
        scene.add(lightGroup);
      };

      // Streetlights along top road & bottom road
      createStreetLight(175, 235, Math.PI / 4);
      createStreetLight(345, 165, Math.PI / 2);
      createStreetLight(550, 160, Math.PI / 2);
      createStreetLight(740, 180, Math.PI / 2);
      createStreetLight(350, 395, -Math.PI / 2);
      createStreetLight(560, 420, -Math.PI / 2);
      createStreetLight(760, 510, -Math.PI / 2);

      // 5F. ARCHITECTURAL SCALE MODEL LUSH GREENERY (Strictly along road verges matching CAD)
      const barkMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.9 });
      const midGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
      const lightGreenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
      const darkGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
      const floweringMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 });

      const createLushTree = (px: number, py: number, r = 6.0, type: 'canopy' | 'pine' | 'bush' | 'flowering' = 'canopy') => {
        const treeGroup = new THREE.Group();
        const pos = toWorld(px, py);

        if (type === 'canopy') {
          const trunkH = r * 1.1;
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.22, trunkH, 8), barkMat);
          trunk.position.y = trunkH / 2 + 0.1;
          trunk.castShadow = true;
          treeGroup.add(trunk);

          const crownMain = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), midGreenMat);
          crownMain.position.y = trunkH + r * 0.6;
          crownMain.castShadow = true;
          crownMain.receiveShadow = true;
          treeGroup.add(crownMain);

          const crownTop = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.65, 1), lightGreenMat);
          crownTop.position.set(r * 0.15, trunkH + r * 1.05, -r * 0.15);
          crownTop.castShadow = true;
          treeGroup.add(crownTop);
        } else if (type === 'pine') {
          const trunkH = r * 0.7;
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.14, r * 0.2, trunkH, 8), barkMat);
          trunk.position.y = trunkH / 2 + 0.1;
          trunk.castShadow = true;
          treeGroup.add(trunk);

          [1.0, 0.75, 0.55].forEach((scaleT, idx) => {
            const coneH = r * 1.0 * scaleT;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.6 * scaleT, coneH, 7), darkGreenMat);
            cone.position.y = trunkH + idx * (r * 0.6) + coneH / 2;
            cone.castShadow = true;
            treeGroup.add(cone);
          });
        } else if (type === 'flowering') {
          const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.75, 1), midGreenMat);
          bush.position.y = r * 0.5;
          bush.castShadow = true;
          treeGroup.add(bush);

          for (let b = 0; b < 5; b++) {
            const bl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 6, 6), floweringMat);
            const ang = (b / 5) * Math.PI * 2;
            bl.position.set(Math.cos(ang) * r * 0.55, r * 0.65, Math.sin(ang) * r * 0.55);
            treeGroup.add(bl);
          }
        } else {
          const bush = new THREE.Mesh(new THREE.SphereGeometry(r * 0.65, 8, 8), lightGreenMat);
          bush.position.y = r * 0.45;
          bush.scale.set(1.15, 0.85, 1.15);
          bush.castShadow = true;
          treeGroup.add(bush);
        }

        treeGroup.position.set(pos.x, 0.05, pos.z);
        scene.add(treeGroup);
      };

      // Trees strictly along road verges
      const siteGreenery = [
        { px: 110, py: 275, r: 6.5, t: 'canopy' as const },
        { px: 170, py: 235, r: 5.5, t: 'pine' as const },
        { px: 240, py: 195, r: 6.0, t: 'canopy' as const },
        { px: 320, py: 165, r: 4.8, t: 'flowering' as const },
        { px: 410, py: 155, r: 6.5, t: 'canopy' as const },
        { px: 500, py: 158, r: 5.2, t: 'bush' as const },
        { px: 590, py: 160, r: 6.5, t: 'canopy' as const },
        { px: 680, py: 168, r: 5.5, t: 'pine' as const },
        { px: 770, py: 180, r: 4.8, t: 'flowering' as const },
        { px: 850, py: 200, r: 6.0, t: 'canopy' as const },
        { px: 920, py: 220, r: 5.5, t: 'pine' as const },
        { px: 290, py: 440, r: 6.0, t: 'canopy' as const },
        { px: 370, py: 420, r: 4.8, t: 'flowering' as const },
        { px: 460, py: 425, r: 6.5, t: 'canopy' as const },
        { px: 550, py: 450, r: 5.5, t: 'bush' as const },
        { px: 645, py: 490, r: 6.5, t: 'canopy' as const },
        { px: 740, py: 545, r: 5.5, t: 'pine' as const },
        { px: 825, py: 590, r: 5.0, t: 'flowering' as const },
        { px: 90, py: 340, r: 6.0, t: 'canopy' as const },
        { px: 135, py: 410, r: 5.0, t: 'flowering' as const },
        { px: 180, py: 485, r: 6.0, t: 'pine' as const },
        { px: 225, py: 555, r: 5.5, t: 'canopy' as const }
      ];
      siteGreenery.forEach(g => createLushTree(g.px, g.py, g.r, g.t));

      // 5G. STREET VIEW ROAD WAYPOINTS (High-definition drive along 9.00 Mt avenues)
      streetWaypointsRef.current = [
        {
          pos: new THREE.Vector3(toWorld(80, 260).x, 10, toWorld(80, 260).z),
          target: new THREE.Vector3(toWorld(180, 200).x, 8, toWorld(180, 200).z),
          label: 'Township Entrance & West Road Verge',
          roadName: 'ROAD WIDE-9.00 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(200, 190).x, 10, toWorld(200, 190).z),
          target: new THREE.Vector3(toWorld(320, 150).x, 8, toWorld(320, 150).z),
          label: 'Plots PNO-16 to 14 Avenues',
          roadName: 'ROAD WIDE-9.00 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(340, 150).x, 10, toWorld(340, 150).z),
          target: new THREE.Vector3(toWorld(480, 140).x, 8, toWorld(480, 140).z),
          label: 'Central Boulevard & PNO-12, 11',
          roadName: 'ROAD WIDE-9.00 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(480, 140).x, 10, toWorld(480, 140).z),
          target: new THREE.Vector3(toWorld(620, 145).x, 8, toWorld(620, 145).z),
          label: 'Facing Cyan Highlighted Plot PNO-8',
          roadName: 'ROAD WIDE-9.00 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(640, 150).x, 10, toWorld(640, 150).z),
          target: new THREE.Vector3(toWorld(760, 165).x, 8, toWorld(760, 165).z),
          label: 'Front View of Plot PNO-3 Luxury Villa',
          roadName: 'ROAD WIDE-9.00 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(760, 165).x, 10, toWorld(760, 165).z),
          target: new THREE.Vector3(toWorld(860, 190).x, 8, toWorld(860, 190).z),
          label: 'East Corner Plots PNO-2 & 1',
          roadName: 'ROAD WIDE-9.00 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(350, 415).x, 10, toWorld(350, 415).z),
          target: new THREE.Vector3(toWorld(500, 415).x, 8, toWorld(500, 415).z),
          label: 'South Road Verge (Plots PNO-20 to 22)',
          roadName: 'EXISTING ROAD WIDE-9.0 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(540, 430).x, 10, toWorld(540, 430).z),
          target: new THREE.Vector3(toWorld(680, 480).x, 8, toWorld(680, 480).z),
          label: 'Front View of Plot PNO-27 Luxury Villa',
          roadName: 'EXISTING ROAD WIDE-9.0 Mt.'
        },
        {
          pos: new THREE.Vector3(toWorld(720, 520).x, 10, toWorld(720, 520).z),
          target: new THREE.Vector3(toWorld(840, 590).x, 8, toWorld(840, 590).z),
          label: 'Front View of Plot PNO-30 & 31 Villas',
          roadName: 'EXISTING ROAD WIDE-9.0 Mt.'
        }
      ];
    }

    // Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      // Camera lerp
      if (cameraRef.current) {
        cameraRef.current.position.lerp(targetCamPosRef.current, 0.06);
        currentLookAtRef.current.lerp(targetLookAtRef.current, 0.06);
        cameraRef.current.lookAt(currentLookAtRef.current);
      }

      // Animate AI 3D Pin Markers bobbing
      const time = Date.now() * 0.004;
      pinMarkersRef.current.forEach(pin => {
        pin.position.y = 48 + Math.sin(time * 2) * 6;
        pin.rotation.y += 0.02;
      });

      // Smooth interactive hover lift animation for plots
      const hoveredId = hoveredPlotIdRef.current;
      const selectedId = selectedPlotRef.current?.id;

      plotGroupsRef.current.forEach((group, plotId) => {
        const isHovered = hoveredId === plotId;
        const isSelected = selectedId === plotId;

        let targetY = 0;
        if (isHovered) {
          targetY = 16;
        } else if (isSelected) {
          targetY = 11;
        }

        group.position.y += (targetY - group.position.y) * 0.18;

        const mesh = plotMeshesRef.current.get(plotId);
        if (mesh && mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const targetEmissive = isHovered || isSelected ? 0.65 : 0.12;
          mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.18;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, [centerOffset, site.slug, site.mapImageUrl]);

  // 2. Build 3D Extruded Plots + Miniature 3D Villas with Cutaway Roofs
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear old plot groups, meshes, and roof references
    plotGroupsRef.current.forEach(group => {
      scene.remove(group);
      group.traverse(child => {
        if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      });
    });
    plotGroupsRef.current.clear();
    plotMeshesRef.current.clear();
    villaRoofsRef.current = [];

    // Clear old base shadows
    baseShadowsRef.current.forEach(shadow => {
      scene.remove(shadow);
      shadow.geometry.dispose();
    });
    baseShadowsRef.current = [];

    // Clear old pin markers
    pinMarkersRef.current.forEach(pin => {
      scene.remove(pin);
      pin.geometry.dispose();
    });
    pinMarkersRef.current.clear();

    const scale = 0.78;

    plots.forEach(plot => {
      if (filterStatus !== 'ALL' && plot.status !== filterStatus) return;

      const coords = plot.polygonCoords;
      if (!coords || coords.length < 3) return;

      const shape = new THREE.Shape();
      coords.forEach((pt, idx) => {
        const x = (pt.x - centerOffset.x) * scale;
        const z = (pt.y - centerOffset.y) * scale;
        if (idx === 0) shape.moveTo(x, z);
        else shape.lineTo(x, z);
      });
      shape.closePath();

      const extrudeSettings: THREE.ExtrudeGeometryOptions = {
        depth: 6.5,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.6,
        bevelThickness: 0.6
      };

      const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geometry.rotateX(Math.PI / 2);

      const isSelected = selectedPlot?.id === plot.id;
      const isHighlighted = highlightedPlotIds.includes(plot.id);

      // Determine plot styling matching reference screenshot:
      // PNO-8: Cyan/Mint highlight (#2dd4bf / #0d9488)
      // PNO-3, PNO-27, PNO-30: Sunny Yellow highlight (#facc15 / #eab308) + Villa
      // PNO-7, PNO-31: Sold / Villa plots
      const isVillaPlot = ['PNO-3', 'PNO-27', 'PNO-30', 'PNO-7', 'PNO-31'].includes(plot.plotNumber);
      const isCyanPlot = plot.plotNumber === 'PNO-8';
      const isYellowHighlightPlot = ['PNO-3', 'PNO-27', 'PNO-30'].includes(plot.plotNumber);

      let colorHex = 0x10b981; // Available: Soft fresh mint green
      let emissiveHex = 0x059669;
      let emissiveIntensity = 0.14;
      let opacity = 0.86;

      if (plot.status === 'RESERVED') {
        colorHex = 0xf59e0b;
        emissiveHex = 0xd97706;
        emissiveIntensity = 0.18;
      } else if (plot.status === 'SOLD') {
        colorHex = 0xe11d48;
        emissiveHex = 0xbe123c;
        emissiveIntensity = 0.14;
      }

      if (isYellowHighlightPlot) {
        colorHex = 0xfacc15; // Bright sunny yellow matching screenshot
        emissiveHex = 0xeab308;
        emissiveIntensity = 0.45;
        opacity = 0.95;
      } else if (isCyanPlot) {
        colorHex = 0x2dd4bf; // Radiant Cyan/Teal matching screenshot
        emissiveHex = 0x0d9488;
        emissiveIntensity = 0.55;
        opacity = 0.95;
      }

      if (isSelected) {
        colorHex = 0x34d399;
        emissiveHex = 0x10b981;
        emissiveIntensity = 0.85;
        opacity = 0.98;
      } else if (isHighlighted && !isYellowHighlightPlot && !isCyanPlot) {
        colorHex = 0x6ee7b7;
        emissiveHex = 0x10b981;
        emissiveIntensity = 0.80;
        opacity = 0.96;
      }

      const material = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity,
        roughness: isSelected ? 0.18 : 0.35,
        metalness: isSelected ? 0.35 : 0.12,
        transparent: true,
        opacity
      });

      // Individual plot group for smooth 3D hover elevation
      const plotGroup = new THREE.Group();
      plotGroup.name = `plot-group-${plot.id}`;
      plotGroup.userData = { plotId: plot.id, plot };

      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { plotId: plot.id, plot };
      plotGroup.add(mesh);

      // Boundary wireframe outline
      const edges = new THREE.EdgesGeometry(geometry);
      const lineMat = new THREE.LineBasicMaterial({
        color: isSelected ? 0xd4af37 : isYellowHighlightPlot ? 0xb45309 : isCyanPlot ? 0x0f766e : 0x334155,
        linewidth: 2,
        transparent: true,
        opacity: isSelected || isYellowHighlightPlot || isCyanPlot ? 0.95 : 0.35
      });
      const wireframe = new THREE.LineSegments(edges, lineMat);
      mesh.add(wireframe);

      // Base footprint shadow on ground beneath plot (exposed when plot lifts up!)
      const baseGeo = new THREE.ShapeGeometry(shape);
      baseGeo.rotateX(Math.PI / 2);
      const baseMat = new THREE.MeshBasicMaterial({
        color: 0x1e293b,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
      });
      const baseShadow = new THREE.Mesh(baseGeo, baseMat);
      baseShadow.position.y = 0.05;
      baseShadow.renderOrder = 1;
      scene.add(baseShadow);
      baseShadowsRef.current.push(baseShadow);

      // Center coords in 3D world space
      const centerX = (plot.centerCoords.x - centerOffset.x) * scale;
      const centerZ = (plot.centerCoords.y - centerOffset.y) * scale;

      // 1. MINIATURE 3D MODERN LUXURY VILLA (on PNO-3, PNO-27, PNO-30, PNO-7, PNO-31)
      if (isVillaPlot) {
        const villaGroup = new THREE.Group();

        const villaW = 28;
        const villaD = 24;
        const villaH = 12;

        // Crisp White Villa Base Walls
        const wallMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.3,
          metalness: 0.05
        });
        const villaBase = new THREE.Mesh(new THREE.BoxGeometry(villaW, villaH, villaD), wallMat);
        villaBase.position.y = villaH / 2 + 6.5;
        villaBase.castShadow = true;
        villaBase.receiveShadow = true;
        villaGroup.add(villaBase);

        // Dark Tinted Windows & Balcony Glazing
        const winMat = new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          roughness: 0.1,
          metalness: 0.85
        });
        const frontWin = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), winMat);
        frontWin.position.set(0, 10, villaD / 2 + 0.1);
        villaGroup.add(frontWin);

        // Furnished Cutaway Interior (Exposed when roof is toggled OFF)
        const interiorGroup = new THREE.Group();
        const floorMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }); // Warm wood floor
        const intFloor = new THREE.Mesh(new THREE.PlaneGeometry(villaW - 2, villaD - 2), floorMat);
        intFloor.rotation.x = -Math.PI / 2;
        intFloor.position.y = 7.0;
        interiorGroup.add(intFloor);

        // Room partition walls
        const intWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9 });
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.8, 8, villaD - 4), intWallMat);
        divider.position.set(0, 10.5, 0);
        interiorGroup.add(divider);

        // Miniature master bed
        const bedMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6 });
        const bed = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 9), bedMat);
        bed.position.set(-6, 8.5, 3);
        interiorGroup.add(bed);

        // Miniature living sofa
        const sofaMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
        const sofa = new THREE.Mesh(new THREE.BoxGeometry(8, 2.5, 4), sofaMat);
        sofa.position.set(6, 8.2, -4);
        interiorGroup.add(sofa);

        villaGroup.add(interiorGroup);

        // Cantilevered Tilted Terracotta Gable Roof
        const roofGroup = new THREE.Group();
        const roofShape = new THREE.Shape();
        roofShape.moveTo(-villaW / 2 - 2.5, 0);
        roofShape.lineTo(0, 8.5);
        roofShape.lineTo(villaW / 2 + 2.5, 0);
        roofShape.closePath();

        const roofExtrudeSettings: THREE.ExtrudeGeometryOptions = {
          depth: villaD + 5,
          bevelEnabled: false
        };
        const roofGeo = new THREE.ExtrudeGeometry(roofShape, roofExtrudeSettings);
        roofGeo.translate(0, 0, -(villaD + 5) / 2);

        const roofMat = new THREE.MeshStandardMaterial({
          color: 0xc2410c, // Rich Tuscan Terracotta orange-red matching screenshot
          roughness: 0.45,
          metalness: 0.05
        });
        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.position.y = villaH + 6.5;
        roofMesh.castShadow = true;
        roofGroup.add(roofMesh);

        // White fascia board along roof edge
        const fasciaGeo = new THREE.BoxGeometry(villaW + 5.5, 0.8, 1.2);
        const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const fascia1 = new THREE.Mesh(fasciaGeo, fasciaMat);
        fascia1.position.set(0, villaH + 6.7, (villaD + 5) / 2);
        const fascia2 = new THREE.Mesh(fasciaGeo, fasciaMat);
        fascia2.position.set(0, villaH + 6.7, -(villaD + 5) / 2);
        roofGroup.add(fascia1);
        roofGroup.add(fascia2);

        roofGroup.visible = roofOnRef.current;
        villaGroup.add(roofGroup);
        villaRoofsRef.current.push(roofGroup);

        villaGroup.position.set(centerX, 0, centerZ);
        plotGroup.add(villaGroup);
      }

      // 2. 3D YELLOW PIN MARKER FOR AI HIGHLIGHTED PLOTS
      if (isHighlighted && !isVillaPlot && !isCyanPlot) {
        const pinGeo = new THREE.ConeGeometry(9, 20, 4);
        pinGeo.rotateX(Math.PI);
        const pinMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xeab308,
          emissiveIntensity: 0.6,
          roughness: 0.2,
          metalness: 0.4
        });
        const pinMesh = new THREE.Mesh(pinGeo, pinMat);
        pinMesh.position.set(centerX, 50, centerZ);
        pinMesh.castShadow = true;
        plotGroup.add(pinMesh);
        pinMarkersRef.current.set(plot.id, pinMesh);
      }

      // 3. FLOATING PLOT BADGE (Matching reference screenshot exactly)
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 56;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;

        // Semi-translucent white enamel pill background
        const px = 4, py = 4, pw = 152, ph = 48, r = 24;
        ctx.fillStyle = isSelected
          ? '#ffffff'
          : isYellowHighlightPlot
            ? '#fffbeb'
            : isCyanPlot
              ? '#f0fdfa'
              : 'rgba(255, 255, 255, 0.94)';

        ctx.strokeStyle = isSelected
          ? '#10b981'
          : isYellowHighlightPlot
            ? '#f59e0b'
            : isCyanPlot
              ? '#0d9488'
              : 'rgba(203, 213, 225, 0.85)';
        ctx.lineWidth = isSelected || isYellowHighlightPlot || isCyanPlot ? 3.0 : 2.0;

        ctx.beginPath();
        ctx.moveTo(px + r, py);
        ctx.arcTo(px + pw, py, px + pw, py + ph, r);
        ctx.arcTo(px + pw, py + ph, px, py + ph, r);
        ctx.arcTo(px, py + ph, px, py, r);
        ctx.arcTo(px, py, px + pw, py, r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowColor = 'transparent';

        // Colored dot
        let dotColor = '#10b981'; // Green
        if (isYellowHighlightPlot) dotColor = '#f59e0b';
        else if (isCyanPlot) dotColor = '#0d9488';
        else if (plot.status === 'RESERVED') dotColor = '#f59e0b';
        else if (plot.status === 'SOLD') dotColor = '#ef4444';

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(32, 28, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Typography: PNO-X
        ctx.fillStyle = isCyanPlot ? '#115e59' : isYellowHighlightPlot ? '#78350f' : '#0f172a';
        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(plot.plotNumber, 48, 29);
      }

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(centerX, isVillaPlot ? 40 : 22, centerZ);
      sprite.scale.set(36, 13, 1);
      plotGroup.add(sprite);

      scene.add(plotGroup);
      plotGroupsRef.current.set(plot.id, plotGroup);
      plotMeshesRef.current.set(plot.id, mesh);
    });
  }, [plots, selectedPlot, highlightedPlotIds, filterStatus, centerOffset]);

  // Smooth camera fly-to on selection
  useEffect(() => {
    if (!selectedPlot) return;
    const scale = 0.78;
    const targetX = (selectedPlot.centerCoords.x - centerOffset.x) * scale;
    const targetZ = (selectedPlot.centerCoords.y - centerOffset.y) * scale;

    targetLookAtRef.current.set(targetX, 0, targetZ);
    targetCamPosRef.current.set(targetX + 60, 220, targetZ + 260);
  }, [selectedPlot, centerOffset]);

  // Switch View Modes: 3D Isometric | 2D Blueprint | Street View
  const handleSelectViewMode = (mode: '3d' | 'blueprint' | 'street') => {
    setViewMode(mode);
    setIsAutoCruising(false);

    if (mode === '3d') {
      cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 3.2, radius: 780 };
      targetLookAtRef.current.set(0, 0, 0);
      targetCamPosRef.current.set(0, 520, 620);
    } else if (mode === 'blueprint') {
      // 2D Blueprint: Direct Top-Down orthographic survey plan view
      cameraAngleRef.current = { theta: 0, phi: 0.001, radius: 850 };
      targetLookAtRef.current.set(0, 0, 0);
      targetCamPosRef.current.set(0, 850, 2);
    } else if (mode === 'street') {
      // Street View: Camera drops to eye height on the road!
      applyStreetWaypoint(0);
    }
  };

  const applyStreetWaypoint = (idx: number) => {
    const waypoints = streetWaypointsRef.current;
    if (!waypoints || waypoints.length === 0) return;
    const bounded = (idx + waypoints.length) % waypoints.length;
    setStreetIndex(bounded);
    const wp = waypoints[bounded];
    targetCamPosRef.current.copy(wp.pos);
    targetLookAtRef.current.copy(wp.target);
  };

  // Auto-cruise interval along road waypoints in Street View
  useEffect(() => {
    if (viewMode !== 'street' || !isAutoCruising) return;
    const timer = setInterval(() => {
      setStreetIndex(prev => {
        const next = (prev + 1) % streetWaypointsRef.current.length;
        const wp = streetWaypointsRef.current[next];
        targetCamPosRef.current.copy(wp.pos);
        targetLookAtRef.current.copy(wp.target);
        return next;
      });
    }, 2800);
    return () => clearInterval(timer);
  }, [viewMode, isAutoCruising]);

  // Reset Camera View
  const handleResetCamera = () => {
    setViewMode('3d');
    setIsAutoCruising(false);
    cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 3.2, radius: 780 };
    targetLookAtRef.current.set(0, 0, 0);
    targetCamPosRef.current.set(0, 520, 620);
  };

  // Mouse & Orbit Interaction
  const handleMouseDown = (e: React.MouseEvent) => {
    if (viewMode === 'street') return;
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current || !cameraRef.current || !sceneRef.current) return;

    if (isDraggingRef.current && viewMode !== 'street') {
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      const deltaY = e.clientY - previousMousePositionRef.current.y;

      if (e.buttons === 1) {
        // Orbit rotate
        cameraAngleRef.current.theta -= deltaX * 0.006;
        cameraAngleRef.current.phi = Math.max(0.05, Math.min(Math.PI / 2.1, cameraAngleRef.current.phi - deltaY * 0.006));
      } else if (e.buttons === 2) {
        // Pan
        targetLookAtRef.current.x -= deltaX * 0.65;
        targetLookAtRef.current.z -= deltaY * 0.65;
      }

      const r = cameraAngleRef.current.radius;
      const sinPhi = Math.sin(cameraAngleRef.current.phi);
      const cosPhi = Math.cos(cameraAngleRef.current.phi);
      const sinTheta = Math.sin(cameraAngleRef.current.theta);
      const cosTheta = Math.cos(cameraAngleRef.current.theta);

      targetCamPosRef.current.x = targetLookAtRef.current.x + r * sinPhi * sinTheta;
      targetCamPosRef.current.y = targetLookAtRef.current.y + r * cosPhi;
      targetCamPosRef.current.z = targetLookAtRef.current.z + r * sinPhi * cosTheta;

      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // Raycast hover
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    const meshes = Array.from(plotMeshesRef.current.values());
    const intersects = raycaster.intersectObjects(meshes, true);

    if (intersects.length > 0) {
      let rootMesh: THREE.Object3D | null = intersects[0].object;
      while (rootMesh && !rootMesh.userData?.plot) {
        rootMesh = rootMesh.parent;
      }
      if (rootMesh && rootMesh.userData?.plot) {
        hoveredPlotIdRef.current = rootMesh.userData.plot.id;
        setHoveredPlot(rootMesh.userData.plot);
        containerRef.current.style.cursor = 'pointer';
        return;
      }
    }
    hoveredPlotIdRef.current = null;
    setHoveredPlot(null);
    containerRef.current.style.cursor = 'default';
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleMouseLeave = () => {
    isDraggingRef.current = false;
    hoveredPlotIdRef.current = null;
    setHoveredPlot(null);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!containerRef.current || !cameraRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);
    const meshes = Array.from(plotMeshesRef.current.values());
    const intersects = raycaster.intersectObjects(meshes, true);

    if (intersects.length > 0) {
      let rootMesh: THREE.Object3D | null = intersects[0].object;
      while (rootMesh && !rootMesh.userData?.plot) {
        rootMesh = rootMesh.parent;
      }
      if (rootMesh && rootMesh.userData?.plot) {
        onSelectPlot(rootMesh.userData.plot);
        return;
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (viewMode === 'street') return;
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 1.08 : 0.92;
    cameraAngleRef.current.radius = Math.max(160, Math.min(1800, cameraAngleRef.current.radius * zoomFactor));

    const r = cameraAngleRef.current.radius;
    const sinPhi = Math.sin(cameraAngleRef.current.phi);
    const cosPhi = Math.cos(cameraAngleRef.current.phi);
    const sinTheta = Math.sin(cameraAngleRef.current.theta);
    const cosTheta = Math.cos(cameraAngleRef.current.theta);

    targetCamPosRef.current.x = targetLookAtRef.current.x + r * sinPhi * sinTheta;
    targetCamPosRef.current.y = targetLookAtRef.current.y + r * cosPhi;
    targetCamPosRef.current.z = targetLookAtRef.current.z + r * sinPhi * cosTheta;
  };

  const currentWaypoint = streetWaypointsRef.current[streetIndex] || null;

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-[#eefaf2] font-sans">
      {/* 3D Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        onContextMenu={e => e.preventDefault()}
        onWheel={handleWheel}
      />

      {/* Top Header Bar - Luxury Frosted White Glass */}
      <header className="absolute top-0 left-0 right-0 z-20 h-16 px-6 bg-white/92 backdrop-blur-xl border-b border-slate-200/90 flex items-center justify-between text-slate-800 shadow-sm">
        {/* Left: Site Info */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (onBackToHome) {
                onBackToHome();
              } else {
                setShowSiteDropdown(!showSiteDropdown);
              }
            }}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition border border-transparent hover:border-slate-200"
            title="Return to Home Page"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-slate-900 tracking-tight">{site.name}</h1>
              <button
                onClick={() => setShowSiteDropdown(!showSiteDropdown)}
                className="text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200/80 px-2 py-0.5 rounded-md transition"
              >
                Switch Project ▾
              </button>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 font-medium">
              <span className="text-emerald-700">📍 {site.location}</span>
              <span className="text-slate-300">•</span>
              <span>RERA XXXXX</span>
            </p>
          </div>

          {/* Quick Site Switcher Dropdown */}
          {showSiteDropdown && (
            <div className="absolute top-16 left-6 bg-white/98 backdrop-blur-2xl border border-slate-200 rounded-2xl shadow-2xl p-2 w-72 z-30 animate-slide-down">
              <div className="text-[11px] font-bold text-slate-400 px-3 py-1.5 uppercase tracking-wider">Switch Project</div>
              {allSites.map(s => (
                <button
                  key={s.slug}
                  onClick={() => {
                    onSelectSite?.(s.slug);
                    setShowSiteDropdown(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-between ${
                    s.slug === site.slug
                      ? 'bg-amber-500/10 text-amber-900 border border-amber-300/60'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span>{s.name}</span>
                  {s.slug === site.slug && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Live Status & Counters */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-bold shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 font-medium shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>
              <strong className="text-slate-900 font-bold">{availableCount}</strong> Available
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 font-medium shadow-xs">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>
              <strong className="text-slate-900 font-bold">{reservedCount}</strong> Reserved
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 font-medium shadow-xs">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>
              <strong className="text-slate-900 font-bold">{soldCount}</strong> Sold
            </span>
          </div>

          <a
            href={`https://wa.me/919000000101?text=Hi,%20please%20send%20me%20the%20brochure%20for%20${encodeURIComponent(site.name)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition font-bold text-xs shadow-md shadow-emerald-600/20 border border-emerald-500"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-100" />
            <span className="hidden md:inline">Get brochure on WhatsApp</span>
          </a>

          {onToggleConsole && (
            <button
              onClick={onToggleConsole}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition text-xs shadow-sm hover:shadow"
            >
              Console
            </button>
          )}
        </div>
      </header>

      {/* TOP-RIGHT FLOATING CONTROL CARD (Exact replica from Screenshot: 3D Isometric, 2D Blueprint, Street View, Roof Toggle, Reset) */}
      <div className="absolute top-20 right-6 z-20 bg-white/95 backdrop-blur-xl rounded-2xl p-2 shadow-2xl border border-slate-200/80 flex flex-col gap-1 w-44 animate-fade-in">
        {/* 1. 3D Isometric */}
        <button
          onClick={() => handleSelectViewMode('3d')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
            viewMode === '3d'
              ? 'bg-[#047857] text-white shadow-md'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Box className="w-4 h-4" />
          <span>3D Isometric</span>
        </button>

        {/* 2. 2D Blueprint */}
        <button
          onClick={() => handleSelectViewMode('blueprint')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
            viewMode === 'blueprint'
              ? 'bg-[#047857] text-white shadow-md'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>2D Blueprint</span>
        </button>

        {/* 3. Street View (Road View) */}
        <button
          onClick={() => handleSelectViewMode('street')}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
            viewMode === 'street'
              ? 'bg-[#047857] text-white shadow-md'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Car className="w-4 h-4 text-rose-500" />
          <span>Street View</span>
        </button>

        {/* 4. Roof: On / Off Toggle */}
        <button
          onClick={() => setRoofOn(!roofOn)}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
            !roofOn
              ? 'bg-amber-100 text-amber-900 border border-amber-300/80'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Home className="w-4 h-4 text-emerald-600" />
          <span>Roof: {roofOn ? 'On' : 'Off'}</span>
        </button>

        <div className="h-px bg-slate-200 my-0.5" />

        {/* 5. Reset Camera */}
        <button
          onClick={handleResetCamera}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
        >
          <RotateCcw className="w-4 h-4 text-slate-500" />
          <span>Reset</span>
        </button>
      </div>

      {/* STREET VIEW DASHBOARD CONTROLS (Appears when Street View is active) */}
      {viewMode === 'street' && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 bg-slate-900/90 backdrop-blur-xl text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 text-xs animate-slide-down">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            <span className="font-extrabold text-sm text-emerald-400">Street View</span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          <div>
            <div className="font-bold text-white text-xs">{currentWaypoint?.roadName || 'ROAD WIDE-9.00 Mt.'}</div>
            <div className="text-[11px] text-slate-400">{currentWaypoint?.label || 'Cruising Avenue'}</div>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          {/* Stepper controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => applyStreetWaypoint(streetIndex - 1)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="Previous Waypoint"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsAutoCruising(!isAutoCruising)}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition ${
                isAutoCruising ? 'bg-emerald-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {isAutoCruising ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isAutoCruising ? 'Cruising' : 'Drive'}</span>
            </button>
            <button
              onClick={() => applyStreetWaypoint(streetIndex + 1)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              title="Next Waypoint"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => handleSelectViewMode('3d')}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition ml-1"
            title="Exit Street View"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2D BLUEPRINT VIEW BANNER (Appears when 2D Blueprint is active) */}
      {viewMode === 'blueprint' && (
        <div className="absolute top-20 left-6 z-10 bg-slate-900/90 backdrop-blur-xl text-white px-4 py-2.5 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs animate-slide-down">
          <Grid className="w-4 h-4 text-emerald-400" />
          <div>
            <div className="font-extrabold text-white">Cadastral Survey Blueprint 1:1</div>
            <div className="text-[11px] text-slate-400">Orthographic Top-Down · 4,440.00 SQ. YDS Plotted Area</div>
          </div>
          <button
            onClick={() => handleSelectViewMode('3d')}
            className="ml-2 text-[11px] font-bold text-emerald-400 hover:underline"
          >
            Back to 3D
          </button>
        </div>
      )}

      {/* Bottom-Left: "Ask the Plot Advisor" luxury gold button */}
      {onOpenAdvisor && (
        <button
          onClick={onOpenAdvisor}
          className="absolute bottom-6 left-6 z-10 px-4.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-2xl shadow-amber-500/25 border border-amber-300/80 transition flex items-center gap-2 transform hover:scale-105 active:scale-95"
        >
          <Sparkles className="w-4 h-4 fill-slate-950" />
          <span>Ask the Plot Advisor</span>
        </button>
      )}

      {/* Bottom-Right helper text */}
      <div className="absolute bottom-4 right-6 z-10 text-[11px] text-slate-500 font-medium pointer-events-none hidden md:block bg-white/80 backdrop-blur-md px-3 py-1 rounded-full border border-slate-200/70 shadow-xs">
        Drag to rotate · right-drag to pan · scroll to zoom · click a plot for details
      </div>

      {/* Hover Tooltip HUD (Exact match with reference screenshot pill) */}
      {hoveredPlot && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur-xl px-5 py-2.5 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-4 animate-fade-in text-white text-xs">
          <div>
            <span className="font-extrabold text-sm text-white">{hoveredPlot.plotNumber}</span>
            <span className="text-slate-400 ml-2 font-medium">
              ({hoveredPlot.areaSqFt} sq ft • {hoveredPlot.facing})
            </span>
          </div>
          <div className="font-black text-emerald-400 text-sm">{hoveredPlot.totalPriceFormatted}</div>
          <div className="text-[11px] text-slate-400 font-medium">Click to inspect</div>
        </div>
      )}
    </div>
  );
};
