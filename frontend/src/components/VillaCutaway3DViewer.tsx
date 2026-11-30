import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Plot, HousePlanTemplate, RoomLayoutItem } from '../types';
import { X, Layers, Home, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

interface Props {
  plot: Plot;
  template: HousePlanTemplate;
  onClose: () => void;
  onBookVisit?: () => void;
}

export const VillaCutaway3DViewer: React.FC<Props> = ({
  plot,
  template,
  onClose,
  onBookVisit
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeFloor, setActiveFloor] = useState<'ground' | 'first' | 'all'>('ground');

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  // Mouse orbit
  const isDraggingRef = useRef<boolean>(false);
  const previousMousePositionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cameraAngleRef = useRef<{ theta: number; phi: number; radius: number }>({
    theta: Math.PI / 3.4,
    phi: Math.PI / 3.6,
    radius: 110
  });

  // Rooms data
  const groundRooms: RoomLayoutItem[] = template.roomLayoutJson.groundFloor || [
    { name: 'Front Lawn', dimensions: "16' × 12'", areaSqFt: 192, x: 2, y: 34, w: 16, d: 14, color: '#86efac' },
    { name: 'Car Porch', dimensions: "14' × 12'", areaSqFt: 168, x: 18, y: 34, w: 12, d: 14, color: '#bae6fd' },
    { name: 'Living Room', dimensions: "17' × 15'", areaSqFt: 255, x: 14, y: 19, w: 16, d: 15, color: '#f8fafc' },
    { name: 'Dining', dimensions: "13' × 11'", areaSqFt: 143, x: 2, y: 22, w: 12, d: 12, color: '#fed7aa' },
    { name: 'Pooja', dimensions: "6' × 4'", areaSqFt: 24, x: 10, y: 18, w: 4, d: 4, color: '#fef08a' },
    { name: 'Powder Room', dimensions: "7' × 4'", areaSqFt: 28, x: 2, y: 18, w: 6, d: 4, color: '#e0f2fe' },
    { name: 'Kitchen', dimensions: "12' × 11'", areaSqFt: 132, x: 18, y: 8, w: 12, d: 11, color: '#fed7aa' },
    { name: 'Utility', dimensions: "8' × 6'", areaSqFt: 48, x: 22, y: 2, w: 8, d: 6, color: '#e2e8f0' },
    { name: 'Staircase', dimensions: "8' × 11'", areaSqFt: 88, x: 10, y: 9, w: 7, d: 9, color: '#cbd5e1' },
    { name: 'Bedroom 1', dimensions: "10' × 12'", areaSqFt: 120, x: 2, y: 6, w: 9, d: 12, color: '#ede9fe' },
    { name: 'Attached Bath', dimensions: "10' × 5'", areaSqFt: 50, x: 2, y: 1, w: 9, d: 5, color: '#ccfbf1' },
    { name: 'Store', dimensions: "12' × 6'", areaSqFt: 72, x: 11, y: 2, w: 7, d: 6, color: '#e2e8f0' }
  ];

  const firstRooms: RoomLayoutItem[] = template.roomLayoutJson.firstFloor || [
    { name: 'Master Bedroom', dimensions: "16' × 15'", areaSqFt: 240, x: 14, y: 18, w: 16, d: 15, color: '#ede9fe' },
    { name: 'Master Bath', dimensions: "10' × 8'", areaSqFt: 80, x: 20, y: 8, w: 10, d: 8, color: '#ccfbf1' },
    { name: 'Bedroom 2', dimensions: "14' × 12'", areaSqFt: 168, x: 2, y: 18, w: 12, d: 12, color: '#fce7f3' },
    { name: 'Family Lounge', dimensions: "12' × 12'", areaSqFt: 144, x: 8, y: 8, w: 11, d: 10, color: '#f5d0fe' },
    { name: 'Terrace', dimensions: "18' × 14'", areaSqFt: 252, x: 2, y: 32, w: 18, d: 14, color: '#bbf7d0' }
  ];

  const displayedRooms = activeFloor === 'first' ? firstRooms : groundRooms;

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0xf8fafc); // Bright daylight architectural studio

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(38, width / height, 1, 1000);
    const r = cameraAngleRef.current.radius;
    const sinPhi = Math.sin(cameraAngleRef.current.phi);
    const cosPhi = Math.cos(cameraAngleRef.current.phi);
    const sinTheta = Math.sin(cameraAngleRef.current.theta);
    const cosTheta = Math.cos(cameraAngleRef.current.theta);
    camera.position.set(r * sinPhi * sinTheta, r * cosPhi, r * sinPhi * cosTheta);
    camera.lookAt(0, 3, 0);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    // 4. Lights (Daylight studio lighting)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.3);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.25);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfffbf2, 2.2);
    dirLight.position.set(80, 120, 90);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    fillLight.position.set(-60, 40, -60);
    scene.add(fillLight);

    // 5. Villa Foundation & Cadastral Plot Footprint - Dynamically Extruded from Actual Shape & Dimensions
    const widthVal = plot.widthFt || template.minWidthFt || 30;
    const depthVal = plot.depthFt || template.minDepthFt || 50;
    const slabW = (widthVal + 2) * 1.5;
    const slabD = (depthVal + 2) * 1.5;

    const slabMat = new THREE.MeshStandardMaterial({
      color: 0xfcfdfd, // Polished white travertine marble
      roughness: 0.22,
      metalness: 0.05
    });

    const slabTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37, // Champagne gold metallic bezel
      roughness: 0.28,
      metalness: 0.78
    });

    // Check if plot has cadastral polygon vertices (e.g. corner cuts, road frontage angles, etc.)
    const hasPolygon = plot.polygonCoords && plot.polygonCoords.length >= 3;
    let localVertices: Array<{ x: number; z: number }> = [];

    if (hasPolygon) {
      const minX = Math.min(...plot.polygonCoords.map(p => p.x));
      const maxX = Math.max(...plot.polygonCoords.map(p => p.x));
      const minY = Math.min(...plot.polygonCoords.map(p => p.y));
      const maxY = Math.max(...plot.polygonCoords.map(p => p.y));
      const polyW = Math.max(maxX - minX, 1);
      const polyH = Math.max(maxY - minY, 1);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      const scaleX = slabW / polyW;
      const scaleZ = slabD / polyH;

      localVertices = plot.polygonCoords.map(pt => ({
        x: (pt.x - cx) * scaleX,
        z: (pt.y - cy) * scaleZ
      }));

      // Create exact extruded shape matching the cadastral drawing
      const plotShape = new THREE.Shape();
      plotShape.moveTo(localVertices[0].x, localVertices[0].z);
      for (let i = 1; i < localVertices.length; i++) {
        plotShape.lineTo(localVertices[i].x, localVertices[i].z);
      }
      plotShape.closePath();

      const extrudeSettings = {
        depth: 1.6,
        bevelEnabled: true,
        bevelThickness: 0.4,
        bevelSize: 0.35,
        bevelSegments: 2
      };

      const slabGeo = new THREE.ExtrudeGeometry(plotShape, extrudeSettings);
      slabGeo.rotateX(Math.PI / 2); // Rotate to lay flat on ground
      const slabMesh = new THREE.Mesh(slabGeo, slabMat);
      slabMesh.position.y = -0.2;
      slabMesh.receiveShadow = true;
      scene.add(slabMesh);

      // Gold perimeter border along exact plot shape
      const trimShape = new THREE.Shape();
      const trimScale = 1.04;
      trimShape.moveTo(localVertices[0].x * trimScale, localVertices[0].z * trimScale);
      for (let i = 1; i < localVertices.length; i++) {
        trimShape.lineTo(localVertices[i].x * trimScale, localVertices[i].z * trimScale);
      }
      trimShape.closePath();

      const trimGeo = new THREE.ExtrudeGeometry(trimShape, { depth: 0.7, bevelEnabled: false });
      trimGeo.rotateX(Math.PI / 2);
      const trimMesh = new THREE.Mesh(trimGeo, slabTrimMat);
      trimMesh.position.y = -0.9;
      trimMesh.receiveShadow = true;
      scene.add(trimMesh);

      // Add illuminated solar pathway bollards at each cadastral corner
      const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 });
      const bollardGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      localVertices.forEach(v => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.5, 8), bollardMat);
        post.position.set(v.x, 1.25, v.z);
        scene.add(post);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), bollardGlow);
        cap.position.set(v.x, 2.6, v.z);
        scene.add(cap);
      });
    } else {
      // Standard rectangular plot slab
      const slab = new THREE.Mesh(new THREE.BoxGeometry(slabW + 4, 1.5, slabD + 4), slabMat);
      slab.position.y = -0.75;
      slab.receiveShadow = true;
      scene.add(slab);

      const slabTrim = new THREE.Mesh(new THREE.BoxGeometry(slabW + 6, 0.8, slabD + 6), slabTrimMat);
      slabTrim.position.y = -1.2;
      slabTrim.receiveShadow = true;
      scene.add(slabTrim);
    }

    // Platinum Floor Grid
    const grid = new THREE.GridHelper(Math.max(slabW, slabD) * 2.2, 24, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = -0.9;
    scene.add(grid);

    // 6. Build Rooms, Cutaway Walls, and Luxury 3D Interior Items
    const offsetX = slabW / 2;
    const offsetZ = slabD / 2;
    const wallHeight = 8.0;
    const wallThickness = 0.9;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }); // Luxury white plaster

    displayedRooms.forEach((room) => {
      const rw = room.w * 1.5;
      const rd = room.d * 1.5;
      const rx = room.x * 1.5 - offsetX + rw / 2;
      const rz = room.y * 1.5 - offsetZ + rd / 2;

      // Premium Luxury Floor Finishes
      let floorColor = 0xf5eedc;
      let roughness = 0.3;
      let metalness = 0.05;

      if (room.name.includes('Lawn') || room.name.includes('Garden') || room.name.includes('Courtyard')) {
        floorColor = 0x16a34a; // Lush emerald grass
        roughness = 0.85;
      } else if (room.name.includes('Porch')) {
        floorColor = 0x64748b; // Granite cobble pavers
        roughness = 0.7;
      } else if (room.name.includes('Living') || room.name.includes('Salon') || room.name.includes('Foyer')) {
        floorColor = 0xfcfdfd; // Italian Statuario polished white marble
        roughness = 0.12;
        metalness = 0.15;
      } else if (room.name.includes('Dining')) {
        floorColor = 0xfaf5eb; // Crema Marfil warm marble
        roughness = 0.18;
      } else if (room.name.includes('Bath') || room.name.includes('Powder') || room.name.includes('Spa')) {
        floorColor = 0xe0f2fe; // Mint Seafoam honed tile
        roughness = 0.2;
      } else if (room.name.includes('Kitchen')) {
        floorColor = 0x27272a; // Calacatta black quartz
        roughness = 0.25;
      } else if (room.name.includes('Bed') || room.name.includes('Suite') || room.name.includes('Lounge')) {
        floorColor = 0xf5ecd7; // Honey white oak hardwood parquet
        roughness = 0.35;
      } else if (room.name.includes('Terrace') || room.name.includes('Deck')) {
        floorColor = 0xd97706; // Teak hardwood decking
        roughness = 0.5;
      }

      const floorMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness, metalness });
      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(rw - 0.2, 0.4, rd - 0.2), floorMat);
      floorMesh.position.set(rx, 0.2, rz);
      floorMesh.receiveShadow = true;
      scene.add(floorMesh);

      // Cutaway Walls (unless outdoor Lawn/Porch/Terrace)
      if (!room.name.includes('Lawn') && !room.name.includes('Porch') && !room.name.includes('Garden') && !room.name.includes('Terrace') && !room.name.includes('Deck')) {
        // North wall
        const nWall = new THREE.Mesh(new THREE.BoxGeometry(rw, wallHeight, wallThickness), wallMat);
        nWall.position.set(rx, wallHeight / 2, rz - rd / 2);
        nWall.castShadow = true;
        scene.add(nWall);

        // West wall
        const wWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, rd), wallMat);
        wWall.position.set(rx - rw / 2, wallHeight / 2, rz);
        wWall.castShadow = true;
        scene.add(wWall);

        // East wall
        const eWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, rd), wallMat);
        eWall.position.set(rx + rw / 2, wallHeight / 2, rz);
        eWall.castShadow = true;
        scene.add(eWall);

        // South wall
        const sWall = new THREE.Mesh(new THREE.BoxGeometry(rw, wallHeight, wallThickness), wallMat);
        sWall.position.set(rx, wallHeight / 2, rz + rd / 2);
        sWall.castShadow = true;
        scene.add(sWall);
      }

      // 7. BESPOKE LUXURY 3D INTERIOR OBJECTS & FURNITURE

      // A. EXECUTIVE LUXURY CAR IN CAR PORCH
      if (room.name.includes('Porch')) {
        const carGroup = new THREE.Group();
        // Metallic sapphire body
        const carBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.2, metalness: 0.85 });
        const carBody = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.72, 3.2, rd * 0.72), carBodyMat);
        carBody.position.y = 2.2;
        carBody.castShadow = true;
        carGroup.add(carBody);

        // Tinted panoramic glass cabin
        const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.95 });
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.58, 2.3, rd * 0.44), cabinMat);
        cabin.position.set(0, 4.4, rd * 0.05);
        cabin.castShadow = true;
        carGroup.add(cabin);

        // Alloy wheels
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.8 });
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 });
        const wheelGeo = new THREE.CylinderGeometry(1.3, 1.3, 0.65, 12);
        wheelGeo.rotateZ(Math.PI / 2);

        [
          { x: -rw * 0.36, z: -rd * 0.24 },
          { x: rw * 0.36, z: -rd * 0.24 },
          { x: -rw * 0.36, z: rd * 0.24 },
          { x: rw * 0.36, z: rd * 0.24 }
        ].forEach(pos => {
          const wheel = new THREE.Mesh(wheelGeo, wheelMat);
          wheel.position.set(pos.x, 1.3, pos.z);
          wheel.castShadow = true;
          carGroup.add(wheel);

          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.7, 8), rimMat);
          rim.rotateZ(Math.PI / 2);
          rim.position.set(pos.x, 1.3, pos.z);
          carGroup.add(rim);
        });

        carGroup.position.set(rx, 0, rz);
        scene.add(carGroup);
      }

      // B. LANDSCAPED LAWN WITH ORNAMENTAL CYPRESS TREES & TEAK PATHWAY
      if (room.name.includes('Lawn') || room.name.includes('Garden')) {
        // Teak wood stepping deck
        const deckMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.6 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.35, 0.3, rd * 0.75), deckMat);
        deck.position.set(rx, 0.35, rz);
        scene.add(deck);

        // Columnar ornamental cypress trees
        const treeMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.65 });
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });

        const addCypress = (tx: number, tz: number) => {
          const treeGroup = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 3, 8), trunkMat);
          trunk.position.y = 1.5;
          trunk.castShadow = true;
          treeGroup.add(trunk);

          [1.0, 0.75, 0.5].forEach((scaleT, idx) => {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 * scaleT, 4.5 * scaleT, 7), treeMat);
            cone.position.y = 3.5 + idx * 2.2;
            cone.castShadow = true;
            treeGroup.add(cone);
          });

          treeGroup.position.set(tx, 0, tz);
          scene.add(treeGroup);
        };

        addCypress(rx - rw * 0.28, rz + rd * 0.2);
        addCypress(rx + rw * 0.28, rz + rd * 0.22);
      }

      // C. GRAND LIVING ROOM - L-SHAPED VELVET SECTIONAL, BRASS SMOKED GLASS COFFEE TABLE & OLED MEDIA WALL
      if (room.name.includes('Living') || room.name.includes('Salon')) {
        const livingGroup = new THREE.Group();
        // Velvet Petrol Teal Sofa
        const sofaMat = new THREE.MeshStandardMaterial({ color: 0x0f3443, roughness: 0.45, metalness: 0.1 });
        const goldCushionMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.6 });

        // Main sofa bench
        const sofaMain = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.55, 1.8, 3.8), sofaMat);
        sofaMain.position.set(0, 1.0, -rd * 0.2);
        sofaMain.castShadow = true;
        livingGroup.add(sofaMain);

        // L-extension chaise
        const sofaL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, rd * 0.35), sofaMat);
        sofaL.position.set(-rw * 0.25 + 1.8, 1.0, -rd * 0.05);
        sofaL.castShadow = true;
        livingGroup.add(sofaL);

        // Gold luxury throw cushions
        [-rw * 0.15, 0, rw * 0.15].forEach(cx => {
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.8), goldCushionMat);
          pillow.position.set(cx, 2.2, -rd * 0.2 - 1.2);
          livingGroup.add(pillow);
        });

        // Smoked Glass & Brass Coffee Table
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.75 });
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 });
        const table = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.32, 1.1, 2.6), glassMat);
        table.position.set(0, 0.7, rd * 0.08);
        livingGroup.add(table);

        const tableFrame = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.34, 0.2, 2.8), brassMat);
        tableFrame.position.set(0, 1.2, rd * 0.08);
        livingGroup.add(tableFrame);

        // 75" Frameless OLED Media Display & Credenza
        const credenzaMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4 });
        const credenza = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.45, 1.2, 1.5), credenzaMat);
        credenza.position.set(0, 0.6, rd * 0.36);
        livingGroup.add(credenza);

        const oledMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
        const tv = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.38, 2.8, 0.2), oledMat);
        tv.position.set(0, 2.8, rd * 0.36);
        livingGroup.add(tv);

        livingGroup.position.set(rx, 0, rz);
        scene.add(livingGroup);
      }

      // D. FORMAL BANQUET DINING - CALACATTA MARBLE TABLE WITH 6 UPHOLSTERED CHAIRS
      if (room.name.includes('Dining')) {
        const diningGroup = new THREE.Group();
        const marbleTableMat = new THREE.MeshStandardMaterial({ color: 0xfcfdfd, roughness: 0.15, metalness: 0.2 });
        const goldLegMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 });
        const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

        // Marble Table Top
        const dTable = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.55, 0.5, rd * 0.45), marbleTableMat);
        dTable.position.set(0, 2.2, 0);
        dTable.castShadow = true;
        diningGroup.add(dTable);

        // Brass Pedestal Base
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 2.0, 12), goldLegMat);
        pedestal.position.set(0, 1.0, 0);
        diningGroup.add(pedestal);

        // 4-6 Dining Chairs
        [-rw * 0.22, rw * 0.22].forEach(cx => {
          [-rd * 0.18, rd * 0.18].forEach(cz => {
            const chair = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 1.6), chairMat);
            chair.position.set(cx, 1.4, cz);
            diningGroup.add(chair);
          });
        });

        diningGroup.position.set(rx, 0, rz);
        scene.add(diningGroup);
      }

      // E. MASTER & GUEST SUITES - KING PLATFORM BED WITH FLUTED HEADBOARD & NIGHTSTANDS
      if (room.name.includes('Bed') || room.name.includes('Suite')) {
        const bedGroup = new THREE.Group();
        // Extended fluted headboard
        const headboardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
        const headboard = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.8, 4.2, 0.6), headboardMat);
        headboard.position.set(0, 2.1, -rd * 0.32);
        bedGroup.add(headboard);

        // Platform base
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
        const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.55, 1.2, rd * 0.58), frameMat);
        bedFrame.position.set(0, 0.6, 0);
        bedGroup.add(bedFrame);

        // White Egyptian cotton mattress & folded luxury runner
        const mattressMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.5, 1.2, rd * 0.54), mattressMat);
        mattress.position.set(0, 1.6, 0);
        bedGroup.add(mattress);

        const runnerMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.5 });
        const runner = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.52, 0.3, rd * 0.18), runnerMat);
        runner.position.set(0, 2.3, rd * 0.16);
        bedGroup.add(runner);

        // Twin walnut nightstands with glowing ambient lamps
        const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        [-rw * 0.34, rw * 0.34].forEach(nx => {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 2.0), frameMat);
          stand.position.set(nx, 0.7, -rd * 0.28);
          bedGroup.add(stand);

          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), lampMat);
          lamp.position.set(nx, 2.2, -rd * 0.28);
          bedGroup.add(lamp);
        });

        bedGroup.position.set(rx, 0, rz);
        scene.add(bedGroup);
      }

      // F. MODULAR QUARTZ ISLAND KITCHEN WITH BARSTOOLS
      if (room.name.includes('Kitchen')) {
        const kitchenGroup = new THREE.Group();
        const islandMat = new THREE.MeshStandardMaterial({ color: 0xfcfdfd, roughness: 0.15, metalness: 0.1 });
        const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
        const goldTapMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 });

        // Island Counter
        const island = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.65, 2.2, rd * 0.38), islandMat);
        island.position.set(0, 1.1, 0);
        island.castShadow = true;
        kitchenGroup.add(island);

        // Faucet
        const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.4, 8), goldTapMat);
        faucet.position.set(0, 2.8, 0);
        kitchenGroup.add(faucet);

        // Back Wall Cabinets
        const cabinets = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.85, 4.0, 1.4), cabinetMat);
        cabinets.position.set(0, 3.0, -rd * 0.35);
        kitchenGroup.add(cabinets);

        kitchenGroup.position.set(rx, 0, rz);
        scene.add(kitchenGroup);
      }

      // G. DESIGNER SPA BATHROOM WITH FREESTANDING TUB & GLASS SHOWER
      if (room.name.includes('Bath') || room.name.includes('Spa')) {
        const bathGroup = new THREE.Group();
        // Freestanding Oval Soaking Tub
        const tubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
        const tub = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.8, 1.6, 16), tubMat);
        tub.scale.set(1.4, 1.0, 0.9);
        tub.position.set(0, 0.8, -rd * 0.1);
        tub.castShadow = true;
        bathGroup.add(tub);

        // Glass Shower Partition Screen
        const showerMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, roughness: 0.1, transparent: true, opacity: 0.5 });
        const screen = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.45, 5.5, 0.2), showerMat);
        screen.position.set(rw * 0.2, 2.75, rd * 0.2);
        bathGroup.add(screen);

        bathGroup.position.set(rx, 0, rz);
        scene.add(bathGroup);
      }

      // H. SCULPTURAL FLOATING GLASS STAIRCASE
      if (room.name.includes('Stair')) {
        const stairGroup = new THREE.Group();
        const stepMat = new THREE.MeshStandardMaterial({ color: 0xfcfdfd, roughness: 0.2, metalness: 0.1 });
        const goldRailMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 });
        const numSteps = 8;
        for (let i = 0; i < numSteps; i++) {
          const step = new THREE.Mesh(
            new THREE.BoxGeometry(rw * 0.75, 0.6, (rd * 0.8) / numSteps),
            stepMat
          );
          step.position.set(0, 0.3 + i * 0.8, -rd * 0.35 + i * ((rd * 0.75) / numSteps));
          step.castShadow = true;
          stairGroup.add(step);
        }
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6.0, rd * 0.8), goldRailMat);
        rail.position.set(rw * 0.36, 4.0, 0);
        stairGroup.add(rail);

        stairGroup.position.set(rx, 0, rz);
        scene.add(stairGroup);
      }

      // 8. FLOATING LUXURY WHITE ENAMEL ROOM LABEL BADGE
      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.shadowColor = 'rgba(15, 23, 42, 0.15)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;

        // White enamel pill background
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.95)';
        ctx.lineWidth = 2.5;

        const px = 6, py = 8, pw = 228, ph = 48, rad = 20;
        ctx.beginPath();
        ctx.moveTo(px + rad, py);
        ctx.arcTo(px + pw, py, px + pw, py + ph, rad);
        ctx.arcTo(px + pw, py + ph, px, py + ph, rad);
        ctx.arcTo(px, py + ph, px, py, rad);
        ctx.arcTo(px, py, px + pw, py, rad);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowColor = 'transparent';

        // Deep obsidian room name
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(room.name, 120, 24);

        // Elegant emerald dimension label
        ctx.fillStyle = '#059669';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText(room.dimensions, 120, 44);
      }

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(rx, wallHeight + 5, rz);
      sprite.scale.set(16, 4.5, 1);
      scene.add(sprite);
    });

    // Resize
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
  }, [displayedRooms, activeFloor]);

  // Orbit rotation
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingRef.current && cameraRef.current) {
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      const deltaY = e.clientY - previousMousePositionRef.current.y;

      cameraAngleRef.current.theta -= deltaX * 0.007;
      cameraAngleRef.current.phi = Math.max(0.15, Math.min(Math.PI / 2.2, cameraAngleRef.current.phi - deltaY * 0.007));

      const r = cameraAngleRef.current.radius;
      const sinPhi = Math.sin(cameraAngleRef.current.phi);
      const cosPhi = Math.cos(cameraAngleRef.current.phi);
      const sinTheta = Math.sin(cameraAngleRef.current.theta);
      const cosTheta = Math.cos(cameraAngleRef.current.theta);

      cameraRef.current.position.set(r * sinPhi * sinTheta, r * cosPhi, r * sinPhi * cosTheta);
      cameraRef.current.lookAt(0, 3, 0);

      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!cameraRef.current) return;
    const zoomFactor = e.deltaY > 0 ? 1.08 : 0.92;
    cameraAngleRef.current.radius = Math.max(50, Math.min(240, cameraAngleRef.current.radius * zoomFactor));

    const r = cameraAngleRef.current.radius;
    const sinPhi = Math.sin(cameraAngleRef.current.phi);
    const cosPhi = Math.cos(cameraAngleRef.current.phi);
    const sinTheta = Math.sin(cameraAngleRef.current.theta);
    const cosTheta = Math.cos(cameraAngleRef.current.theta);

    cameraRef.current.position.set(r * sinPhi * sinTheta, r * cosPhi, r * sinPhi * cosTheta);
    cameraRef.current.lookAt(0, 3, 0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-slate-900/60 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-6xl h-[86vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-slate-200/90">
        {/* Modal Header */}
        <div className="h-14 px-6 border-b border-slate-200/80 flex items-center justify-between shrink-0 bg-white/95">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold">
              <Home className="w-4 h-4" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              {template.name} <span className="text-slate-400 font-normal">on</span> Plot {plot.plotNumber}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left: 3D Interactive Scene (65% width) */}
          <div className="relative flex-1 bg-[#f8fafc] overflow-hidden">
            <div
              ref={containerRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onWheel={handleWheel}
            />

            {/* Top-Left Floor Switcher Pills - Luxury White Glass */}
            <div className="absolute top-4 left-4 z-10 flex items-center bg-white/95 border border-slate-200/90 rounded-2xl p-1 text-xs shadow-lg backdrop-blur-md">
              <button
                onClick={() => setActiveFloor('ground')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition ${activeFloor === 'ground' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Ground Floor
              </button>
              <button
                onClick={() => setActiveFloor('first')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition ${activeFloor === 'first' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                First Floor
              </button>
              <button
                onClick={() => setActiveFloor('all')}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition ${activeFloor === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                All floors
              </button>
            </div>

            {/* Bottom-Left Hint */}
            <div className="absolute bottom-4 left-4 z-10 text-[11px] text-slate-500 font-medium pointer-events-none bg-white/80 backdrop-blur-md px-3 py-1 rounded-full border border-slate-200/70 shadow-xs">
              Drag to rotate · scroll to zoom
            </div>
          </div>

          {/* Right: Suggested House Plan Specs & Room Dimensions Table */}
          <div className="w-full lg:w-96 bg-white p-6 flex flex-col justify-between overflow-y-auto border-t lg:border-t-0 lg:border-l border-slate-200/80">
            <div>
              {/* Heading */}
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                SUGGESTED ARCHITECTURAL PLAN
              </div>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                {template.name}
              </h3>

              {/* 6-item Cadastral Specs Grid */}
              <div className="grid grid-cols-2 gap-2.5 my-4 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Built-up area</div>
                  <div className="text-slate-900 font-extrabold text-xs mt-0.5">{template.builtUpAreaSqFt.toLocaleString('en-IN')} sq ft</div>
                  <div className="text-[10px] text-teal-700 font-bold">{template.floors} Storey Villa</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/40 border border-emerald-200/80">
                  <div className="text-emerald-800 text-[10px] font-bold uppercase tracking-wider">Actual Dimensions</div>
                  <div className="text-emerald-950 font-extrabold text-xs mt-0.5">{plot.widthFt}' × {plot.depthFt}' ft</div>
                  <div className="text-[10px] text-emerald-700 font-bold">Frontage × Depth</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Total Plot Area</div>
                  <div className="text-slate-900 font-extrabold text-xs mt-0.5">{plot.areaSqFt.toLocaleString('en-IN')} sq ft</div>
                  <div className="text-[10px] text-slate-500">{plot.areaSqYd} Gaj (sq yd)</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Plot Shape Profile</div>
                  <div className="text-slate-900 font-extrabold text-xs mt-0.5 truncate">
                    {plot.isCorner ? 'Corner Chamfered' : (plot.polygonCoords?.length || 4) > 4 ? 'Angled Polygon' : 'Rectangular'}
                  </div>
                  <div className="text-[10px] text-slate-500">{plot.polygonCoords?.length || 4} Boundary Vertices</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Ground Coverage</div>
                  <div className="text-slate-900 font-extrabold text-xs mt-0.5">~65% ({Math.round(plot.areaSqFt * 0.65)} sq ft)</div>
                  <div className="text-[10px] text-slate-500">Front Lawn & Porch Setbacks</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Facing & Orientation</div>
                  <div className="text-slate-900 font-extrabold text-xs mt-0.5">{plot.facing.replace('_', '-')}</div>
                  <div className="text-[10px] text-amber-700 font-bold">100% Vastu Compliant</div>
                </div>
              </div>

              {/* Floor Dimension Table */}
              <div className="border-t border-slate-100 pt-4">
                <div className="text-xs font-bold text-slate-900 mb-3 flex items-center justify-between">
                  <span>Ground Floor Layout</span>
                  <span className="text-[11px] text-slate-400 font-medium">Interior Dimensions</span>
                </div>
                <div className="space-y-2 text-xs">
                  {groundRooms.map((room, idx) => (
                    <div key={idx} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-slate-50 transition border-b border-slate-100/60 text-slate-700">
                      <span className="font-semibold">{room.name}</span>
                      <span className="font-bold text-slate-900 font-mono text-[11px]">{room.dimensions}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CTA Button */}
            {onBookVisit && (
              <div className="pt-4 border-t border-slate-100 mt-4">
                <button
                  onClick={onBookVisit}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Schedule VIP Site Visit for this Villa</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
