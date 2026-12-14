# Room / V1.0

Браузерный 3D-прототип, WebGL 2. Windows / Android / iOS.

## Запуск

WASD — движение, мышь — обзор, E — действие, Shift — бег, Space — прыжок, T — время суток. На телефоне сенсорные кнопки.

Геометрия разделена на 13 частей в geometry/ и собирается loader.js. Не запечённое освещение Cycles: геометрия воссоздана по исходному Python-скрипту. Рендеринг на реальных устройствах не проверен. Для офлайн-режима предусмотрен service worker после первой успешной загрузки по HTTPS


## Изменения 1.1 (тестовый коммит)
- Физические клавиши WASD/ЦФЫВ, стрелки, E/У и Q/Й; ЛКМ — действие, ПКМ — положить книгу, СКМ — прыжок, P/З или Esc — пауза.
- Отдельное меню настроек: графика по умолчанию High на всех устройствах, чувствительность, время суток, полный экран.
- Коллизии стен, кровати, стола, кресла, шкафа, створок и положенной на пол книги; движения ограничены приближёнными коллайдерами.
- Можно сесть, лечь, открыть шкаф с анимированными створками, взять книгу и положить её на стол или пол. Предметы не используют полноценный физический движок.
- Исправлена обработка указателя и кэширование обновлений. Если Pointer Lock запрещён браузером, обзор работает без удержания кнопки, но ограничен границами окна.


## Physics & body update 1.2
- RMB: throw held book; Q: release it; mobile equivalents. Substepped gravity, approximate rotating-box collisions, rebound, friction and rest against room furniture. Not a full rigid-body physics engine.
- Rebuilt book stack to avoid coplanar overlapping geometry.
- Jump onto the mattress, land and walk on it; E sits on bed in daylight or sleeps at night. F sleeps near bed at night. X sits on floor, C/Ctrl crouches, E stands. Sleep transitions to morning.
- Visible articulated first-person arms, hands, legs and shoes; toggle in settings. Side notifications instead of central popups.

Mobile: separate Sit and Crouch buttons. Player can nudge a dropped book with their feet. Mattress support extends to the edge of the player collider, then the player falls to the floor.


## Patch 1.3 — Interaction & Camera
- Exact ray/triangle interaction with BVH acceleration; non-interactive geometry occludes the target. Window opening has a virtual picking plane within the actual aperture (no glass mesh yet).
- V / М or mobile Camera: first/third person. Camera is clipped by scene geometry and can temporarily return to first person in tight spaces.
- Procedurally rigged full stylized body with continuous tapered limbs, clothing, shoes, hands with fingers, head and face; first-person hides head and optionally body.
- C / С toggles sneaking; hold Ctrl to sneak; mobile Sneak toggles. X still sits on floor.
- Room expansion, additional books, blanket and axe/destruction are separate future patches.


## Patch 1.4 — Sandbox
- Fixed visible first-person neck cut and thin lamp ray tolerance (12 mm).
- Animated door and 16 × 12 m outdoor platform, 24 reusable colored foam cubes, R / К to stack on targeted cube or place on surface. Q drops, RMB throws; mobile buttons.
- Pakludosha vendor, 30 initial coins, watermelons cost 5; purchased fruit is a physical carryable object.
- Physics is approximate upright box collision and stacking; no full rigid-body rotation for cubes or fruit. Room books retain existing physics.

- Player collides with props, can nudge floor cubes by walking into them and can jump on a cube. Books also collide with loose sandbox props.


## Patch 1.5 — Room interactions
All three books can be picked up. Blanket: E on blanket or B / И aimed at bed. Axe in wardrobe; LMB (or G / П, mobile Attack) hits window (3), monitor (4) and wall sections (5). Wall damage is staged tint plus removal, not fracture simulation. Player stays on safe walkable area. Items can be thrown over railings and disappear below the platform; reset restores them. Updated entrance casing, platform grid and shadow bias to reduce flickering. Additional books and axe use simplified upright box physics; original book retains rotation. Visual verification on devices still required.

Broken front wall sections no longer block passage onto platform; room side/back edges retain safe player boundaries. Glass blocks loose items until broken.


## Patch 1.6 — Physics & Audio
All movable objects now use one approximate rigid-body solver: mass-dependent throws and pairwise impulses, rotating AABB bounds, gravity, friction, restitution and sleep. Wall sections spawn physical rubble; left-wall picture and back-wall frame/curtains detach. Web Audio procedural spatial sound, surface-dependent steps, impacts, doors, switches and volume control. Not a full OBB/SAT or mesh physics solver; sounds synthesized, not recordings. Existing reset restores items and attachments.

Door trim sections and the entrance door detach with their respective supports. Door mass 12 kg; large detached fixtures cannot be carried. Some rubble falls inward and some off the platform. Audio has a noise/tone mixer and a 22-voice limit.


## Patch 1.7 — Inventory & Survival
- Vendored Cannon.js 0.6.2 (MIT, original license in vendor/cannon.min.js); SAP broadphase, oriented box and sphere contacts, quaternion rotation and native sleep; no forced orientation snapping. Existing furniture colliders remain approximations. Reuses BVH for identical geometry; caps shadow refresh to 30 Hz during motion.
- Curtains and rod isolated by material and geometry, fall separately with rear wall. Footsteps generated from short heel/toe filtered noise samples, no pitched oscillator; device listening required.
- Five quick slots and ten backpack slots, I opens inventory, 1–5 / wheel select, backpack click swaps with selected quick slot. Stored objects are absent from physics. H eats held watermelon (+25 HP). Health, falls, moving-object damage, death and respawn retaining world and inventory. Jump over rails to fall into void. Q/RMB still drop/throw; R still places cubes.

Foam friction reduced and throws strengthened for easier tower collapse; contact wake-up for nearby stacked cubes. Independent footstep volume. Backpack pickups do not change the selected quick slot.


## Patch 1.7.1 — Polish
Context actions (E, Tab alternatives, LMB use held item); short prompts near crosshair and no routine confirmations. SVG item icons, drag-and-drop slots; pickups fill quick slots only. Eating animation 1.35s. Player support includes rails and loose props; step-up, outdoor crouch fix, fixed shoulder camera. Closed limb meshes and separate first-person lower body/forearms. Roof collapses into six physical panels if support walls are lost. Curtains use damped thin bodies. Moving surfaces avoid stale self-shadow and local-space textures reduce swimming. Browser visual checks still needed.


## Patch 1.8 — NPC & World
Stable first-person viewmodel independent of physics release position; safe release search, no collision-driven zoom. Separate legs and held-item arms; R places cubes and X sits/stands, E uses a single contextual action, no Tab. E eats watermelon even at full health; folded blanket must be spread before sleeping. Surface-specific steps use actual contact. Rounded foam meshes, material details, mesh-derived cached PNG inventory previews. NPC animated walking, platform grid BFS, obstacle avoidance, follow/dialogue, day trade/evening patrol/night rest, stock and resale. Ten-minute day/night cycle with smooth light transition; manual time controls remain in settings. Geometry still loaded from 13 source chunks; migration to a compact scene format is deferred to 2.0.


## Patch 1.9 — Engine Tools
- First-person body off by default; optional legs without pelvis, held hands remain. Narrower shoes, corrected forward toe shape, wider stance and smoothed NPC gait.
- Left click places held books on clear horizontal support, using raycast and collision checks.
- F2 developer console (whitelisted commands only), F3 timing HUD, F4 collision wireframes from actual Cannon shapes plus player/NPC approximations, F6 independent camera (world simulation frozen). CPU timing is not GPU timing. Draw calls and submitted triangles include shadow passes.
- Manual localStorage save/load, schema 1: positions, physical state, destroyed geometry, inventory, time, NPC and player. Save is local to browser/origin; no cross-device sync.
- See docs/ENGINE_2_PLAN.md for migration contract.


## Engine 2.0 preview
See [migration status](docs/ENGINE_2_STATUS.md). Run `node tools/build-room.mjs` then use the usual HTTP server. 1.9 remains the baseline.


### Engine 2.0 migration build
The browser now reads `assets/room.glb.gz` and `assets/room01.json`. Run `python -m http.server 8000`; no Node or build step required to play. `node tools/build-room.mjs --raw` rebuilds the scene and exports a raw GLB for DCC inspection. The old geometry chunks are build inputs only. See [migration status](docs/ENGINE_2_STATUS.md).

Run `node tools/test-room.mjs` for a headless gameplay regression test (mock graphics). The renderer name is shown in the HUD. For visual comparison use `?renderer=legacy`.

### 2.0.1 Lighting & Materials
See [project knowledge and version history](docs/PROJECT_KNOWLEDGE.md). The HUD and F3 identify 2.0.1; the graphics presets affect detail and lamp shadows. The procedural environment and AO are not baked illumination.

### 2.0.2–2.0.4
NPC anchor, night lighting, procedural skinned world characters, detailed replacement asset GLB and updated synthesized footsteps. `node tools/build-detail.mjs` regenerates `assets/detail.glb.gz` (`--raw` also exports GLB); existing `build-room.mjs` regenerates the base asset. `tools/test-room.mjs` uses both. See `docs/PROJECT_KNOWLEDGE.md`.

`node tools/test-render.mjs` checks CPU skinning and shader templates using real Three.js, not GPU pixels.
