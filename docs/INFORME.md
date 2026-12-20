> Histórico de la edición anterior. En 1.0.3 sigue LEEME_1.0.3.md. El acceso administrativo es central y el nombre del paquete de publicación es PUBLICACION_WEB.zip.

# Red de Productividad Táctica · Informe 1.0.1
19 de diciembre de 2026 · Hora de Colombia · Compilación 6.1.10

**Resultado** · Entrega verificada en entorno de prueba. La publicación real sigue pendiente. No se ejecutó ningún cambio en GitHub, en las cuentas reales ni en las bases de producción.

## Qué se modificó

Se trabajó sobre una copia del proyecto 6.1.9. La revisión inicial registró 273 archivos y 207 recursos del manifiesto anterior. La nueva aplicación conserva la secuencia técnica para que el instalador reconozca la actualización. El número visible pasa de 1.0 a 1.0.1. La distribución resultante tiene 203 archivos, con 198 recursos verificados por el manifiesto.

| Área | Cambio |
|---|---|
| Inicio | Accesos por permisos, iconos, carga protegida, diseño de escritorio y pantalla estrecha, movimiento reducido. |
| Ingreso | Cuenta propietaria de Firebase como único Super Admin, usuarios habilitados uno por uno y con permisos explícitos. |
| Control M | Bloqueo y contador, permisos, usuarios, sesiones, roles, perfiles, sedes, temporadas, mensajes, cumpleaños, auditoría e historial. |
| Renovación | Vista previa, fechas editables, apertura manual o programada, excepción administrativa local. La plantilla de 2027 permanece sin activar. |
| Programación | Calendario mensual, semanal y diario, filtros, detalles y programación compartida. Excel continúa como editor de eventos. |
| Minuta y Agendas | Coworking compartido por sede, notas y contactos por registro publicado, aviso ante ediciones simultáneas. |
| Consulta y avisos | Validación del perfil y de los módulos en las funciones auxiliares. Se mantiene la programación de alimentación de Bogotá. |
| Retiro de mensajería | Se retiró la integración de envío de la Minuta, sus recursos y el atajo asociado. El anexo reserva Ctrl + Q para el propietario durante un bloqueo. |
| IA | Generación opcional de propuestas de texto e imagen desde servidor. Requiere activar el proveedor. |

Los cambios de contenido, fechas, bloqueos, derechos y preferencias compartidas se propagan por Firebase. Los cambios de código, nuevas vistas, recursos o permisos de servidor necesitan reconstrucción y publicación. Los vínculos al archivo, el cierre de un aviso individual y preferencias personales se conservan por dispositivo.

## Pruebas ejecutadas

Chrome 159 y Edge 159 de escritorio en un PC, con contextos aislados. Las cuentas y registros fueron de ensayo. Se usaron los emuladores de Firebase Auth y Firestore con el controlador real de la función servido localmente. Se redirigieron el SDK, el proyecto, el origen y el UID a pruebas. Se ejercitaron 26 comprobaciones agrupadas del recorrido principal, cuatro casos de la consulta auxiliar, tres pruebas de políticas y dos escenarios del actualizador. Se validaron 94 archivos JavaScript, la carga del servicio, 533 referencias y los 198 recursos del manifiesto. El aviso de desconexión de Firestore fue provocado durante el ensayo sin red. El recorrido final terminó sin excepciones no controladas de página.

### Controles del documento principal

| Nº | Verificación y alcance |
|---|---|
| 1–4 | Ingreso, salida, bloqueo de un perfil antiguo sin aprobación, permisos por rol, Ctrl + M del dueño, rechazo de comandos de usuario y de solicitudes administrativas. |
| 5 | Acceso directo a Control M y ventanas suspendidas. Se comprobó la denegación de datos y de escritura restringida. |
| 6–7 | Cambio de contraseña con dos sesiones del mismo usuario. Cierre general comprobado con propietario y operador. |
| 8–10 | Cambio de mensajes y permisos recibido en el otro navegador. Pérdida y recuperación de red en sesión normal y durante bloqueo. Los dos navegadores funcionaban en un solo equipo físico. |
| 11 | Activación, mantenimiento, bloqueo de ventana y de edición, restauración y filtro por sede. |
| 12–13 | Inicio del propietario con ocho accesos y del operador con cinco. Ventanas de 360, 390, 768, 1.280 y 1.366 píxeles. Navegación y once apartados de Control M. |
| 14 | Se comprobaron doce identificadores de tema y sus SVG, Pascua 2026, Halloween manual, modo institucional y reducción del movimiento. No se calificó visualmente cada animación en cada dispositivo. |
| 15–16 | Borrador privado, publicación y cierre de un aviso, calendario de cumpleaños, creación y eliminación desde la interfaz. Falta una prueba de espera real durante el cambio de día. |
| 17–20 | Mismo evento de prueba en Agenda, Minuta por fecha, Agendas, Agenda Móvil y calendario en tres vistas. XLSX generado e importado, publicación en Firestore de ensayo y lectura en el otro navegador. Se verificaron dos líneas de horario y alimentación. Conflictos de Coworking y plantillas rechazados. Pendientes el maestro real, la impresión física y avisos push de campo. |
| 21–22 | Búsqueda en recursos publicados de la integración retirada y su combinación anterior. Se conserva la excepción obligatoria del anexo. |
| 23 | Ocho iconos en el inicio, imágenes, carga de los módulos y dos pruebas de integridad de actualización desde 6.1.9. Una descarga alterada conservó la instalación anterior y el reintento completo preservó los datos locales de prueba. |
| 24 | Carga local de Inicio con CPU ralentizada cuatro veces en Chrome. Medición puntual de 726 ms en la ejecución final, sin equivalencia con un teléfono físico de gama baja. |
| 25 | Reglas en emulador con cuenta no autorizada, denegación de lectura directa de control, publicación del propietario, verificación de permisos y rutas. No se probaron las reglas de un entorno de producción ni un bucket real. |

### Controles del anexo

| Nº | Resultado y límites |
|---|---|
| 1–4 | Bloqueo y apertura manuales en dos sesiones. Inicio y final automáticos con reloj de servidor de prueba y fechas límite en Bogotá. |
| 5–7 | Bloqueo simultáneo entre navegadores, recarga y reconexión. Sin teléfonos físicos. |
| 8–9 | Ctrl + Q con reautenticación del dueño. El otro navegador continuó bloqueado. Se rechazó el atajo en el usuario normal. |
| 10–12 | Contador real en marcha, cambio de destino y mensaje durante el bloqueo, misma imagen codificada de prueba en ambos navegadores. Falta verificar la imagen institucional definitiva. |
| 13–15 | Calendario de doce meses, ajuste manual, fecha móvil y reducción de movimiento. Se comprobó la vista previa de Año Nuevo con el calendario propuesto y la programación desmarcada. |
| 16 | Pendiente la generación real de imágenes y textos. No se usaron claves ni cuota de pago de IA. |
| 17 | Publicación de borrador institucional bajo cuenta propietaria y denegación de permisos al operador. La aprobación específica de una generación real queda pendiente del proveedor. |
| 18–19 | Revisión de ventanas estrechas y de escritorio, autorización de rutas y operaciones internas. Quedan pendientes Safari, Android, iOS y el funcionamiento instalado en dispositivos reales. |

## Condiciones para producción

1. Preparar primero el servidor, Authentication y las reglas. Confirmar el UID, los permisos y la recuperación por correo. Verificar con otra sesión antes de publicar el sitio. La distribución web por sí sola no proporciona ingreso.
2. Revisar accesos heredados, respaldos y datos que existan solo en otros perfiles del navegador. No se migraron automáticamente contraseñas ni se consolidaron observaciones históricas de otros PC. El propietario debe habilitar cada cuenta.
3. Validar el vínculo del Excel y su publicación con el archivo operativo. Activar y probar los servicios auxiliares usados y la IA si se desea. Validar correo, notificaciones, comportamiento en equipos físicos y volumen real.
4. Revisar el catálogo. Se automatizó la detección de vistas, controles estáticos y funciones exportadas. Las acciones creadas dinámicamente requieren revisar la autorización de su módulo y declarar permisos sensibles. Los botones de seguridad y navegación básica quedan excluidos del bloqueo para mantener la recuperación.

En el proyecto se incluyen los detalles en docs/INSTALACION.md, docs/ADMINISTRACION.md, docs/SEGURIDAD.md, docs/ARCHIVOS.md, docs/PRUEBAS.md y docs/RESULTADOS.txt.
