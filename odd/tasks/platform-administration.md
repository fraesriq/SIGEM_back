# Platform client administration
Branch: `autenticacion-de-plataformas`, base `8cf9849`. Delivery: ask-on-risk, local only; forecast 350–500 authored lines.
Runner: `node --test`; disposable local MySQL for integration. Budget: up to 60 minutes.

## Specs
- S1. “continua con aquello por favor”: implement the previously discussed “herramienta de línea de comandos como la de MUM para crear y administrar clientes, con permisos, secretos almacenados como hashes y auditoría en MySQL.” Keep the platform/user token boundary intact.
- S2. “verifica si la conexion a la base de datos se encuentra operativa”: the authorized remote operation is only `SELECT 1` with SIGEM's configured MySQL credentials. No remote migrations or writes.
- S3. “ademas ocuoa ODD”: track work, test against isolated state, verify security-sensitive changes independently, and report limits.

## Tasks
- T1 [S2] inline, checked with limitations: project pool configuration rejected JWT configuration; independent TLS connection failed before query (`HANDSHAKE_SSL_ERROR`). No remote data changed.
- T2 [S1,S3] inline, implemented and independently verified locally. Risk: items 1, 2 and 4 (migration, authentication, concurrent rotation). Work-unit commit: `feat(auth): administra clientes de plataforma en MySQL`.

## Log
- L1: continua con aquello por favor y verifica si la conexion a la base de datos se encuentra operativa ademas ocuoa ODD
- L2: User selected “Implementación y conexión”. Never run setup, migrations, or integration tests on the configured remote database. Preserve pre-existing untracked `.atl/` and `.DS_Store`.
- L3: MUM CLI mapped to create/list/rotate/revoke-secret, status changes and scope changes. Preserve env mode by default; MySQL is explicitly selected, without fallback. Both local JWT settings fail validation. No remote migration, plaintext retry or deployment.
- L4: Observed RED (missing CLI and migration) then GREEN (2 focused tests) against disposable local MySQL 8. Test covers concurrent rotation, revocation, permissions, and audit.
- L5: Full local suite passed (6/6). Independent probes confirmed eight ordered audit records, rollback on rejected operations, and unchanged user/platform token boundaries in legacy mode. Added regression checks for exact CLI errors and unchanged database state. No remote deployment or data change.
