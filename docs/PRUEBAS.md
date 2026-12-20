# Cómo reproducir las pruebas

Ejecuta en una copia privada extraída, desde la carpeta donde se ve index.html. Mantén sin cambios el entorno publicado. Para las comprobaciones de navegador necesitas Chrome, Edge, una CLI de Firebase con emuladores de Auth y Firestore, Java compatible y los paquetes de prueba. Usa un directorio temporal para los módulos y resultados. Ningún módulo de pruebas debe publicarse en el sitio.

## Comprobaciones básicas

```powershell
python tools/build.py
python tests/integridad.py
node --test tests/politica.cjs
node --experimental-vm-modules tests/sintaxis.cjs
```

## Navegadores

Los ensayos de la plataforma usan SDK web 12.16.0 servidos localmente y cuentas de prueba. Para preparar los módulos de prueba con npm y esbuild se puede usar esta secuencia en PowerShell.

```powershell
npm ci --prefix functions
npm install --prefix tests --no-save firebase@12.16.0 esbuild express playwright
$env:NODE_PATH=(Resolve-Path functions/node_modules).Path
$env:RPT_SDK=(New-Item -ItemType Directory -Force tests/artifacts/sdk).FullName
Set-Location tests
"app","auth","firestore","app-check","messaging" | ForEach-Object {
    Set-Content -LiteralPath "artifacts/firebase-$_.js" -Encoding utf8 -Value "export * from 'firebase/$_'"
}
& ./node_modules/.bin/esbuild.cmd artifacts/firebase-app.js artifacts/firebase-auth.js artifacts/firebase-firestore.js artifacts/firebase-app-check.js artifacts/firebase-messaging.js --bundle --splitting --format=esm --minify --outdir=artifacts/sdk
Set-Location ..
firebase emulators:exec --only auth,firestore --config tests/emuladores/firebase.json --project demo-rpt-101 "node tests/portal.cjs && node --test backend-consulta/functions/consulta.test.cjs"
```

Los emuladores usan los puertos 9569 y 9580. Las pruebas requieren datos de ensayo limpios y escriben en la base ficticia demo-rpt-101. El servicio HTTP de pruebas usa 9583. Los navegadores de esta prueba bloquean los service workers y redirigen el tráfico del SDK a la computadora. La simulación de reloj solo afecta a la instancia de ensayo.

## Actualización instalada

Descomprime la publicación completa original 6.1.9 en una carpeta de ensayo aparte. Establece RPT_UPGRADE_BASE en la ruta absoluta de la carpeta que contiene su index.html y ejecuta `node tests/upgrade-integrity.cjs`. Esta prueba usa el puerto 8793 y el service worker real de Chrome. Primero entrega una hoja de estilo incompleta en una respuesta local. Comprueba que continúa la instalación anterior. A continuación sirve los recursos completos, comprueba la activación de 6.1.10 y verifica que persistan los datos locales de ensayo.

## Evidencia

RESULTADOS.txt contiene las comprobaciones registradas de navegador sin las trazas de conexión ni los datos de los emuladores. El informe distingue los resultados del entorno de ensayo de la validación real que requiere el proyecto desplegado. Las capturas de la carpeta vistas se tomaron con cuentas y programación de prueba.

## Acceso central de 1.0.3

Tras preparar los módulos y el SDK como se indica arriba, ejecuta en un nuevo ciclo de emuladores locales la prueba de la cuenta propietaria, los permisos, el cambio de contraseña y el cierre desde otro navegador. El programa genera una contraseña temporal aleatoria de ensayo. No uses contraseñas reales. La prueba se niega a iniciar fuera de los emuladores de Authentication y Firestore seleccionados.

~~~powershell
$env:RPT_CENTRAL_ONLY='1'
firebase emulators:exec --only auth,firestore --config tests/emuladores/firebase.json --project demo-rpt-101 "node tests/portal.cjs"
$env:RPT_CENTRAL_ONLY='0'
~~~

Para la actualización de la PWA, usa la ruta de la publicación 6.1.9 en RPT_UPGRADE_BASE y la de la 1.0.1 en RPT_101. Ejecuta node tests/actualizacion.cjs y node tests/upgrade-integrity.cjs. La versión de destino actual es 6.1.12. Las publicaciones previas sirven como datos de prueba y no se distribuyen como aplicaciones alternativas.
