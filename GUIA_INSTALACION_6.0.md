# Instalación y actualización 6.0

## Estado de esta entrega

Código implementado y comprobado localmente. No se desplegó en el proyecto real ni se cambiaron sus usuarios, datos, reglas o publicación. El acceso privado nuevo requiere configurar el servidor. No sustituir la 5.0 publicada antes de completar esta guía.

## 1. Conservar la recuperación

Guardar el ZIP 5.0 original, el Excel operativo y una copia de las reglas/configuración actuales de Firebase. Conservar los datos del navegador: eventos, archivo vinculado, plantillas y filas manuales Coworking. La entrega incluye la publicación original en `recuperacion/` y su SHA-256 en el informe de auditoría. No borrar los datos del sitio para actualizar.

Las reglas originales del servidor no venían dentro del ZIP público 5.0; deben exportarse del proyecto real antes del cambio. Recuperar solamente el frontend no restaura reglas, cuentas o datos de Firebase.

## 2. Preparar el servidor en un entorno de prueba

Las herramientas de desarrollo se necesitan para preparar el servidor, no para los usuarios que consultan la PWA. Utilizar Node.js 22 para Functions, npm, Python 3 para construir, Java 21 para los emuladores y Chrome para las pruebas.

```powershell
npm ci
npm --prefix functions ci
```

Seleccionar explícitamente el proyecto en cada orden de Firebase. No se incluye un proyecto predeterminado que publique automáticamente.

En Firebase Console:

1. Habilitar Authentication con correo y contraseña y protección frente a enumeración de correos.
2. Crear la primera cuenta administradora y copiar su UID. Establecer su contraseña de manera privada o mediante recuperación de acceso.
3. Registrar los dominios autorizados de Authentication y App Check.
4. Activar App Check para la aplicación web y obtener su clave pública de reCAPTCHA v3.
5. Comprobar facturación/cuotas de Functions y Firestore. Esta entrega no crea un servicio gratuito ni modifica el plan de pago.

Copiar `functions/.env.example` a `functions/.env.ID_DEL_PROYECTO` y completar sus tres parámetros. No guardar ese archivo en un repositorio público. `RPT_BOOTSTRAP_ADMIN_UID` autoriza exclusivamente la primera identidad elegida; no es una contraseña. `RPT_ALLOWED_ORIGINS` contiene orígenes completos sin la ruta del repositorio: por ejemplo, `https://cgryttaca-hash.github.io`.

```powershell
npx firebase login
npx firebase deploy --only functions:rpt-enterprise --project ID_DEL_PROYECTO
```

La API se entrega con el codebase `rpt-enterprise`, para desplegarla por separado. Antes de publicar reglas, comparar cualquier otro servicio existente: el ZIP base no incluía su código de servidor. Las reglas preparadas permiten leer solamente la proyección móvil y niegan el acceso directo a los datos privados.

```powershell
npx firebase deploy --only firestore:rules,storage --project ID_DEL_PROYECTO
```

## 3. Configurar y construir la aplicación

Conservar la configuración pública correcta de la aplicación en `js/firebase-config.js`; si se ensaya con otro proyecto, utilizar los valores de ese proyecto. Completar allí `FIREBASE_APP_CHECK_SITE_KEY`. Completar `apiBaseUrl` en `js/enterprise-config.js` con la URL HTTPS real de `enterpriseApi`, sin barra final. No introducir una cuenta de servicio, una clave privada ni una contraseña en esos archivos.

```powershell
python tools/build.py
python tools/check-release.py --production
```

La segunda orden rechaza una publicación privada sin URL HTTPS de la API o sin clave pública de App Check. La construcción conserva el protocolo de integridad del gestor original: descriptor con lista de rutas y hashes SHA-256, huella del descriptor y Service Worker generado.

La comprobación de producción verifica configuración e integridad locales; no reemplaza el ensayo de acceso contra Firebase real. La versión entregada, con los parámetros vacíos, debe fallar esta comprobación hasta configurarse.

## 4. Primera sesión y migración

Servir `dist/` en una dirección de prueba autorizada en Firebase, CORS y App Check. Entrar con la cuenta del UID configurado; el servidor crea su perfil inicial de Super Administrador. Desde Inicio, pulsar Ctrl + M y confirmar la contraseña Firebase. Abrir **Archivos y sistema**.

- Si hay Excel operativo: abrir el control del Archivo Maestro, seleccionar el archivo con sus hojas mensuales originales, revisar y confirmar la importación.
- Si se migra el navegador de la 5.0: descargar primero la copia local anterior y utilizar **Migrar los datos locales 5.0**. La operación es explícita y queda respaldada/versionada.
- Si no existen datos oficiales, las vistas operativas no presentan los registros locales antiguos como una nueva programación oficial.
- Las contraseñas locales no se convierten en contraseñas Firebase. Crear las cuentas restantes con correo, rol y permisos revisados y utilizar **Recuperar acceso**.

Comprobar datos, alimentación, pisos, impresión, imagen de Minuta, acceso de Consulta, publicación móvil y revocación antes de habilitar el sitio principal. No publicar una colección privada como JSON para evitar configurar la API.

## 5. Publicar y actualizar

Subir **el contenido de `dist/`** a la raíz de publicación de GitHub Pages, o configurar Firebase Hosting con el directorio `dist`. Excluir Functions, pruebas, informes, `.env`, dependencias y copias privadas del sitio público.

```powershell
npx firebase deploy --only hosting --project ID_DEL_PROYECTO
```

Esta orden es alternativa a GitHub Pages; no es necesaria si se continúa con Pages. La preparación local de este chat no ejecutó ninguna de las órdenes de despliegue.

El gestor descarga y verifica antes de activar. Conserva la versión anterior y espera que no existan ediciones, archivos o tareas pendientes. Para una publicación posterior, actualizar versión, fecha e historial de la entrega y reconstruir sus hashes; no editar archivos publicados sin regenerar `release.json` y `sw.js`.

## 6. Recuperación

Desde administración, Actualizaciones permite solicitar recuperación de la caché previamente verificada si existe. Si no se puede acceder, republicar el ZIP original 5.0 conservado y recuperar su configuración de servidor respaldada antes de la migración. No eliminar las colecciones nuevas ni las versiones de datos para volver a los archivos anteriores.

Los respaldos del panel restauran **programación**, no cuentas de Authentication, reglas ni toda la infraestructura. Una restauración genera una nueva revisión y conserva la que estaba vigente.

## 7. Repetir pruebas locales

Usar exclusivamente el proyecto ficticio `demo-rpt6` para las pruebas incluidas. Nunca cambiarlo por el proyecto real: el conjunto de pruebas limpia los datos del emulador.

Preparar `functions/.env.demo-rpt6` con origen `http://127.0.0.1:8766`, UID `test-superadmin` y App Check `false` solo en el emulador. No subir ese archivo. Arrancar los emuladores en otra terminal:

```powershell
npx firebase emulators:start --only auth,firestore,functions,storage --project demo-rpt6
npm run test:server
npm run test:contracts
npm run test:browser
node tests/storage.cjs
```

El primer conjunto crea credenciales aleatorias exclusivamente en Auth Emulator y guarda la configuración temporal en `tests/artifacts/`; se excluye de la entrega y de `dist`. Para `test:pwa`, extraer el ZIP 5.0 a una carpeta y establecer `RPT_BASELINE` con esa ruta, o utilizar la carpeta `../baseline`. Después ejecutar `npm run test:pwa`. El navegador de pruebas es Chrome instalado; `RPT_PLAYWRIGHT` y `RPT_QA_MODULES` permiten indicar herramientas existentes.
