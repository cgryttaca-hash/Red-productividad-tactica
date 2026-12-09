# Publicar la corrección 6.0.1

La corrección evita que GitHub cambie los bytes después de calcular sus hashes. No se desactivó la verificación y no hay que borrar el almacenamiento del navegador.

**La publicación actual tiene vacía la dirección de su API privada y sigue sin clave pública de App Check. La 6.0 necesita completar esa configuración antes de activarse para la operación privada.** Esta corrección de integridad no crea ni despliega el servidor. Conserva la versión activa mientras completas la instalación de Firebase indicada en `GUIA_INSTALACION_6.0.md`.

1. Extrae el proyecto completo 6.0.1 en una carpeta nueva y conserva la publicación que funciona.
2. Si todavía falta la configuración de la API y App Check, complétala en los archivos públicos previstos de configuración, siguiendo la guía 6.0. No introduzcas claves privadas ni contraseñas en el código.
3. Si editas cualquier archivo del sitio, ejecuta después `python tools/build.py` y `python tools/check-release.py --production`. El generador normaliza a LF antes de calcular las huellas. Los parámetros vacíos deben hacer fallar la comprobación de producción.
4. Publica únicamente **el contenido de `dist/`**, incluida `.nojekyll`. El ZIP `Publicacion-Red-Productividad-Tactica-6.0.1.zip` contiene esos mismos archivos de publicación, tal como se entregaron antes de tu configuración particular; si los cambias, usa el `dist/` que acabes de reconstruir.
5. Sube el conjunto completo en una misma publicación: `asistente.html`, `release.json`, `sw.js` y todos los recursos deben pertenecer a esa construcción. No combines manifiestos nuevos con archivos de otra carpeta ni edites después de calcular los hashes.
6. Espera a que termine el despliegue de GitHub Pages. Después abre la aplicación y pulsa **Comprobar actualización**. El aviso de la versión fallida puede permanecer hasta que se detecte la nueva publicación.

La tarea preparó y comprobó los archivos locales; no modificó tu repositorio ni desplegó cambios en GitHub/Firebase.

Para repetir la regresión del generador: `python tests/integrity_publish.py`. Comprueba entradas CRLF, Git con `core.autocrlf=true/false`, reconstrucción idéntica y rechazo de contenido alterado. Las instrucciones de emulador y de PWA de la base permanecen en la guía 6.0.
