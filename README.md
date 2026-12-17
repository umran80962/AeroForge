# AeroForge — High-Precision Drone Store & Interactive 3D Custom Configurator

Full-stack e-commerce platform and real-time 3D custom drone configurator built with **Next.js 16 (App Router, TypeScript)**, **SQLite (`better-sqlite3` + Drizzle ORM)**, **`@google/model-viewer` v4.4**, and **React Three Fiber**.

## Quick Start

```bash
npm install && npm run db:push && npm run db:seed && npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Credentials

- **Admin (`ADMIN`)**: `admin@aeroforge.io` / `AeroAdmin2026!`
- **Pilot (`USER`)**: `pilot@aeroforge.io` / `AeroPilot2026!`

## Environment Variables (`.env.example`)

- `DATABASE_URL` — Path to SQLite database (default `./data/aeroforge.db`, WAL + foreign keys enabled).
- `AUTH_SECRET` — HMAC secret for HTTP-only signed session cookies.
- `OPENAI_API_KEY` / `GEMINI_API_KEY` — Optional external LLM keys for `/api/chat`. When unset, the AI Drone Advisor runs a deterministic local catalog + engineering rule engine.

## Scripts

- `npm run dev` — Start Next.js development server.
- `npm run build` — Production build.
- `npm run typecheck` — Run `tsc --noEmit`.
- `npm run db:push` — Push Drizzle schema to SQLite.
- `npm run db:seed` — Idempotently seed 10 RTF drones, 28 modular components, users, orders, and builds.
- `npm run models:generate` — Regenerate procedural PBR `.glb` models (with embedded `mount_motor_1..4`, `mount_stack`, `mount_cam`, `mount_vtx`, `mount_battery` sockets) and studio SVG posters.

## Core Routes

- `/` — Storefront hero with interactive 3D flagship `@google/model-viewer` stage and quick camera presets.
- `/drones` & `/drones/[slug]` — Filterable RTF catalog and 3D Product Inspector with clickable hotspots and compatible spare parts.
- `/components` & `/components/[slug]` — Modular parts catalog and 3D Component Inspector.
- `/builder` — Split-screen React Three Fiber 3D Custom Configurator with dynamic `.glb` socket snapping, exploded view, live AUW/Thrust/TWR/Flight-Time telemetry, and hard/soft compatibility checks.
- `/cart`, `/checkout`, `/account` — Unified cart, atomic SQLite transactional checkout with stock decrement, order timelines, and saved custom builds.
- `/advisor` & global drawer — Streaming AI Drone Advisor with live SQLite catalog recommendations and 1-click "Load Build in 3D Configurator".
- `/contact` — Support inquiry form, FAQ accordion, and live order lookup (`AF-2026-1042`).
- `/admin` — RBAC-protected operations console with KPIs, Drones/Components CRUD, `.glb` & poster upload to `public/uploads/models/`, visual 3D hotspot XYZ placer, order status management, and support inbox.

## Open-Source 3D Asset Attribution

- **X500 Quadcopter, EAMS Hexacopter & Airfoil Propeller (`public/models/oss/`)**: Adapted from [`hakoniwalab/hakoniwa-threejs-drone`](https://github.com/hakoniwalab/hakoniwa-threejs-drone) under the **MIT License**.
- **Commercial Quadcopter (`public/models/oss/amv-drone.glb`)**: Adapted from [`amvlab/aircraft-models`](https://github.com/amvlab/aircraft-models) under **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/); normalized scale and pivot for studio inspection.
- **Studio Lighting HDRI (`public/hdri/studio.hdr`)**: `studio_small_09` from [Poly Haven](https://polyhaven.com/) under **CC0**.


## Project Documentation

**AeroForge Project Report**

[View / Download Project Report](./AeroForge_Project_Report_Updated.docx)
