# Informe de recuperación 6.0.2

## Resultado

Parche de 36 archivos para la publicación 6.0.1 revisada. Restaura el funcionamiento privado de la base 5.0 y conserva la Agenda Móvil 6.0.1, la configuración y los archivos de datos. La API empresarial no es una condición para volver a entrar.

Se reprodujo el bloqueo real por API sin configurar en una PWA 6.0.1 y se instaló el parche sobre esa misma publicación, manteniendo el almacenamiento del navegador. Las once comprobaciones finales de Chrome aprobaron, sin errores JavaScript de página registrados.

## Comprobaciones

- Preparar cuenta local previa con contraseña propia y programación guardada: aprobado.
- Reproducir el bloqueo real de 6.0.1 por API sin configurar: aprobado.
- Abrir recuperación pública aunque la ventana principal esté bloqueada: aprobado.
- La recuperación respeta otras ventanas y no fuerza pérdida de trabajo: aprobado.
- Instalar 6.0.2 y recuperar Inicio con la sesión anterior: aprobado.
- Conservar los registros anteriores de IndexedDB: aprobado.
- Agenda de Eventos lee la programación local anterior: aprobado.
- Minuta conserva programación y filas manuales: aprobado.
- Ctrl + M acepta la contraseña local anterior, sin API nueva: aprobado.
- Cerrar sesión e ingresar con la contraseña propia conservada: aprobado.
- Agenda Móvil conserva la presentación publicada y no pide la API privada: aprobado.

Los datos de QA fueron creados en un perfil de prueba. Se utilizaron dos cuentas locales, una con nombre y contraseña personalizados, un evento, filas Coworking, una plantilla, historiales y un marcador IndexedDB. No se utilizaron ni restablecieron contraseñas reales del usuario. La conservación de IndexedDB se verificó con un marcador; no se ensayó el permiso nativo de un Excel real del usuario.

Se comprobaron 187 recursos y sus huellas después de procesar la publicación mediante Git con `core.autocrlf=true`. El parche no cambia archivos `data/`, ni `js/firebase-config.js`, `js/push-config.js` o `js/assistant-config.js`.

Se comparó el núcleo de Eventos, Minuta, alimentación y generación de la imagen de Minuta con la base operativa 5.0: se conserva su contenido normalizado. El bloque de lectura `parseWorkbookBuffer` permanece igual. Los archivos de Agenda Móvil y sus manifiestos son idénticos a los de la publicación 6.0.1. Se omitió la eliminación automática de historiales del lector y se protege la conservación de usuarios renombrados.

## Recuperación de la PWA

La página pública `recuperar_acceso.htm` puede abrirse aunque la versión activa bloquee las ventanas `.html`. Registra y verifica la recuperación, respeta el protocolo de votos de las ventanas, espera el cambio seguro y abre el inicio restaurado. Si otra ventana no responde o tiene trabajo pendiente, se conserva la versión activa y se pide cerrarla; no se fuerza el cambio ni se borran cachés o datos del usuario.

El worker admite el tipo HTML legítimo para `.htm` además de `.html`; SHA-256 se aplica a ambos. Se mantiene el rechazo de HTML recibido en lugar de JavaScript u otros tipos. Los demás controles de actualización y notificación conservan su lógica.

## Límites

No se desplegaron cambios en GitHub ni en Firebase. No se enviaron notificaciones ni se hicieron escrituras de programación al proyecto Firebase real. Las funciones privadas vuelven al acceso local anterior, no a un supuesto servidor empresarial activado. La restauración de reglas de servidor, si se alteraron fuera de la publicación, no forma parte de este parche del frontend.

Versión: 6.0.2. Digest: `92a9eab3b40da6cdd98e9ee725586d8269a56a80ec1e0e15e894b1d07d55932e`.
