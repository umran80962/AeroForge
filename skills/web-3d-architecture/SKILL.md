---
name: web-3d-architecture
description: Design and build web-based 3D architecture and building visualizations, including walkthroughs, BIM/IFC viewers, product-in-space scenes, city/site maps, and point clouds.
---

# Web 3D Architecture

Use whenever the user mentions 3D architecture, BIM, IFC, building models, floor plans in 3D, architectural walkthroughs, digital twins, Three.js, react-three-fiber, CesiumJS, or 3D on a website, including requests about code structure or asset pipelines.

## Choose the stack by use case

| Need | Use |
| --- | --- |
| Custom scene or walkthrough in a site | Three.js, or react-three-fiber + drei for React |
| View/query IFC (BIM) files in a browser | That Open `engine_web-ifc` (parser) + `engine_components` |
| City/terrain/geospatial scale | CesiumJS (3D Tiles) |
| Huge point clouds (scans) | Potree |
| BIM data exchange/versioning | Speckle |
| Authoring and cleanup | Blender, export glTF/GLB |

`web-ifc-three` and `web-ifc-viewer` are deprecated by their maintainers; use the That Open Components libraries instead.

## Pipeline

1. **Source:** Revit/ArchiCAD/Blender/SketchUp -> export IFC or glTF.
2. **Clean:** Apply transforms, correct units (meters) and origin, remove hidden/duplicate geometry, and merge by material.
3. **Optimize:** Use Draco or Meshopt geometry, KTX2 textures, instancing for repeated parts, LODs for large scenes, and baked lighting/AO for static interiors.
4. **Load:** Use `GLTFLoader` with `DRACOLoader`/`KTX2Loader`, or the IFC components.
5. **Structure the scene:** Separate scene setup, asset loading, camera controls, interaction/picking, UI overlay, and render loop. Keep state outside the render loop.
6. **Ship:** Lazy-load the 3D canvas, show a poster image and progress, provide a non-3D fallback, and test on mid-range mobile.

## Code architecture rules

- Use one renderer and one animation loop; dispose of geometries, materials, and textures on unmount.
- Render on demand (`frameloop="demand"` in r3f) for static architectural scenes to save battery.
- Cap pixel ratio (`Math.min(devicePixelRatio, 2)`), use shadow maps sparingly, and prefer baked lighting.
- Use orbit controls for exteriors; first-person/pointer-lock or teleport hotspots for interiors. Clamp bounds to avoid clipping.
- Use raycasting with a BVH (`three-mesh-bvh`) for picking in large models.
- Provide keyboard camera controls, a reduced-motion mode, and text alternatives for key information.
- Performance targets: aim for 60 fps desktop / 30+ fps mobile, under ~200 draw calls where possible, and monitor triangle count.

## Sources

- Three.js docs: https://threejs.org/docs/
- react-three-fiber: https://r3f.docs.pmnd.rs/
- drei helpers: https://drei.docs.pmnd.rs/
- That Open web-ifc: https://github.com/ThatOpen/engine_web-ifc
- That Open Components: https://github.com/ThatOpen/engine_components
- CesiumJS: https://cesium.com/platform/cesiumjs/
- Potree: https://potree.github.io/
- Speckle: https://speckle.systems/
- glTF Transform: https://gltf-transform.dev/
- three-mesh-bvh: https://github.com/gkjohnson/three-mesh-bvh
- Blender glTF export: https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html
