# Auditoría final de Red de Productividad Táctica 1.0

Edición del 10 de diciembre de 2026. Origen 1.0, compilación 6.1.4. Entrega 1.0, compilación 6.1.5.

## Resultado

Se aprobaron 66 comprobaciones de funcionamiento y 648 referencias locales de HTML, hojas de estilo, módulos y manifiestos. La publicación contiene 202 archivos, de los que 198 están enumerados individualmente en el descriptor. El trabajador incluye ese mismo descriptor. Se verificaron todos los SHA-256, los bytes de cada entrada del ZIP y la ausencia de archivos idénticos en la lista de recursos.

| Medida | Origen | Final |
|---|---:|---:|
| Recursos verificados por el actualizador | 243 | 198 |
| Archivos de la publicación | 247 | 202 |
| Bytes antes de comprimir | 2,642,563 | 2,124,292 |
| Bytes del ZIP para publicar | 1,080,635 | 829,581 |

## Hallazgos y correcciones

- La contraseña inicial común del escritorio estaba incluida en el código. En un navegador nuevo se eligen usuario y contraseña, se confirma la contraseña y se guarda su derivación PBKDF2 con sal aleatoria. La creación se serializa entre pestañas y verifica el registro antes de escribir. Las cuentas existentes conservan sus credenciales. Una contraseña de la versión antigua que todavía esté en uso debe cambiarse desde Usuarios. La auditoría del paquete comprobó que el valor anterior, claves privadas PEM y credenciales de servicio buscadas no aparecen en los archivos publicados.
- El manifiesto de la consulta privada podía compartir identidad con la instalación de escritorio. Ahora el navegador toma como identidad la dirección completa de inicio de la consulta. Se comprobó la identidad calculada por Chrome, la instalación y el lanzamiento de la aplicación instalada.
- La búsqueda de botones y tablas se repetía sobre toda la página al cambiar cualquier nodo. Ahora se actualizan los controles añadidos y las tablas afectadas. La navegación conserva los eventos y los manejadores originales.
- La Agenda incluía un panel de gráficas cuya única condición de activación correspondía a un filtro retirado. Se quitaron ese panel, sus controladores y las dos librerías exclusivas. Se conservaron los filtros reales, el resumen de los registros visibles y los colores de fecha.
- Había cuatro copias de la recuperación con nombres de versión. La ruta vigente es `recuperar_acceso.htm`. El trabajador y la página de error de GitHub Pages encaminan los marcadores anteriores a la recuperación vigente.
- Se conservó una sola copia publicada del código del trabajador. Su fuente de construcción permanece en el proyecto. Se revisaron dependencias estáticas, iconos seleccionados mediante código y licencias antes de retirar recursos.
- Se unificaron la presentación de encabezados, formularios, botones, paneles, estados y diálogos en pantalla. La misma prueba de impresión de Minuta sigue produciendo la imagen de referencia. La alimentación de Agenda Móvil conserva horario y detalle de su propio registro, incluidos eventos con el mismo identificador.
- El aviso informativo de almacenamiento se cierra manualmente o desaparece tras 8,5 segundos. Se recuerda por ámbito de la aplicación y admite movimiento reducido. El registro indica que se mostró el aviso. No registra consentimiento. En la revisión del código propio no se identificaron servicios de publicidad ni analítica de terceros. La responsabilidad sobre la autorización del tratamiento real de datos corresponde al operador. [Resolución 14015 de la SIC](https://sedeelectronica.sic.gov.co/sites/default/files/estados/072022/RE14015-2021.pdf).

## Caché y trabajador

Cada compilación tiene una caché identificada por el ámbito, el número técnico y la huella del descriptor. Una versión entra en servicio tras completar la verificación. Al activarse o confirmarse, se conservan la versión activa, la anterior recuperable y las copias vinculadas a ventanas abiertas. Se depuran las cachés retiradas y las copias antiguas que poseen la marca de finalización del mismo ámbito. Se limpian asociaciones de ventanas ya cerradas. Las solicitudes de una pestaña vinculada utilizan la versión correspondiente. Se eliminó una escritura repetida por cada recurso solicitado.

El ensayo creó una caché antigua de la aplicación y otra ajena, un vínculo caducado y valores de sesión, cookie y trabajo pendiente. Se comprobó la retirada de la copia antigua y la conservación de los demás datos. También se probó un archivo incompleto durante una actualización real entre compilaciones locales. El equipo conservó la instalación anterior y pudo reintentar cuando se completó el paquete.

## Rendimiento medido

Tiempos en milisegundos. Para navegación y Excel se ejecutaron cinco sesiones nuevas de Chrome por versión, consecutivamente, a 1366 × 768 y con los mismos 120 registros. Se midió desde la navegación hasta la señal de página preparada y desde la acción hasta el resultado visible o el fin de la importación. Las mediciones de navegación aíslan el código local y excluyen el trabajador y la red externa. Las pruebas de Firebase usaron emuladores y el conjunto reducido de eventos del ensayo móvil.

| Operación | Antes, ms | Después, ms | Muestras por versión |
|---|---:|---:|---:|
| Ingreso | 150 | 230 | 5 |
| Inicio | 110 | 184 | 5 |
| Agenda de Eventos | 245 | 460 | 5 |
| Búsqueda (120 eventos) | 17 | 23 | 5 |
| Minuta | 148 | 306 | 5 |
| Super Admin | 119 | 215 | 5 |
| Importación y sincronización local XLSX (120 filas) | 25 | 43 | 5 |
| Usuarios | 117 | 218 | 5 |
| Configuración | 133 | 215 | 5 |
| Validación de Excel | 118 | 249 | 5 |
| Prueba de Excel | 124 | 282 | 5 |
| Consultas locales | 117 | 290 | 5 |
| Información y copias | 93 | 174 | 5 |
| Actualizaciones | 78 | 183 | 5 |
| Agendas para copiar | 162 | 342 | 5 |
| Agenda Móvil | 125 | 278 | 5 |
| Consulta privada al servicio Firebase local | 55 | 68 | 4 |
| Publicación Firestore hasta cambio visible en Agenda Móvil | 43 | 126 | 5 |
| Detección automática de nueva compilación | 58923 | 26537 | 1 |

Las filas con varias muestras muestran la mediana. La detección automática es una observación por versión y depende de la fase del sondeo periódico. Las mediciones locales incluyen variación del equipo y del navegador. Los tiempos mayores se presentan junto a los menores.

## Alcance y pendientes

- Chrome de escritorio, cinco tamaños de pantalla entre 390 y 1920 píxeles y consulta privada desde 320 píxeles. La PWA se instaló y lanzó en un perfil temporal de Chrome. Teléfono y tableta se probaron mediante emulación. Quedan pendientes los dispositivos físicos, incluido Safari de iPhone.
- La prueba de compartir verificó el texto seleccionado y la retirada del permiso mediante una implementación de prueba del menú nativo. El envío a otra aplicación en un teléfono físico queda pendiente.
- Se comprobó que el trabajador llama una vez a la API nativa de notificaciones para un aviso válido, descarta el duplicado y el aviso vencido. El navegador de pruebas no enumeró una notificación visible en el sistema operativo. La recepción push remota requiere el servicio y la configuración de producción.
- La consulta privada usa Firebase Auth y permisos del servidor de solo lectura. La Agenda Móvil operativa existente sigue recibiendo la programación que el operador decide publicar. Los usuarios y contraseñas locales pertenecen al navegador de escritorio. No se cambió la política de visibilidad de la publicación operativa.
- Las pruebas cubren recorridos reales, con resultados detallados a continuación. El inventario de controles estáticos no acredita que se haya ejercitado cada combinación posible de botón, formulario, permiso y estado. El envío push real, el diálogo del sistema para vincular un archivo físico y las cuentas de producción requieren validación del operador.
- La publicación no se desplegó. Preservar `data/eventos_publicos.json` si ya existe y las configuraciones externas del sitio. El respaldo adjunto contiene el proyecto fuente anterior. Las bases productivas y los datos locales conservan su respaldo operativo habitual.

## Pruebas por grupo

### Operación y diseño adaptable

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

### Colores y acceso oculto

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

### Arranque y trabajo pendiente

- Un recurso secundario fallido no bloquea un controlador disponible
- Un inicio que no termina ofrece recuperación en 20 segundos aun sin CSS
- El controlador puede completar un inicio tardío y retirar el error anterior
- La recuperación visible no omite la validación del acceso protegido
- Una actualización sin respuesta deja de inmovilizar la pantalla en 30 segundos
- El bloqueo sigue respetando las ediciones sin guardar

### Actualización y operación sin conexión

- Instalación nueva 6.1.5 permite entrar con autenticación local
- La comprobación de inicio reconoce la versión vigente sin aviso
- Una ventana sin respuesta cancela la actualización y permite seguir trabajando
- Las comprobaciones siguientes no repiten el bloqueo automático rechazado
- Al cerrar la ventana pendiente el usuario puede completar la actualización
- La instalación conserva Inicio, Eventos y Minuta disponibles sin conexión
- Agenda Móvil continúa abriendo sin conexión y sin API empresarial

### Migración desde la primera 1.0

- Una descarga incompleta conserva activa la instalación anterior
- Reintentar tras una publicación completa instala 6.1.5 y conserva los datos locales

### Consulta privada, alimentación, notificaciones e instalación

- Ingreso obligatorio y manifiesto instalable con icono, alcance y trabajador activo
- Inicio de sesión real en emulador, búsqueda, consulta de Minuta y aviso de Coworking
- Compartir el registro seleccionado y denegar exportación al retirar el permiso
- Agenda Móvil en directo, orden por hora, identificadores repetidos y alimentación por línea
- Notificación local de alimentación, vigencia y deduplicación
- Instalar la PWA en Chrome y abrir la aplicación instalada

### Primera cuenta, almacenamiento, recuperación y configuración

- Aviso informativo accesible, cierre y persistencia entre páginas
- Primera cuenta local, confirmación de contraseña y restricción tras configurarla
- Depuración limitada a versiones caducadas y vínculos cerrados, con conservación del sitio vecino y del trabajo local
- Recuperación desde una dirección antigua y reapertura conservando la sesión
- Acceso denegado al panel sin validación y configuración de escenarios con persistencia
- Desaparición automática del aviso informativo

### Autorización con Firebase Auth y Firestore emulados

- Sin sesión, sesión anónima, token incorrecto y perfil ausente
- Permisos de consulta, revocación y campos privados
- Selección compartida desde su propio registro y cambios de origen
- La cuenta suspendida en Auth pierde acceso incluso con un token previo

## Archivos retirados de la publicación

- `assets/agenda-brand/favicon.ico`
- `assets/agenda-brand/icon-96.png`
- `assets/agenda-brand/logo-full-dark.png`
- `assets/agenda-brand/logo-full-light.png`
- `assets/agenda-brand/logo-full-light.svg`
- `assets/agenda-brand/logo-full-mono.png`
- `assets/agenda-brand/logo-full-mono.svg`
- `assets/agenda-brand/logo-small.svg`
- `assets/agenda-brand/logo-symbol-light.svg`
- `assets/agenda-brand/logo-symbol-mono.svg`
- `assets/icon-180.png`
- `assets/operations/building-2.svg`
- `assets/operations/chart-no-axes-combined.svg`
- `assets/operations/circle-check.svg`
- `assets/operations/circle-help.svg`
- `assets/operations/circle-x.svg`
- `assets/operations/credit-card.svg`
- `assets/operations/layout-dashboard.svg`
- `assets/operations/menu.svg`
- `assets/operations/save.svg`
- `assets/operations/triangle-alert.svg`
- `assets/operations/user-round.svg`
- `assets/operations/utensils.svg`
- `assets/ui/chart.svg`
- `assets/vendor/chart-4.6.1.min.js`
- `assets/vendor/chartjs-datalabels-2.2.0.min.js`
- `css/configuracion.css`
- `css/estilos.css`
- `css/index.css`
- `css/mantenimiento.css`
- `css/nav-clean.css`
- `css/operating-center.css`
- `js/admin-center.js`
- `js/app.js`
- `js/data-core.js`
- `js/device-heartbeat.js`
- `js/device-registry.js`
- `js/home-access.js`
- `js/index.js`
- `js/loader-guard.js`
- `js/puente_movil_eventos.js`
- `js/recover-access.js`
- `js/release-worker.js`
- `restablecer_6_0_3.htm`
- `restablecer_6_1_0.htm`
- `restablecer_6_1_1.htm`
- `restablecer_6_1_2.htm`

## Archivos añadidos

- `404.html`
- `js/storage-notice.js`

## Archivos modificados

- `administracion.html`
- `agenda_movil.html`
- `agendas.html`
- `asistente.html`
- `configuracion.html`
- `consulta/index.html`
- `consulta/manifest.webmanifest`
- `css/operations.css`
- `css/rpt-1.css`
- `eventos.html`
- `index.html`
- `informacion.html`
- `js/corporate-ui.js`
- `js/eventos.js`
- `js/loading.js`
- `js/local-auth.js`
- `js/login.js`
- `js/page-start.js`
- `js/release-info.js`
- `js/system-version.js`
- `laboratorio.html`
- `login.html`
- `mantenimiento.html`
- `minuta.html`
- `minuta_compartir.html`
- `offline.html`
- `recuperacion.html`
- `recuperar_acceso.htm`
- `release-history.json`
- `release.json`
- `sw.js`
- `usuarios.html`
- `validacion.html`

## Archivos finales

- `.gitattributes`
- `.nojekyll`
- `404.html`
- `administracion.html`
- `agenda.webmanifest`
- `agenda_movil.html`
- `agendas.html`
- `asistente.html`
- `assets/agenda-brand/apple-touch-icon.png`
- `assets/agenda-brand/badge-96.png`
- `assets/agenda-brand/favicon.svg`
- `assets/agenda-brand/icon-192.png`
- `assets/agenda-brand/icon-512.png`
- `assets/agenda-brand/icon-maskable-192.png`
- `assets/agenda-brand/icon-maskable-512.png`
- `assets/agenda-brand/logo-full-dark.svg`
- `assets/agenda-brand/logo-symbol-dark.svg`
- `assets/icon-192.png`
- `assets/icon-512.png`
- `assets/operations/LICENSE-Inter.txt`
- `assets/operations/LICENSE-Lucide.txt`
- `assets/operations/archive.svg`
- `assets/operations/arrow-left.svg`
- `assets/operations/arrow-up-right.svg`
- `assets/operations/bell.svg`
- `assets/operations/calendar-check.svg`
- `assets/operations/calendar-days.svg`
- `assets/operations/check-check.svg`
- `assets/operations/chevron-left.svg`
- `assets/operations/chevron-right.svg`
- `assets/operations/clock.svg`
- `assets/operations/copy.svg`
- `assets/operations/download.svg`
- `assets/operations/eye.svg`
- `assets/operations/file-check-2.svg`
- `assets/operations/folder-open.svg`
- `assets/operations/info.svg`
- `assets/operations/inter-latin.woff2`
- `assets/operations/link.svg`
- `assets/operations/list-todo.svg`
- `assets/operations/lock-keyhole.svg`
- `assets/operations/log-out.svg`
- `assets/operations/notebook-pen.svg`
- `assets/operations/plus.svg`
- `assets/operations/printer.svg`
- `assets/operations/refresh-cw.svg`
- `assets/operations/search.svg`
- `assets/operations/settings.svg`
- `assets/operations/shield-check.svg`
- `assets/operations/smartphone.svg`
- `assets/operations/trash-2.svg`
- `assets/operations/users.svg`
- `assets/operations/x.svg`
- `assets/ui/building.svg`
- `assets/ui/calendar.svg`
- `assets/ui/clock.svg`
- `assets/ui/cloud.svg`
- `assets/ui/file.svg`
- `assets/ui/home.svg`
- `assets/ui/message.svg`
- `assets/ui/minute.svg`
- `assets/ui/mobile.svg`
- `assets/ui/payment.svg`
- `assets/ui/print.svg`
- `assets/ui/search.svg`
- `assets/ui/settings.svg`
- `assets/ui/shield.svg`
- `assets/ui/tools.svg`
- `assets/ui/update.svg`
- `assets/ui/users.svg`
- `assets/vendor/LICENSE-chartjs.txt`
- `assets/vendor/LICENSE-datalabels.txt`
- `assets/vendor/LICENSE-sheetjs.txt`
- `assets/vendor/xlsx-0.20.3.min.js`
- `configuracion.html`
- `consulta/consulta.js`
- `consulta/index.html`
- `consulta/manifest.webmanifest`
- `css/admin-tools.css`
- `css/agenda-compact.css`
- `css/agenda-dialog.css`
- `css/agenda-movil.css`
- `css/agenda-premium.css`
- `css/agendas.css`
- `css/assistant.css`
- `css/control-center.css`
- `css/corporate-611.css`
- `css/corporate-ui.css`
- `css/enterprise-print.css`
- `css/enterprise-refinements.css`
- `css/enterprise-v5.css`
- `css/enterprise-v6.css`
- `css/eventos.css`
- `css/excel-sync.css`
- `css/firebase-sync.css`
- `css/interaction-polish.css`
- `css/interface-polish.css`
- `css/login.css`
- `css/maintenance-special.css`
- `css/minuta-share.css`
- `css/minuta.css`
- `css/mobile-operating.css`
- `css/operations.css`
- `css/premium-system.css`
- `css/professional-ui.css`
- `css/pwa-compat.css`
- `css/rpt-1.css`
- `css/technical-workspace.css`
- `css/usuarios.css`
- `eventos.html`
- `index.html`
- `informacion.html`
- `js/admin-access.js`
- `js/admin-hub.js`
- `js/admin-modal.js`
- `js/admin-records.js`
- `js/admin-shortcut.js`
- `js/agenda-content.js`
- `js/agenda-dialog.js`
- `js/agenda-movil.js`
- `js/agenda-operations.js`
- `js/agenda-page.js`
- `js/agenda-reminders.js`
- `js/agenda-requirements.js`
- `js/agendas.js`
- `js/assistant-config.js`
- `js/assistant-core.js`
- `js/assistant.js`
- `js/audit-store.js`
- `js/auth-guard.js`
- `js/backup-store.js`
- `js/components/enterprise-ui.js`
- `js/configuracion.js`
- `js/core/theme.js`
- `js/corporate-ui.js`
- `js/event-notes.js`
- `js/event-query.js`
- `js/eventos.js`
- `js/excel-sync.js`
- `js/firebase-app-check.js`
- `js/firebase-config.js`
- `js/firebase-sync.js`
- `js/food-alerts-core.js`
- `js/information-page.js`
- `js/laboratorio.js`
- `js/loading.js`
- `js/local-auth.js`
- `js/local-record-store.js`
- `js/login.js`
- `js/maintenance-admin.js`
- `js/maintenance-client.js`
- `js/maintenance-guard.js`
- `js/maintenance-state.js`
- `js/mantenimiento.js`
- `js/minuta-raster.js`
- `js/minuta-share-preview.js`
- `js/minuta-share.js`
- `js/minuta-time.js`
- `js/minuta.js`
- `js/mobile-record.js`
- `js/navigation-policy.js`
- `js/notifications.js`
- `js/operating-center.js`
- `js/operations-settings.js`
- `js/page-start.js`
- `js/performance-monitor.js`
- `js/push-client.js`
- `js/push-config.js`
- `js/push-ui.js`
- `js/pwa-context.js`
- `js/pwa-release.js`
- `js/pwa.js`
- `js/recovery-access.js`
- `js/release-info.js`
- `js/release-probe.js`
- `js/secondary-start.js`
- `js/session-ui.js`
- `js/storage-notice.js`
- `js/system-log.js`
- `js/system-version.js`
- `js/technical-center.js`
- `js/technical-log.js`
- `js/ui-icons.js`
- `js/update-page.js`
- `js/update-safety.js`
- `js/usuarios.js`
- `js/validacion-page.js`
- `js/validation.js`
- `laboratorio.html`
- `login.html`
- `manifest.webmanifest`
- `mantenimiento.html`
- `minuta.html`
- `minuta_compartir.html`
- `offline.html`
- `recuperacion.html`
- `recuperar_acceso.htm`
- `release-history.json`
- `release.json`
- `sw.js`
- `usuarios.html`
- `validacion.html`

Las huellas, tamaños, muestras originales y controles detectados están en la carpeta `docs/final` del proyecto completo.
