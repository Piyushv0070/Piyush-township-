import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Plot, Site, PlotStatus } from '../types';
import { Box, Compass, RotateCcw, ZoomIn, ZoomOut, Eye, Sun, Sparkles, FileText, ArrowLeft, Grid, MapPin } from 'lucide-react';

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
  const [viewMode, setViewMode] = useState<'3d' | 'plan'>('3d');
  const [showSiteDropdown, setShowSiteDropdown] = useState(false);

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const plotMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const plotGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const baseShadowsRef = useRef<THREE.Mesh[]>([]);
  const pinMarkersRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const hoveredPlotIdRef = useRef<string | null>(null);
  const selectedPlotRef = useRef<Plot | null>(selectedPlot);

  useEffect(() => {
    selectedPlotRef.current = selectedPlot;
  }, [selectedPlot]);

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

  // Initialize Three.js Scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    // Bright Luxury Daylight Gallery Theme
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.FogExp2(0xf1f5f9, 0.00032);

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

    // 4. Lighting (Daylight architectural gallery setup: Sky dome bounce + golden sunlight + soft fill)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.4);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.3);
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
    // Positive shadow bias & normalBias completely prevent shadow acne (horizontal stripes)
    sunLight.shadow.bias = 0.0001;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.8);
    fillLight.position.set(-320, 320, -320);
    scene.add(fillLight);

    // Subtle infinite studio ground plane for soft ambient drop shadow
    const floorGeo = new THREE.PlaneGeometry(3500, 3500);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.09 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -6.0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const isKanpur = site.slug === 'singhpur-kanpur-nagar' || site.mapImageUrl === '/singhpur-map.jpg';
    const scale = 0.78;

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

      // Clean, Sleek Porcelain Architectural Plinth (strictly matching CAD drawing + 8px margin, no brown borders)
      const plinthW = mapPlaneW + 16;
      const plinthH = mapPlaneH + 16;
      const plinthThickness = 5.0;

      const plinthGeo = new THREE.BoxGeometry(plinthW, plinthThickness, plinthH);
      const plinthMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, // Crisp gallery white pedestal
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
        color: 0xe2e8f0, // Elegant platinum silver edge trim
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

      // Helper to convert 2D pixel coordinates into 3D world coordinates
      const toWorld = (px: number, py: number) => ({
        x: (px - centerOffset.x) * scale,
        z: (py - centerOffset.y) * scale
      });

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

      // 5C. ARCHITECTURAL SCALE MODEL LUSH GREENERY (Strictly inside site layout boundaries)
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

        // Sitting directly flush on the CAD layout plane at y = 0
        treeGroup.position.set(pos.x, 0.05, pos.z);
        scene.add(treeGroup);
      };

      // Trees strictly aligned with the survey drawing road verges (inside CAD drawing boundaries)
      const siteGreenery = [
        // Top road verge trees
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

        // Bottom road verge trees
        { px: 290, py: 440, r: 6.0, t: 'canopy' as const },
        { px: 370, py: 420, r: 4.8, t: 'flowering' as const },
        { px: 460, py: 425, r: 6.5, t: 'canopy' as const },
        { px: 550, py: 450, r: 5.5, t: 'bush' as const },
        { px: 645, py: 490, r: 6.5, t: 'canopy' as const },
        { px: 740, py: 545, r: 5.5, t: 'pine' as const },
        { px: 825, py: 590, r: 5.0, t: 'flowering' as const },

        // Left diagonal verge trees
        { px: 90, py: 340, r: 6.0, t: 'canopy' as const },
        { px: 135, py: 410, r: 5.0, t: 'flowering' as const },
        { px: 180, py: 485, r: 6.0, t: 'pine' as const },
        { px: 225, py: 555, r: 5.5, t: 'canopy' as const },

        // Landscape pocket near plots 16, 17, 18
        { px: 130, py: 320, r: 5.5, t: 'canopy' as const },
        { px: 170, py: 380, r: 5.0, t: 'bush' as const },
        { px: 205, py: 450, r: 4.8, t: 'flowering' as const }
      ];
      siteGreenery.forEach(g => createLushTree(g.px, g.py, g.r, g.t));
    } else {
      // 5. Standard Architectural Masterplan Plinth for other sites (e.g. Green Valley Enclave)
      const boardW = Math.max(centerOffset.width * 1.35, 900);
      const boardH = Math.max(centerOffset.height * 1.35, 700);

      const boardGeo = new THREE.BoxGeometry(boardW, 5.0, boardH);
      const boardMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, // Pristine white architectural pedestal
        roughness: 0.25,
        metalness: 0.02
      });
      const boardMesh = new THREE.Mesh(boardGeo, boardMat);
      boardMesh.position.y = -3.0;
      boardMesh.receiveShadow = true;
      scene.add(boardMesh);

      // Clean platinum silver trim
      const boardTrimGeo = new THREE.BoxGeometry(boardW + 4, 2.0, boardH + 4);
      const boardTrimMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.4,
        metalness: 0.2
      });
      const boardTrimMesh = new THREE.Mesh(boardTrimGeo, boardTrimMat);
      boardTrimMesh.position.set(0, -6.0, 0);
      boardTrimMesh.receiveShadow = true;
      scene.add(boardTrimMesh);

      // Roads & Pathways
      const roadColor = 0xd9dedb;
      const roadMat = new THREE.MeshStandardMaterial({ color: roadColor, roughness: 0.8 });

      const avenueMesh = new THREE.Mesh(new THREE.PlaneGeometry(55, boardH * 0.85), roadMat);
      avenueMesh.rotation.x = -Math.PI / 2;
      avenueMesh.position.set(0, -0.6, 0);
      avenueMesh.receiveShadow = true;
      scene.add(avenueMesh);

      const crossRoadMesh = new THREE.Mesh(new THREE.PlaneGeometry(boardW * 0.6, 50), roadMat);
      crossRoadMesh.rotation.x = -Math.PI / 2;
      crossRoadMesh.position.set(-boardW * 0.15, -0.6, 0);
      crossRoadMesh.receiveShadow = true;
      scene.add(crossRoadMesh);

      // Landscaping & Parks
      const parkGeo = new THREE.PlaneGeometry(280, 85);
      const parkMat = new THREE.MeshStandardMaterial({ color: 0xd7e9cf, roughness: 0.9 });
      const parkMesh = new THREE.Mesh(parkGeo, parkMat);
      parkMesh.rotation.x = -Math.PI / 2;
      parkMesh.position.set(-boardW * 0.28, -0.4, boardH * 0.35);
      parkMesh.receiveShadow = true;
      scene.add(parkMesh);

      const treeMat = new THREE.MeshStandardMaterial({ color: 0x9bc289, roughness: 0.8 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78533b, roughness: 0.9 });

      const createTree = (x: number, z: number, r: number) => {
        const treeGroup = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 8, 8), trunkMat);
        trunk.position.y = 4;
        trunk.castShadow = true;
        treeGroup.add(trunk);

        const crown = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), treeMat);
        crown.position.y = 8 + r * 0.7;
        crown.castShadow = true;
        treeGroup.add(crown);

        treeGroup.position.set(x, 0, z);
        scene.add(treeGroup);
      };

      createTree(-boardW * 0.38, boardH * 0.36, 11);
      createTree(-boardW * 0.35, boardH * 0.37, 14);
      createTree(-boardW * 0.18, boardH * 0.35, 12);

      const greenBeltGeo = new THREE.PlaneGeometry(160, boardH * 0.7);
      const greenBeltMesh = new THREE.Mesh(greenBeltGeo, parkMat);
      greenBeltMesh.rotation.x = -Math.PI / 2;
      greenBeltMesh.position.set(boardW * 0.34, -0.4, 0);
      greenBeltMesh.receiveShadow = true;
      scene.add(greenBeltMesh);

      [
        { x: boardW * 0.32, z: -boardH * 0.2, r: 12 },
        { x: boardW * 0.35, z: -boardH * 0.15, r: 10 },
        { x: boardW * 0.31, z: -boardH * 0.08, r: 14 },
        { x: boardW * 0.36, z: 0, r: 13 },
        { x: boardW * 0.33, z: boardH * 0.12, r: 11 },
        { x: boardW * 0.34, z: boardH * 0.18, r: 12 },
        { x: boardW * 0.36, z: boardH * 0.25, r: 15 },
        { x: boardW * 0.32, z: boardH * 0.28, r: 11 }
      ].forEach(pos => createTree(pos.x, pos.z, pos.r));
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
      pinMarkersRef.current.forEach((pin) => {
        pin.position.y = 48 + Math.sin(time * 2) * 6;
        pin.rotation.y += 0.02;
      });

      // Smooth interactive hover lift animation for plots
      const hoveredId = hoveredPlotIdRef.current;
      const selectedId = selectedPlotRef.current?.id;

      plotGroupsRef.current.forEach((group, plotId) => {
        const isHovered = hoveredId === plotId;
        const isSelected = selectedId === plotId;

        // Target lift height:
        // When hovered, smoothly lift the 3D plot layout +16 units up!
        // When selected, maintain comfortable +11 units elevation!
        // Baseline: 0
        let targetY = 0;
        if (isHovered) {
          targetY = 16;
        } else if (isSelected) {
          targetY = 11;
        }

        // Snappy yet smooth spring lerp
        group.position.y += (targetY - group.position.y) * 0.18;

        // Dynamic emissive glow on hover lift
        const mesh = plotMeshesRef.current.get(plotId);
        if (mesh && mesh.material && !Array.isArray(mesh.material)) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const targetEmissive = (isHovered || isSelected) ? 0.65 : 0.12;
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

  // Build / Update 3D Extruded Plot Meshes + Miniature 3D Villas + Yellow Pins
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear old plot groups and meshes
    plotGroupsRef.current.forEach(group => {
      scene.remove(group);
      group.traverse(child => {
        if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      });
    });
    plotGroupsRef.current.clear();
    plotMeshesRef.current.clear();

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

    const isKanpur = site.slug === 'singhpur-kanpur-nagar' || site.mapImageUrl === '/singhpur-map.jpg';
    const scale = 0.78;
    const hasActiveHighlights = highlightedPlotIds.length > 0;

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

      // Luxury Gemstone Palette (Royal Jade, Imperial Topaz, Tuscan Ruby)
      let colorHex = 0x059669; // AVAILABLE: Royal Jade Emerald (#059669 / #10b981)
      let emissiveHex = 0x047857;
      let emissiveIntensity = 0.16;

      if (plot.status === 'RESERVED') {
        colorHex = 0xd97706; // RESERVED: Imperial Topaz Amber Gold (#d97706 / #f59e0b)
        emissiveHex = 0xb45309;
        emissiveIntensity = 0.18;
      } else if (plot.status === 'SOLD') {
        colorHex = 0xc2410c; // SOLD: Tuscan Terracotta Ruby (#c2410c)
        emissiveHex = 0x9a3412;
        emissiveIntensity = 0.14;
      }

      // If AI Advisor has active highlights, dim non-highlighted plots
      if (hasActiveHighlights && !isHighlighted && !isSelected) {
        colorHex = 0xcfd8dc; // Elegant alabaster grey
        emissiveHex = 0x90a4ae;
        emissiveIntensity = 0.04;
      }

      if (isSelected) {
        colorHex = 0x34d399; // Radiant Champagne Diamond Mint
        emissiveHex = 0x10b981;
        emissiveIntensity = 0.85;
      } else if (isHighlighted) {
        colorHex = 0x6ee7b7; // Bright luminous mint glow
        emissiveHex = 0x10b981;
        emissiveIntensity = 0.90;
      }

      const opacity = isKanpur
        ? (isSelected || isHighlighted ? 0.95 : 0.84)
        : (isSelected || isHighlighted ? 0.96 : 0.88);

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
        color: isSelected ? 0xd4af37 : isHighlighted ? 0x10b981 : 0x334155,
        linewidth: 2,
        transparent: true,
        opacity: isSelected ? 0.95 : 0.35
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

      // Center coords
      const centerX = (plot.centerCoords.x - centerOffset.x) * scale;
      const centerZ = (plot.centerCoords.y - centerOffset.y) * scale;

      // 1. MINIATURE 3D VILLA HOUSE ON SOLD PLOTS (matching Screenshot 1 & 4)
      if (plot.status === 'SOLD') {
        const villaGroup = new THREE.Group();

        const villaW = (plot.widthFt || 30) * 1.5;
        const villaD = (plot.depthFt || 50) * 0.9;
        const villaH = 14;

        // White/cream villa walls
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
        const houseBase = new THREE.Mesh(new THREE.BoxGeometry(villaW, villaH, villaD), wallMat);
        houseBase.position.y = villaH / 2 + 6.5;
        houseBase.castShadow = true;
        houseBase.receiveShadow = true;
        villaGroup.add(houseBase);

        // Pitched Terracotta Roof (Extruded triangle gable roof)
        const roofShape = new THREE.Shape();
        roofShape.moveTo(-villaW / 2 - 1.5, 0);
        roofShape.lineTo(0, 9);
        roofShape.lineTo(villaW / 2 + 1.5, 0);
        roofShape.closePath();

        const roofExtrudeSettings: THREE.ExtrudeGeometryOptions = {
          depth: villaD + 3,
          bevelEnabled: false
        };
        const roofGeo = new THREE.ExtrudeGeometry(roofShape, roofExtrudeSettings);
        roofGeo.translate(0, 0, -(villaD + 3) / 2);

        const roofMat = new THREE.MeshStandardMaterial({ color: 0x9c3826, roughness: 0.5 }); // Terracotta
        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.position.y = villaH + 6.5;
        roofMesh.castShadow = true;
        villaGroup.add(roofMesh);

        villaGroup.position.set(centerX, 0, centerZ);
        plotGroup.add(villaGroup);
      }

      // 2. 3D YELLOW PIN MARKER FOR AI HIGHLIGHTED PLOTS (matching Screenshot 4 & 5)
      if (isHighlighted) {
        // Downward pointing diamond/cone marker
        const pinGeo = new THREE.ConeGeometry(9, 20, 4);
        pinGeo.rotateX(Math.PI); // Tip points downward
        const pinMat = new THREE.MeshStandardMaterial({
          color: 0xfacc15, // Bright yellow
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

      // 3. FLOATING LUXURY WHITE ENAMEL PILL BADGE WITH METALLIC BEZEL
      const canvas = document.createElement('canvas');
      canvas.width = 164;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Drop shadow for crisp elevation
        ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;

        // Rounded pill background - pristine white enamel
        ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.96)';

        // Luxury bezel border: Champagne Gold if selected/highlighted, refined platinum slate otherwise
        ctx.strokeStyle = isSelected
          ? '#d4af37'
          : isHighlighted
            ? '#10b981'
            : 'rgba(203, 213, 225, 0.95)';
        ctx.lineWidth = isSelected ? 3.5 : 2.5;

        const px = 6, py = 8, pw = 152, ph = 46, r = 23;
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

        // Vibrant gemstone status dot with subtle outer ring
        const dotColor = plot.status === 'AVAILABLE' ? '#059669' : plot.status === 'RESERVED' ? '#d97706' : '#dc2626';

        // Outer subtle halo
        ctx.fillStyle = plot.status === 'AVAILABLE' ? 'rgba(5, 150, 105, 0.18)' : plot.status === 'RESERVED' ? 'rgba(217, 119, 6, 0.18)' : 'rgba(220, 38, 38, 0.18)';
        ctx.beginPath();
        ctx.arc(36, 31, 8.5, 0, Math.PI * 2);
        ctx.fill();

        // Core gemstone dot
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(36, 31, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // High-contrast Obsidian typography
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(plot.plotNumber, 52, 31);
      }

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(centerX, plot.status === 'SOLD' ? 38 : 22, centerZ);
      sprite.scale.set(36, 15, 1);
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

  // Focus on AI highlighted plots
  useEffect(() => {
    if (highlightedPlotIds.length > 0 && !selectedPlot) {
      const firstId = highlightedPlotIds[0];
      const matchPlot = plots.find(p => p.id === firstId);
      if (matchPlot) {
        const scale = 0.78;
        const targetX = (matchPlot.centerCoords.x - centerOffset.x) * scale;
        const targetZ = (matchPlot.centerCoords.y - centerOffset.y) * scale;
        targetLookAtRef.current.set(targetX, 0, targetZ);
        targetCamPosRef.current.set(targetX, 360, targetZ + 420);
      }
    }
  }, [highlightedPlotIds, selectedPlot, plots, centerOffset]);

  // Switch between 3D view and Plan view (top-down)
  const setCameraViewMode = (mode: '3d' | 'plan') => {
    setViewMode(mode);
    if (mode === 'plan') {
      cameraAngleRef.current = { theta: 0, phi: 0.05, radius: 820 };
      targetLookAtRef.current.set(0, 0, 0);
      targetCamPosRef.current.set(0, 820, 20);
    } else {
      cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 3.2, radius: 780 };
      targetLookAtRef.current.set(0, 0, 0);
      targetCamPosRef.current.set(380, 520, 380);
    }
  };

  // Mouse & Orbit Interaction
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current || !cameraRef.current || !sceneRef.current) return;

    if (isDraggingRef.current) {
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      const deltaY = e.clientY - previousMousePositionRef.current.y;

      if (e.buttons === 1) {
        // Orbit rotate
        cameraAngleRef.current.theta -= deltaX * 0.006;
        cameraAngleRef.current.phi = Math.max(0.08, Math.min(Math.PI / 2.1, cameraAngleRef.current.phi - deltaY * 0.006));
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

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-[#f1f5f9] font-sans">
      {/* 3D Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        onContextMenu={(e) => e.preventDefault()}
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
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-between ${s.slug === site.slug ? 'bg-amber-500/10 text-amber-900 border border-amber-300/60' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'}`}
                >
                  <span>{s.name}</span>
                  {s.slug === site.slug && <span className="w-2 h-2 rounded-full bg-amber-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Live Status & Counters - Luxury Enamel Pills */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-bold shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 font-medium shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span><strong className="text-slate-900 font-bold">{availableCount}</strong> Available</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 font-medium shadow-xs">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span><strong className="text-slate-900 font-bold">{reservedCount}</strong> Reserved</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-slate-700 font-medium shadow-xs">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span><strong className="text-slate-900 font-bold">{soldCount}</strong> Sold</span>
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

      {/* Top-Left View Switcher Pills - Luxury White Glass */}
      <div className="absolute top-20 left-6 z-10 flex items-center bg-white/95 border border-slate-200/90 rounded-2xl p-1 text-xs shadow-lg backdrop-blur-md">
        <button
          onClick={() => setCameraViewMode('3d')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${viewMode === '3d' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
        >
          <Box className="w-3.5 h-3.5" />
          <span>3D view</span>
        </button>
        <button
          onClick={() => setCameraViewMode('plan')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 ${viewMode === 'plan' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>Plan view</span>
        </button>
      </div>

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

      {/* Hover Tooltip HUD */}
      {hoveredPlot && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-xl px-5 py-2.5 rounded-2xl shadow-2xl border border-slate-200/90 flex items-center gap-4 animate-fade-in text-slate-800 text-xs">
          <div>
            <span className="font-extrabold text-sm text-slate-900">{hoveredPlot.plotNumber}</span>
            <span className="text-slate-500 ml-2 font-medium">({hoveredPlot.areaSqFt} sq ft • {hoveredPlot.facing})</span>
          </div>
          <div className="font-black text-emerald-600 text-sm">{hoveredPlot.totalPriceFormatted}</div>
          <div className="text-[11px] text-slate-400 font-medium">Click to inspect</div>
        </div>
      )}
    </div>
  );
};
