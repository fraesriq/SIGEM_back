# SIGEM-Pyme v2.0 — T2
RF-05 suppliers and RF-09 enterprise products. Backend `develop` at `9aa6b04`, frontend `Develop` at `51ff289`. No T2 commits, publication, Railway access or T3.
Strategy: local review candidate, ask-on-risk for any later publication. Forecast 700–1100 authored changes. Node tests, disposable MySQL, Vitest, typecheck, build and local browser; two-hour budget.

## Specs
- S1: “Consultar proveedores.” “Registrar proveedores.” “Editar datos básicos.” Support “RUT”, “Razón social”, “Datos de contacto opcionales”; validate the Chilean RUT, preserve purchase relations, no deletion or payment-term changes.
- S2: “Consultar el catálogo empresarial.” “Registrar productos.” “Editar productos.” “Mantener código, nombre, categoría, unidad, costo y precio.” “Configurar stock mínimo.” “Conservar el soporte de vencimientos cuando corresponda.” Use the existing tenant catalogue, no auxiliary CRUD.
- S3: “Stock único por negocio.” “No modificar existencias directamente desde el formulario de productos.” No warehouse UI, transfers, new price lists or lot/stock writes. Existing lot expiry remains readable; the product master controls whether expiry applies.
- S4: “Autenticación.” “Revalidación de cuenta.” “Autorización efectiva.” “Aislamiento por empresa.” “Auditoría transaccional.” Reuse T1 and existing permission relations. Duplicate rules per real DDL: empresa/RUT and empresa/código.
- S5: “Compatibilidad del catálogo con el POS existente.” “Ausencia de regresiones de T1.” “Ejecuta pruebas backend, typecheck, pruebas frontend y build.” “Valida los recorridos principales mediante navegador local.”
- S6: “No consultar Railway.” “No modificar .env.” “No iniciar T3.” Local synthetic fixtures from original structural DDL, local-only DEFINER adaptation and migration 003. No T2 commit, push or deployment.

## Tasks
- A — S4/S6, inline: shared disposable schema and existing T1 suite verified; T2 fixtures include migrations 001–003. No commit.
- B — S1/S4/S5, delegated: suppliers, transaction and purchase-link checks complete. Observed RED (404) → GREEN. No commit.
- C — S2/S3/S4/S5, delegated: products/categories, POS, lot/stock checks complete; observed RED (404) → GREEN. No commit.
- D — S1–S6 complete: real HTTP/Chrome, both suites, differential and independent security/contract verification. No commit.

## Log
L1 — Original request:

# SIGEM-Pyme v2.0 — Cierre T1 e implementación T2

## T1 — Cierre técnico

Acepto los resultados de la validación funcional local de T1.

Autorizo realizar los commits locales de T1 en ambos repositorios, sin push.

Antes de realizar los commits:

- Verifica que el candidato coincida con el código validado.
- Confirma que los cuatro archivos locales preexistentes del backend permanezcan fuera del commit.
- Excluye el DDL original, credenciales y artefactos temporales.
- Conserva la migración 003 dentro del candidato.
- Respeta las convenciones de commits de cada repositorio.
- Registra que la validación técnica fue satisfactoria, pero no existe receipt nativo ODD.
- No presentes T1 como aprobada mediante un receipt inexistente.

Registra como pendientes:

- Aplicación controlada de la migración 003.
- Verificación previa de duplicados en el ambiente de destino.
- Revalidación de cuenta activa en /api/alertas.
- Eventos de auditoría correspondientes a entregas posteriores.
- Corrección de TLS para conexiones remotas.
- Preparación del esquema del ambiente dev.

No publiques ni ejecutes migraciones en Railway.

## T2 — Proveedores y productos

Una vez realizados los commits locales de T1, inicia T2.

### Objetivo

Completar RF-05 y RF-09 del alcance funcional v2.0.

### Repositorios

Backend:
- /Applications/MAMP/htdocs/aiep/SIGEM_back
- Rama develop.

Frontend:
- /Applications/MAMP/htdocs/aiep/SIGEM_front
- Rama Develop.

### Fuentes

- SIGEM-Pyme_Alcance_V2_Evaluacion_y_Plan.md
- SIGEM-Pyme_schema.sql
- Código existente.
- Informe ODD de T1.
- Migraciones locales vigentes.

Utiliza el DDL empresarial ya obtenido. No vuelvas a consultar Railway.

## RF-05 — Proveedores

Implementa exclusivamente:

- Consultar proveedores.
- Registrar proveedores.
- Editar datos básicos.

Datos mínimos:

- RUT.
- Razón social.
- Datos de contacto opcionales.

Reglas:

- Validar los datos según el esquema real.
- Validar RUT.
- Evitar duplicados según las restricciones del modelo.
- Mantener aislamiento por empresa.
- Aplicar permisos efectivos.
- Registrar auditoría de las escrituras.
- Preservar las relaciones existentes con compras.

No implementar:

- Portal de proveedores.
- Evaluación comercial.
- Contratos.
- Condiciones financieras avanzadas.
- Eliminación física de proveedores con historial.

## RF-09 — Productos

Implementa exclusivamente:

- Consultar el catálogo empresarial.
- Registrar productos.
- Editar productos.
- Mantener código, nombre, categoría, unidad, costo y precio.
- Configurar stock mínimo.
- Conservar el soporte de vencimientos cuando corresponda.

Utiliza las tablas empresariales producto, categoria y las estructuras relacionadas del DDL real.

No utilices la tabla heredada products como maestro empresarial.

Reutiliza los componentes, formularios, servicios y endpoints existentes.

### Restricciones de inventario

- Stock único por negocio.
- No implementar administración de bodegas.
- No implementar ubicaciones físicas.
- No implementar traspasos.
- No implementar múltiples listas de precios.
- No crear un CRUD independiente de categorías o unidades si pueden reutilizarse los catálogos existentes.
- No modificar existencias directamente desde el formulario de productos.
- Las entradas y ajustes de stock se implementarán en T3.

Si el modelo requiere una bodega lógica, conserva esa estructura interna sin exponer su administración al usuario.

## Integración y seguridad

Reutiliza los controles implementados en T1:

- Autenticación.
- Revalidación de cuenta.
- Autorización efectiva.
- Aislamiento por empresa.
- Auditoría transaccional.

No reconstruyas estos mecanismos.

## Pruebas

Prepara MySQL local desechable utilizando:

- DDL empresarial original.
- Adaptaciones locales de DEFINER ya verificadas.
- Migraciones vigentes, incluida 003.
- Datos sintéticos.

Acredita:

1. Alta y edición persistente de proveedores.
2. Alta y edición persistente de productos.
3. Validaciones de datos.
4. Prevención de duplicados.
5. Aislamiento entre empresas.
6. Rechazo de operaciones no autorizadas.
7. Auditoría de escrituras.
8. Compatibilidad del catálogo con el POS existente.
9. Ausencia de modificaciones indebidas de stock.
10. Ausencia de regresiones de T1.

Ejecuta pruebas backend, typecheck, pruebas frontend y build.

Valida los recorridos principales mediante navegador local.

## Metodología

Utiliza Gentle-AI con ODD vigente.

No utilices SDD.

Trabaja con cambios acotados y resultados verificables.

No amplíes el alcance.

No abras ciclos innecesarios de revisión o recuperación.

## Restricciones

- No consultar Railway.
- No modificar .env.
- No ejecutar migraciones remotas.
- No realizar despliegues.
- No modificar QA ni main.
- No realizar push.
- No eliminar tablas existentes.
- No implementar funcionalidades excluidas.
- No iniciar T3.
- No fabricar receipts.

## Entregable

Informa:

- Hashes de los commits locales de T1.
- Archivos modificados en T2.
- Endpoints implementados.
- Migraciones adicionales, si fueran necesarias.
- Cumplimiento de RF-05 y RF-09.
- Resultados de pruebas.
- Validación de navegador.
- Brechas restantes.
- Dictamen ODD.
- Aptitud para commit.

Finaliza T2 y espera autorización.

L2 — Both T1 staged trees matched the actual local commits after rerunning backend 31/31, frontend 7/7, typecheck and build. No receipt claimed. T2 authorized up to two hours; only local operations.

L3 — The master and POS share `/productos`. Writes use current T1 permissions, tenant ID from the authenticated actor, existing transactions and audit. Stock is read by the product's company; historical mismatched warehouses/lots do not contribute to the catalogue. Unit is a product field with existing values suggested; category is a tenant-scoped read-only lookup. New items have no stock row. No additional migration.

L4 — Backend 35/35, zero skipped (both real MySQL suites, T1 regressions and new catalog fixtures). Frontend 10/10, typecheck/build exit 0; bundle-size warning. Chrome with fresh profile, local compiled UI, real API and MySQL: supplier RUT failure then create without contacts, edit/reload, product create/edit/reload, expiry flag/category/minimum, no quantity input, second-company isolation, sales role read-only. POS rejected adding the new zero-stock item; edited stocked article sold for 850.00 at immediate payment, quantity 1.000. SQL readback: stock and lot 5→4, exactly one SALIDA_VENTA; no stock row for the new master. Native assessment high for permission and consumed catalogue changes; RDD disabled globally. No receipt.

L5 — Differential, same synthetic database: T1 and T2 responses matched on eight existing GET endpoints: enterprise products (excluding the two requested additive fields), kardex, current count, purchase orders, pending receipt, payables, own profile and legacy products (still 403). The database export remained outside git and matched its T1 SHA-256.

### T2 file inventory
| Repository | Relative paths |
|---|---|
| Backend | `src/modules/compras/compras.routes.js`, `src/modules/compras/proveedores.service.js`, `src/modules/inventario/inventario.routes.js`, `src/modules/inventario/productos.service.js`, `test-support/disposable-mysql.js`, `tests/workers.test.js` (same T1 scenarios, shared setup), `tests/suppliers.test.js`, `tests/products.test.js`, `tests/catalog-boundaries.test.js`, `docs/proveedores.md`, `docs/productos.md`, `odd/tasks/sigem-v2-t2.md`. |
| Frontend | `src/components/ui/CatalogFormModal.tsx`, `src/modules/purchases/components/SuppliersTable.tsx`, `src/modules/purchases/pages/PurchasesPage.tsx`, `src/modules/purchases/supplierRut.ts`, `src/modules/purchases/services/purchases.service.ts`, `src/modules/purchases/types/purchases.types.ts`, `src/modules/inventory/components/ProductForm.tsx`, `src/modules/inventory/components/ProductTable.tsx`, `src/modules/inventory/services/inventory.service.ts`, `src/modules/inventory/types/inventory.types.ts`, `tests/catalog.test.ts`. |

L6 — One verifier correction: MySQL VARCHAR counts Unicode characters; the supplier validator counted UTF-16 units, and Chrome's native maxlength truncated a valid 200-character address to 199. The repaired client and server accept and persist the full 200-character address and reject 201. Durable MySQL tests also prove concurrent duplicate supplier/product creates return one 201 and one 409 per company, while another company may use the same business key. Final backend 38/38 (no skips), frontend 10/10 (no skips), typecheck/build successful; corrected compiled UI verified in real Chrome. Targeted independent recheck: original scratch probe 3/3; concurrency verdict uses the reported real MySQL results. S1–S6 met; no native receipt, no T2 commits and no publication.
