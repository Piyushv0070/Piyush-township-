import { PrismaClient, Role, PlotFacing, PlotStatus, LeadSource, LeadStatus, WhatsAppStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Helper to calculate polygon & center
function generatePlotCoords(col: number, row: number, width: number, height: number, spacingX = 40, spacingY = 50, startX = 120, startY = 120) {
  const x1 = startX + col * (width + spacingX);
  const y1 = startY + row * (height + spacingY);
  const x2 = x1 + width;
  const y2 = y1;
  const x3 = x1 + width;
  const y3 = y1 + height;
  const x4 = x1;
  const y4 = y1 + height;

  const polygonCoords = [
    { x: Math.round(x1), y: Math.round(y1) },
    { x: Math.round(x2), y: Math.round(y2) },
    { x: Math.round(x3), y: Math.round(y3) },
    { x: Math.round(x4), y: Math.round(y4) }
  ];

  const centerCoords = {
    x: Math.round(x1 + width / 2),
    y: Math.round(y1 + height / 2)
  };

  return { polygonCoords, centerCoords };
}

async function main() {
  console.log('🌱 Starting database seeding for 2D-to-3D Real Estate Platform...');

  // 1. Clean existing data in reverse order
  await prisma.lead.deleteMany();
  await prisma.plot.deleteMany();
  await prisma.housePlanTemplate.deleteMany();
  await prisma.site.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  // 2. Create Organization
  const org = await prisma.organization.create({
    data: {
      name: 'Aura Infra & Township Developers',
      contactPhone: '+919876543210',
      whatsappPhoneNumberId: '109283746501928',
      whatsappAccessToken: 'enc_sec_EAAX_token_meta_2026'
    }
  });
  console.log(`✅ Organization created: ${org.name}`);

  // 3. Create Users
  const passwordHash = await bcrypt.hash('Password@123', 10);
  const adminUser = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: 'Vikramaditya Singhania',
      email: 'admin@aurainfra.com',
      passwordHash,
      role: Role.DEVELOPER_ADMIN
    }
  });

  const salesAgent = await prisma.user.create({
    data: {
      organizationId: org.id,
      name: 'Ananya Deshmukh',
      email: 'sales@aurainfra.com',
      passwordHash,
      role: Role.SALES_AGENT
    }
  });
  console.log(`✅ Users created: ${adminUser.email} (Admin), ${salesAgent.email} (Sales)`);

  // 4. Create 3D House Plan Templates
  const villa3BHK = await prisma.housePlanTemplate.create({
    data: {
      name: '3BHK Luxury Duplex Villa - 30x50',
      minWidthFt: 30,
      minDepthFt: 50,
      floors: 2,
      builtUpAreaSqFt: 2400,
      roomLayoutJson: {
        groundFloor: [
          { name: 'Entrance Porch & Car Port', dimensions: '12 ft x 16 ft', areaSqFt: 192, x: 2, y: 2, w: 12, d: 16, color: '#94a3b8' },
          { name: 'Grand Living Room', dimensions: '16 ft x 14 ft', areaSqFt: 224, x: 14, y: 2, w: 16, d: 14, color: '#38bdf8' },
          { name: 'Dining Hall', dimensions: '14 ft x 12 ft', areaSqFt: 168, x: 14, y: 16, w: 14, d: 12, color: '#facc15' },
          { name: 'Modular Kitchen & Utility', dimensions: '12 ft x 10 ft', areaSqFt: 120, x: 2, y: 18, w: 12, d: 10, color: '#fb923c' },
          { name: 'Guest Bedroom (Ground)', dimensions: '12 ft x 12 ft', areaSqFt: 144, x: 2, y: 28, w: 12, d: 12, color: '#a78bfa' },
          { name: 'Powder Room / Bath', dimensions: '6 ft x 8 ft', areaSqFt: 48, x: 14, y: 28, w: 6, d: 8, color: '#67e8f9' },
          { name: 'Private Backyard Lawn', dimensions: '30 ft x 10 ft', areaSqFt: 300, x: 0, y: 40, w: 30, d: 10, color: '#4ade80' }
        ],
        firstFloor: [
          { name: 'Master Suite with Walk-in Closet', dimensions: '16 ft x 16 ft', areaSqFt: 256, x: 2, y: 2, w: 16, d: 16, color: '#818cf8' },
          { name: 'Master Ensuite Bathroom', dimensions: '8 ft x 10 ft', areaSqFt: 80, x: 18, y: 2, w: 8, d: 10, color: '#2dd4bf' },
          { name: 'Children Bedroom', dimensions: '14 ft x 12 ft', areaSqFt: 168, x: 2, y: 18, w: 14, d: 12, color: '#f472b6' },
          { name: 'Family Lounge / Study', dimensions: '12 ft x 12 ft', areaSqFt: 144, x: 16, y: 18, w: 12, d: 12, color: '#c084fc' },
          { name: 'Open Sunset Terrace & Deck', dimensions: '26 ft x 16 ft', areaSqFt: 416, x: 2, y: 30, w: 26, d: 16, color: '#34d399' }
        ],
        features: ['Vastu Compliant North-East Kitchen', 'Double Height Stairwell Glass', '2 Covered Car Spaces', 'EV Charging Ready']
      }
    }
  });

  const villa4BHK = await prisma.housePlanTemplate.create({
    data: {
      name: '4BHK Royal Presidential Villa - 40x60',
      minWidthFt: 40,
      minDepthFt: 60,
      floors: 2,
      builtUpAreaSqFt: 3800,
      roomLayoutJson: {
        groundFloor: [
          { name: 'Double Bay Car Port', dimensions: '18 ft x 18 ft', areaSqFt: 324, x: 2, y: 2, w: 18, d: 18, color: '#94a3b8' },
          { name: 'Double-Height Royal Living', dimensions: '20 ft x 18 ft', areaSqFt: 360, x: 20, y: 2, w: 20, d: 18, color: '#38bdf8' },
          { name: 'Gourmet Island Kitchen & Pantry', dimensions: '16 ft x 14 ft', areaSqFt: 224, x: 2, y: 20, w: 16, d: 14, color: '#fb923c' },
          { name: '10-Seater Dining Pavilion', dimensions: '18 ft x 14 ft', areaSqFt: 252, x: 18, y: 20, w: 18, d: 14, color: '#facc15' },
          { name: 'Ground Floor Guest Suite', dimensions: '16 ft x 14 ft', areaSqFt: 224, x: 2, y: 34, w: 16, d: 14, color: '#a78bfa' },
          { name: 'Home Theatre / AV Lounge', dimensions: '18 ft x 14 ft', areaSqFt: 252, x: 18, y: 34, w: 18, d: 14, color: '#e879f9' },
          { name: 'Private Plunge Pool & Deck', dimensions: '36 ft x 12 ft', areaSqFt: 432, x: 2, y: 48, w: 36, d: 12, color: '#06b6d4' }
        ],
        firstFloor: [
          { name: 'Presidential Master Suite', dimensions: '22 ft x 18 ft', areaSqFt: 396, x: 2, y: 2, w: 22, d: 18, color: '#818cf8' },
          { name: 'Luxury Spa Bath & Jacuzzi', dimensions: '12 ft x 12 ft', areaSqFt: 144, x: 24, y: 2, w: 12, d: 12, color: '#2dd4bf' },
          { name: 'Second Master Bedroom', dimensions: '16 ft x 16 ft', areaSqFt: 256, x: 2, y: 20, w: 16, d: 16, color: '#a78bfa' },
          { name: 'Junior Suite with Balcony', dimensions: '16 ft x 14 ft', areaSqFt: 224, x: 18, y: 20, w: 16, d: 14, color: '#f472b6' },
          { name: 'Panoramic Sky Lounge & Bar', dimensions: '36 ft x 20 ft', areaSqFt: 720, x: 2, y: 36, w: 36, d: 20, color: '#34d399' }
        ],
        features: ['Private Plunge Pool', 'Solar Heated Water Ready', 'VRV Air Conditioning Ducting', 'Dedicated Maid Quarters']
      }
    }
  });

  const villa2BHK = await prisma.housePlanTemplate.create({
    data: {
      name: '2BHK Modern Compact Villa - 25x40',
      minWidthFt: 25,
      minDepthFt: 40,
      floors: 2,
      builtUpAreaSqFt: 1650,
      roomLayoutJson: {
        groundFloor: [
          { name: 'Driveway & Entry Garden', dimensions: '10 ft x 14 ft', areaSqFt: 140, x: 2, y: 2, w: 10, d: 14, color: '#94a3b8' },
          { name: 'Cozy Living & Dining Area', dimensions: '14 ft x 18 ft', areaSqFt: 252, x: 12, y: 2, w: 14, d: 18, color: '#38bdf8' },
          { name: 'Compact Modular Kitchen', dimensions: '10 ft x 10 ft', areaSqFt: 100, x: 2, y: 16, w: 10, d: 10, color: '#fb923c' },
          { name: 'Powder Room', dimensions: '5 ft x 6 ft', areaSqFt: 30, x: 12, y: 20, w: 5, d: 6, color: '#67e8f9' },
          { name: 'Courtyard / Green Lawn', dimensions: '25 ft x 8 ft', areaSqFt: 200, x: 0, y: 30, w: 25, d: 8, color: '#4ade80' }
        ],
        firstFloor: [
          { name: 'Master Bedroom', dimensions: '14 ft x 14 ft', areaSqFt: 196, x: 2, y: 2, w: 14, d: 14, color: '#818cf8' },
          { name: 'Second Bedroom', dimensions: '12 ft x 12 ft', areaSqFt: 144, x: 2, y: 16, w: 12, d: 12, color: '#f472b6' },
          { name: 'Attached Bathrooms (2)', dimensions: '6 ft x 8 ft each', areaSqFt: 96, x: 14, y: 12, w: 8, d: 12, color: '#2dd4bf' },
          { name: 'Front Facing Tea Balcony', dimensions: '12 ft x 6 ft', areaSqFt: 72, x: 2, y: 30, w: 12, d: 6, color: '#34d399' }
        ],
        features: ['Smart Home Automation Pack', 'Rainwater Harvesting Pit', 'Low Maintenance Landscape']
      }
    }
  });

  console.log(`✅ 3 House Plan Templates created (2BHK, 3BHK, 4BHK)`);

  // 4.5. Create Featured Township from Survey Plan: "Singhpur Kanpur Nagar"
  const siteKanpur = await prisma.site.create({
    data: {
      organizationId: org.id,
      slug: 'singhpur-kanpur-nagar',
      name: 'Singhpur Kanpur Nagar (Survey Plan)',
      location: 'Arazi No..., Singhpur, Kanpur Nagar, Uttar Pradesh',
      reraId: 'UPRERAPRJ2026/KANPUR/782',
      googleMapsPinUrl: 'https://maps.google.com/?q=26.4499,80.3319',
      brochurePdfUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
      mapImageUrl: '/singhpur-kanpur-layout.svg',
      mapWidthPx: 1600,
      mapHeightPx: 1000,
      scaleFtPerPx: 0.25,
      baseRatePerSqFt: 3200,
      isPublished: true
    }
  });

  const kanpurRawPlots = [
    { pno: 1, sqYds: 161.36, w: 22, d: 65, facing: PlotFacing.NORTH, corner: true, poly: [{x:1270,y:268},{x:1320,y:270},{x:1315,y:530},{x:1265,y:528}] },
    { pno: 2, sqYds: 153.55, w: 22, d: 63, facing: PlotFacing.NORTH, corner: false, poly: [{x:1215,y:264},{x:1270,y:268},{x:1265,y:528},{x:1210,y:525}] },
    { pno: 3, sqYds: 146.38, w: 22, d: 60, facing: PlotFacing.NORTH, corner: false, poly: [{x:1160,y:260},{x:1215,y:264},{x:1210,y:525},{x:1155,y:522}] },
    { pno: 4, sqYds: 135.72, w: 22, d: 56, facing: PlotFacing.NORTH, corner: false, poly: [{x:1105,y:255},{x:1160,y:260},{x:1155,y:522},{x:1100,y:518}] },
    { pno: 5, sqYds: 134.74, w: 22, d: 55, facing: PlotFacing.NORTH, corner: false, poly: [{x:1050,y:250},{x:1105,y:255},{x:1100,y:518},{x:1045,y:515}] },
    { pno: 6, sqYds: 122.00, w: 22, d: 50, facing: PlotFacing.NORTH, corner: false, poly: [{x:995,y:246},{x:1050,y:250},{x:1045,y:515},{x:990,y:512}] },
    { pno: 7, sqYds: 121.77, w: 22, d: 50, facing: PlotFacing.NORTH, corner: false, poly: [{x:940,y:242},{x:995,y:246},{x:990,y:512},{x:935,y:510}] },
    { pno: 8, sqYds: 109.30, w: 22, d: 45, facing: PlotFacing.NORTH, corner: false, poly: [{x:885,y:238},{x:940,y:242},{x:935,y:510},{x:880,y:506}] },
    { pno: 9, sqYds: 96.61, w: 22, d: 40, facing: PlotFacing.NORTH, corner: false, poly: [{x:830,y:235},{x:885,y:238},{x:880,y:506},{x:825,y:502}] },
    { pno: 10, sqYds: 108.00, w: 22, d: 44, facing: PlotFacing.NORTH, corner: false, poly: [{x:775,y:235},{x:830,y:235},{x:825,y:502},{x:770,y:500}] },
    { pno: 11, sqYds: 111.70, w: 22, d: 46, facing: PlotFacing.NORTH, corner: false, poly: [{x:720,y:236},{x:775,y:235},{x:770,y:500},{x:715,y:496}] },
    { pno: 12, sqYds: 133.21, w: 22, d: 55, facing: PlotFacing.NORTH, corner: false, poly: [{x:665,y:239},{x:720,y:236},{x:715,y:496},{x:660,y:490}] },
    { pno: 13, sqYds: 140.00, w: 22, d: 58, facing: PlotFacing.NORTH, corner: false, poly: [{x:610,y:244},{x:665,y:239},{x:660,y:490},{x:605,y:482}] },
    { pno: 14, sqYds: 153.95, w: 20, d: 70, facing: PlotFacing.NORTH, corner: false, poly: [{x:550,y:250},{x:610,y:244},{x:605,y:482},{x:545,y:475}] },
    { pno: 15, sqYds: 142.17, w: 20, d: 67, facing: PlotFacing.NORTH, corner: false, poly: [{x:490,y:260},{x:550,y:250},{x:545,y:475},{x:485,y:465}] },
    { pno: 16, sqYds: 234.20, w: 35, d: 60, facing: PlotFacing.NORTH_WEST, corner: true, poly: [{x:320,y:310},{x:490,y:260},{x:485,y:465},{x:425,y:480},{x:340,y:430}] },
    { pno: 17, sqYds: 128.78, w: 20, d: 50, facing: PlotFacing.WEST, corner: false, poly: [{x:425,y:480},{x:485,y:465},{x:480,y:560},{x:420,y:575}] },
    { pno: 18, sqYds: 136.11, w: 20, d: 50, facing: PlotFacing.SOUTH_WEST, corner: true, poly: [{x:420,y:575},{x:480,y:560},{x:475,y:660},{x:415,y:675}] },
    { pno: 19, sqYds: 146.58, w: 22, d: 60, facing: PlotFacing.SOUTH, corner: false, poly: [{x:480,y:560},{x:545,y:475},{x:570,y:610},{x:500,y:660}] },
    { pno: 20, sqYds: 134.53, w: 22, d: 55, facing: PlotFacing.SOUTH, corner: false, poly: [{x:545,y:475},{x:605,y:482},{x:630,y:620},{x:570,y:610}] },
    { pno: 21, sqYds: 138.23, w: 22, d: 55, facing: PlotFacing.SOUTH, corner: false, poly: [{x:605,y:482},{x:660,y:490},{x:685,y:630},{x:630,y:620}] },
    { pno: 22, sqYds: 127.75, w: 22, d: 55, facing: PlotFacing.SOUTH, corner: false, poly: [{x:660,y:490},{x:715,y:496},{x:740,y:638},{x:685,y:630}] },
    { pno: 23, sqYds: 141.57, w: 22, d: 55, facing: PlotFacing.SOUTH, corner: false, poly: [{x:715,y:496},{x:770,y:500},{x:795,y:645},{x:740,y:638}] },
    { pno: 24, sqYds: 141.50, w: 22, d: 55, facing: PlotFacing.SOUTH, corner: false, poly: [{x:770,y:500},{x:825,y:502},{x:850,y:652},{x:795,y:645}] },
    { pno: 25, sqYds: 141.52, w: 22, d: 55, facing: PlotFacing.SOUTH, corner: false, poly: [{x:825,y:502},{x:880,y:506},{x:905,y:662},{x:850,y:652}] },
    { pno: 26, sqYds: 153.74, w: 22, d: 60, facing: PlotFacing.SOUTH, corner: false, poly: [{x:880,y:506},{x:935,y:510},{x:965,y:675},{x:905,y:662}] },
    { pno: 27, sqYds: 153.73, w: 22, d: 65, facing: PlotFacing.SOUTH, corner: false, poly: [{x:935,y:510},{x:990,y:512},{x:1025,y:690},{x:965,y:675}] },
    { pno: 28, sqYds: 165.70, w: 22, d: 66, facing: PlotFacing.SOUTH, corner: false, poly: [{x:990,y:512},{x:1045,y:515},{x:1085,y:705},{x:1025,y:690}] },
    { pno: 29, sqYds: 166.00, w: 22, d: 65, facing: PlotFacing.SOUTH, corner: false, poly: [{x:1045,y:515},{x:1100,y:518},{x:1145,y:720},{x:1085,y:705}] },
    { pno: 30, sqYds: 165.86, w: 22, d: 65, facing: PlotFacing.SOUTH, corner: false, poly: [{x:1100,y:518},{x:1155,y:522},{x:1205,y:738},{x:1145,y:720}] },
    { pno: 31, sqYds: 169.74, w: 22, d: 70, facing: PlotFacing.SOUTH_EAST, corner: true, poly: [{x:1155,y:522},{x:1315,y:530},{x:1330,y:760},{x:1205,y:738}] }
  ];

  const kanpurStatuses = [
    PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.RESERVED, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE,
    PlotStatus.AVAILABLE, PlotStatus.SOLD, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.RESERVED,
    PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE,
    PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.RESERVED,
    PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE,
    PlotStatus.AVAILABLE, PlotStatus.RESERVED, PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.RESERVED,
    PlotStatus.SOLD
  ];

  for (let idx = 0; idx < kanpurRawPlots.length; idx++) {
    const item = kanpurRawPlots[idx];
    const areaSqFt = Math.round(item.sqYds * 9);
    const ratePerSqFt = item.corner ? 3500 : 3200;
    const totalPriceInr = areaSqFt * ratePerSqFt;

    let sumX = 0, sumY = 0;
    item.poly.forEach(pt => { sumX += pt.x; sumY += pt.y; });
    const centerCoords = { x: Math.round(sumX / item.poly.length), y: Math.round(sumY / item.poly.length) };

    await prisma.plot.create({
      data: {
        siteId: siteKanpur.id,
        plotNumber: `PNO-${item.pno}`,
        blockName: item.pno <= 16 ? 'North Block (Green)' : 'South Block (Pink)',
        polygonCoords: item.poly,
        centerCoords,
        widthFt: item.w,
        depthFt: item.d,
        areaSqFt,
        areaSqYd: item.sqYds,
        facing: item.facing,
        isCorner: item.corner,
        ratePerSqFt,
        totalPriceInr,
        status: kanpurStatuses[idx],
        housePlanTemplateId: villa3BHK.id
      }
    });
  }
  console.log(`✅ Featured Survey Site created: ${siteKanpur.name} with 31 plots calibrated from survey plan`);

  // 5. Create Township 1: "Green Valley Enclave"
  const site1 = await prisma.site.create({
    data: {
      organizationId: org.id,
      slug: 'green-valley-enclave',
      name: 'Green Valley Enclave',
      location: 'Sector 108, Dwarka Expressway, Gurugram / NCR',
      reraId: 'RC/REP/HARERA/GGM/2024/782',
      googleMapsPinUrl: 'https://maps.google.com/?q=28.4595,77.0266',
      brochurePdfUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
      mapImageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80',
      mapWidthPx: 1920,
      mapHeightPx: 1080,
      scaleFtPerPx: 0.25,
      baseRatePerSqFt: 4800,
      isPublished: true
    }
  });

  // Generate 24 plots for Green Valley Enclave
  // 3 Blocks (Block A, Block B, Block C) x 8 plots each
  const site1PlotsData = [];
  const facings = [PlotFacing.EAST, PlotFacing.NORTH, PlotFacing.WEST, PlotFacing.SOUTH, PlotFacing.NORTH_EAST];
  const statuses = [
    PlotStatus.AVAILABLE, PlotStatus.AVAILABLE, PlotStatus.RESERVED,
    PlotStatus.AVAILABLE, PlotStatus.SOLD, PlotStatus.AVAILABLE,
    PlotStatus.AVAILABLE, PlotStatus.RESERVED
  ];

  for (let i = 1; i <= 24; i++) {
    const blockLetter = i <= 8 ? 'A' : i <= 16 ? 'B' : 'C';
    const indexInBlock = (i - 1) % 8;
    const col = indexInBlock % 4;
    const row = (i <= 8 ? 0 : i <= 16 ? 1 : 2) * 2 + Math.floor(indexInBlock / 4);

    const isCorner = i === 1 || i === 8 || i === 9 || i === 16 || i === 17 || i === 24;
    const isBigPlot = i % 5 === 0 || isCorner;
    const isCompactPlot = i % 3 === 0 && !isBigPlot;

    const widthFt = isBigPlot ? 40 : isCompactPlot ? 25 : 30;
    const depthFt = isBigPlot ? 60 : isCompactPlot ? 40 : 50;
    const areaSqFt = widthFt * depthFt;
    const areaSqYd = Math.round((areaSqFt / 9) * 100) / 100;
    const ratePerSqFt = isCorner ? 5200 : 4800;
    const totalPriceInr = areaSqFt * ratePerSqFt;

    const facing = isCorner ? PlotFacing.NORTH_EAST : facings[i % facings.length];
    const status = statuses[(i - 1) % statuses.length];

    const templateId = isBigPlot ? villa4BHK.id : isCompactPlot ? villa2BHK.id : villa3BHK.id;
    const { polygonCoords, centerCoords } = generatePlotCoords(
      col,
      row,
      widthFt * 4.2,
      depthFt * 2.8,
      35,
      45,
      140 + (blockLetter === 'B' ? 40 : blockLetter === 'C' ? 80 : 0),
      120
    );

    site1PlotsData.push({
      siteId: site1.id,
      plotNumber: `${blockLetter}-${100 + i}`,
      blockName: `Block ${blockLetter}`,
      polygonCoords,
      centerCoords,
      widthFt,
      depthFt,
      areaSqFt,
      areaSqYd,
      facing,
      isCorner,
      ratePerSqFt,
      totalPriceInr,
      status,
      housePlanTemplateId: templateId
    });
  }

  const createdSite1Plots = [];
  for (const plotData of site1PlotsData) {
    const p = await prisma.plot.create({ data: plotData });
    createdSite1Plots.push(p);
  }
  console.log(`✅ Township 1 created: ${site1.name} with ${createdSite1Plots.length} plots`);

  // 6. Create Township 2: "Royal Palms Boulevard"
  const site2 = await prisma.site.create({
    data: {
      organizationId: org.id,
      slug: 'royal-palms-boulevard',
      name: 'Royal Palms Boulevard',
      location: 'Sarjapur Road - Whitefield Corridor, East Bengaluru',
      reraId: 'PRM/KA/RERA/1251/310/PR/240502/006814',
      googleMapsPinUrl: 'https://maps.google.com/?q=12.9249,77.6838',
      brochurePdfUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
      mapImageUrl: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1920&q=80',
      mapWidthPx: 1920,
      mapHeightPx: 1080,
      scaleFtPerPx: 0.22,
      baseRatePerSqFt: 6400,
      isPublished: true
    }
  });

  // Generate 24 plots for Royal Palms Boulevard
  const site2PlotsData = [];
  for (let i = 1; i <= 24; i++) {
    const avenue = i <= 12 ? 'Palm Avenue' : 'Lakeview Promenade';
    const indexInAvenue = (i - 1) % 12;
    const col = indexInAvenue % 6;
    const row = Math.floor(indexInAvenue / 6) + (i <= 12 ? 0 : 3);

    const isCorner = i === 1 || i === 6 || i === 7 || i === 12 || i === 13 || i === 18 || i === 19 || i === 24;
    const widthFt = isCorner ? 40 : 30;
    const depthFt = isCorner ? 60 : 50;
    const areaSqFt = widthFt * depthFt;
    const areaSqYd = Math.round((areaSqFt / 9) * 100) / 100;
    const ratePerSqFt = isCorner ? 6900 : 6400;
    const totalPriceInr = areaSqFt * ratePerSqFt;

    const facing = i % 2 === 0 ? PlotFacing.EAST : PlotFacing.NORTH;
    const status = i % 4 === 0 ? PlotStatus.SOLD : i % 3 === 0 ? PlotStatus.RESERVED : PlotStatus.AVAILABLE;
    const templateId = isCorner ? villa4BHK.id : villa3BHK.id;

    const { polygonCoords, centerCoords } = generatePlotCoords(
      col,
      row,
      widthFt * 3.8,
      depthFt * 2.6,
      30,
      50,
      100,
      110
    );

    site2PlotsData.push({
      siteId: site2.id,
      plotNumber: `${i <= 12 ? 'PA' : 'LP'}-${200 + i}`,
      blockName: avenue,
      polygonCoords,
      centerCoords,
      widthFt,
      depthFt,
      areaSqFt,
      areaSqYd,
      facing,
      isCorner,
      ratePerSqFt,
      totalPriceInr,
      status,
      housePlanTemplateId: templateId
    });
  }

  const createdSite2Plots = [];
  for (const plotData of site2PlotsData) {
    const p = await prisma.plot.create({ data: plotData });
    createdSite2Plots.push(p);
  }
  console.log(`✅ Township 2 created: ${site2.name} with ${createdSite2Plots.length} plots`);

  // 7. Seed Sample Leads
  const sampleLeads = [
    {
      siteId: site1.id,
      plotId: createdSite1Plots[0].id,
      buyerName: 'Rajesh Sharma',
      buyerPhone: '+919810123456',
      budgetRange: '₹70 Lakhs - ₹90 Lakhs',
      preferredVisitDate: '2026-12-05',
      preferredTimeSlot: '11:00 AM - 1:00 PM',
      source: LeadSource.PLOT_PANEL,
      status: LeadStatus.CONTACTED,
      whatsappMessageId: 'wamid.HBgMOTE5ODcwMTIzNDU2FQIAERgSMzAyOTUxNjc0MTEwOTI0AA==',
      whatsappStatus: WhatsAppStatus.READ,
      notes: 'Interested in Plot A-101 corner plot. Scheduled weekend site visit with family.'
    },
    {
      siteId: site1.id,
      plotId: createdSite1Plots[3].id,
      buyerName: 'Priya Narayanan',
      buyerPhone: '+919840234567',
      budgetRange: '₹60 Lakhs - ₹75 Lakhs',
      preferredVisitDate: '2026-12-06',
      preferredTimeSlot: '3:00 PM - 5:00 PM',
      source: LeadSource.AI_CONCIERGE,
      status: LeadStatus.NEW,
      whatsappMessageId: 'wamid.HBgMOTE5ODQwMjM0NTY3FQIAERgSMzAyOTUxNjc0MTEwOTI1AA==',
      whatsappStatus: WhatsAppStatus.DELIVERED,
      notes: 'Queried via AI Advisor for East facing Vastu compliant 3BHK villa plot.'
    },
    {
      siteId: site1.id,
      plotId: createdSite1Plots[7].id,
      buyerName: 'Vikramaditya Rathore',
      buyerPhone: '+919829345678',
      budgetRange: '₹1.2 Cr - ₹1.5 Cr',
      preferredVisitDate: '2026-12-07',
      preferredTimeSlot: '10:00 AM - 12:00 PM',
      source: LeadSource.WHATSAPP_INBOUND,
      status: LeadStatus.SITE_VISITED,
      whatsappMessageId: 'wamid.HBgMOTE5ODI5MzQ1Njc4FQIAERgSMzAyOTUxNjc0MTEwOTI2AA==',
      whatsappStatus: WhatsAppStatus.READ,
      notes: 'Visited site on Sunday. Loved the 40x60 corner plot. Negotiating booking advance.'
    },
    {
      siteId: site2.id,
      plotId: createdSite2Plots[0].id,
      buyerName: 'Sanjay & Sunita Gupta',
      buyerPhone: '+919980456789',
      budgetRange: '₹1.5 Cr - ₹1.8 Cr',
      preferredVisitDate: '2026-12-08',
      preferredTimeSlot: '2:00 PM - 4:00 PM',
      source: LeadSource.PLOT_PANEL,
      status: LeadStatus.BOOKED,
      whatsappMessageId: 'wamid.HBgMOTE5OTgwNDU2Nzg5FQIAERgSMzAyOTUxNjc0MTEwOTI3AA==',
      whatsappStatus: WhatsAppStatus.READ,
      notes: 'Token advance received of ₹5,00,000 for Lakeview Corner Plot PA-201.'
    },
    {
      siteId: site2.id,
      plotId: createdSite2Plots[4].id,
      buyerName: 'Dr. Arjun Mehta',
      buyerPhone: '+919711567890',
      budgetRange: '₹90 Lakhs - ₹1.1 Cr',
      preferredVisitDate: '2026-12-09',
      preferredTimeSlot: '4:00 PM - 6:00 PM',
      source: LeadSource.AI_CONCIERGE,
      status: LeadStatus.NEW,
      whatsappMessageId: 'wamid.HBgMOTE5NzExNTY3ODkwFQIAERgSMzAyOTUxNjc0MTEwOTI4AA==',
      whatsappStatus: WhatsAppStatus.SENT,
      notes: 'Triggered automated WhatsApp brochure pack via 3D Viewer AI prompt.'
    }
  ];

  for (const lead of sampleLeads) {
    await prisma.lead.create({ data: lead });
  }
  console.log(`✅ ${sampleLeads.length} sample leads created with WhatsApp status tracking`);

  console.log('🎉 Seeding successfully completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
