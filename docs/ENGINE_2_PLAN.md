# Room 2.0 migration plan

Keep 1.9 as the compatibility baseline. Do not mix migration with feature additions.

## Assets
Use Blender -> glTF 2.0 / GLB, meters, Y-up at runtime, named nodes and stable IDs. Export one room GLB with distinct nodes for walls, roof, doors, furniture and attachments. Use glTF PBR materials, baked ambient occlusion/lightmaps where practical, and compressed textures only after browser testing. Separate character GLB with skeleton and idle/walk/run/sit/eat clips. Keep explicit collision shapes and attachment links in a scene manifest; visual mesh is not a collider by default. Replace runtime triangle/material splitting and 13 source chunks after parity testing.

## Modules
- asset loader / scene registry, stable object IDs
- renderer (evaluate Three.js WebGLRenderer vs existing renderer, no mandatory WebGPU)
- physics adapter (Cannon baseline; evaluate cannon-es or Rapier separately)
- character controller / animation / camera
- interaction resolver, inventory, survival, world clock and NPC navigation
- audio, UI, versioned save codec, developer diagnostics

## Save contract
Schema 1 (room01) in 1.9 is the reference snapshot. Migrate by stable ID; do not serialize GPU handles, physics pointers or DOM. Include original save export/migration before 2.0 deployment. Restore dynamic bodies and attachments, then slot ownership, then player and NPC. Keep unsupported fields explicit.

## Acceptance
Test inventory drag/drop, safe item placement, all door and furniture interactions, destruction and roof collapse, health/respawn, time, trade/follow, save/load, keyboard both layouts and touch. Measure p95 frame time on Windows, iPhone Safari and Android Chrome using same room and quality presets; debug overlay is CPU submission time, not GPU time. Aim for 30 FPS on mobile, 60 FPS on desktop where hardware supports it. Validate assets visually; mock WebGL is not sufficient. Keep old version playable until parity achieved.
