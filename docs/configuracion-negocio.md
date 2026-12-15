# Configuración básica del negocio

`GET /api/configuracion-negocio` devuelve la ficha de la empresa de la sesión. `PUT` en la misma ruta reemplaza la ficha y devuelve los valores guardados. Ambas operaciones requieren una cuenta administradora activa; la lectura exige `parametros:ver` y la edición `parametros:editar`.

| Campo | Regla de escritura |
|---|---|
| `razonSocial` | Texto obligatorio, no vacío, máximo 150 caracteres. |
| `nombreFantasia` | Texto opcional, máximo 150 caracteres. |
| `direccion` | Texto opcional, máximo 200 caracteres. |
| `diasAlertaVencimiento` | Entero obligatorio de 0 a 365 inclusive. Sin parámetro guardado, la lectura devuelve 7. |

Los textos se guardan sin espacios en los extremos. Omitir un campo opcional o enviarlo vacío lo borra; en la respuesta se representa con `""`. La respuesta sigue el formato `{ "success": true, "data": { ... } }`.

No se aceptan campos adicionales ni se elige la empresa en el cuerpo. La ficha, el plazo `dias_alerta_vencimiento` y la auditoría se guardan en una sola transacción. `GET /api/parametros` conserva su formato histórico de lista; no existe una escritura genérica.
