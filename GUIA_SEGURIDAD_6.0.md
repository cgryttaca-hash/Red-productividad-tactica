# Seguridad, datos y límites de verificación

## Modelo implementado

Firebase Authentication verifica las credenciales. La API comprueba el ID token con revocación habilitada, el perfil activo del servidor, el secreto de sesión, el dispositivo, la caducidad y el permiso de la acción. Las acciones administrativas exigen además validación reciente de contraseña y elevación de quince minutos. Se conserva el acceso por Ctrl + M, con la identidad Firebase habilitada.

Los perfiles, sesiones, alias, intentos, revisiones, respaldos y auditoría son privados. Las reglas Firestore niegan acceso directo de clientes a esas colecciones. No se confía en localStorage, en un botón oculto ni en un rol enviado en la solicitud. Las llamadas sin permiso o con sesión revocada se rechazan también cuando se realizan fuera de la interfaz.

`sessionStorage` contiene un secreto de sesión revocable; Firebase mantiene su identidad con su SDK. Las preferencias visuales, el libro vinculado y las copias locales de datos no conceden permisos. Manipular JavaScript puede alterar la presentación del propio navegador, pero no concede autorización a la API. No se promete impedir que el propietario del navegador lea información que ya había consultado o descargado legítimamente.

Referencias oficiales: [verificación de ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens) y [revocación de sesiones](https://firebase.google.com/docs/auth/admin/manage-sessions). Las variables de los [emuladores de Authentication](https://firebase.google.com/docs/emulator-suite/connect_auth) no deben utilizarse en producción.

## App Check y acceso

App Check se exige por defecto en el servidor, excepto `/health`, que no publica datos operativos. Debe configurarse su clave pública en el cliente y el origen permitido en el servidor. No reemplaza la identidad ni los permisos. En QA se desactivó únicamente mediante el parámetro del emulador; no se incluyó ese archivo en la entrega pública.

Las solicitudes de identificación de usuario/correo están limitadas por identificador y origen de red: ocho en quince minutos para un identificador y cuarenta para la red. Firebase aplica además sus controles de credenciales. Los fallos notificados por el SDK se registran sin la contraseña. La recuperación muestra un mensaje genérico. Los alias de usuario se resuelven con App Check y límite de intentos; no existe una lista pública de usuarios.

## Información pública

Agenda Móvil puede leer únicamente `eventos_meta/publicacion` y bloques `agenda_chunk_0000` y siguientes. Se niegan listados generales y escrituras. La API publica de manera atómica la revisión y todos sus bloques.

La proyección móvil contiene ID, fecha, empresa, escenario, horario, asistentes, horarios/descripciones y grupos de alimentación originales, acomodación, estado, piso y **OBSERVACION_PUBLICA**. Los pagos, PM, observaciones privadas, usuarios, permisos y auditoría no forman parte de la proyección. Los metadatos operativos de revisión, cantidad, fecha e integridad permiten sincronizar. No se publican nombres de archivos privados.

Una nota privada no se convierte automáticamente en nota pública. El formulario distingue expresamente las observaciones autorizadas para Agenda Móvil. La información ya distribuida por versiones anteriores no puede retirarse de copias externas por revocar una sesión.

## Validación e integridad

- El servidor valida estructura, campos requeridos, tipos, fechas, asistentes, duplicados, longitud, cantidad y tamaño antes de importar.
- Las revisiones evitan sobrescrituras entre sesiones y una edición mantiene la revisión de apertura.
- Los respaldos apuntan a versiones inmutables y se verifican con SHA-256 antes de restaurar. La representación canónica no depende del orden de campos que devuelva Firestore.
- El cambio de programación, su proyección pública, el respaldo previo y la auditoría se confirman juntos. Una versión privada aún no activada no se presenta como la oficial.
- Los nuevos componentes insertan texto con `textContent`; los formularios no convierten celdas del Excel en código HTML.
- La API devuelve `Cache-Control: no-store`, limita CORS y tamaño de solicitud y no imprime contraseñas o secretos de sesión en los registros.
- Storage queda cerrado al cliente; los respaldos de programación de esta entrega están en Firestore.

## Despliegue y conservación

Publicar solamente `dist/`. El proyecto completo contiene código de servidor y herramientas que no deben exponerse como parte del sitio. No contiene una clave privada de servicio, un token de producción ni una contraseña predeterminada. La configuración web pública de Firebase se conserva de la base 5.0 y no equivale a una credencial administrativa.

Respaldar el proyecto y sus reglas reales antes de desplegar. Revisar los servicios ya existentes, porque el ZIP base no incluía su backend. No aplicar la regla Storage propuesta sobre un servicio distinto que dependa de reglas actuales sin haberlo contrastado. No borrar colecciones antiguas durante la migración.

Los respaldos del panel cubren la programación. Para recuperación total, exportar Firestore/configuración y gestionar Authentication con los procedimientos de Firebase. Las versiones se conservan; establecer retención y presupuesto de almacenamiento con el responsable del proyecto. No se programó una limpieza automática que pueda eliminar historial.

## Lo comprobado y lo pendiente

Se ejecutaron solicitudes HTTP reales contra Auth, Functions y Firestore Emulator, incluida la denegación de lecturas/escrituras directas, revocación, roles, conflictos y restauración. También se probaron la interfaz y el protocolo PWA en Chrome real. En Storage Emulator se rechazaron lecturas y escrituras tanto anónimas como con una identidad Firebase válida.

No se verificaron el despliegue real, App Check con un token de producción, la entrega de correos, Web Push remoto o un teléfono físico. Los correos de recuperación se comprobaron como acciones generadas por Auth Emulator; no se enviaron correos reales. Los emuladores utilizaron Node 24 del entorno local; Functions está configurado para Node 22, cuyo despliegue debe ensayarse antes de producción. Los tamaños de Android/iPhone en las capturas son pruebas de viewport de Chrome, no certificación de Safari, Android o iOS reales.

Los dispositivos corresponden al registro de una instalación de navegador, no a una huella de hardware infalsificable. Borrar los datos puede dar lugar a un nuevo registro tras autenticarse de nuevo. Para impedir todos los ingresos de una persona, suspender su cuenta y revocar sus sesiones. Las listas administrativas tienen límite de consulta de 1000 registros; respaldos, 100; auditoría, 200. Las métricas de perfiles/sesiones se basan en los registros devueltos por esas consultas.
