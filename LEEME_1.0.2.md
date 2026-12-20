> Histórico de la edición anterior. En 1.0.3 sigue LEEME_1.0.3.md. El acceso administrativo es central y el nombre del paquete de publicación es PUBLICACION_WEB.zip.

# Red de Productividad Táctica 1.0.2 · Recuperar el ingreso

## Si ya tenías un administrador en este equipo

1. Conserva la PWA, el perfil del navegador y los datos del sitio. No desinstales la aplicación, borres el almacenamiento ni uses una pestaña privada.
2. El responsable de la publicación debe extraer RPT_1.0.2_PUBLICACION.zip y publicar todo su contenido en la misma ubicación de GitHub Pages. Conserva el dominio y la ruta que se usaban. Incluye .nojekyll, .gitattributes, sw.js y release.json en la misma publicación. No subas el proyecto privado. El ZIP de publicación contiene el sitio estático completo.
3. Espera a que termine la publicación. Cierra las ventanas de la PWA y vuelve a abrirla desde el mismo navegador y perfil. Si aún aparece 1.0.1, deja los campos vacíos, vuelve a abrir la dirección habitual en ese perfil y permite que termine la descarga. Verifica la versión 1.0.2 en la pantalla de ingreso.
4. Cuando veas «Usuario de este equipo», escribe la contraseña que tenía tu administrador local. Si hay un solo administrador habilitado, su usuario aparece seleccionado. Si hay varios, escribe su nombre de usuario anterior. La contraseña se comprueba en el navegador. Ctrl + M pide esa misma contraseña para abrir las herramientas del PC.
5. Como la captura mostró una contraseña, cambia esa clave. Para la clave local pulsa tu nombre en Inicio y completa Cambiar contraseña. Si también se usaba en Firebase u otro servicio, cámbiala por separado en cada uno. No la envíes por chat.

## Alcance

Con el acceso local puedes abrir los datos de este equipo, la Agenda de Eventos, Calendario, Minuta, Agendas, la consulta móvil de los datos locales y las herramientas del PC, incluido el Archivo Maestro. Los cambios de Coworking, plantillas y preferencias de operación de esa sesión se guardan en este navegador. No se publican automáticamente a otros equipos. La vista local usa la programación guardada en el navegador. Acceder sin conexión requiere que la PWA haya completado antes la descarga de esta versión.

La opción «Usar cuenta de Firebase» conserva el ingreso centralizado. La publicación del Excel en la nube, los permisos compartidos, los cumpleaños, el control global, la sincronización y los avisos de servidor continúan requiriendo el servicio rptPortal, la cuenta habilitada y las reglas correctas. Para esas funciones sigue docs/INSTALACION.md y docs/ADMINISTRACION.md, con las versiones de esta entrega. La cuenta local no obtiene autorización del servidor.

Si solo aparece «Correo electrónico», ese perfil no tiene un administrador local activo reconocido. Verifica si antes se instaló con Chrome o Edge, el perfil, el dominio y el equipo original. Otra copia de la página, otro perfil, una instalación nueva o el ZIP abierto como archivo local no comparten las cuentas guardadas. El paquete no contiene tu contraseña ni permite reconstruir una que ya se perdió. Si tu cuenta anterior era de Firebase, utiliza el acceso de Firebase y su recuperación por correo con el servidor operativo.

## Para quien administra la publicación

La compilación técnica 6.1.11 es posterior a 6.1.10. La versión visible es 1.0.2. Los módulos antiguos que se ejecutaban en el navegador recuperan el acceso local con los datos existentes. Los servicios compartidos no reciben credenciales locales. El bloqueo global y el cierre de sesiones del servidor se aplican a las sesiones de Firebase. No controlan las copias locales ya guardadas ni el acceso independiente del administrador local. Protege el PC y su perfil de navegador. Esta variante no debe usarse en instalaciones donde se exija validar en el servidor cada consulta de los datos locales.

Los archivos de la versión anterior y los servicios remotos no se han modificado en producción. Las guías e informes de 1.0.1 describen el servicio central y se conservan como referencia. Para reproducir esta entrega usa el código del proyecto actual, ejecuta python tools/build.py y comprueba con python tests/integridad.py. Las próximas versiones deben incrementar ambos números a partir de 1.0.2 y 6.1.11.
