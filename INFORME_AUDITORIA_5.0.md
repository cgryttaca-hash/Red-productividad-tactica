# Auditoría de la base oficial 5.0

Fecha de revisión: 8 de diciembre de 2026, America/Bogota.

## Procedencia e integridad

Única base de implementación: `Publicacion-Red-Productividad-Tactica-5.0.zip`. SHA-256: `c97ffa2395b3eeace39de3b414398431832600b9fc409b57a3755eb3d1a08e7b`. 183 archivos inventariados; CRC del ZIP correcto. El descriptor original incluye 178 recursos y versión 5.0.0. No se utilizó otra versión como base de código y no se modificó el ZIP original.

`docs/INVENTARIO_5.0.json` conserva rutas, tamaños y huellas. `docs/AUDITORIA_BASE.json` registra la lectura de archivos de texto, referencias y almacenamiento encontrados; los binarios se inventariaron por tipo/huella. No se incluyó un Excel operativo con datos reales ni código de servidor.

## Hallazgos

| Área | Hallazgo de la base | Tratamiento 6.0 |
|---|---|---|
| Acceso | Usuarios, hashes de contraseña, roles y sesión locales; credencial inicial fija en código público | Sustitución por Firebase Auth y autorización de API; sin contraseña predeterminada |
| Firebase | Configuración web pública, publicación directa desde cliente y lector móvil por bloques | Configuración conservada; publicación autorizada por servidor y reglas privadas nuevas |
| Servidor | El ZIP público no contenía Functions ni reglas reales desplegadas | Backend nuevo y separado; no se presenta como un servidor ya activado |
| Eventos | Lectura compartida, filtros, tablas, formatos y plantillas existentes | Operaciones conservadas; calendario, edición, permisos y versiones añadidos |
| Excel | Lector mensual, origen/filas, vínculo persistente y comprobación periódica | Parser intacto; confirmación, respaldo y validación de servidor antes de reemplazar |
| Minuta | Eventos del almacenamiento compartido, pisos, impresión y Coworking manual | Núcleo conservado; fuente oficial y autorización para compartir |
| Agenda Móvil | Consulta pública, escucha Firebase, caché y regla de alimentación | Proyección pública mínima, navegación inferior y consistencia de revisión vacía |
| Actualizaciones | Lista de recursos, SHA-256, votos de pestañas, protección de tareas y caché anterior | Núcleo original preservado; construcción compatible e historial añadido |
| IA / push remoto | Direcciones de servidor sin configurar en el paquete | Servicios pendientes identificados; sin simular activación |

## Conservación y dependencias

No se retiraron archivos originales: 0. Se sustituyeron los controladores de autenticación/publicación y las entradas administrativas; las rutas antiguas de Usuarios, Configuración, Validación y Laboratorio redirigen a secciones reales del nuevo centro. Los módulos antiguos no invocados se conservan para compatibilidad, sin cargarse en la navegación habitual.

Los scripts privados esperan autenticación y datos oficiales antes de ejecutarse. Las conexiones se cargan al abrir su control. La tabla pagina de cien en cien y la sincronización consulta primero metadatos para evitar descargar versiones iguales. No se afirma una reducción arbitraria de memoria por borrar archivos del ZIP.

Se comprobaron como idénticos a 5.0: `js/minuta.js`, `css/minuta.css`, `js/food-alerts-core.js`, `js/minuta-time.js`, `js/minuta-raster.js`, `js/pwa-release.js`, `js/release-worker.js`, `js/update-safety.js`. El bloque completo `parseWorkbookBuffer` del lector Excel también es idéntico. La integración añade autorización y control de versiones alrededor de estos procesos.

Las reglas remotas y el backend ajeno a este paquete no pudieron auditarse desde el ZIP; deben contrastarse antes del despliegue. La autorización de producción y dispositivos físicos no se consideran verificados por revisar estos archivos.
