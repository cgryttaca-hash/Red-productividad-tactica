# Plan de arquitectura 6.0

Base exclusiva Publicacion-Red-Productividad-Tactica-5.0.zip. Se mantiene HTML/CSS/JavaScript y el lector original de Excel.

El cambio central sustituye la autoridad de localStorage por Firebase Authentication y una API Firebase Functions que verifica tokens revocados, perfiles y sesiones en Firestore. Las rutas privadas esperan esa comprobacion antes de cargar sus controladores. Los datos locales historicos se conservan como legado y se permite exportarlos antes de migrar. La Agenda Movil sigue publica con una proyeccion de campos autorizados.

Ventajas: permisos comprobados en servidor, revocacion, auditoria, respaldo y versionado de datos. Riesgos: las funciones privadas requieren conexion para validar la sesion, y configurar el servidor es obligatorio antes de activar la nueva publicacion. Costos: consumo del plan Firebase que use Functions/Firestore, con cuotas y lecturas dependientes del uso. La consulta publica conserva su cache disponible.

Migracion: guardar respaldo 5.0; habilitar Auth correo/clave y el primer Super Administrador mediante UID de servidor; desplegar API y reglas con las variables de proyecto; comprobar emulador/ensayo; importar explicitamente los registros existentes con version esperada y copia anterior; publicar frontend 6.0. Los hashes de contrasenas locales no se trasladan a Firebase; las cuentas se recrean con recuperacion de clave e identidad verificada.

Las APIs o servicios no presentes en el paquete publico se preparan como backend nuevo y se entregan separados de dist. No se simula activacion de servicios remotos. Los avisos existentes y su regla de menos quince minutos mantienen los controladores del cliente incluidos en la base.
