import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const POSTERS_DIR = path.join(PUBLIC_DIR, "posters");
const MV_BUNDLE = path.resolve(
  process.cwd(),
  "node_modules",
  "@google",
  "model-viewer",
  "dist",
  "model-viewer.min.js"
);

fs.mkdirSync(POSTERS_DIR, { recursive: true });

// Exact 800x500 (16:10) framing with generous margins so 100% of every model fits inside cards without clipping.
// Bright Precision Studio Silver-Slate cyclorama background gives high contrast to dark carbon-fiber airframes.
const RENDER_TARGETS = [
  // 10 RTF Drones
  { out: "apex-x5-pro.png", glb: "/models/drone-freestyle.glb", orbit: "38deg 62deg 0.54m", target: "0m 0.025m 0m" },
  { out: "vortex-5s-street.png", glb: "/models/drone-freestyle-cyan.glb", orbit: "-42deg 64deg 0.56m", target: "0m 0.025m 0m" },
  { out: "cinehawk-4k-pro.png", glb: "/models/drone-cinema.glb", orbit: "35deg 66deg 0.78m", target: "0m 0.08m 0m" },
  { out: "lumina-cinewhoop-35.png", glb: "/models/drone-whoop.glb", orbit: "38deg 56deg 0.44m", target: "0m 0.02m 0m" },
  { out: "horizon-lr7-explorer.png", glb: "/models/drone-longrange.glb", orbit: "44deg 64deg 0.82m", target: "0m 0.10m 0m" },
  { out: "nomad-4-sub250.png", glb: "/models/drone-sub250.glb", orbit: "-36deg 58deg 0.48m", target: "0m 0.02m 0m" },
  { out: "agrisurvey-m600.png", glb: "/models/drone-industrial.glb", orbit: "36deg 62deg 0.98m", target: "0m 0.11m 0m" },
  { out: "terra-inspect-ip54.png", glb: "/models/drone-utility.glb", orbit: "-38deg 64deg 0.98m", target: "0m 0.11m 0m" },
  { out: "nano-whoop-75.png", glb: "/models/drone-micro75.glb", orbit: "30deg 54deg 0.34m", target: "0m 0.018m 0m" },
  { out: "stratos-r1-pod.png", glb: "/models/drone-racing.glb", orbit: "46deg 64deg 0.52m", target: "0m 0.022m 0m" },

  // 21 Modular Components
  { out: "frame-5inch.png", glb: "/models/frame-5inch.glb", orbit: "40deg 54deg 0.44m", target: "0m 0.012m 0m" },
  { out: "frame-7inch.png", glb: "/models/frame-7inch.glb", orbit: "44deg 62deg 0.56m", target: "0m 0.09m 0m" },
  { out: "frame-race.png", glb: "/models/frame-race.glb", orbit: "36deg 56deg 0.42m", target: "0m 0.015m 0m" },
  { out: "frame-cinewhoop.png", glb: "/models/frame-cinewhoop.glb", orbit: "42deg 52deg 0.38m", target: "0m 0.015m 0m" },

  { out: "motor-2306.png", glb: "/models/motor-2306.glb", orbit: "38deg 64deg 0.092m", target: "0m 0.012m 0m" },
  { out: "motor-2207.png", glb: "/models/motor-2207.glb", orbit: "-38deg 62deg 0.092m", target: "0m 0.012m 0m" },
  { out: "motor-2806.png", glb: "/models/motor-2806.glb", orbit: "42deg 64deg 0.105m", target: "0m 0.013m 0m" },
  { out: "motor-2004.png", glb: "/models/motor-2004.glb", orbit: "35deg 60deg 0.078m", target: "0m 0.009m 0m" },

  { out: "prop-5inch.png", glb: "/models/prop-5inch.glb", orbit: "25deg 42deg 0.22m", target: "0m 0m 0m" },
  { out: "prop-7inch.png", glb: "/models/prop-7inch.glb", orbit: "30deg 42deg 0.29m", target: "0m 0m 0m" },
  { out: "prop-35inch.png", glb: "/models/prop-35inch.glb", orbit: "22deg 42deg 0.15m", target: "0m 0m 0m" },

  { out: "stack-30mm.png", glb: "/models/stack-30mm.glb", orbit: "42deg 56deg 0.125m", target: "0m 0.007m 0m" },
  { out: "stack-20mm.png", glb: "/models/stack-20mm.glb", orbit: "-40deg 54deg 0.10m", target: "0m 0.006m 0m" },

  { out: "cam-hd.png", glb: "/models/cam-hd.glb", orbit: "34deg 68deg 0.095m", target: "0m 0m 0.004m" },
  { out: "cam-analog.png", glb: "/models/cam-analog.glb", orbit: "-34deg 66deg 0.09m", target: "0m 0m 0.004m" },
  { out: "cam-gimbal.png", glb: "/models/cam-gimbal.glb", orbit: "38deg 68deg 0.135m", target: "0m 0.004m 0m" },

  { out: "vtx-digital.png", glb: "/models/vtx-digital.glb", orbit: "44deg 64deg 0.195m", target: "0m 0.03m -0.015m" },
  { out: "vtx-analog.png", glb: "/models/vtx-analog.glb", orbit: "-44deg 64deg 0.195m", target: "0m 0.03m -0.015m" },

  { out: "battery-6s.png", glb: "/models/battery-6s.glb", orbit: "45deg 64deg 0.21m", target: "0m 0.015m -0.01m" },
  { out: "battery-4s.png", glb: "/models/battery-4s.glb", orbit: "-42deg 62deg 0.19m", target: "0m 0.012m -0.01m" },
  { out: "battery-liion.png", glb: "/models/battery-liion.glb", orbit: "45deg 62deg 0.23m", target: "0m 0.018m -0.01m" },
];

function startAssetServer() {
  const mimeMap = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".glb": "model/gltf-binary",
    ".hdr": "application/octet-stream",
    ".png": "image/png",
  };

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    if (reqPath === "/mv.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      fs.createReadStream(MV_BUNDLE).pipe(res);
      return;
    }
    if (reqPath === "/studio.html") {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(`<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <script type="module" src="/mv.js"></script>
  <style>
    html, body { margin: 0; padding: 0; width: 800px; height: 500px; overflow: hidden; background: #e2e8f0; }
    .stage {
      width: 800px; height: 500px; position: relative;
      background: radial-gradient(circle at 50% 42%, #ffffff 0%, #e8eef5 56%, #cbd5e1 100%);
    }
    .pedestal {
      position: absolute; left: 50%; top: 54%; transform: translate(-50%, -50%);
      width: 520px; height: 220px; border-radius: 50%;
      background: radial-gradient(ellipse at center, rgba(15,23,42,0.08) 0%, rgba(15,23,42,0) 70%);
      pointer-events: none;
    }
    model-viewer { width: 800px; height: 500px; display: block; --poster-color: transparent; }
  </style>
</head>
<body>
  <div class="stage" id="stage">
    <div class="pedestal"></div>
    <model-viewer id="mv"
      environment-image="/hdri/studio.hdr"
      tone-mapping="neutral"
      shadow-intensity="1.35"
      shadow-softness="0.9"
      exposure="1.15"
      interaction-prompt="none">
    </model-viewer>
  </div>
</body>
</html>`);
      return;
    }

    const filePath = path.join(PUBLIC_DIR, reqPath);
    if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mimeMap[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function run() {
  const { server, port } = await startAssetServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Studio cyclorama poster renderer listening at ${baseUrl}`);

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: 800, height: 500 },
      deviceScaleFactor: 1,
    });
    await page.goto(`${baseUrl}/studio.html`, { waitUntil: "networkidle" });

    for (const target of RENDER_TARGETS) {
      await page.evaluate(
        ({ glb, orbit, target: camTarget }) => {
          const mv = document.getElementById("mv");
          return new Promise((resolve, reject) => {
            const onLoad = () => {
              mv.removeEventListener("load", onLoad);
              mv.removeEventListener("error", onErr);
              mv.cameraTarget = camTarget;
              mv.cameraOrbit = orbit;
              if (typeof mv.jumpCameraToGoal === "function") {
                mv.jumpCameraToGoal();
              }
              requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 140)));
            };
            const onErr = (e) => {
              mv.removeEventListener("load", onLoad);
              mv.removeEventListener("error", onErr);
              reject(new Error(`Failed loading ${glb}: ${e}`));
            };
            mv.addEventListener("load", onLoad);
            mv.addEventListener("error", onErr);
            mv.src = glb;
          });
        },
        target
      );

      await page.screenshot({
        path: path.join(POSTERS_DIR, target.out),
        type: "png",
      });
      console.log(`Rendered ${target.out}`);
    }

    console.log("All 31 bright studio cyclorama 16:10 PNG renders saved.");
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("Poster render error:", err);
  process.exit(1);
});
