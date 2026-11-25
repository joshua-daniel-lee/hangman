# Supersede In-App Code Drawers with a Pure Phaser Light-Mode Zookeeper Game UI

Status: accepted (supersedes UI drawer provisions of ADR-0001 and ADR-0002)

While v1 surfaced live SQL queries (Database X-Ray) and side-by-side Pseudocode drawers in React next to a stick-figure canvas, v2 removes all code and developer chrome from the UI so elementary players experience a cohesive, bright Light Mode game in Lagoon Teal and Strawberry Pink. Phaser 3 now drives the full game flow (Start Screen, Single Player & Pass-and-Play Multiplayer Lobby with Animal Avatars, Zookeeper Round stage with prominent Category banners, Auto-Hints, procedural Web Audio music/SFX, and Match Winner celebrations), while React provides only thin accessible form modals (player/avatar entry and Start Screen Word Workshop). PostgreSQL portability (`DATABASE_URL` across Docker + `pgweb` and Supabase) and standalone `docs/pseudocode/` files remain intact behind the scenes.
