> Histórico de la edición anterior. En 1.0.3 sigue LEEME_1.0.3.md. El acceso administrativo es central y el nombre del paquete de publicación es PUBLICACION_WEB.zip.

# Informe de la corrección de ingreso · 20 de diciembre de 2026

La versión 1.0.1 solicitaba la confirmación de rptPortal antes de autenticar la cuenta. Una interrupción de esa solicitud impedía incluso validar la clave. La imagen no identifica la causa exacta de la falta de conexión. La solución restaura la opción de la cuenta local anterior en navegadores que conserven un registro válido. Se mantuvo la interfaz general de la versión 1.0.1.

## Validación

Las pruebas usaron cuentas aleatorias y perfiles temporales. No se utilizó la clave que aparecía en la captura.

- En Chrome y Edge se creó una cuenta de ensayo mediante el mecanismo original de 6.1.9. Se comprobó la entrada con la contraseña anterior sin servidor, el rechazo de una contraseña distinta, la revalidación con Ctrl + M y la conservación del registro. La cuenta inactiva quedó excluida.
- Se verificaron los datos de prueba en Agenda, Calendario, Agendas, Agenda Móvil y Minuta, el guardado local de Coworking, el acceso a la biblioteca de Excel, el cambio de contraseña local y la salida. Se comprobó que el ingreso local no enviara la clave de ensayo por la red y que rechazase las operaciones de gestión del servidor.
- En Chrome se probó la actualización real del service worker desde el ingreso 1.0.1 hasta 1.0.2 con cuenta anterior. Se conservaron el registro local y las filas de Coworking. Se volvió a entrar y se abrió Minuta con la red desactivada.
- Otra prueba comprobó el rechazo de una descarga incompleta desde 6.1.9 y la activación al reintentar con el paquete completo.
- En paralelo se ejecutó el recorrido de la cuenta central en Chrome y Edge con emuladores de Firebase, incluyendo la publicación de un XLSX de prueba, la separación de permisos, la revocación y el bloqueo de sesiones de servidor. Se completaron los 26 controles agrupados y las cuatro pruebas de consulta auxiliar.
- Pasaron las tres pruebas de políticas y la comprobación de sintaxis de 97 archivos JavaScript. Se verificaron 199 recursos del manifiesto y los enlaces internos de la distribución.

## Reproducción

Los archivos tests/ingreso.cjs, tests/actualizacion.cjs y tests/upgrade-integrity.cjs utilizan Playwright y distribuciones anteriores. Define RPT_UPGRADE_BASE con la carpeta de la publicación 6.1.9 y RPT_101 con la de 1.0.1. Ejecuta cada prueba con Node.js. Para las pruebas con emuladores consulta docs/PRUEBAS.md. Los registros resumidos de esta entrega están en docs/RESULTADOS_1.0.2.txt.

## Pendientes

No se verificaron la cuenta privada del usuario, el almacenamiento de su navegador, los equipos físicos móviles ni el servidor de producción. No se han cambiado credenciales reales, reglas desplegadas o servicios externos. El acceso local es independiente de una sesión global y requiere proteger el equipo. No habilita otras cuentas ni distribuye cambios a otros PC.
