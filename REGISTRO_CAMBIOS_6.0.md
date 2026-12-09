# Registro de cambios 6.0

## Resultado

Implementación preparada y probada localmente. Requiere configurar y desplegar la nueva API/Firebase antes de sustituir la publicación funcional. No se cambió el sitio publicado ni se copiaron credenciales privadas.

- Sistema visual corporativo, componentes reutilizables, modo claro/oscuro, carga protegida y adaptación de pantallas.
- Firebase Authentication y API con permisos, caducidad, revocación, revalidación administrativa y registro de accesos. El rol local deja de conceder acceso.
- Centro administrativo con ocho secciones conectadas a datos reales; gestión de cuentas, roles, permisos adicionales, dispositivos/sesiones, configuración, mantenimiento, auditoría y respaldos de programación.
- Agenda con filtros por salón/empresa/estado/PM, vistas mensual/semanal/diaria, formularios, creación/edición/eliminación confirmadas, exportación XLSX y paginación.
- Fuente oficial versionada, migración explícita del almacenamiento anterior, detección de conflictos, verificación SHA-256 y respaldo previo. El Excel original no se reescribe.
- Minuta con lógica, pisos, impresión y filas manuales originales conservados. Ctrl + Q genera PNG con toda la información Coworking y valida el permiso de exportación.
- Agenda Móvil pública con navegación inferior y publicación mínima autorizada. Alimentación conserva sus textos, horarios AM/PM y aviso de quince minutos antes.
- Gestor original SHA-256 conservado, descriptor compatible, historial y herramientas de construcción/verificación. Rechazo de recursos alterados y recuperación real comprobados en Chrome.
- Asistente existente de consulta y resúmenes conectado a los registros oficiales, con ayuda de navegación. La IA externa y push remoto sin infraestructura configurada no se anuncian como activos.

## Compatibilidad y decisiones

Las contraseñas de cuentas locales no se trasladan a Firebase. La primera cuenta se configura por UID de servidor y las restantes se crean con recuperación por correo. Los usuarios necesitan una identidad habilitada y conexión para acceso privado. No se exige aprobar manualmente cada PC válido antes del ingreso; los registros de navegador pueden revocarse.

Los permisos del rol se conservan como base y las casillas permiten añadir acciones. Para reducir permisos se elige un rol inferior. Los respaldos del panel cubren programación, no sustituyen un respaldo completo de Firebase Authentication/configuración.

No se incorpora Estado de pago. Las observaciones privadas, PM y medio de pago no se publican en la Agenda Móvil. Las notas públicas requieren un campo explícito. No se borraron usuarios, colecciones, conexiones o historial del proyecto real.

## Archivos

38 archivos de la base modificados; 38 archivos añadidos inventariados en el corte técnico; 0 originales retirados. El CSV detallado distingue originales, modificados y nuevos e incluye hashes comparables. `SHA256SUMS.txt` cubre el contenido final empaquetado; los informes y evidencias se agregan después del corte técnico.

| Archivo | Cambio |
|---|---|
| `administracion.html` | modificado |
| `agenda.webmanifest` | modificado |
| `agenda_movil.html` | modificado |
| `agendas.html` | modificado |
| `asistente.html` | modificado |
| `configuracion.html` | modificado |
| `data/eventos_publicos.json` | modificado |
| `eventos.html` | modificado |
| `index.html` | modificado |
| `js/admin-access.js` | modificado |
| `js/agenda-movil.js` | modificado |
| `js/assistant.js` | modificado |
| `js/auth-guard.js` | modificado |
| `js/configuracion.js` | modificado |
| `js/control-center.js` | modificado |
| `js/eventos.js` | modificado |
| `js/excel-sync.js` | modificado |
| `js/firebase-sync.js` | modificado |
| `js/local-auth.js` | modificado |
| `js/login.js` | modificado |
| `js/maintenance-guard.js` | modificado |
| `js/minuta-share.js` | modificado |
| `js/navigation-policy.js` | modificado |
| `js/operating-center.js` | modificado |
| `js/release-info.js` | modificado |
| `js/system-version.js` | modificado |
| `laboratorio.html` | modificado |
| `login.html` | modificado |
| `manifest.webmanifest` | modificado |
| `mantenimiento.html` | modificado |
| `minuta.html` | modificado |
| `minuta_compartir.html` | modificado |
| `offline.html` | modificado |
| `recuperacion.html` | modificado |
| `release.json` | modificado |
| `sw.js` | modificado |
| `usuarios.html` | modificado |
| `validacion.html` | modificado |
| `.gitignore` | añadido |
| `GUIA_INSTALACION_6.0.md` | añadido |
| `GUIA_SEGURIDAD_6.0.md` | añadido |
| `GUIA_SUPER_ADMIN_6.0.md` | añadido |
| `README.md` | añadido |
| `css/enterprise-print.css` | añadido |
| `css/enterprise-v6.css` | añadido |
| `firebase.json` | añadido |
| `firestore.rules` | añadido |
| `functions/.env.example` | añadido |
| `functions/core.js` | añadido |
| `functions/index.js` | añadido |
| `functions/package.json` | añadido |
| `functions/shared/food-alerts-core.mjs` | añadido |
| `js/components/enterprise-ui.js` | añadido |
| `js/core/bootstrap.js` | añadido |
| `js/core/enterprise-api.js` | añadido |
| `js/core/theme.js` | añadido |
| `js/enterprise-admin.js` | añadido |
| `js/enterprise-assistant.js` | añadido |
| `js/enterprise-config.js` | añadido |
| `js/enterprise-events.js` | añadido |
| `js/services/assistant-data.js` | añadido |
| `js/services/program.js` | añadido |
| `package.json` | añadido |
| `release-history.json` | añadido |
| `storage.rules` | añadido |
| `tests/browser.cjs` | añadido |
| `tests/contracts.test.cjs` | añadido |
| `tests/pwa.cjs` | añadido |
| `tests/server.test.cjs` | añadido |
| `tests/storage.cjs` | añadido |
| `tools/build.py` | añadido |
| `tools/check-release.py` | añadido |
| `tools/run-server-checks.cjs` | añadido |
| `tools/verify-package.py` | añadido |

## Verificaciones y correcciones durante el trabajo

Se corrigieron IDs duplicados en la vista previa, la secuencia de carga para no aceptar entradas antes de inicializar, el formato del descriptor de versiones y la conservación de la revisión de apertura de un formulario. El cierre de sesión local se completa aunque la conexión no permita confirmar el cierre remoto. Los ensayos con fixtures incorrectos se repitieron con hojas mensuales válidas y SDK en formato web; no se confundieron esos fallos de QA con éxito del producto.

No se retiraron recursos originales sin comprobar dependencias. Los archivos de autenticación local se sustituyeron por adaptadores de compatibilidad hacia el servicio real; los módulos de cálculo e impresión conservados se identifican en la auditoría.
