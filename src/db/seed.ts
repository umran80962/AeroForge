import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
  db,
  users,
  drones,
  components,
  customBuilds,
  orders,
  orderItems,
  contactMessages,
} from "./index";
import { evaluateBuildTelemetry, parseCompatibility } from "../lib/telemetry/engine";

async function seed() {
  console.log("Seeding AeroForge SQLite database...");

  // 1. Seed Users (idempotent via email check)
  const adminEmail = "admin@aeroforge.io";
  const pilotEmail = "pilot@aeroforge.io";

  const existingAdmin = db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .get();

  let adminId: number;
  if (!existingAdmin) {
    const res = db
      .insert(users)
      .values({
        name: "Elena Vance (Chief Engineer)",
        email: adminEmail,
        passwordHash: bcrypt.hashSync("AeroAdmin2026!", 10),
        role: "ADMIN",
        shippingAddressJson: JSON.stringify({
          fullName: "Elena Vance",
          street: "420 Hangar Way, Suite 4B",
          city: "Seattle",
          state: "WA",
          postalCode: "98108",
          country: "United States",
          phone: "+1-206-555-0142",
        }),
      })
      .returning({ id: users.id })
      .get();
    adminId = res.id;
  } else {
    adminId = existingAdmin.id;
  }

  const existingPilot = db
    .select()
    .from(users)
    .where(eq(users.email, pilotEmail))
    .get();

  let pilotId: number;
  if (!existingPilot) {
    const res = db
      .insert(users)
      .values({
        name: "Marcus Chen",
        email: pilotEmail,
        passwordHash: bcrypt.hashSync("AeroPilot2026!", 10),
        role: "USER",
        shippingAddressJson: JSON.stringify({
          fullName: "Marcus Chen",
          street: "1180 Ridgecrest Blvd",
          city: "Boulder",
          state: "CO",
          postalCode: "80302",
          country: "United States",
          phone: "+1-303-555-0198",
        }),
      })
      .returning({ id: users.id })
      .get();
    pilotId = res.id;
  } else {
    pilotId = existingPilot.id;
  }

  // 2. Seed Ready-to-Fly Drones (10 drones across all 6 categories)
  const droneSeedData = [
    {
      slug: "apex-x5-pro",
      name: "AeroForge Apex X5 Pro",
      category: "FPV_FREESTYLE" as const,
      tagline: "5-inch 6S Digital Freestyle Airframe with Titanium Hardware",
      description:
        "Built around 5mm T700 chamfered carbon arms and a dead-cat zero-prop geometry. Tuned out of the box with bidirectional DShot600 RPM filtering and an integrated O3 digital link for zero-jello 4K120 onboard capture.",
      price: 689,
      stock: 14,
      featured: true,
      glbUrl: "/models/drone-freestyle.glb",
      posterUrl: "/posters/apex-x5-pro.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 168,
        flightTimeMins: 9.5,
        rangeKm: 4.5,
        weightGrams: 412,
        payloadGrams: 220,
        cameraResolution: "4K / 120fps 10-bit",
        batteryConfig: "6S 1300mAh LiPo (XT60)",
        protocol: "ELRS 2.4GHz + O3 Digital",
        wheelbaseMm: 222,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "gimbal-cam",
          label: "4K 120fps CMOS Camera Cage",
          detail: "7075 CNC aluminum side plates isolating a 1/1.7-inch sensor with gyroflow telemetry logging.",
          position: "0m 0.035m 0.11m",
          normal: "0m 0.2m 1m",
        },
        {
          id: "carbon-arm",
          label: "5mm T700 Carbon Arm",
          detail: "Quick-swap single-bolt arm keyed into a 3mm bottom plate for rigid resonance rejection.",
          position: "0.14m 0.015m 0.12m",
          normal: "0m 1m 0m",
        },
        {
          id: "elrs-antenna",
          label: "ELRS 2.4GHz Diversity Antenna",
          detail: "True dual-RX T-antenna mounted on rear TPU shock fin for sub-4ms packet latency.",
          position: "0m 0.05m -0.13m",
          normal: "0m 0.5m -1m",
        },
        {
          id: "flight-stack",
          label: "F722 + 60A BLHeli32 Stack",
          detail: "30.5x30.5mm isolated flight controller with dual ICM42688P gyros and 60A 4-in-1 ESC.",
          position: "0m 0.04m 0m",
          normal: "0m 1m 0m",
        },
      ]),
    },
    {
      slug: "vortex-5s-street",
      name: "Vortex 5S Bando Edition",
      category: "FPV_FREESTYLE" as const,
      tagline: "Reinforced Concrete-Basher Freestyle Quad",
      description:
        "True-X 5-inch freestyle platform reinforced with 6mm arms, oversized 2306.5 1950KV unibell motors, and silicone-damped capacitor bays designed for high-impact urban bando flying.",
      price: 529,
      stock: 9,
      featured: false,
      glbUrl: "/models/drone-freestyle-cyan.glb",
      posterUrl: "/posters/vortex-5s-street.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 162,
        flightTimeMins: 8.5,
        rangeKm: 3.2,
        weightGrams: 438,
        payloadGrams: 240,
        cameraResolution: "1080p 90fps HDZero",
        batteryConfig: "6S 1500mAh LiPo",
        protocol: "ELRS 2.4GHz + HDZero",
        wheelbaseMm: 225,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "unibell-motor",
          label: "2306.5 1950KV Titanium Shaft Motor",
          detail: "7075-T6 single-piece bell with N52H arc magnets delivering 1.72kg peak thrust.",
          position: "-0.14m 0.03m 0.12m",
          normal: "0m 1m 0m",
        },
        {
          id: "hdzero-vtx",
          label: "HDZero Freestyle V2 Link",
          detail: "Fixed 3.3ms ultra-low glass-to-glass latency digital transmitter up to 1W.",
          position: "0m 0.03m -0.09m",
          normal: "0m 1m 0m",
        },
      ]),
    },
    {
      slug: "cinehawk-4k-pro",
      name: "CineHawk 4K Pro Gimbal",
      category: "CINEMATIC_CAMERA" as const,
      tagline: "3-Axis Brushless Gimbal & Dual-GPS Aerial Cinema Rig",
      description:
        "Engineered for commercial film crews requiring rock-steady horizon lock in 35-knot coastal winds. Features folding 8-inch carbon booms, M10 GPS return-to-home, and a 1-inch ProRes-capable gimbal payload.",
      price: 1490,
      stock: 6,
      featured: true,
      glbUrl: "/models/drone-cinema.glb",
      posterUrl: "/posters/cinehawk-4k-pro.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 88,
        flightTimeMins: 28.0,
        rangeKm: 12.0,
        weightGrams: 1180,
        payloadGrams: 450,
        cameraResolution: "5.1K / 50fps 1-inch CMOS",
        batteryConfig: "6S 4500mAh Li-Ion Smart Pack",
        protocol: "Dual-Band 2.4/5.8GHz + M10 GPS",
        wheelbaseMm: 390,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "three-axis-gimbal",
          label: "3-Axis 1-inch CMOS Gimbal",
          detail: "0.004 deg angular vibration accuracy with ND filter bayonet mount and 12.8 stops dynamic range.",
          position: "0m -0.04m 0.11m",
          normal: "0m 0m 1m",
        },
        {
          id: "gps-mast",
          label: "M10 GNSS + Barometer Mast",
          detail: "Simultaneous GPS, Galileo, and BeiDou lock with +/-0.3m hover hold.",
          position: "0m 0.09m -0.05m",
          normal: "0m 1m 0m",
        },
        {
          id: "smart-pack",
          label: "6S 4500mAh Telemetry Bay",
          detail: "Slide-lock latch with real-time cell voltage and mAh consumption OSD.",
          position: "0m 0.05m 0.01m",
          normal: "0m 1m 0m",
        },
      ]),
    },
    {
      slug: "lumina-cinewhoop-35",
      name: "Lumina 3.5\" Ducted Cinewhoop",
      category: "CINEMATIC_CAMERA" as const,
      tagline: "Acoustically Damped Indoor & Close-Proximity Cinema Platform",
      description:
        "Precision-molded polycarbonate prop guards paired with balanced 5-blade props reduce acoustic footprint by 6dB for filming safely around talent and tight architectural interiors.",
      price: 579,
      stock: 18,
      featured: false,
      glbUrl: "/models/drone-whoop.glb",
      posterUrl: "/posters/lumina-cinewhoop-35.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 76,
        flightTimeMins: 11.0,
        rangeKm: 2.5,
        weightGrams: 345,
        payloadGrams: 160,
        cameraResolution: "4K / 120fps O3 Stabilized",
        batteryConfig: "4S 1100mAh LiPo",
        protocol: "ELRS 2.4GHz + O3 Air Unit",
        wheelbaseMm: 158,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "prop-ducts",
          label: "Aero-Shrouded Polycarbonate Ducts",
          detail: "Impact-absorbing EVA foam perimeter for safe indoor proximity shots.",
          position: "0.11m 0.02m 0.11m",
          normal: "0.5m 1m 0.5m",
        },
        {
          id: "cam-pod",
          label: "Isolated O3 Camera Pod",
          detail: "Silicone ball-damped front bumper capturing distortion-free 155-degree FOV.",
          position: "0m 0.03m 0.09m",
          normal: "0m 0.2m 1m",
        },
      ]),
    },
    {
      slug: "horizon-lr7-explorer",
      name: "Horizon LR7 Mountain Cruiser",
      category: "LONG_RANGE" as const,
      tagline: "7-Inch High-Efficiency Alpine Exploration Platform",
      description:
        "Tuned for ridge surfing and long-distance autonomous survey flights. Uses 2806.5 1300KV efficiency motors, folding 7-inch biblades, and a dual-diversity 900MHz/2.4GHz Gemini link with GPS Rescue.",
      price: 849,
      stock: 11,
      featured: true,
      glbUrl: "/models/drone-longrange.glb",
      posterUrl: "/posters/horizon-lr7-explorer.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 124,
        flightTimeMins: 34.0,
        rangeKm: 18.0,
        weightGrams: 645,
        payloadGrams: 350,
        cameraResolution: "4K / 60fps Wide HDR",
        batteryConfig: "6S 4000mAh 21700 Li-Ion",
        protocol: "ELRS Gemini 900/2.4 + M10 GPS",
        wheelbaseMm: 315,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "lr-arms",
          label: "7-Inch Deadcat Carbon Arms",
          detail: "Swept-back front arms keep spinning blades completely clear of wide-angle optics.",
          position: "0.21m 0.02m 0.16m",
          normal: "0m 1m 0m",
        },
        {
          id: "li-ion-bay",
          label: "21700 Li-Ion Top Deck",
          detail: "Dual-strap non-slip Kevlar pad supporting up to 6S2P endurance packs.",
          position: "0m 0.06m -0.02m",
          normal: "0m 1m 0m",
        },
      ]),
    },
    {
      slug: "nomad-4-sub250",
      name: "Nomad 4 Sub-250 Explorer",
      category: "LONG_RANGE" as const,
      tagline: "238g AUW Ultralight Travel Quad with 24-Minute Cruise",
      description:
        "Stays legally under the 250g takeoff weight limit even with a 4S 3000mAh Li-Ion pack installed. Built on a 3.5mm high-modulus carbon spine with integrated buzzer and M10 nano GPS.",
      price: 449,
      stock: 22,
      featured: false,
      glbUrl: "/models/drone-sub250.glb",
      posterUrl: "/posters/nomad-4-sub250.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 96,
        flightTimeMins: 24.0,
        rangeKm: 8.5,
        weightGrams: 238,
        payloadGrams: 60,
        cameraResolution: "4K / 60fps Naked O3",
        batteryConfig: "4S 3000mAh 18650 Li-Ion",
        protocol: "ELRS 2.4GHz + M10 Nano GPS",
        wheelbaseMm: 175,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "sub250-chassis",
          label: "3.5mm Ultralight Spine",
          detail: "Pocket-sized 4-inch airframe engineered for 238g all-up flight weight.",
          position: "0m 0.025m 0m",
          normal: "0m 1m 0m",
        },
      ]),
    },
    {
      slug: "agrisurvey-m600",
      name: "AgriSurvey M600 Industrial",
      category: "AGRICULTURE_INDUSTRIAL" as const,
      tagline: "IP54 Weather-Sealed Precision Mapping & Multispectral Carrier",
      description:
        "Heavy-duty 10-inch industrial quadcopter featuring CNC folding knuckles, RTK centimeter-level positioning, dual hot-swappable battery rails, and a quick-release payload bay for LiDAR or NDVI crop sensors.",
      price: 2890,
      stock: 4,
      featured: true,
      glbUrl: "/models/drone-industrial.glb",
      posterUrl: "/posters/agrisurvey-m600.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 72,
        flightTimeMins: 42.0,
        rangeKm: 15.0,
        weightGrams: 2450,
        payloadGrams: 1800,
        cameraResolution: "Dual RGB + 5-Band Multispectral",
        batteryConfig: "6S 10000mAh Semi-Solid Li-Ion",
        protocol: "RTK GNSS + 900MHz Telemetry",
        wheelbaseMm: 620,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "rtk-dome",
          label: "RTK Dual-Antenna Array",
          detail: "1.5cm horizontal positioning accuracy for automated photogrammetry corridors.",
          position: "0m 0.11m 0m",
          normal: "0m 1m 0m",
        },
        {
          id: "payload-rail",
          label: "Quick-Release Payload Rail",
          detail: "Universal dovetail mount with 24V regulated power and MavLink trigger.",
          position: "0m -0.05m 0.04m",
          normal: "0m -1m 0m",
        },
      ]),
    },
    {
      slug: "terra-inspect-ip54",
      name: "TerraInspect IP54 Utility",
      category: "AGRICULTURE_INDUSTRIAL" as const,
      tagline: "Thermal & Optical Bridge/Solar Array Inspection Platform",
      description:
        "Built for wind turbine, flare stack, and substation inspections. Includes downward/forward obstacle LiDAR, high-visibility strobes, and 18x optical zoom + 640x512 radiometric thermal pod.",
      price: 3450,
      stock: 3,
      featured: false,
      glbUrl: "/models/drone-utility.glb",
      posterUrl: "/posters/terra-inspect-ip54.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 65,
        flightTimeMins: 38.0,
        rangeKm: 14.0,
        weightGrams: 2680,
        payloadGrams: 1500,
        cameraResolution: "4K 18x Zoom + 640px Thermal",
        batteryConfig: "6S 12000mAh Dual Rail",
        protocol: "AES-256 Telemetry + RTK",
        wheelbaseMm: 640,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "thermal-pod",
          label: "Radiometric Thermal Sensor",
          detail: "Detects micro-hotspots on solar strings and transformer bushings from 60m.",
          position: "0m -0.04m 0.12m",
          normal: "0m 0m 1m",
        },
      ]),
    },
    {
      slug: "nano-whoop-75",
      name: "NanoWhoop 75 Pro",
      category: "MICRO_TINYWHOOP" as const,
      tagline: "34g Brushless 1S Indoor Micro FPV Trainer",
      description:
        "Ultra-durable 75mm polypropylene frame with 0802 23000KV brushless motors and an integrated 5-in-1 AIO flight controller. Built for tight indoor gap training and year-round office track sessions.",
      price: 149,
      stock: 35,
      featured: false,
      glbUrl: "/models/drone-micro75.glb",
      posterUrl: "/posters/nano-whoop-75.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 48,
        flightTimeMins: 5.5,
        rangeKm: 0.6,
        weightGrams: 34,
        payloadGrams: 0,
        cameraResolution: "1200TVL Low-Light CMOS",
        batteryConfig: "1S 450mAh HV (BT2.0)",
        protocol: "SPI ELRS 2.4GHz + 400mW Analog",
        wheelbaseMm: 75,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "bt20-lead",
          label: "BT2.0 High-Discharge Connector",
          detail: "Eliminates voltage sag on 1S punch-outs compared to legacy PH2.0 pins.",
          position: "0m -0.015m -0.03m",
          normal: "0m -1m 0m",
        },
      ]),
    },
    {
      slug: "stratos-r1-pod",
      name: "Stratos R1 Spec Racer",
      category: "RACING" as const,
      tagline: "215 km/h Ultralight Competition Track Pod",
      description:
        "Minimum-drag carbon canopy pod with narrow 4.5mm edge-cut arms, 2207 2050KV competition stator motors, and HDZero Race V3 200mW digital video for sub-4ms multi-pilot track starts.",
      price: 595,
      stock: 10,
      featured: false,
      glbUrl: "/models/drone-racing.glb",
      posterUrl: "/posters/stratos-r1-pod.png",
      specsJson: JSON.stringify({
        maxSpeedKmh: 215,
        flightTimeMins: 4.5,
        rangeKm: 2.0,
        weightGrams: 318,
        payloadGrams: 50,
        cameraResolution: "720p 120fps Race HDZero",
        batteryConfig: "6S 1100mAh 150C Race LiPo",
        protocol: "ELRS 1000Hz + HDZero Race V3",
        wheelbaseMm: 208,
      }),
      hotspotsJson: JSON.stringify([
        {
          id: "aero-canopy",
          label: "Low-Drag Aero Pod Canopy",
          detail: "3D-molded nylon-carbon shell reducing frontal drag by 28% above 160 km/h.",
          position: "0m 0.045m 0.02m",
          normal: "0m 1m 0m",
        },
      ]),
    },
  ];

  for (const d of droneSeedData) {
    const existing = db.select().from(drones).where(eq(drones.slug, d.slug)).get();
    if (!existing) {
      db.insert(drones).values(d).run();
    } else {
      db.update(drones).set(d).where(eq(drones.id, existing.id)).run();
    }
  }

  // 3. Seed Modular Components (28 components across 7 types, 4 each)
  const componentSeedData = [
    // FRAMES (4)
    {
      slug: "frame-apex-x5-carbon",
      name: "Apex X5 5\" Carbon Freestyle Frame",
      type: "FRAME" as const,
      price: 78,
      stock: 25,
      weightGrams: 118,
      glbUrl: "/models/frame-5inch.glb",
      posterUrl: "/posters/frame-5inch.png",
      specsJson: JSON.stringify({
        wheelbaseMm: 222,
        armThicknessMm: 5.0,
        material: "Toray T700 3K Carbon",
        hardware: "Grade-5 Titanium M3",
      }),
      compatibilityJson: JSON.stringify({
        frameSizeInch: 5,
        propMaxInch: 5.2,
        motorMountPatterns: ["16x16", "19x19"],
        stackMountMm: [20, 30.5],
        cameraMountWidthMm: [19, 20],
        recommendedCellsS: [4, 6],
        frameClass: "FREESTYLE",
      }),
      hotspotsJson: JSON.stringify([
        { id: "stack-bay", label: "Dual 20/30.5mm Stack Bay", detail: "Supports full-size 30.5mm or 20mm flight stacks.", position: "0m 0.015m 0m", normal: "0m 1m 0m" },
      ]),
    },
    {
      slug: "frame-horizon-lr7-deadcat",
      name: "Horizon LR7 7\" Deadcat Frame",
      type: "FRAME" as const,
      price: 112,
      stock: 16,
      weightGrams: 174,
      glbUrl: "/models/frame-7inch.glb",
      posterUrl: "/posters/frame-7inch.png",
      specsJson: JSON.stringify({
        wheelbaseMm: 315,
        armThicknessMm: 6.0,
        material: "Toray T700 + CNC 7075 Braces",
        hardware: "Black Oxide 12.9 Steel",
      }),
      compatibilityJson: JSON.stringify({
        frameSizeInch: 7,
        propMaxInch: 7.5,
        motorMountPatterns: ["16x16", "19x19"],
        stackMountMm: [20, 30.5],
        cameraMountWidthMm: [19, 20, 28],
        recommendedCellsS: [6],
        frameClass: "LONGRANGE",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "frame-stratos-r1-race",
      name: "Stratos R1 5\" Ultralight Race Frame",
      type: "FRAME" as const,
      price: 64,
      stock: 30,
      weightGrams: 68,
      glbUrl: "/models/frame-race.glb",
      posterUrl: "/posters/frame-race.png",
      specsJson: JSON.stringify({
        wheelbaseMm: 208,
        armThicknessMm: 4.5,
        material: "High-Modulus T800 Carbon",
        hardware: "7075 Aluminum Standoffs",
      }),
      compatibilityJson: JSON.stringify({
        frameSizeInch: 5,
        propMaxInch: 5.1,
        motorMountPatterns: ["16x16"],
        stackMountMm: [20, 30.5],
        cameraMountWidthMm: [14, 19],
        recommendedCellsS: [6],
        frameClass: "RACING",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "frame-lumina-35-whoop",
      name: "Lumina 3.5\" Ducted Cinewhoop Frame",
      type: "FRAME" as const,
      price: 69,
      stock: 22,
      weightGrams: 94,
      glbUrl: "/models/frame-cinewhoop.glb",
      posterUrl: "/posters/frame-cinewhoop.png",
      specsJson: JSON.stringify({
        wheelbaseMm: 158,
        armThicknessMm: 3.0,
        material: "3K Carbon + Polycarbonate Ducts",
        hardware: "M2 Stainless",
      }),
      compatibilityJson: JSON.stringify({
        frameSizeInch: 3.5,
        propMaxInch: 3.5,
        motorMountPatterns: ["12x12", "16x16"],
        stackMountMm: [20, 25.5],
        cameraMountWidthMm: [19, 20],
        recommendedCellsS: [4],
        frameClass: "MICRO",
      }),
      hotspotsJson: JSON.stringify([]),
    },

    // MOTORS (4)
    {
      slug: "motor-t2306-1950kv",
      name: "AeroSpin 2306.5 1950KV 6S Motor",
      type: "MOTOR" as const,
      price: 26,
      stock: 64,
      weightGrams: 33.5,
      glbUrl: "/models/motor-2306.glb",
      posterUrl: "/posters/motor-2306.png",
      specsJson: JSON.stringify({
        stator: "2306.5",
        kv: 1950,
        shaft: "5mm Titanium",
        bearings: "NSK Japan",
      }),
      compatibilityJson: JSON.stringify({
        motorMountPattern: "16x16",
        kv: 1950,
        supportedCellsS: [5, 6],
        thrustGrams: 1720,
        statorSize: "2306.5",
        maxWatts: 960,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "motor-r2207-2450kv-4s",
      name: "Velocity 2207 2450KV 4S Motor",
      type: "MOTOR" as const,
      price: 24,
      stock: 48,
      weightGrams: 31.8,
      glbUrl: "/models/motor-2207.glb",
      posterUrl: "/posters/motor-2207.png",
      specsJson: JSON.stringify({
        stator: "2207",
        kv: 2450,
        shaft: "5mm Hollow Steel",
        bearings: "EZO Japan",
      }),
      compatibilityJson: JSON.stringify({
        motorMountPattern: "16x16",
        kv: 2450,
        supportedCellsS: [4],
        thrustGrams: 1580,
        statorSize: "2207",
        maxWatts: 820,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "motor-lr2806-1300kv",
      name: "Enduro 2806.5 1300KV Long-Range Motor",
      type: "MOTOR" as const,
      price: 34,
      stock: 36,
      weightGrams: 46.5,
      glbUrl: "/models/motor-2806.glb",
      posterUrl: "/posters/motor-2806.png",
      specsJson: JSON.stringify({
        stator: "2806.5",
        kv: 1300,
        shaft: "5mm Titanium",
        bearings: "Ceramic Hybrid",
      }),
      compatibilityJson: JSON.stringify({
        motorMountPattern: "19x19",
        kv: 1300,
        supportedCellsS: [6],
        thrustGrams: 2280,
        statorSize: "2806.5",
        maxWatts: 1050,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "motor-cine2004-3100kv",
      name: "MicroPulse 2004 3100KV Cinewhoop Motor",
      type: "MOTOR" as const,
      price: 19,
      stock: 52,
      weightGrams: 16.8,
      glbUrl: "/models/motor-2004.glb",
      posterUrl: "/posters/motor-2004.png",
      specsJson: JSON.stringify({
        stator: "2004",
        kv: 3100,
        shaft: "1.5mm T-Mount",
        bearings: "NMB Shielded",
      }),
      compatibilityJson: JSON.stringify({
        motorMountPattern: "12x12",
        kv: 3100,
        supportedCellsS: [4],
        thrustGrams: 720,
        statorSize: "2004",
        maxWatts: 340,
      }),
      hotspotsJson: JSON.stringify([]),
    },

    // PROPELLERS (4)
    {
      slug: "prop-5143-triblade",
      name: "AeroBlade 5.1x4.3x3 Freestyle Tri-Blade",
      type: "PROPELLER" as const,
      price: 4.5,
      stock: 180,
      weightGrams: 4.1,
      glbUrl: "/models/prop-5inch.glb",
      posterUrl: "/posters/prop-5inch.png",
      specsJson: JSON.stringify({
        diameterInch: 5.1,
        pitch: 4.3,
        blades: 3,
        material: "Glass-Filled Polycarbonate",
      }),
      compatibilityJson: JSON.stringify({
        propSizeInch: 5.1,
        blades: 3,
        pitchInch: 4.3,
        thrustMultiplier: 1.0,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "prop-5048-race",
      name: "ApexPitch 5.0x4.8x3 Competition Race",
      type: "PROPELLER" as const,
      price: 4.9,
      stock: 140,
      weightGrams: 3.9,
      glbUrl: "/models/prop-5inch.glb",
      posterUrl: "/posters/prop-5inch.png",
      specsJson: JSON.stringify({
        diameterInch: 5.0,
        pitch: 4.8,
        blades: 3,
        material: "High-Stiffness Polycarbonate",
      }),
      compatibilityJson: JSON.stringify({
        propSizeInch: 5.0,
        blades: 3,
        pitchInch: 4.8,
        thrustMultiplier: 1.08,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "prop-7040-biblades",
      name: "Horizon 7.0x4.0x2 Efficiency Bi-Blade",
      type: "PROPELLER" as const,
      price: 6.5,
      stock: 90,
      weightGrams: 6.2,
      glbUrl: "/models/prop-7inch.glb",
      posterUrl: "/posters/prop-7inch.png",
      specsJson: JSON.stringify({
        diameterInch: 7.0,
        pitch: 4.0,
        blades: 2,
        material: "Carbon-Reinforced Nylon",
      }),
      compatibilityJson: JSON.stringify({
        propSizeInch: 7.0,
        blades: 2,
        pitchInch: 4.0,
        thrustMultiplier: 1.12,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "prop-3520-5blade-duct",
      name: "QuietWhoop 3.5x2.0x5 Ducted Cine Prop",
      type: "PROPELLER" as const,
      price: 3.8,
      stock: 150,
      weightGrams: 2.3,
      glbUrl: "/models/prop-35inch.glb",
      posterUrl: "/posters/prop-35inch.png",
      specsJson: JSON.stringify({
        diameterInch: 3.5,
        pitch: 2.0,
        blades: 5,
        material: "Low-Resonance PC",
      }),
      compatibilityJson: JSON.stringify({
        propSizeInch: 3.5,
        blades: 5,
        pitchInch: 2.0,
        thrustMultiplier: 0.96,
      }),
      hotspotsJson: JSON.stringify([]),
    },

    // FC_ESC_STACK (4)
    {
      slug: "stack-f722-60a-pro",
      name: "ForgeCore F722 + 60A 30.5mm Stack",
      type: "FC_ESC_STACK" as const,
      price: 119,
      stock: 28,
      weightGrams: 28.0,
      glbUrl: "/models/stack-30mm.glb",
      posterUrl: "/posters/stack-30mm.png",
      specsJson: JSON.stringify({
        mcu: "STM32F722RET6",
        gyro: "Dual ICM42688P",
        escContinuous: "60A x 4 (70A Burst)",
        mountPattern: "30.5x30.5mm",
      }),
      compatibilityJson: JSON.stringify({
        stackMountSizeMm: 30.5,
        escCurrentRatingA: 60,
        minCellsS: 3,
        maxCellsS: 6,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "stack-h743-70a-heavy",
      name: "Atlas H743 + 70A 30.5mm Dual-BEC Stack",
      type: "FC_ESC_STACK" as const,
      price: 149,
      stock: 14,
      weightGrams: 32.5,
      glbUrl: "/models/stack-30mm.glb",
      posterUrl: "/posters/stack-30mm.png",
      specsJson: JSON.stringify({
        mcu: "STM32H743 480MHz",
        gyro: "BMI270 + ICM42688P",
        escContinuous: "70A x 4",
        mountPattern: "30.5x30.5mm",
      }),
      compatibilityJson: JSON.stringify({
        stackMountSizeMm: 30.5,
        escCurrentRatingA: 70,
        minCellsS: 4,
        maxCellsS: 6,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "stack-f405-45a-mini",
      name: "MicroCore F405 + 45A 20mm Mini Stack",
      type: "FC_ESC_STACK" as const,
      price: 89,
      stock: 34,
      weightGrams: 18.2,
      glbUrl: "/models/stack-20mm.glb",
      posterUrl: "/posters/stack-20mm.png",
      specsJson: JSON.stringify({
        mcu: "STM32F405",
        gyro: "ICM42688P",
        escContinuous: "45A x 4",
        mountPattern: "20x20mm",
      }),
      compatibilityJson: JSON.stringify({
        stackMountSizeMm: 20,
        escCurrentRatingA: 45,
        minCellsS: 3,
        maxCellsS: 6,
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "stack-aio-35a-25mm",
      name: "WhoopAIO F7 35A 25.5mm Board",
      type: "FC_ESC_STACK" as const,
      price: 82,
      stock: 26,
      weightGrams: 11.5,
      glbUrl: "/models/stack-20mm.glb",
      posterUrl: "/posters/stack-20mm.png",
      specsJson: JSON.stringify({
        mcu: "STM32F722",
        gyro: "ICM42688P",
        escContinuous: "35A x 4",
        mountPattern: "25.5x25.5mm",
      }),
      compatibilityJson: JSON.stringify({
        stackMountSizeMm: 25.5,
        escCurrentRatingA: 35,
        minCellsS: 2,
        maxCellsS: 4,
      }),
      hotspotsJson: JSON.stringify([]),
    },

    // CAMERA_GIMBAL (4)
    {
      slug: "cam-o3-4k-module",
      name: "O3 Digital 4K/120fps Camera Module",
      type: "CAMERA_GIMBAL" as const,
      price: 129,
      stock: 24,
      weightGrams: 16.4,
      glbUrl: "/models/cam-hd.glb",
      posterUrl: "/posters/cam-hd.png",
      specsJson: JSON.stringify({
        sensor: "1/1.7-inch CMOS",
        fov: "155 deg SuperWide",
        recording: "4K 120fps D-Cinelike",
        widthMm: 20,
      }),
      compatibilityJson: JSON.stringify({
        cameraWidthMm: 20,
        systemType: "DIGITAL_HD",
        cameraResolution: "4K / 120fps",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "cam-hdzero-lux-19",
      name: "HDZero Lux 19mm Low-Light Camera",
      type: "CAMERA_GIMBAL" as const,
      price: 59,
      stock: 32,
      weightGrams: 9.2,
      glbUrl: "/models/cam-hd.glb",
      posterUrl: "/posters/cam-hd.png",
      specsJson: JSON.stringify({
        sensor: "1/2-inch Starlight CMOS",
        fov: "160 deg",
        recording: "1080p60 / 720p90",
        widthMm: 19,
      }),
      compatibilityJson: JSON.stringify({
        cameraWidthMm: 19,
        systemType: "DIGITAL_HD",
        cameraResolution: "1080p / 90fps",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "cam-micro-ratel-analog",
      name: "NightEye Micro 19mm Analog WDR Camera",
      type: "CAMERA_GIMBAL" as const,
      price: 34,
      stock: 44,
      weightGrams: 6.5,
      glbUrl: "/models/cam-analog.glb",
      posterUrl: "/posters/cam-analog.png",
      specsJson: JSON.stringify({
        sensor: "1/1.8-inch HDR Starlight",
        fov: "165 deg",
        recording: "1200TVL Analog PAL/NTSC",
        widthMm: 19,
      }),
      compatibilityJson: JSON.stringify({
        cameraWidthMm: 19,
        systemType: "ANALOG",
        cameraResolution: "1200TVL Analog",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "cam-gimbal-mini-2axis",
      name: "StabilAir 28mm 2-Axis 4K Gimbal Pod",
      type: "CAMERA_GIMBAL" as const,
      price: 215,
      stock: 9,
      weightGrams: 54.0,
      glbUrl: "/models/cam-gimbal.glb",
      posterUrl: "/posters/cam-gimbal.png",
      specsJson: JSON.stringify({
        sensor: "1/1.3-inch 48MP CMOS",
        stabilization: "2-Axis Brushless Pitch/Roll",
        recording: "4K 60fps Log",
        widthMm: 28,
      }),
      compatibilityJson: JSON.stringify({
        cameraWidthMm: 28,
        systemType: "GIMBAL_4K",
        cameraResolution: "4K / 60fps Stabilized",
      }),
      hotspotsJson: JSON.stringify([]),
    },

    // VTX_RECEIVER (4)
    {
      slug: "vtx-o3-air-link",
      name: "O3 Digital Air Unit + ELRS 2.4GHz Diversity",
      type: "VTX_RECEIVER" as const,
      price: 169,
      stock: 20,
      weightGrams: 34.0,
      glbUrl: "/models/vtx-digital.glb",
      posterUrl: "/posters/vtx-digital.png",
      specsJson: JSON.stringify({
        videoLink: "1080p/100fps 50Mbps",
        controlLink: "ELRS 2.4GHz True Diversity",
        maxPower: "1200mW",
        onboardStorage: "20GB",
      }),
      compatibilityJson: JSON.stringify({
        vtxProtocol: "O3_DIGITAL",
        maxOutputMw: 1200,
        rxProtocol: "ELRS 2.4GHz",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "vtx-hdzero-freestyle-v2",
      name: "HDZero Freestyle V2 + ELRS Race RX",
      type: "VTX_RECEIVER" as const,
      price: 118,
      stock: 27,
      weightGrams: 24.5,
      glbUrl: "/models/vtx-digital.glb",
      posterUrl: "/posters/vtx-digital.png",
      specsJson: JSON.stringify({
        videoLink: "Fixed 3.3ms 720p/1080p",
        controlLink: "ELRS 2.4GHz 1000Hz",
        maxPower: "1000mW",
      }),
      compatibilityJson: JSON.stringify({
        vtxProtocol: "HDZERO",
        maxOutputMw: 1000,
        rxProtocol: "ELRS 2.4GHz",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "vtx-gemini-longrange-tx",
      name: "Horizon 1.6W Analog VTX + Gemini 900/2.4 RX",
      type: "VTX_RECEIVER" as const,
      price: 84,
      stock: 19,
      weightGrams: 22.0,
      glbUrl: "/models/vtx-analog.glb",
      posterUrl: "/posters/vtx-analog.png",
      specsJson: JSON.stringify({
        videoLink: "5.8GHz 40ch SmartAudio",
        controlLink: "ELRS Gemini Dual-Band",
        maxPower: "1600mW",
      }),
      compatibilityJson: JSON.stringify({
        vtxProtocol: "ANALOG_58",
        maxOutputMw: 1600,
        rxProtocol: "ELRS 900/2.4 Gemini",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "vtx-race-200mw-nano",
      name: "Stratos 200mW Race VTX + Ceramic ELRS RX",
      type: "VTX_RECEIVER" as const,
      price: 62,
      stock: 41,
      weightGrams: 9.8,
      glbUrl: "/models/vtx-analog.glb",
      posterUrl: "/posters/vtx-analog.png",
      specsJson: JSON.stringify({
        videoLink: "25/200mW PitMode Race Band",
        controlLink: "ELRS 2.4GHz Ceramic",
        maxPower: "200mW",
      }),
      compatibilityJson: JSON.stringify({
        vtxProtocol: "ANALOG_58",
        maxOutputMw: 200,
        rxProtocol: "ELRS 2.4GHz",
      }),
      hotspotsJson: JSON.stringify([]),
    },

    // BATTERIES (4)
    {
      slug: "bat-6s-1300-130c-lipo",
      name: "VoltCore 6S 1300mAh 130C Freestyle LiPo",
      type: "BATTERY" as const,
      price: 36,
      stock: 50,
      weightGrams: 206,
      glbUrl: "/models/battery-6s.glb",
      posterUrl: "/posters/battery-6s.png",
      specsJson: JSON.stringify({
        voltage: "22.2V (6S)",
        capacity: "1300mAh",
        discharge: "130C",
        connector: "XT60",
      }),
      compatibilityJson: JSON.stringify({
        batteryCellsS: 6,
        capacityMah: 1300,
        cRating: 130,
        connector: "XT60",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "bat-4s-1500-120c-lipo",
      name: "VoltCore 4S 1500mAh 120C LiPo",
      type: "BATTERY" as const,
      price: 28,
      stock: 45,
      weightGrams: 164,
      glbUrl: "/models/battery-4s.glb",
      posterUrl: "/posters/battery-4s.png",
      specsJson: JSON.stringify({
        voltage: "14.8V (4S)",
        capacity: "1500mAh",
        discharge: "120C",
        connector: "XT60",
      }),
      compatibilityJson: JSON.stringify({
        batteryCellsS: 4,
        capacityMah: 1500,
        cRating: 120,
        connector: "XT60",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "bat-6s-4000-liion",
      name: "EnduroPack 6S 4000mAh 21700 Li-Ion",
      type: "BATTERY" as const,
      price: 74,
      stock: 20,
      weightGrams: 418,
      glbUrl: "/models/battery-liion.glb",
      posterUrl: "/posters/battery-liion.png",
      specsJson: JSON.stringify({
        voltage: "21.6V (6S)",
        capacity: "4000mAh",
        discharge: "45A Continuous",
        connector: "XT60",
      }),
      compatibilityJson: JSON.stringify({
        batteryCellsS: 6,
        capacityMah: 4000,
        cRating: 12,
        connector: "XT60",
      }),
      hotspotsJson: JSON.stringify([]),
    },
    {
      slug: "bat-4s-850-cinewhoop",
      name: "LiteCell 4S 850mAh 95C Cinewhoop LiPo",
      type: "BATTERY" as const,
      price: 21,
      stock: 60,
      weightGrams: 92,
      glbUrl: "/models/battery-4s.glb",
      posterUrl: "/posters/battery-4s.png",
      specsJson: JSON.stringify({
        voltage: "14.8V (4S)",
        capacity: "850mAh",
        discharge: "95C",
        connector: "XT30",
      }),
      compatibilityJson: JSON.stringify({
        batteryCellsS: 4,
        capacityMah: 850,
        cRating: 95,
        connector: "XT30",
      }),
      hotspotsJson: JSON.stringify([]),
    },
  ];

  const componentMap = new Map<string, (typeof componentSeedData)[number] & { id: number }>();
  for (const c of componentSeedData) {
    const existing = db
      .select()
      .from(components)
      .where(eq(components.slug, c.slug))
      .get();
    if (!existing) {
      const inserted = db
        .insert(components)
        .values(c)
        .returning({ id: components.id })
        .get();
      componentMap.set(c.slug, { ...c, id: inserted.id });
    } else {
      db.update(components).set(c).where(eq(components.id, existing.id)).run();
      componentMap.set(c.slug, { ...c, id: existing.id });
    }
  }

  // 4. Seed Sample Custom Build for Demo Pilot (idempotent)
  const existingBuilds = db
    .select()
    .from(customBuilds)
    .where(eq(customBuilds.userId, pilotId))
    .all();

  let demoBuildId: number | null = existingBuilds[0]?.id ?? null;

  if (existingBuilds.length === 0) {
    const f = componentMap.get("frame-apex-x5-carbon")!;
    const m = componentMap.get("motor-t2306-1950kv")!;
    const p = componentMap.get("prop-5143-triblade")!;
    const s = componentMap.get("stack-f722-60a-pro")!;
    const cam = componentMap.get("cam-o3-4k-module")!;
    const vtx = componentMap.get("vtx-o3-air-link")!;
    const bat = componentMap.get("bat-6s-1300-130c-lipo")!;

    const report = evaluateBuildTelemetry({
      frame: { ...f, compatibility: parseCompatibility(f.compatibilityJson) },
      motor: { ...m, compatibility: parseCompatibility(m.compatibilityJson) },
      propeller: { ...p, compatibility: parseCompatibility(p.compatibilityJson) },
      stack: { ...s, compatibility: parseCompatibility(s.compatibilityJson) },
      camera: { ...cam, compatibility: parseCompatibility(cam.compatibilityJson) },
      vtx: { ...vtx, compatibility: parseCompatibility(vtx.compatibilityJson) },
      battery: { ...bat, compatibility: parseCompatibility(bat.compatibilityJson) },
    });

    const insertedBuild = db
      .insert(customBuilds)
      .values({
        userId: pilotId,
        name: "Apex X5 O3 Freestyle Spec",
        frameId: f.id,
        motorId: m.id,
        propellerId: p.id,
        stackId: s.id,
        cameraId: cam.id,
        vtxId: vtx.id,
        batteryId: bat.id,
        totalWeightGrams: report.totalWeightGrams,
        estimatedThrustGrams: report.estimatedThrustGrams,
        thrustToWeightRatio: report.thrustToWeightRatio,
        estimatedFlightMins: report.estimatedFlightMins,
        totalPrice: report.totalPrice,
      })
      .returning({ id: customBuilds.id })
      .get();
    demoBuildId = insertedBuild.id;
  }

  // 5. Seed Sample Orders (idempotent via orderNumber)
  const sampleOrderNum = "AF-2026-1042";
  const existingOrder = db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, sampleOrderNum))
    .get();

  if (!existingOrder) {
    const apexDrone = db
      .select()
      .from(drones)
      .where(eq(drones.slug, "apex-x5-pro"))
      .get();

    const ord = db
      .insert(orders)
      .values({
        userId: pilotId,
        orderNumber: sampleOrderNum,
        status: "ASSEMBLING",
        totalAmount: 767,
        shippingAddressJson: JSON.stringify({
          fullName: "Marcus Chen",
          street: "1180 Ridgecrest Blvd",
          city: "Boulder",
          state: "CO",
          postalCode: "80302",
          country: "United States",
          phone: "+1-303-555-0198",
        }),
        paymentMethod: "Corporate Card •••• 4242",
      })
      .returning({ id: orders.id })
      .get();

    if (apexDrone) {
      db.insert(orderItems)
        .values({
          orderId: ord.id,
          droneId: apexDrone.id,
          itemType: "DRONE",
          nameSnapshot: apexDrone.name,
          assemblyOption: "RTF Bench-Tested",
          unitPrice: apexDrone.price,
          quantity: 1,
        })
        .run();
    }

    const frameItem = componentMap.get("frame-apex-x5-carbon");
    if (frameItem) {
      db.insert(orderItems)
        .values({
          orderId: ord.id,
          componentId: frameItem.id,
          itemType: "COMPONENT",
          nameSnapshot: frameItem.name,
          assemblyOption: "Spare Part",
          unitPrice: frameItem.price,
          quantity: 1,
        })
        .run();
    }
  }

  const secondOrderNum = "AF-2026-1019";
  const existingOrder2 = db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, secondOrderNum))
    .get();

  if (!existingOrder2 && demoBuildId) {
    const buildRow = db
      .select()
      .from(customBuilds)
      .where(eq(customBuilds.id, demoBuildId))
      .get();

    if (buildRow) {
      const ord2 = db
        .insert(orders)
        .values({
          userId: pilotId,
          orderNumber: secondOrderNum,
          status: "DELIVERED",
          totalAmount: buildRow.totalPrice + 89,
          shippingAddressJson: JSON.stringify({
            fullName: "Marcus Chen",
            street: "1180 Ridgecrest Blvd",
            city: "Boulder",
            state: "CO",
            postalCode: "80302",
            country: "United States",
            phone: "+1-303-555-0198",
          }),
          paymentMethod: "Stripe Demo •••• 8819",
        })
        .returning({ id: orders.id })
        .get();

      db.insert(orderItems)
        .values({
          orderId: ord2.id,
          customBuildId: buildRow.id,
          itemType: "CUSTOM_BUILD",
          nameSnapshot: `${buildRow.name} (Pre-Assembled & Bench-Tested)`,
          assemblyOption: "Pre-Assembled & Bench-Tested",
          unitPrice: buildRow.totalPrice + 89,
          quantity: 1,
        })
        .run();
    }
  }

  // 6. Seed Contact Messages (idempotent)
  const existingMsgs = db.select().from(contactMessages).all();
  if (existingMsgs.length === 0) {
    db.insert(contactMessages)
      .values([
        {
          userId: pilotId,
          name: "Marcus Chen",
          email: pilotEmail,
          subject: "Custom Build Consultation — High-Altitude Alpine Filming",
          message:
            "Looking to configure a 7-inch rig for 3,800m elevation passes in Colorado. Should I step up to 7.5-inch bi-blades with the 1300KV motors?",
          status: "IN_PROGRESS",
          adminReply:
            "Hi Marcus — at 3,800m air density drops ~30%. Pair the Horizon LR7 frame with 2806.5 1300KV motors and 7.0x4.0 bi-blades on 6S 4000mAh Li-Ion for optimal hover reserve.",
        },
        {
          userId: null,
          name: "Dr. Sarah Lindqvist",
          email: "s.lindqvist@nordic-agrotech.example",
          subject: "Bulk/Industrial Order — 6x AgriSurvey M600 Units",
          message:
            "Our research cooperative needs 6 calibrated AgriSurvey M600 platforms with RTK base stations for spring canopy mapping. Please advise lead time.",
          status: "NEW",
          adminReply: null,
        },
      ])
      .run();
  }

  console.log(
    `Seed complete: ${droneSeedData.length} drones, ${componentSeedData.length} components, 2 users (admin & pilot), sample builds, orders, and support messages.`
  );
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
