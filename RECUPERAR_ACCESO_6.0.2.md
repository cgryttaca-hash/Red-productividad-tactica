# Recuperar acceso · 6.0.2

La nueva dependencia de API de la 6.0 bloqueó el inicio. Esta recuperación vuelve al acceso local y las funciones operativas de la publicación 5.0, conservando la Agenda Móvil publicada. **No necesitas configurar la nueva API para esta recuperación.**

## Haz estos pasos

1. Descarga y descomprime `RECUPERAR_ACCESO_6.0.2.zip`.
2. En tu repositorio de GitHub, sube los **36 archivos descomprimidos**, conservando las carpetas y reemplazando sus versiones en la misma ubicación donde está publicado `index.html`. Sube los archivos del parche, no una carpeta envolvente. Conserva los demás archivos, la configuración y los datos del repositorio.
3. Espera a que GitHub Pages termine de publicar los cambios.
4. En el **mismo navegador y perfil donde usabas el sistema**, abre:

   https://cgryttaca-hash.github.io/Red-productividad-tactica/recuperar_acceso.htm

5. Guarda cualquier trabajo y cierra las otras pestañas y ventanas de Gestión de Eventos, incluida la ventana bloqueada. Conserva la pantalla de recuperación.
6. Pulsa **Recuperar acceso** y espera la comprobación. La aplicación se abrirá cuando termine. Si indica otra ventana abierta, ciérrala y vuelve a pulsar el botón.
7. Usa tu usuario y contraseña anteriores. Ctrl + M también utiliza la contraseña anterior.

**Mantén instalada la PWA y conserva los datos del sitio. No es necesario vaciar el almacenamiento del navegador para recuperar el acceso.** La página termina en `.htm` para que la versión bloqueada permita abrirla desde la red; esta dirección es distinta de la ventana administrativa de recuperación antigua.

## Qué se conserva

- Usuarios existentes, roles y contraseñas personalizadas, incluso si se había cambiado el nombre Admin.
- Eventos locales, Minuta, filas manuales Coworking, plantillas y almacenamiento IndexedDB.
- Configuración de Firebase, push y asistente. El parche no incluye esos archivos de configuración ni archivos de datos.
- Código y presentación de la Agenda Móvil que ya está publicada.
- Validación SHA-256 y protección de otras ventanas o trabajos pendientes.

Se evita la limpieza automática de historiales al iniciar el lector Excel. La recuperación no restablece contraseñas ni crea un nuevo administrador cuando ya existen cuentas locales.

La tarea preparó y probó el parche; **los cambios en el sitio requieren que lo publiques en GitHub**. No se modificaron Firestore, Authentication ni reglas de servidor. Si se hubieran cambiado reglas de Firebase por separado, su revisión es independiente del acceso local recuperado.

La numeración 6.0.2 permite instalar esta recuperación sobre la 6.0.1. Las funciones privadas vuelven a la base operativa 5.0 y a su mecanismo de acceso anterior; no se presenta la nueva autorización empresarial como configurada.
