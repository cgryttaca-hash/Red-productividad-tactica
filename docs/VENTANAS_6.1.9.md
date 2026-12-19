# Ventanas y temporadas · 6.1.9

## Primera publicación

Publica una vez el contenido completo de RPT_6.1.9_PUBLICACION.zip en la misma ruta de GitHub Pages. Conserva el archivo existente `data/eventos_publicos.json`, el dominio y las rutas. Los dos archivos ocultos `.nojekyll` y `.gitattributes` forman parte de la entrega. El archivo de proyecto es para desarrollo.

Los dispositivos necesitan tener activa la versión 6.1.9 o una posterior compatible. Un navegador que sigue en una versión anterior todavía no interpreta los nuevos ajustes. En el PC, comprueba la versión en el área de actualizaciones. Cuando esté activa la 6.1.9, podrás cambiar las ventanas y los temas incluidos sin volver a publicar archivos.

## Publicar dentro del sistema

1. En el Centro operativo, fuera de un campo de escritura, pulsa **Ctrl + M** y valida la contraseña administrativa local.
2. Entra en **Configuración y mantenimiento**. En la parte superior verás **Ventanas y temporadas**.
3. Si aparece **Conectar Firebase**, utiliza el formulario de cuenta propietaria que ya tiene el módulo de mantenimiento. Vuelve a la parte superior y comprueba que aparezca **Conectado a Firebase**.
4. Activa o desactiva **Agenda de Eventos**, **Minuta**, **Agenda Móvil** y **Agendas para copiar**. Esta última es la ventana de Ctrl + A. Son cuatro controles independientes. El bloqueo de Minuta también cubre su ventana para compartir.
5. Configura la apariencia. Pulsa **Publicar en todos los dispositivos**, revisa lo que quedará bloqueado y confirma con **Confirmar y enviar**. **Descartar** recupera la configuración recibida del servidor.
6. Para restablecer el acceso, vuelve a activar la ventana y publica de nuevo. El Centro operativo y el acceso administrativo permanecen disponibles aunque se desactiven las cuatro ventanas. Si existe un mantenimiento programado independiente, también hay que finalizarlo para abrir el módulo.

El aviso de éxito confirma que Firebase recibió la configuración. Cada dispositivo conectado la aplica al recibirla. Los equipos cerrados o sin conexión podrán leerla al abrir y recuperar la conexión. No hay un conteo de entregas por dispositivo.

## Apariencia del inicio

- **Automático por mes** permite asignar a cada uno de los 12 meses el tema institucional, Navidad o Halloween. Inicialmente octubre usa Halloween, diciembre usa Navidad y el resto conserva el tema institucional.
- **Manual hasta nuevo cambio** mantiene el tema elegido sin depender de la fecha.
- **Durante un intervalo de fechas** aplica la elección desde el primer día hasta el último, ambos incluidos. Fuera del intervalo funciona el calendario mensual. La referencia es la hora de Bogotá.

Las ventanas se activan o desactivan al recibir la publicación. Las fechas solo programan el tema visual. Para incorporar un tema nuevo o cambiar el código de la aplicación se sigue utilizando la publicación web.

## Qué ocurre con una ventana abierta

La pantalla se cubre y se bloquea la interacción. Al recibir la reactivación, vuelve a mostrarse sin recargar. No cierres ni recargues una ventana con trabajo pendiente. Los borradores en pantalla no se convierten en datos guardados al bloquear.

El bloqueo se aplica en la interfaz, incluidos los enlaces directos. Los datos del Excel y del teléfono no se eliminan. Un equipo sin conexión conserva el último estado recibido y no puede conocer una orden nueva. Si no tiene una configuración previa y no logra comprobarla, el sistema mantiene la disponibilidad anterior. La protección de datos en el servidor sigue dependiendo de sus reglas de acceso.

## Conexión y pruebas

Se utiliza el campo `siteControl` del documento de mantenimiento existente `eventos_meta/mantenimiento`. La publicación requiere una sesión administrativa local y la cuenta propietaria de Firebase. El documento debe admitir lectura de los clientes autorizados y escritura de la cuenta propietaria. Comprueba los permisos reales si aparece un rechazo de Firebase. No uses las reglas de prueba del proyecto para producción.

El panel comprueba si otra persona ha publicado antes de guardar. Si se informa de un conflicto, descarta el borrador, revisa la última configuración y vuelve a aplicar tus cambios.

Se verificaron las funciones con Chrome y emuladores locales de Firebase Authentication y Firestore. La cuenta propietaria y los documentos empleados en las pruebas fueron de ensayo. No se modificaron las reglas ni los datos del servicio de producción.

