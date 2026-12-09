# Super Administrador 6.0

## Acceso

Iniciar sesión con una identidad habilitada por Firebase. Pulsar **Ctrl + M**, fuera de un campo de escritura, y confirmar la contraseña de esa misma cuenta. La autorización de servidor dura quince minutos; la sesión ordinaria dura ocho horas. Si caduca la autorización administrativa, volver a validar Ctrl + M. No hay una contraseña universal ni se acepta el rol guardado en localStorage.

La primera cuenta se habilita mediante UID de servidor. Las demás se crean desde Usuarios. No hay un bloqueo que exija autorizar manualmente cada PC antes del primer ingreso de una cuenta válida: el equipo se registra al entrar y puede revocarse posteriormente.

## Secciones

| Sección | Operaciones reales |
|---|---|
| Vista general | Perfiles, sesiones, programación, publicación, módulos y registros consultados del servidor. No muestra valores de demostración. |
| Usuarios | Crear identidad, editar nombre/rol/permisos, activar o suspender, enviar recuperación y revocar sesiones. La suspensión conserva el historial. |
| Dispositivos y sesiones | Consultar equipos registrados, revocar o rehabilitar un equipo y consultar sus sesiones/vencimiento. Rehabilitar no revive automáticamente las sesiones revocadas. |
| Seguridad | Accesos, intentos fallidos, cambios de cuentas y solicitudes rechazadas. |
| Archivos y sistema | Archivo Maestro, comprobación de Firebase, copia local previa, migración explícita, organización, aviso y mantenimiento de operaciones privadas, diagnóstico de integridad. |
| Actualizaciones | Comprobar, solicitar instalación verificada, consultar historial/cambios y recuperar la caché anterior disponible. |
| Respaldos | Crear, verificar y restaurar revisiones de la programación con responsable, fecha y hash. |
| Auditoría | Hasta 200 entradas recientes de servidor, en modo de solo lectura. |

## Roles

| Rol | Permisos iniciales |
|---|---|
| Super Administrador | Operación y administración completa, incluidos usuarios/roles/permisos. |
| Administrador | Operación, importación, dispositivos, sistema, auditoría, respaldos y actualizaciones. La gestión de usuarios no está incluida por defecto. |
| Operativo | Consultar, crear y editar eventos; exportar eventos y Minuta; consultar el asistente. |
| Consulta | Consultar programación, Minuta y asistente. |

Los permisos adicionales se asignan por módulo y acción. Un permiso adicional no elimina los permisos básicos del rol. Elegir un rol inferior para reducir sus permisos. Solo un Super Administrador puede asignar o modificar ese rol. El sistema impide suspender o degradar la cuenta propia de Super Administrador y protege la continuidad del acceso.

Las cuentas nuevas no reciben una contraseña predeterminada: utilizar **Recuperar acceso** para que el titular establezca la suya mediante el correo de Firebase. Revocar sesiones interrumpe los siguientes accesos a la API; no borra archivos que alguien ya descargó mientras tenía permiso.

## Programación y Excel

La programación oficial es la revisión vigente del servidor. El Excel conserva su función de fuente de carga y sus hojas mensuales. Las operaciones de edición guardan una revisión nueva; no reescriben ni cambian las fórmulas del libro original. Una importación posterior requiere confirmación y puede reemplazar esas ediciones; revisar el contenido antes de autorizarla.

Cada reemplazo protege la revisión anterior. Si otra sesión guardó antes, se rechaza la operación: actualizar y revisar, sin forzar una sobrescritura. Un editor conserva la revisión que tenía al abrirse, incluso si se consulta una revisión posterior en segundo plano.

El control comprueba el archivo vinculado con el mecanismo original. La detección no equivale a autorización: en 6.0 los cambios del Excel deben confirmarse con autorización administrativa vigente. Se rechazan archivos vacíos, sin hojas mensuales válidas, registros repetidos, fechas inválidas o datos que excedan los límites informados. Máximo 5000 eventos por versión y 8 MB por solicitud.

Agenda, Minuta y copia de Agenda consumen la misma programación oficial. Las filas manuales Coworking permanecen con su funcionamiento local original y se incluyen todas al preparar la imagen, aunque sus fechas difieran. Conservar también los datos de ese navegador.

## Atajos

| Tecla | Función |
|---|---|
| Ctrl + M | Abrir la validación del Super Administrador. |
| Ctrl + A | Abrir la Agenda existente para consultar y copiar eventos programados. Dentro de un campo sigue seleccionando texto. |
| Ctrl + Q | Desde Minuta, preparar imágenes PNG de mañana, con el texto y todas las filas Coworking, para revisar y compartir. Exige permiso de exportación. |
| Esc | Cerrar diálogos y vistas previas cuando corresponda. |
| Tab / Enter / flechas | Navegar por formularios, botones y pestañas administrativas. |

La vista para compartir ofrece descarga y opciones compatibles con el navegador. La aplicación no envía mensajes a WhatsApp automáticamente. La consulta pública móvil no contiene estos accesos administrativos.
