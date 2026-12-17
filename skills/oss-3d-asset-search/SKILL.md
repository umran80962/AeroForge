---
name: oss-3d-asset-search
description: Find free and open-source 3D models, textures, HDRIs, scenes, and libraries for Three.js, Blender, games, or websites, and verify each asset's license.
---

# Open-Source 3D Asset Search

Use whenever the user asks for 3D assets, glTF/GLB/FBX/OBJ models, PBR textures, HDRI lighting, architecture or furniture models, or open-source 3D resources, including when licensing is not mentioned.

## Workflow

1. Clarify only missing requirements: use case (web/Three.js, Blender, game, render), target format (prefer GLB/glTF for web), commercial use, polycount/size budget, and style.
2. Search the sources below with short, specific queries (for example, "low poly modern house glb CC0").
3. Fetch each asset page to confirm its license; never rely on search snippets.
4. For each candidate, return its name, direct link, format(s), license, author, required attribution text, approximate size/polycount, and fit notes.
5. Flag licensing risks. If the license is unclear, say so and do not recommend it for commercial use.

## License rules

- **CC0 / public domain:** Safe for any use; credit is optional.
- **CC-BY:** Commercial use is allowed; attribution is required. Provide the exact credit line.
- **CC-BY-SA:** Derivatives must stay under the same license; warn the user.
- **CC-BY-NC / NC-ND:** Not for commercial or modified use; warn the user.
- Check the license per asset, not just per aggregator site.

## Sources

### CC0 libraries

- Poly Haven (HDRIs, PBR textures, models; CC0): https://polyhaven.com/
  - License: https://polyhaven.com/license
  - FAQ: https://docs.polyhaven.com/en/faq
- ambientCG (CC0 PBR materials): https://ambientcg.com/
- Kenney (CC0 game and low-poly packs): https://kenney.nl/assets
- Quaternius (CC0 stylized models): https://quaternius.com/

### Mixed-license; filter and verify each asset

- Sketchfab: https://sketchfab.com/features/download
- Smithsonian 3D (open access): https://3d.si.edu/
- NASA 3D resources: https://nasa3d.arc.nasa.gov/

### Reference, test models, and tooling

- Khronos glTF Sample Assets: https://github.com/KhronosGroup/glTF-Sample-Assets
- Three.js examples and models: https://threejs.org/examples/
- Blender: https://www.blender.org/
- glTF Transform: https://gltf-transform.dev/

### Architecture-oriented

- That Open web-ifc sample/test files: https://github.com/ThatOpen/engine_web-ifc
- OSM Buildings / Cesium OSM: https://cesium.com/platform/cesiumjs/
- 3D Warehouse and BIM libraries often have restrictive terms; always check.

## Web-readiness checklist

- Prefer GLB; keep a hero model under about 5 MB.
- Keep textures at or below 2K unless needed.
- Use Draco or Meshopt compression, KTX2 textures, a single material where possible, and correct scale and origin.
