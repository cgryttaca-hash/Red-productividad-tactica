> Histórico de la edición anterior. En 1.0.3 sigue LEEME_1.0.3.md. El acceso administrativo es central y el nombre del paquete de publicación es PUBLICACION_WEB.zip.

# Instalación y publicación · 1.0.1

## Antes de cambiar el sitio

1. Guarda una copia de la publicación actual, de las reglas, de la configuración de los servicios y del Excel. Conserva el perfil del navegador del PC que lo vincula. Registra las cuentas locales y sus permisos para revisarlos. Las contraseñas locales no se copian.
2. Revisa en Firebase Authentication del proyecto red-productividad-tactica que esté activo el proveedor Correo electrónico y contraseña. Comprueba que el UID de la cuenta que publica el Excel coincida con el propietario de functions/version.json, js/firebase-config.js y firestore.rules. Si difieren, detén la publicación y verifica la identidad. Confirma que puedes recuperar la cuenta por correo. El correo debe estar bajo control del propietario.
3. Usa una copia de prueba con su propio proyecto Firebase y su propia dirección HTTPS para ensayar la migración. Cambia en esa copia la configuración pública, el UID en los tres archivos y el origen permitido en la función. Regenera con Python 3.11 o superior y revisa los destinos de consulta y avisos. Para producción se conserva el origen https://cgryttaca-hash.github.io del sitio anterior. Añade los dominios pertinentes a Authentication. Un origen incluye el protocolo y el dominio, sin la ruta del repositorio.
4. Revisa la facturación, cuotas, región us-central1 y permisos para Cloud Functions, Firestore, Auth e IAM. Usa Node.js 22, npm y la CLI de Firebase desde la raíz del proyecto privado extraído. El navegador del usuario final solo necesita conexión, HTTPS y las capacidades de navegador utilizadas por la aplicación.

## Preparación del servidor

Ejecuta estos comandos en la copia de trabajo elegida. Comprueba primero el identificador de destino. Los ejemplos de despliegue apuntan al proyecto actual y producen cambios reales si se ejecutan.

```powershell
python tools/build.py
python tests/integridad.py
node --test tests/politica.cjs
node --experimental-vm-modules tests/sintaxis.cjs
npm ci --prefix functions
firebase login
firebase projects:list
```

Compara las reglas con las que estén activas. El archivo firestore.rules contiene solo la política de este proyecto. Si hay otros servicios, integra sus reglas necesarias y ensaya las reglas combinadas. Elimina las concesiones generales de lectura anteriores que alcancen los datos protegidos. storage.rules cierra el acceso del cliente. Las imágenes se validan en el servidor y se guardan en la configuración. Este lanzamiento no necesita sustituir las reglas de un bucket compartido.

Prepara primero rptPortal. Debe aceptar solicitudes HTTP del navegador y validar la identidad en la aplicación. El servidor usa su identidad administrada. No pongas claves privadas ni archivos de cuenta de servicio en el repositorio. Coordina el cambio de reglas con el paso al nuevo sitio, ya que las versiones antiguas dependían de lecturas anteriores.

```powershell
firebase deploy --only functions:rpt-portal --project red-productividad-tactica
firebase deploy --only firestore:rules --project red-productividad-tactica
```

Si funcionan consultaMovil o los avisos, actualiza también sus funciones de la misma entrega antes de abrir la nueva versión. Sus carpetas tienen configuración independiente. Mantén los secretos de avisos, orígenes permitidos, índices y tareas existentes. Comprueba que la CLI solo enumere las funciones indicadas y cancela cualquier propuesta de eliminar otras funciones.

```powershell
npm ci --prefix backend-consulta/functions
npm ci --prefix backend-avisos/functions
firebase deploy --config backend-consulta/firebase.json --only functions:consulta --project red-productividad-tactica
firebase deploy --config backend-avisos/firebase.json --only functions:agendaPush,functions:dispatchFoodAlert,functions:reconcileFoodAlerts,functions:notifyAgendaPublication --project red-productividad-tactica
```

Si estos servicios existían, comprueba las suscripciones después de migrar desde el acceso anónimo. Una suscripción anterior puede requerir volver a activar las notificaciones con la cuenta habilitada. Las funciones de avisos conservan sus requisitos de programación y proveedor. Los equipos con plantillas, vínculos u horarios exclusivamente locales deben conservarse hasta completar la revisión.

## Asistencia opcional de IA

El acceso no depende de la IA. Para habilitarla, configura el secreto en Firebase con `firebase functions:secrets:set RPT_AI_KEY --project red-productividad-tactica`. Copia functions/.env.example a functions/.env solo en la copia privada y establece RPT_ENABLE_AI=true. Elige modelos disponibles para la cuenta. Comprueba la vinculación del secreto a rptPortal al volver a desplegar la función. El secreto nunca va en .env, en GitHub ni en el JavaScript público. Prueba primero con contenido ficticio y revisa la facturación. [Configuración de secretos de Firebase](https://firebase.google.com/docs/functions/config-env) y [generación de imágenes](https://platform.openai.com/docs/guides/image-generation).

## Comprobación antes de abrir el sitio

- Sirve dist desde un origen HTTPS autorizado de prueba. Si usas un segundo origen establece RPT_ORIGIN en la configuración privada y vuelve a desplegar la función. Evita abrir index.html como archivo local.
- Ingresa con la cuenta propietaria, valida Ctrl + M y comprueba Archivo Maestro, calendario y Control M. Prueba recuperar el correo y cierra sesión. Si aparece un error de conexión, revisa la función, el origen, el UID, el proveedor, las reglas y la respuesta de Firebase. Conserva la instalación anterior hasta completar estos pasos.
- Desde la cuenta propietaria habilita a cada persona. Prueba en otra sesión que solo vea los módulos asignados. Valida un bloqueo de prueba y la reapertura fuera de horario operativo. Verifica el archivo real del centro y los servicios de correo y avisos.
- Para publicar sin modificaciones, extrae RPT_1.0.1_PUBLICACION.zip en la raíz del sitio de distribución. Si ajustaste el proyecto, usa en cambio el contenido de dist recién generado para ese entorno. Publica todo en un mismo cambio, incluyendo .gitattributes, .nojekyll, sw.js y release.json. Sustituye los archivos obsoletos de la distribución en un área de preparación, conservando elementos propios del repositorio como su configuración de dominio. Evita subir el proyecto privado o conservar páginas antiguas accesibles.
- Respeta los bytes y finales de línea del paquete. Comprueba la página de ingreso, la versión y los recursos desde la URL pública después de la propagación. No borres los datos de los navegadores. Si se mezclan versiones durante la publicación, espera a que los recursos coincidan y vuelve a comprobar.

## Si hay que volver atrás

Conserva la distribución 6.1.9 y el respaldo independiente del servidor. La función de restauración de la PWA depende de que exista una copia anterior verificada en el dispositivo. Para una reversión general coordina los recursos, la política de acceso, las funciones y el número técnico. No abras lecturas públicas ni borres Firestore para recuperar la entrada. Una reversión al sistema local pierde las restricciones centrales y debe evaluarse antes de volver a dar servicio.

## Próximas versiones

Los cambios de contenido y permisos se publican desde Control M. Para cambiar el programa, incrementa displayVersion a 1.0.2 y la compilación técnica a 6.1.11 en package.json, añade la entrada correspondiente al inicio de release-history.json y actualiza la ficha de functions/version.json. Revisa el catálogo, conserva los identificadores existentes, ejecuta construcción y pruebas, despliega los cambios del servidor y publica la nueva distribución completa.
