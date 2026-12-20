export const SYSTEM_VERSION = '1.0.1';
export const RELEASE_DATE = '2026-12-19';
export const RELEASE_NAME = "Control de acceso y programación institucional";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "9d4f2025fba84fd56fad58ba0eb4d449d4fd8e12d49e355042c337c59fca2815",
  "js/eventos.js": "4a67881bdcc3f20edad3b71d22678c52c67ffefb76cae8aadc3b9d21c3c5a875",
  "css/eventos.css": "fd0afc3f23926c86a1f5682886eab4e1822ea37d87eb8d77d12effacbf7490cc",
  "minuta.html": "d48af61731cc20e82bd6b9977cd57c7d3b0cbd698c330dd0f52c280aa009f383",
  "js/minuta.js": "a0be2e24e213e02740429bc103024a546ef3b07883c6c875872c8c482f6d1059",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
