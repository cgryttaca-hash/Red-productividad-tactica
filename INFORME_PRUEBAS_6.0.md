# Informe de pruebas 6.0

Fecha: 8 de diciembre de 2026. Zona horaria operativa: America/Bogota.

## Resultado y alcance

Las comprobaciones locales finales enumeradas abajo aprobaron. No se desplegó el proyecto real. **La entrega necesita configurar y comprobar API, Firebase y App Check antes de publicarse.** La verificación de producción rechaza correctamente los parámetros aún vacíos; no se declara una publicación preparada para uso real sin completarlos.

Las pruebas usan Auth, Functions, Firestore y Storage Emulator oficiales con el proyecto ficticio `demo-rpt6`, además de Chrome real sin interfaz visible. Los nombres, cuentas, eventos y números de las capturas pertenecen exclusivamente a pruebas, no a la operación del usuario. Las credenciales de QA se generaron aleatoriamente y se excluyeron del paquete.

| Conjunto | Comprobaciones finales | Resultado | Evidencia |
|---|---:|---|---|
| Servidor y seguridad | 24 casos; 25 resultados Node incluyendo el contenedor | Aprobado | `docs/evidencias/server-results.tap` |
| Contratos y estructura | 8 casos; 9 resultados Node incluyendo el contenedor | Aprobado | `docs/evidencias/contracts-results.tap` |
| Interfaz y flujos | 44 | Aprobado; cero errores JavaScript de página | `docs/evidencias/browser-results.json` |
| Instalación y recuperación PWA | 5 | Aprobado | `docs/evidencias/pwa-results.json` |
| Reglas Storage | 4 solicitudes reales a emulador | Aprobado | `docs/evidencias/storage-results.json` |
| Integridad de publicación | 193 recursos y digest | Aprobado | `release.json`, `tools/check-release.py` |
| Dependencias productivas de Functions | 206 dependencias totales/optativas registradas | 0 avisos en npm audit en la fecha de revisión | `docs/evidencias/dependencies-audit.json` |
| Configuración para producción | API/App Check intencionalmente vacíos | Rechazo esperado; requiere configuración externa | `python tools/check-release.py --production` |

Digest verificado: `4a4d0674bb97210102aeeeea8f9aa22f7e2221b187fa82450aa1ea8c960c158a`. El archivo JSON público de datos es un recurso mutable separado del descriptor de código, como en el gestor original; se conserva vacío y sin datos privados.

## Verificación funcional

Se ejecutaron login autorizado y contraseña incorrecta; sesión, elevación por contraseña, cierre, suspensión, vencimiento, revocación y denegación por rol. Se intentaron accesos sin identidad, escrituras directas a Firestore, acceso a datos privados y solicitudes con permisos superiores enviados desde el cliente. El usuario Consulta no obtuvo administración al modificar su almacenamiento local.

La importación utilizó un XLSX generado para QA con hoja mensual reconocida por el lector original. Se comprobó cancelación sin reemplazar datos, importación autorizada, conservación exacta de horarios/descripciones de alimentación, revisión, publicación y respaldo. No se utilizó un Excel operativo adjunto porque no estaba incluido en la base oficial.

Se crearon, consultaron, editaron, buscaron, filtraron, exportaron y eliminaron eventos desde la interfaz y mediante la API. Se probó concurrencia con dos peticiones de la misma revisión; solo una pudo confirmar. Una edición abierta también rechazó una modificación remota posterior, sin sobrescribirla.

Se generó una impresión PDF de Minuta en Chrome para validar el flujo de impresión, se abrieron Agendas con Ctrl + A y la vista para compartir con Ctrl + Q, y se generó un PNG real que incluyó el texto de la fila Coworking de prueba. No se enviaron mensajes de WhatsApp ni correos reales; la recuperación creó una acción válida en Auth Emulator.

La Agenda Móvil leyó los bloques publicados por Firestore Emulator, mostró alimentación y conservó la consulta en caché al perder conexión. Se verificó la navegación inferior. El planificador original aprobó alimentación exclusivamente, aviso de quince minutos antes, zona Bogotá, cancelaciones, duplicados y conservación de AM/PM.

La PWA instaló primero la publicación 5.0 original, rechazó una 6.0 con CSS alterado, conservó la caché 5.0, instaló la 6.0 íntegra, abrió sin conexión y recuperó la caché anterior mediante el protocolo original. No se redujo la validación de hashes para hacer pasar la prueba.

## Pantallas y tamaños

Se revisaron Inicio, Eventos, Minuta, Super Administrador y Asistente con 1920×1080, 1366×900, 820×1180, 360×800 y 390×844. Se comprobó que el ancho de la página no desbordara la ventana; las tablas anchas usan su contenedor de desplazamiento. Se guardaron capturas y se inspeccionaron visualmente ejemplos de administración, Eventos móvil y Agenda Móvil. También se comprobó la preferencia de modo oscuro.

## Fallos encontrados y corregidos

- Mensajes técnicos de contraseña incorrecta: sustituidos por una explicación uniforme.
- IDs y controles duplicados al clonar la tabla: corregidos en la vista previa.
- Carga de controles antes de terminar su inicialización: protegida hasta quedar lista, para conservar entradas y atajos.
- Generación del descriptor: ajustada al formato exacto de lista esperado por el worker original y verificada con una instalación real.
- Revisión de formularios: conservada desde su apertura para impedir una sobrescritura tras una actualización remota.
- Un cierre local con error de red no deja abierta una identidad del navegador por fallar la confirmación remota.

Hubo ensayos de QA con entrada SDK CommonJS, selección de foco/etiqueta incorrecta, hoja no mensual y marcador remoto repetido. Se corrigieron los fixtures y se repitieron; sus fallos no se contaron como aprobaciones ni justificaron modificar la lógica original de Excel o Minuta.

## Pendientes externos y límites

No se probaron despliegue real, tokens App Check reales, entrega de correos, Web Push remoto, IA generativa externa, instalación táctil real en Android/iOS ni impresión física. Las vistas de Android/iPhone son tamaños de Chrome, no pruebas en esos sistemas operativos. Los permisos nativos del selector de archivos y el cambio de un libro abierto en Excel real conservan su implementación original y requieren un ensayo operativo.

El emulador usó Node 24 disponible en el entorno; Functions se configura para Node 22 y debe validarse en el despliegue de ensayo. Los respaldos del panel cubren programación, no Authentication ni toda la infraestructura. No se acredita autorización de producción por aprobar un emulador. Las listas administrativas y de historial tienen los límites señalados en la guía de seguridad.

## Detalle de las comprobaciones de navegador, PWA y Storage

- Login rechaza contraseña incorrecta sin abrir módulos.
- Login Firebase, navegación y Ctrl + M con contraseña.
- Ocho secciones administrativas consultan la API.
- Agenda, búsqueda, filtros y vistas de calendario.
- Crear, editar y eliminar desde formularios reales.
- Exportación XLSX descargable.
- Minuta usa datos oficiales y permite fecha e impresión.
- Ctrl + A abre Agenda para copiar programación.
- Asistente consulta registros y ayuda de navegación.
- Ctrl + Q genera PNG y conserva todas las filas Coworking.
- Crear usuario desde administración y recuperar contraseña real en emulador.
- Respaldos: creación y verificación desde controles administrativos.
- Excel original: cancelar protege datos; confirmar sincroniza con respaldo.
- Edición abierta rechaza una revisión remota más reciente.
- Responsive desktop · index.
- Responsive desktop · eventos.
- Responsive desktop · minuta.
- Responsive desktop · administracion.
- Responsive desktop · asistente.
- Responsive laptop · index.
- Responsive laptop · eventos.
- Responsive laptop · minuta.
- Responsive laptop · administracion.
- Responsive laptop · asistente.
- Responsive tablet · index.
- Responsive tablet · eventos.
- Responsive tablet · minuta.
- Responsive tablet · administracion.
- Responsive tablet · asistente.
- Responsive android · index.
- Responsive android · eventos.
- Responsive android · minuta.
- Responsive android · administracion.
- Responsive android · asistente.
- Responsive iphone · index.
- Responsive iphone · eventos.
- Responsive iphone · minuta.
- Responsive iphone · administracion.
- Responsive iphone · asistente.
- Modo oscuro conserva el contenido y la preferencia.
- Cerrar sesión y recargar no recupera acceso privado.
- Agenda Móvil pública: consulta, alimentos, filtros y navegación inferior.
- Agenda Móvil conserva consulta en caché sin conexión.
- Usuario Consulta: no aparece crear y no accede a administración.
- Instalación real de la PWA 5.0 con 178 recursos originales.
- Recurso alterado rechaza la 6.0 y conserva la 5.0.
- Descarga íntegra de la 6.0 y activación sin perder la versión anterior.
- Modo sin conexión abre la Agenda Móvil desde caché verificada.
- Protocolo de recuperación vuelve a la caché íntegra 5.0.
- Storage deniega lectura sin identidad.
- Storage deniega escritura sin identidad.
- Storage deniega lectura con identidad Firebase.
- Storage deniega escritura con identidad Firebase.
