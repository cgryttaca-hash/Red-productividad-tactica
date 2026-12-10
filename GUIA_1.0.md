# Instalación y actualización de Red de Productividad Táctica 1.0

La entrega parte del código 6.1.3. La aplicación muestra **1.0**. El gestor conserva la secuencia técnica y reconoce esta entrega como **6.1.4**. Un equipo que inicia la descarga con una versión 6.x puede mostrar ese número antes de pasar a 1.0.

## Publicar la aplicación web

1. Guardar una copia del sitio publicado, incluido su archivo de datos mutable si existe. El respaldo de origen de esta entrega contiene el **código fuente**. Los usuarios locales, los datos del navegador, Firebase y el libro Excel se guardan en sus ubicaciones habituales.
2. Descomprimir el ZIP **PUBLICACION** en una carpeta de preparación. En GitHub Pages, colocar su contenido en la misma carpeta que hoy sirve `index.html`. Mantener el mismo dominio y ruta para conservar el almacenamiento de los navegadores.
3. Conservar el archivo publicado `data/eventos_publicos.json`, las configuraciones de despliegue y cualquier archivo de dominio propio. El ZIP omite deliberadamente ese JSON mutable. Para una instalación nueva, el proyecto completo contiene el archivo inicial. Retirar de la carpeta servida los archivos indicados como retirados en el informe. Preparar los cambios juntos en un solo despliegue. Si Pages se construye desde un artefacto, incorporar también los datos mutables de la publicación anterior.
4. Publicar los bytes del ZIP tal como se entregan. Conservar `.gitattributes` y `.nojekyll`. La minificación o conversión de saltos de línea después de construir el paquete cambia sus huellas.
5. Abrir el sitio en su dirección habitual. En el PC, iniciar sesión y abrir **Ctrl + M → Actualizaciones** para comprobar la instalación. En una pestaña abierta con cambios pendientes, guardarlos antes de aceptar la activación. Verificar los tres accesos principales y el estado de Archivo Maestro y Firebase desde el panel protegido. La siguiente publicación normal del Excel aplica la nueva presentación móvil.

## Activar la consulta privada del teléfono

El sitio de escritorio y la Agenda Móvil operativa tienen su arranque independiente. La consulta privada nueva requiere el servicio **consultaMovil**, Firebase Authentication y un perfil activo.

1. En el proyecto Firebase existente, verificar que el proveedor de correo y contraseña esté habilitado para las cuentas que usarán la consulta. El servicio usa las cuentas de Firebase Authentication. Las cuentas locales del escritorio mantienen su contraseña y permisos en el PC.
2. Usar un entorno autorizado con Node.js 22, Firebase CLI y permisos para desplegar Cloud Functions. Desde el directorio `backend-consulta/functions` del **proyecto completo**, ejecutar `npm ci`. Volver un nivel hasta `backend-consulta` y ejecutar el comando siguiente. Esta configuración contiene únicamente el grupo de funciones de consulta.

```sh
firebase deploy --only functions:consulta --project red-productividad-tactica --config firebase.json
```

3. Confirmar que el despliegue creó `consultaMovil` en `us-central1`. La función recibe las solicitudes del navegador y comprueba el token de Firebase y su revocación. El proyecto de Firebase debe admitir Cloud Functions de segunda generación. La guía de Firebase describe los requisitos de despliegue. [Documentación de Cloud Functions](https://firebase.google.com/docs/functions/get-started).
4. En Firebase Authentication, identificar el UID de cada persona autorizada. Revisar su documento existente en `rpt_users/{UID}`. La cuenta debe estar activa. El perfil `viewer` puede leer los eventos y la Minuta. Los perfiles existentes `operator`, `admin` y `superadmin` también pueden compartir los registros que leen. Los permisos individuales `events.read`, `minuta.read`, `events.export` y `minuta.export` complementan al rol. La Agenda Móvil privada utiliza el permiso de eventos. Compartir requiere permiso de lectura y de exportación del mismo módulo.
5. Si la persona solo tenía una cuenta local y se desea darle acceso móvil, el administrador debe autorizar su identidad de Firebase y asignarle el perfil apropiado. Evitar sobrescribir documentos de perfiles existentes. En las reglas vigentes, comprobar que un cliente normal carece de escritura sobre `rpt_users`. El paquete conserva las reglas del proyecto en producción y el despliegue indicado solo publica una función. La aplicación comprueba los permisos en cada solicitud. [Verificación de tokens de Firebase](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
6. Abrir **`consulta/index.html`** bajo la misma dirección HTTPS de la aplicación. En Android usar **Instalar consulta** cuando el navegador lo ofrezca, o la opción de instalación del menú. En iPhone, abrir en Safari y usar **Compartir → Agregar a inicio**. El acceso instalado se llama **RPT Consulta**.
7. Probar con una cuenta de consulta. Elegir una vista autorizada, buscar por empresa o salón y filtrar por fecha. La Minuta se abre con el día siguiente en Colombia. Las filas manuales de Coworking permanecen en el PC. Para una cuenta con permiso de exportación, abrir un registro, elegir **Preparar para compartir** y después usar el menú nativo o copiar.
8. La consulta privada requiere conexión. Su sesión y sus registros permanecen en memoria. Al salir, recargar o perder conexión se descartan los datos visibles. El servicio devuelve únicamente campos permitidos de la programación publicada. La Agenda Móvil operativa conserva su acceso y su caché previos.

## Preparar la próxima versión

1. En `package.json`, avanzar la versión comercial y la compilación. Por ejemplo, la próxima corrección puede identificarse como **1.0.1** con compilación **6.1.5**. Registrar ambos valores y los cambios al comienzo de `release-history.json`.
2. Desde la raíz del proyecto, ejecutar `python tools/build.py`. Cada recurso se normaliza y verifica antes de copiarlo a `dist`. El constructor exige que la versión y el historial coincidan y que ambas secuencias avancen.
3. Publicar el contenido verificado de `dist`, preservando el archivo de datos mutable existente. Una compilación publicada debe conservar sus bytes. Si se corrige un archivo, crear otra compilación.
4. Si falla la verificación, corregir el archivo señalado o completar la publicación. Volver a **Comprobar actualización**. El gestor conserva la versión activa. **Volver a la versión anterior** requiere acceso administrativo y una copia anterior verificada en ese equipo.

## Alcance de las pruebas

El informe adjunto detalla las pruebas en Chrome, la importación de un XLSX y la integración con emuladores de Firebase Authentication y Firestore. La instalación física en teléfonos, los avisos push reales y la habilitación de cuentas de producción se comprueban después de publicar, con los dispositivos y credenciales del operador.

