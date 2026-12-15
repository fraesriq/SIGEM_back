# Correo único para trabajadores

**Requisito de despliegue:** no habilitar las nuevas escrituras de trabajadores antes de aplicar `003_usuario_email_global.sql` y verificar el índice. La restricción de MySQL, no una consulta previa, impide duplicados concurrentes incluso entre empresas.

1. En una copia local desechable, comprobar si hay grupos ambiguos sin listar correos ni empresas:

   ```sql
   SELECT COUNT(*) AS grupos_ambiguos
   FROM (SELECT email FROM usuario GROUP BY email HAVING COUNT(*) > 1) AS grupos;
   ```

2. Si el resultado es distinto de cero, detener el despliegue. La migración también falla si existen duplicados al ejecutarla; no corrige ni elimina cuentas. El login rechaza los correos ambiguos.
3. Si es cero, aplicar la sentencia de la migración en la copia y ejecutar `SHOW INDEX FROM usuario`. Comprobar que `uq_usuario_email_global` es único sobre `email` y que se conserva `uq_usuario_email` sobre `(empresa_id, email)`.

No aplicar en producción ni en Railway sin autorización independiente.

## Vistas en las pruebas locales

La prueba HTTP de trabajadores crea su propio esquema `t1_workers_…` y carga las tablas y las cuatro vistas finales del volcado estructural. Solo en ese esquema sustituye el definidor de las vistas (`` `root`@`%` ``) por `CURRENT_USER`: así `/api/productos` y `/api/dashboard` pueden consultar las vistas sin crear la cuenta del volcado ni conceder permisos. La prueba no modifica el archivo original. Esta adaptación no forma parte de la migración 003.
