# Red de Productividad Táctica 1.0.3

## Antes de subir archivos a GitHub

La versión 1.0.3 necesita el servicio de ingreso de Firebase. Al revisar el sitio, la dirección de rptPortal respondió HTTP 404. La publicación web por sí sola dejaría el acceso sin servicio. Conserva la instalación actual, el perfil del navegador y el Excel. No borres los datos de la aplicación.

El ZIP completo contiene la carpeta privada proyecto y PUBLICACION_WEB.zip. El proyecto incluye el servidor, los permisos, las reglas, el código web y las pruebas. Solo el contenido de PUBLICACION_WEB.zip corresponde al sitio web, una vez verificado Firebase.

## Activación inicial por el responsable de Firebase

1. Haz una copia de seguridad de los datos, las reglas, la configuración y la versión publicada. Verifica en Firebase Authentication que esté habilitado el acceso por correo y contraseña y que la cuenta propietaria del Excel tenga el mismo identificador en functions/version.json, js/firebase-config.js y firestore.rules. Conserva su correo de recuperación. No crees otra cuenta propietaria.
2. En la carpeta proyecto, usa Node 22, Python 3.11 o posterior y la CLI de Firebase. Prueba antes en un entorno aislado. Los siguientes comandos de despliegue apuntan al proyecto real y requieren autorización de su titular.

```powershell
npm ci --prefix functions
firebase login
firebase projects:list
firebase deploy --only functions:rpt-portal --project red-productividad-tactica
python tools/comprobar_servicio.py
```

3. Si el verificador indica 404, error de origen o versión distinta, detén la publicación. Comprueba que la función rptPortal de us-central1 esté desplegada y que el origen de GitHub Pages esté autorizado. El verificador no inicia sesión ni envía credenciales. Un resultado correcto confirma la respuesta del servicio y su versión.
4. Revisa las reglas activas antes de publicar las del proyecto. Si hay otros servicios en la misma base de datos, integra sus permisos sin abrir el acceso a los registros privados. Consulta docs/INSTALACION.md para los componentes existentes de consulta móvil y avisos. Actualiza sus funciones con la política de esta entrega si los tienes activos. Conserva los secretos existentes. No aceptes la eliminación de otras funciones.

```powershell
firebase deploy --only firestore:rules --project red-productividad-tactica
```

5. El usuario Admin corresponde al propietario de Firebase. Si ya tiene una contraseña válida puedes conservarla. Para establecer la contraseña temporal indicada en el documento, el propietario debe hacer una única inicialización en una terminal privada con credenciales de aplicación de Google autorizadas en el proyecto. Esta operación cambia la clave real del propietario y cierra sus sesiones. No vuelvas a ejecutarla para cambios posteriores.

```powershell
gcloud auth application-default login
node functions/initialize-owner.cjs red-productividad-tactica
```

La herramienta muestra la cuenta de destino y exige confirmación. Escribe la clave temporal dos veces cuando la solicite. Se utiliza exclusivamente para el primer cambio. No la pases por argumentos de consola, no la guardes en el repositorio y no la dejes activa. Si la contraseña temporal ya se compartió, usa una nueva que conozca solo el propietario. La inicialización se rechaza cuando el administrador ya está registrado.

6. Verifica el ingreso y el cambio de clave en una publicación de prueba restringida desde un origen permitido. Comprueba los permisos en otro equipo. Sube a la raíz de GitHub Pages exclusivamente el contenido de PUBLICACION_WEB.zip, incluidos .nojekyll y .gitattributes. Mantén juntos release.json, sw.js y los recursos del mismo paquete. No subas la carpeta proyecto.
7. Abre el sitio habitual y usa Comprobar actualización. Confirma la versión 1.0.3. Para volver atrás utiliza una copia probada compatible con la configuración central. Una copia del sitio estático no restaura las credenciales ni las reglas de Firebase.

## Uso diario

- Ingresa con usuario o correo. Una clave temporal solo permite elegir otra de 12 a 128 caracteres. Después vuelve a iniciar sesión.
- Abre Super Admin desde el inicio del propietario o con Ctrl + M. Confirma la contraseña cuando se solicite. Durante una renovación bloqueada se conserva Ctrl + Q para el propietario.
- En Seguridad y credenciales cambia el nombre de acceso, la contraseña o ambos. El correo de recuperación y el identificador del propietario se conservan.
- En Gestión de usuarios indica nombre, usuario, contraseña inicial y permisos. Marca Habilitar acceso. Si la persona ya figura en Firebase Authentication, usa su correo y deja la clave en blanco para vincularla primero. Para restablecerla, edita después la cuenta. Si omites el correo, la cuenta utiliza un identificador interno y la recuperación depende del administrador.
- Permitir añade el permiso. Heredar toma lo asignado al rol y perfil. Denegar prevalece sobre ambos. Si el Centro Operativo está restringido, se abre el primer módulo autorizado.
- Control de módulos y permisos permite activar, desactivar o poner en mantenimiento una función. El propietario conserva la administración. Solo puede delegar las publicaciones de Control M, que incluyen mensajes, temporadas y cumpleaños. Al desactivar Archivo Maestro se suspende la publicación. El archivo original se conserva.
- Dispositivos y sesiones muestra actividad reciente. Puedes cerrar las sesiones de una cuenta o de todo el sistema. Consulta Registro de actividad administrativa para verificar las operaciones.
- Los cambios compartidos necesitan conexión. La aplicación comprueba el acceso al abrir, al recibir cambios y de forma periódica. Sin validación del servidor, la vista privada queda protegida.

El Excel sigue siendo el editor de eventos. Su vínculo pertenece al equipo que lo seleccionó. No se migran contraseñas locales. La administración diaria se realiza en la aplicación.
