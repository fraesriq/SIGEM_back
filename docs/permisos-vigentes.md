# Consultar los permisos de la sesión

`GET /api/users/me?permisos=1` devuelve el perfil autenticado con los campos de usuario del login y la lista vigente `data.permisos` en formato `modulo:accion`. Usa el mismo token Bearer de la sesión. No requiere `usuarios:ver` y la respuesta incluye `Cache-Control: no-store`.

`GET /api/users/me` sin la opción conserva el perfil anterior, sin la lista de permisos.

El perfil permite actualizar la interfaz; no autoriza operaciones. Cada solicitud protegida por permiso valida el usuario y la empresa de la sesión y consulta los permisos del rol actual. Un cambio confirmado se aplica a la siguiente solicitud iniciada después de la confirmación, sin volver a iniciar sesión. Si la sesión deja de ser válida, la respuesta es `401`; si el permiso ya no está vigente, la operación responde `403`.
