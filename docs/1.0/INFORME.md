# Red de Productividad Táctica 1.0

Entrega del 10 de diciembre de 2026, construida desde la versión 6.1.3. Compilación de actualización 6.1.4.

## Qué cambió

- Inicio conserva sus tres accesos. Super Admin abre con Ctrl + M y la validación administrativa local. Su directorio pasa de quince a diez herramientas.
- Agenda Móvil ordena por fecha y hora de inicio, conserva registros sin fecha en la vista de todos los eventos y distingue filas con un mismo identificador. Una selección ambigua se cierra al actualizar.
- Las columnas de horario y descripción de alimentación se leen del mismo evento. Cuando coinciden las cantidades de líneas se presentan en paralelo. Cuando difieren, se muestran ambas celdas completas. Las ubicaciones y observaciones específicas aparecen cuando el origen las aporta. En publicaciones nuevas, los asistentes sin registrar se distinguen de cero. Si una publicación anterior ya guardó cero, el dato original se recupera cuando el PC vuelve a publicar el Excel.
- La consulta privada incorpora ingreso con Firebase, vistas por permiso, búsqueda, fecha y uso compartido del registro seleccionado. La Minuta del teléfono utiliza los eventos publicados. Coworking sigue en el equipo de origen.
- El actualizador distingue la versión comercial de la compilación y verifica el historial antes de mostrar la etiqueta de una versión nueva. Agrupa la información técnica de tiempos y evita repetir una consulta de estado al comprobar una instalación vigente.
- Las pantallas comparten los colores corporativos y una presentación compacta para encabezados, controles, filtros, paneles y diálogos. La hoja de estilos de esta entrega solo se aplica en pantalla.

## Funciones y configuraciones conservadas

| Área | Qué conserva |
|---|---|
| Agenda de Eventos | Carga, filtros, búsqueda, tabla, vista previa y colores originales por fecha de Colombia. |
| Minuta | Selección de fecha, filas locales de Coworking, impresión y preparación de imagen. Ctrl + Q prepara la Minuta y Ctrl + A abre Agendas en los contextos existentes. |
| Agenda Móvil operativa | Su dirección, instalación, filtros, caché pública, recordatorios y controles de notificaciones. |
| Super Admin | Ctrl + M, validación de contraseña y rol, Archivo Maestro y Firebase, usuarios y permisos, configuración y mantenimiento, actualizaciones, recuperación, log interno, validación y prueba de Excel, consultas locales y copias de información. |
| Usuarios y datos locales | Mismos mecanismos de autenticación, almacenamiento de eventos, filas manuales, filtros, preferencias y archivos vinculados. La versión comercial se cambia sin migrar esas claves. |
| Firebase y Excel | Misma configuración y cuenta propietaria, proyectos, colecciones, identificadores, enlace de Archivo Maestro y proceso original de importación. La publicación móvil amplía los campos de presentación y distingue cantidades ausentes. |
| PWA y notificaciones | Mismos identificadores y rutas de las instalaciones existentes. La consulta privada añade un identificador propio. Se conserva el código de notificaciones del trabajador y su configuración. |
| Perfiles de la consulta nueva | Identidades del proyecto Firebase y perfil servidor en `rpt_users/{uid}`. Se revisan cuenta activa y permisos en cada solicitud. El servicio ofrece solo lectura. |
| Publicación | Huellas SHA-256, descarga verificada, activación coordinada y recuperación anterior. La programación mutable se conserva por separado. |

## Limpieza

Se retiraron el panel de indicadores, el calendario adicional, la agenda diaria experimental, las métricas y la consulta analítica de empresas. También se retiraron sus controladores y el árbol anterior de paneles estadísticos que carecía de un punto de entrada activo. Se comprobó que las pantallas y scripts restantes conservaran sus dependencias. La validación del catálogo y de los horarios de escenarios se mantiene en Configuración con su misma clave de almacenamiento.

### Archivos retirados de la publicación anterior

- `agenda_dia.html`
- `calendario.html`
- `empresas.html`
- `indicadores.html`
- `js/admin-analytics.js`
- `js/admin-data.js`
- `js/admin-quality.js`
- `js/admin-reports.js`
- `js/admin-statistics.js`
- `js/admin-summary.js`
- `js/admin-ui.js`
- `js/control-center.js`
- `js/operations-core.js`
- `js/operations-export.js`
- `js/operations-navigation.js`
- `js/operations-page.js`
- `js/operations-source.js`
- `js/operations-widgets.js`
- `metricas.html`

## Verificación y límites

Las pruebas utilizaron registros de prueba, dos filas manuales de Coworking y un XLSX importado dos veces. Se comprobó que la segunda importación conservara el número de registros y que la imagen de la Minuta coincidiera con la de referencia. Los controles de color cubrieron once columnas, tres zonas horarias y el cambio de fecha de Colombia. Se probaron pantallas de escritorio, tableta y teléfono.

En Chrome con perfil temporal normal, el manifiesto de la consulta privada pasó la comprobación de instalabilidad y quedó bajo control del trabajador del sitio. Se usaron el SDK de Firebase, autenticación y Firestore en emuladores, con tokens y perfiles de prueba. La prueba del menú nativo capturó el texto seleccionado mediante una implementación de prueba de Web Share. La impresión se verificó como imagen. Quedan para producción el despliegue del servicio, la instalación física en iOS y Android, el envío real a otra aplicación y la recepción de notificaciones push en un dispositivo.

Los ZIP y las pruebas se prepararon localmente. El respaldo recupera el código fuente anterior. La copia de datos productivos corresponde a los mecanismos existentes de respaldo del operador.

## Resultados por grupo


### Operación de escritorio y diseño adaptable (19)

- El inicio conserva exactamente tres accesos, sin KPI, calendario ni menú administrativo disperso
- Agenda de Eventos mantiene filtros, búsqueda, datos y acciones originales
- Minuta conserva todos los eventos y las filas manuales; sus controles siguen activos
- La imagen de la Minuta es idéntica a 6.0.3 y mantiene todas las filas de Coworking
- Ctrl + Q prepara la Minuta de mañana sin enviar mensajes
- Ctrl + A conserva la apertura de Agendas y no se activa dentro de un campo editable
- Ctrl + M solicita y verifica la contraseña administrativa anterior
- Super Admin organiza diez herramientas reales por categorías y permite buscarlas
- Archivo Maestro y Firebase conservan sus controles originales en una única sección
- Actualizaciones y Log interno funcionan sin saturar el inicio ni editar los registros
- Prueba de Excel y validación conservan la lectura original sin alterar datos productivos
- Consultas locales conserva sus funciones sin presentar IA externa desactivada como disponible
- Usuarios y permisos conservan creación, desactivación y contraseña con el proceso original
- Información consulta y descarga una copia existente sin restaurar ni sobrescribir los datos
- El Archivo Maestro importa un XLSX real, actualiza las consultas y no duplica al reimportar
- Agenda Móvil conserva caché, filtros, detalle, alimentación y controles de notificaciones
- Todas las pantallas verificadas se adaptan a 1366, 1440, 1920, 820 y 390 píxeles sin desbordamiento
- Una cuenta de consulta mantiene los tres accesos pero no puede abrir administración ni análisis
- El acceso de inicio de sesión se adapta a escritorio, tableta y teléfono

### Colores, fecha de Colombia y acceso (16)

- original · America/Bogota · 1366 px · colores en las once columnas
- app · America/Bogota · 1366 px · colores en las once columnas
- app · America/Bogota · 820 px · colores en las once columnas
- app · America/Bogota · 390 px · colores en las once columnas
- America/Bogota · cambio de fecha sin recargar, vista previa y datos conservados
- America/Bogota · enlace directo sin validar denegado, inicio y avisos sin pistas
- app · Asia/Tokyo · 1366 px · colores en las once columnas
- app · Asia/Tokyo · 820 px · colores en las once columnas
- app · Asia/Tokyo · 390 px · colores en las once columnas
- Asia/Tokyo · cambio de fecha sin recargar, vista previa y datos conservados
- Asia/Tokyo · enlace directo sin validar denegado, inicio y avisos sin pistas
- app · America/Los_Angeles · 1366 px · colores en las once columnas
- app · America/Los_Angeles · 820 px · colores en las once columnas
- app · America/Los_Angeles · 390 px · colores en las once columnas
- America/Los_Angeles · cambio de fecha sin recargar, vista previa y datos conservados
- America/Los_Angeles · enlace directo sin validar denegado, inicio y avisos sin pistas

### Inicio, recuperación y ediciones pendientes (6)

- Un recurso secundario fallido no bloquea un controlador disponible
- Un inicio que no termina ofrece recuperación en 20 segundos aun sin CSS
- El controlador puede completar un inicio tardío y retirar el error anterior
- La recuperación visible no omite la validación del acceso protegido
- Una actualización sin respuesta deja de inmovilizar la pantalla en 30 segundos
- El bloqueo sigue respetando las ediciones sin guardar

### Instalación, concurrencia y trabajo sin conexión (7)

- Instalación nueva 6.1.4 permite entrar con autenticación local
- La comprobación de inicio reconoce la versión vigente sin aviso
- Una ventana sin respuesta cancela la actualización y permite seguir trabajando
- Las comprobaciones siguientes no repiten el bloqueo automático rechazado
- Al cerrar la ventana pendiente el usuario puede completar la actualización
- La instalación conserva Inicio, Eventos y Minuta disponibles sin conexión
- Agenda Móvil continúa abriendo sin conexión y sin API empresarial

### Migración e integridad desde 6.1.3 (2)

- Una descarga incompleta conserva activa la instalación anterior
- Reintentar tras una publicación completa instala 6.1.4 y conserva los datos locales

### Consulta móvil y publicación en directo (4)

- Ingreso obligatorio y manifiesto instalable con icono, alcance y trabajador activo
- Inicio de sesión real en emulador, búsqueda, consulta de Minuta y aviso de Coworking
- Compartir el registro seleccionado y denegar exportación al retirar el permiso
- Agenda Móvil en directo, orden por hora, identificadores repetidos y alimentación por línea

### Permisos del servidor con Firebase Authentication y Firestore emulados (4)

- Sin sesión, sesión anónima, token incorrecto y perfil ausente
- Permisos de consulta, revocación y campos privados
- Selección compartida desde su propio registro y cambios de origen
- La cuenta suspendida en Auth pierde acceso incluso con un token previo

## Integridad de la entrega

243 recursos con SHA-256 comprobado. 428 referencias locales revisadas en HTML. El descriptor del trabajador coincide byte por byte con el descriptor publicado. El ZIP de publicación contiene 247 archivos y excluye el servicio privado, los materiales de pruebas y el JSON mutable.

SHA-256 del ZIP de publicación  
`a5343a0eecf4c45ddb1178bf31ade77b9695e3076b545e04f74c970541bf21a5`

## Inventario de archivos fuente

El listado compara el respaldo con los archivos de implementación de la entrega. Los documentos del informe y los resultados de la verificación se adjuntan adicionalmente.

### Modificados

- `administracion.html`
- `agenda.webmanifest`
- `agenda_movil.html`
- `agendas.html`
- `asistente.html`
- `configuracion.html`
- `eventos.html`
- `index.html`
- `informacion.html`
- `js/admin-access.js`
- `js/agenda-movil.js`
- `js/firebase-sync.js`
- `js/navigation-policy.js`
- `js/operations-settings.js`
- `js/page-start.js`
- `js/pwa-release.js`
- `js/release-info.js`
- `js/system-version.js`
- `js/technical-center.js`
- `js/update-page.js`
- `laboratorio.html`
- `login.html`
- `manifest.webmanifest`
- `mantenimiento.html`
- `minuta.html`
- `minuta_compartir.html`
- `offline.html`
- `package.json`
- `recuperacion.html`
- `release-history.json`
- `release.json`
- `sw.js`
- `tests/corporate.cjs`
- `tests/updates.cjs`
- `tests/upgrade-integrity.cjs`
- `tools/build.py`
- `usuarios.html`
- `validacion.html`

### Incorporados

- `GUIA_1.0.md`
- `backend-consulta/firebase.json`
- `backend-consulta/functions/consulta.js`
- `backend-consulta/functions/consulta.test.cjs`
- `backend-consulta/functions/index.js`
- `backend-consulta/functions/package-lock.json`
- `backend-consulta/functions/package.json`
- `consulta/consulta.js`
- `consulta/index.html`
- `consulta/manifest.webmanifest`
- `css/rpt-1.css`
- `js/mobile-record.js`
- `tests/consulta-movil.cjs`
- `tests/emuladores/firebase.json`
- `tests/emuladores/firestore.rules`

### Retirados

- `agenda_dia.html`
- `calendario.html`
- `empresas.html`
- `indicadores.html`
- `js/admin-analytics.js`
- `js/admin-data.js`
- `js/admin-quality.js`
- `js/admin-reports.js`
- `js/admin-statistics.js`
- `js/admin-summary.js`
- `js/admin-ui.js`
- `js/control-center.js`
- `js/operations-core.js`
- `js/operations-export.js`
- `js/operations-navigation.js`
- `js/operations-page.js`
- `js/operations-source.js`
- `js/operations-widgets.js`
- `metricas.html`
- `tests/density-performance.cjs`
- `tests/migration610.cjs`
- `tests/operations-core.cjs`
- `tests/operations-ui.cjs`
