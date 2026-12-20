# Verificación de Red de Productividad Táctica 1.0.3

**Estado** · Implementación probada en un entorno aislado. La activación del servidor real está pendiente. La versión visible es 1.0.3 y la compilación de la PWA es 6.1.12.

## Hallazgo y alcance

En la revisión inicial, el sitio de GitHub Pages seguía entregando 1.0.1 y sus 198 recursos coincidían con el manifiesto. La solicitud previa a la dirección de rptPortal devolvió HTTP 404. Al comprobar de nuevo con tools/comprobar_servicio.py se obtuvo el mismo resultado. No se confirmó la causa interna en la consola del proyecto. Los ZIP de 1.0.2 estaban íntegros, pero su modo local dejaba fuera herramientas del inicio y de Super Admin.

Esta entrega sustituye esa vía local por autorización central. Se retiró el inicio alternativo a petición del último documento. No se borran datos del navegador. El navegador no puede autorizar una cuenta anterior sin conexión. Las credenciales, la habilitación y la revocación se gestionan en Firebase.

## Comprobaciones realizadas

Se usaron Chrome y Edge en el mismo PC con perfiles independientes, Firebase Authentication y Firestore emulados, las reglas del proyecto adaptadas al identificador de prueba y el controlador real de la función bajo un servidor local. Los usuarios, las contraseñas definitivas y los eventos fueron de ensayo. La contraseña inicial indicada en el documento se probó en el emulador sin copiarla al código.

| Comprobación | Resultado observado |
|---|---|
| Ingreso y credenciales | Admin, cambio inicial obligatorio, ocho accesos y validación de la contraseña actual. Nuevo usuario y contraseña de administrador aceptados. Los anteriores fallaron. |
| Usuarios | Alta desde Super Admin, inicio, edición, suspensión en Authentication, pérdida de acceso, reactivación y eliminación tanto en Authentication como en Firestore. |
| Sesiones | El segundo navegador volvió al ingreso. Se probaron los cierres por cuenta y general. |
| Permisos | Se comprobaron roles, restricciones por sede, permisos individuales, control de botones, denegación al abrir enlaces y rechazo de escrituras sin autorización. |
| Módulos | Minuta desactivada y reactivada. Acceso restringido a Centro Operativo, Control M delegado sin gestión de usuarios y Archivo Maestro retirado del inicio al desactivarlo. |
| Auditoría | Se comprobaron acciones de cuentas, permisos, cambio de credenciales, módulos y revocación. No se encontraron las contraseñas de ensayo en esos registros. |
| Regresión | Calendario, Agendas, Agenda Móvil, Minuta, Coworking, mensajes, cumpleaños, temporadas, programación del bloqueo y apertura. Un Excel XLSX llegó al calendario del otro navegador con los dos renglones AYB y alimentación. |
| Actualizaciones | Instalación 1.0.1 actualizada al formulario central. Los datos anteriores permanecieron almacenados. La descarga incompleta conservó la versión activa y el reintento instaló la versión verificada. |
| Archivos | 203 archivos web, 198 recursos verificados, 98 archivos JavaScript analizados. Se verificaron 387 referencias HTML, 16 de PWA, 113 de módulos JavaScript y 33 de CSS. Sin referencias faltantes. |

Resultados detallados en docs/RESULTADOS_1.0.3.txt. Consulta docs/ARCHIVOS_1.0.3.md para la relación completa y docs/vistas para las capturas con datos de ensayo. Las instrucciones de pruebas están en docs/PRUEBAS.md.

## Seguridad y límites

- El identificador del propietario se verifica en el servidor. Una entrada de usuario o un valor alterado en el navegador no concede la función de propietario. Las cuentas nuevas que no estén habilitadas no pueden obtener los datos del portal.
- El nombre de acceso se resuelve en el servidor tras validar la clave. La cuenta de Firebase mantiene su identificador y correo. El cambio de credenciales exige validar la contraseña actual y caduca las sesiones. La fecha de revocación complementa las comprobaciones de Authentication.
- La aplicación usa señales de Firestore y una comprobación periódica de 15 segundos mientras la ventana está visible. La desconexión protege la vista. La entrega de señales depende de la red. Un cierre remoto no borra una copia ya descargada ni lo que alguien haya impreso.
- La gestión de accesos protege los datos y las operaciones de servidor. Los archivos HTML públicos de GitHub Pages siguen siendo descargables. Las acciones del propio navegador, como una captura o impresión manual, quedan fuera del control del sitio.
- La creación o modificación de cuentas afecta a dos servicios distintos. Si Authentication falla después de guardar una restricción en Firestore, el registro queda marcado para revisar. Verifica ambos servicios antes de reintentar.
- No se enviaron datos de ensayo a la instalación real. No se publicaron reglas, archivos ni funciones, ni se modificaron cuentas reales. Quedan pendientes la activación en Firebase, la comprobación con dos equipos físicos, la publicación en GitHub Pages y las pruebas de recuperación de correo y notificaciones reales.
