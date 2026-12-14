# Room Engine 2.0 — migration build

- Runtime uses one losslessly gzip-compressed GLB (31 scene nodes, 41 reusable templates, 4984296 raw bytes, 829485 compressed bytes). No runtime geometry chunks or source conversion. Original chunks retained for reproducible offline build; `node tools/build-room.mjs --raw` exports editable raw GLB.
- Static collisions, pick volumes and interaction labels moved into assets/room01.json. Runtime math, exact BVH picking, NPC route search, character posing, rigid-body creation, inventory helpers and step-sound generation moved into separate modules. game.js still coordinates stateful gameplay, including destruction, trading, controls, save restoration and the legacy fallback.
- Three.js PBR with shadow throttling, held-object layer switching, wall damage tint, actual renderer status. Existing character meshes and motion are migrated, not new skinned Blender assets.
- Existing save schema migration and developer tools retained; service worker caches local dependencies and the compressed asset.
- Exact indexed vertex attribute parity checked for all 72 nodes. Browser/mobile graphics testing and recording/baking/skinned model authoring remain open. Master remains 1.9.

## Validation
The migration was exercised using the committed compressed GLB and real Cannon.js: 28 gameplay/bootstrap checks passed (including save migration). The Three.js adapter separately passed 8 CPU-side scene/material/held-item/shadow scheduling checks using a mock renderer. GPU shaders, actual pixels, audio playback and phone performance have not been verified. A Node gameplay harness is included: `node tools/test-room.mjs` (Node 18+, no npm install).

## 2.0.1 Lighting & Materials
New procedural PBR surface and lighting modules. Analytic static AO (not lightmaps), platform joints, filtered material detail and high-quality micro normals; procedural sky environment, desk spotlight and medium/high lamp shadows, screen fill, day/night viewmodel lighting. Actor poses and held-object transitions trigger scheduled shadow refresh. GLB and gameplay are unchanged. Versioned resource URLs and offline cache. Real GPU/mobile testing still required. See [PROJECT_KNOWLEDGE.md](PROJECT_KNOWLEDGE.md).

Validation for 2.0.1: 29/29 gameplay/bootstrap/version checks with real Cannon.js and GLB; 18/18 CPU-side Three.js checks, including shader injection into actual r160 templates, environment, lights, shadow scheduling, AO and cache version. No real GPU shader compilation, visual output, audio or mobile FPS validation. User confirmed 2.0 migration worked before this patch.

2.0.2: shared map NPC anchor; night fill and material readability. Night patrol/rest behavior retained. Visual verification pending.

2.0.3: procedural weighted skinned characters in PBR world pass; original solver and first-person parts retained. No authored Blender model or external animations yet.

2.0.4: five replacement meshes in assets/detail.glb.gz, merge by stable IDs; procedural sound update and optional audio manifest. No new collider topology, recorded audio, general glTF importer or baked lighting. Tests must use merged asset.

Candidate validation: 44/44 gameplay and data checks, 18/18 CPU Three.js adapter checks. Final compressed detail asset: 101158 bytes, 787752 raw; canonical bind pose used for both actors. GPU, audio listening and mobile FPS unverified. Local Chromium cannot resolve GitHub.
