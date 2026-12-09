> Corrección 6.0.1: leer primero `PUBLICAR_CORRECCION_6.0.1.md` e `INFORME_CORRECCION_INTEGRIDAD_6.0.1.md`. La configuración del servidor sigue siendo un requisito de activación.

# Red Productividad Táctica 6.0

Enterprise Operations System. Evolución del ZIP oficial `Publicacion-Red-Productividad-Tactica-5.0.zip`.

**Lee la guía de instalación antes de reemplazar tu publicación.** La nueva autorización necesita Firebase Authentication, Functions, Firestore y App Check configurados. La URL privada de la API y la clave pública de App Check se entregan vacías deliberadamente. Sin esa configuración, el acceso privado queda cerrado y muestra una explicación; no existe una contraseña predeterminada. No se modificó la publicación real.

## Contenido

- `dist/`: archivos que se publican en el sitio web. No subir el proyecto completo a GitHub Pages como carpeta pública.
- HTML, `js/`, `css/`, `assets/`, `data/`: fuentes de la aplicación.
- `functions/`: API nueva de servidor, separada del sitio público.
- `firestore.rules`, `storage.rules`, `firebase.json`: configuración de despliegue.
- `tools/`, `tests/`: construcción, verificación y pruebas repetibles.
- `docs/`: informes, arquitectura, inventarios y evidencias sin credenciales.
- `recuperacion/`: ZIP 5.0 original, sin alteraciones.

## Antes de usar

1. Guardar la publicación y configuración actuales, incluidos los datos locales de los navegadores que se utilizan para trabajar.
2. Seguir `GUIA_INSTALACION_6.0.md` en un entorno de prueba.
3. Habilitar la primera cuenta de Super Administrador por UID en Firebase; no importar permisos locales como autoridad.
4. Configurar la API y App Check, construir y ejecutar la verificación de producción.
5. Importar el Excel o migrar explícitamente los registros anteriores; revisar Agenda, Minuta y Agenda Móvil.
6. Publicar únicamente `dist/` después de comprobar la conexión y los permisos reales.

La consulta móvil sigue siendo pública. El inicio de sesión privado exige conexión. Los servicios de IA externa y push remoto que venían sin configurar siguen pendientes; no se presentan como activos.

Atajos conservados: **Ctrl + M**, administración con contraseña; **Ctrl + A**, Agenda para copiar; **Ctrl + Q**, imagen de Minuta de mañana con todas las filas Coworking. Se utilizan fuera de los campos de escritura. Ctrl + Q prepara la vista para revisar y compartir; no envía mensajes automáticamente.
