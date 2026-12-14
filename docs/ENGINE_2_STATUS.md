# Room Engine 2.0 preview

- [x] Separate branch; 1.9 stays intact.
- [x] GLB binary codec and offline conversion; named nodes; no runtime triangle splitting when GLB is supplied. Run `node tools/build-room.mjs` to generate assets/room.glb. Browser can convert and cache the original source if absent.
- [x] Three.js r160 local PBR rendering adapter; legacy fallback (?renderer=legacy); procedural surface grain, soft shadow filtering, lamp, separate viewmodel pass, debug lines.
- [x] Save schema 2 with schema 1 import; JSON export/import; independent storage key.
- [x] Existing simulation retained (Cannon, NPC, inventory, destruction, controls, diagnostics).
- [x] Optional local recorded footstep loading; synthesis fallback. No recordings supplied yet.
- [ ] Commit generated GLB; remove legacy source chunks from production loading after verifying build.
- [ ] Blender authored geometry, named furniture and dedicated colliders; GLB skeleton and animation clips.
- [ ] Split gameplay/physics/character/NPC into independent modules; currently compatibility game.js.
- [ ] Baked indirect light, PBR texture assets, actual recorded sound assets with license provenance.
- [ ] Real browser validation, iOS/Android FPS, visual parity, full regression before promoting to master.

Preview is not a final 2.0 release. Use HTTP server. `node tools/build-room.mjs` is optional for browser fallback but preferred. Original 1.9 saves not overwritten.