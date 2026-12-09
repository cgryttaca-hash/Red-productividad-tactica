# Corrección de integridad 6.0.1

## Causa comprobada

Se descargaron los 193 recursos de la publicación real. 165 coincidían exactamente con `release.json`; 28 coincidían solamente después de convertir CRLF a LF; no se encontraron otras diferencias de contenido. GitHub publicó la normalización que exige `.gitattributes`, pero el generador anterior calculaba algunas huellas con CRLF de Windows.

Para `asistente.html`:

- Huella esperada por la entrega defectuosa: `ce4f9c8c141931339c6b82ddc687760cc6560767a771798c33200270a90282dd`.
- Huella descargada desde GitHub y de su contenido LF: `dc3f223210a0f3bd85cbf93a7c06da94a79084f8e7c95eb1bad04abdc74a720c`.
- Tamaño anterior: 8057 bytes; publicado: 8033 bytes. La diferencia son 24 retornos de carro de los saltos de línea.

El verificador estaba rechazando correctamente los bytes distintos. Reintentar sin reconstruir no podía resolverlo.

## Reparación

`tools/build.py` normaliza los recursos de texto antes de calcular SHA-256. Los archivos generados se escriben como bytes UTF-8 con LF, sin conversión automática de Windows. Se comprueba que la copia a `dist/` conserva exactamente las huellas. `.gitattributes` declara LF para texto y protege los formatos binarios.

`release.json` y el descriptor incrustado en `sw.js` se regeneraron juntos como 6.0.1. Los números de versión del cliente y la lectura de versión en administración quedaron coherentes. El verificador SHA-256, sus votos de actualización, la protección de trabajos pendientes y el código de notificaciones mantienen su lógica.

Se comparó el contenido normalizado de Eventos, lector Excel, Minuta, alimentación, worker, gestor PWA y protección de actualizaciones con la entrega 6.0.0 validada: no cambió su lógica. El backend `functions/` conserva exactamente sus bytes. No se modificaron datos, cuentas, credenciales ni servicios de Firebase.

El detalle de los 193 recursos y sus hashes está en `docs/integridad-6.0.1/ARCHIVOS_PUBLICACION_6.0.1.csv`. Los informes 6.0 incluidos describen la base anterior; las pruebas nuevas de esta corrección son las enumeradas a continuación.

## Pruebas ejecutadas

- Cuatro regresiones del generador: entrada Windows CRLF, Git con ambas opciones `core.autocrlf`, reconstrucción idéntica y rechazo de archivo modificado. Aprobadas.
- 193 recursos verificados después de `git add`, `git write-tree` y `git archive`; todos conservan la huella con `core.autocrlf=true` y `false`.
- Seis pruebas en Chrome real sobre los archivos resultantes de Git: instalación 5.0, rechazo de `asistente.html` alterado conservando la activa, instalación 6.0.1, comprobación byte por byte de `asistente.html` instalado, apertura sin conexión y recuperación de la caché 5.0. Aprobadas.
- `tools/check-release.py`: descriptor, recursos, finales LF y coincidencia entre `release.json` y `sw.js` correctos.

Digest 6.0.1: `80a9d8a27b4fdf4c5f4a93f1060ed6a89a02850b82c0e990652e1058982486ab`.

Durante la preparación se corrigieron dos condiciones del ensayo: normalización de las rutas Windows del servidor de pruebas y una recarga manual que competía con la recarga automática de la PWA. El ensayo definitivo usa la recarga de la propia aplicación. No se cambió el actualizador para hacer pasar las pruebas.

## Activación pendiente

La URL pública revisada conserva vacía la API privada de 6.0 y sin configurar App Check. Este paquete corrige la integridad, pero no sustituye esa instalación externa. El comprobador de producción debe rechazar esos campos vacíos. Leer `PUBLICAR_CORRECCION_6.0.1.md` antes de activar la versión. La tarea no publicó cambios en el sitio real.
