# Instalación y actualización de Red de Productividad Táctica 1.0

Esta edición consolida la primera entrega 1.0. La aplicación muestra **1.0**. El gestor conserva la secuencia técnica y reconoce esta entrega como **6.1.9**. Un equipo que inicia la descarga con una versión 6.x puede mostrar ese número antes de pasar a 1.0.

Consulta [Ventanas y temporadas](docs/VENTANAS_6.1.9.md) para publicar la configuración desde Ctrl + M.

## Ejecutar una copia local

Descomprime RPT_6.1.9_PROYECTO.zip, abre una terminal en la carpeta que contiene `package.json` y ejecuta los siguientes comandos con Python 3.

```sh
python tools/build.py
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Abre `http://127.0.0.1:8080/login.html` en Chrome o Edge. Los datos del navegador pertenecen a cada origen. Para probar utiliza un perfil temporal y un libro de ensayo. La conexión con la cuenta propietaria y la publicación de datos se reservan al entorno operativo.

## Operación

El centro reúne Agenda de Eventos, Minuta y Agenda Móvil. Para abrir la autenticación administrativa, pulsa **Ctrl + M** fuera de los campos de escritura. Identifícate con la cuenta administradora local y valida su contraseña para acceder a **Archivo Maestro y Firebase**. Desde allí puedes vincular el Excel, revisar la conexión y publicar por el procedimiento habitual.

Edita las filas únicamente en el archivo maestro. Conserva las hojas mensuales y los encabezados, guarda el libro y comprueba la actualización o vuelve a importarlo. Para eliminar un registro, retira su fila y guarda el libro. El importador rechaza una carga completamente vacía y mantiene la última programación válida. Un libro parcial puede reemplazar datos, por lo que debes usar el maestro completo. Con una cuenta administradora, **Exportar Excel** genera una copia de la selección filtrada, agrupada por hoja, con los datos normalizados de Agenda. El archivo exportado sirve para consulta y carece de las fórmulas y el formato del libro original.

**Ctrl + A** abre la consulta de eventos cuando el cursor está fuera de campos editables. **Ctrl + Q** en Minuta prepara la imagen de mañana según la hora colombiana e incluye las filas manuales de Coworking. El envío lo confirma la persona usuaria. Las consultas estadísticas se encuentran en **Accesos Super Admin → Consultas y reportes locales**. Elige el intervalo y la empresa o salón, selecciona Estadísticas y genera el resultado. La descarga del informe es TXT.

## Publicar la aplicación web

1. Guardar una copia del sitio publicado, incluido su archivo de datos mutable si existe. El respaldo de origen de esta entrega contiene el **código fuente**. Los usuarios locales, los datos del navegador, Firebase y el libro Excel se guardan en sus ubicaciones habituales.
2. Descomprimir el ZIP **PUBLICACION** en una carpeta de preparación. En GitHub Pages, colocar su contenido en la misma carpeta que hoy sirve `index.html`. Mantener el mismo dominio y ruta para conservar el almacenamiento de los navegadores.
3. Conservar el archivo publicado `data/eventos_publicos.json`, las configuraciones de despliegue y cualquier archivo de dominio propio. El ZIP omite deliberadamente ese JSON mutable. Para una instalación nueva, el proyecto completo contiene el archivo inicial. Preparar los cambios juntos en un solo despliegue. Si Pages se construye desde un artefacto, incorporar también los datos mutables de la publicación anterior.
4. Publicar los bytes del ZIP tal como se entregan. Conservar `.gitattributes` y `.nojekyll`. La minificación o conversión de saltos de línea después de construir el paquete cambia sus huellas.
5. Abrir el sitio en su dirección habitual. En el PC, iniciar sesión y abrir **Ctrl + M → Actualizaciones** para comprobar la instalación. En una pestaña abierta con cambios pendientes, guardarlos antes de aceptar la activación. Verificar los tres accesos principales y el estado de Archivo Maestro y Firebase desde el panel protegido. La siguiente publicación normal del Excel aplica la nueva presentación móvil.

## Primera cuenta local del escritorio

En un navegador nuevo, abre el inicio de sesión y elige el usuario y la contraseña de la primera cuenta. Confirma la contraseña y pulsa **Crear cuenta e ingresar**. Quien configure ese navegador por primera vez será su administrador local. Las cuentas existentes mantienen sus credenciales. Si conservan la contraseña inicial de una versión antigua, su administrador debe cambiarla desde Usuarios. La recuperación de la aplicación conserva el registro de cuentas.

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

## Agenda Móvil y avisos de alimentación

Abre `agenda_movil.html` desde el sitio HTTPS y usa la opción de instalación. Inicia la aplicación instalada, abre la sección de avisos, elige **Activar notificaciones** y acepta el permiso. **Comprobar estado** consulta la suscripción. La recepción efectiva requiere una prueba en el teléfono. Para un servicio con descripción a las 9:30 a. m. en Colombia, la hora objetivo es 9:15 a. m.

La carpeta `backend-avisos` del proyecto contiene el servicio para avisos con la aplicación cerrada. GitHub Pages solo distribuye la web. La publicación del servidor requiere un operador autorizado de Firebase. Sigue estos pasos en un entorno de prueba antes de activar envíos reales.

1. Comprueba el proyecto, la región `us-central1` y las funciones ya desplegadas. Revisa la configuración de Authentication usada por la suscripción, el origen HTTPS permitido, la disponibilidad de Cloud Tasks, Cloud Scheduler y la facturación del proyecto. Comprueba que las colecciones de suscripciones, entregas, alertas y registros estén protegidas de lectura y escritura directa por los clientes. Las funciones acceden con el SDK de administración.
2. Compara los dos índices de `backend-avisos/indices-requeridos.json` con los ya configurados para `agenda_food_alerts`. Incorpora únicamente los que falten en la configuración administrada por el propietario. El archivo contiene un subconjunto de índices. Mantén las demás definiciones y las reglas vigentes.
3. Usa Node.js 22 y ejecuta `npm ci` desde `backend-avisos/functions`. En el servidor configura los parámetros `PUSH_VAPID_PUBLIC_KEY`, `PUSH_CONTACT` y `PUSH_ALLOWED_ORIGINS`. Cada origen contiene esquema y dominio, sin la ruta del repositorio. Usa el par VAPID existente compatible con las suscripciones. La clave privada se gestiona exclusivamente en el servidor como secreto `PUSH_VAPID_PRIVATE_KEY`.
4. Desde `backend-avisos`, con el proyecto correcto seleccionado, publica solo las funciones revisadas. Un cambio de proveedor o de región exige ajustar también `js/push-config.js` y generar otra compilación.

```sh
firebase deploy --only functions:agendaPush,functions:dispatchFoodAlert,functions:reconcileFoodAlerts,functions:notifyAgendaPublication --project red-productividad-tactica --config firebase.json
```

5. Comprueba la suscripción en una instalación de ensayo. Publica un evento de prueba con hora y descripción A&B, otro sin alimentación y otro cancelado. Verifica la recepción una sola vez, el comportamiento con la aplicación cerrada y la retirada al cambiar la programación. La ventana para descartar entregas tardías es de 45 segundos desde la hora de aviso.

## Preparar la próxima versión

1. En `package.json`, avanzar la versión comercial y la compilación. Por ejemplo, la próxima corrección puede identificarse como **1.0.1** con compilación **6.1.9**. Registrar ambos valores y los cambios al comienzo de `release-history.json`.
2. Desde la raíz del proyecto, ejecutar `python tools/build.py`. Cada recurso se normaliza y verifica antes de copiarlo a `dist`. El constructor exige que la versión y el historial coincidan y que la compilación avance.
3. Publicar el contenido verificado de `dist`, preservando el archivo de datos mutable existente. Una compilación publicada debe conservar sus bytes. Si se corrige un archivo, crear otra compilación.
4. Si falla la verificación, corregir el archivo señalado o completar la publicación. Volver a **Comprobar actualización**. El gestor conserva la versión activa. **Volver a la versión anterior** requiere acceso administrativo y una copia anterior verificada en ese equipo.

## Alcance de las pruebas

El informe de la compilación 6.1.6 en la carpeta de documentación detalla las pruebas en Chrome, la importación de un XLSX y la integración con emuladores de Firebase Authentication y Firestore. La instalación física en teléfonos, los avisos push reales y la habilitación de cuentas de producción se comprueban después de publicar, con los dispositivos y credenciales del operador.

