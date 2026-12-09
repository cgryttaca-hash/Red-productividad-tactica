export const SYSTEM_VERSION = '6.1.0';
export const RELEASE_DATE = '2026-12-08';
export const RELEASE_NAME = 'Operación y analítica integradas';
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "24197f5bc8d4fa5d72b399d79d2b9f2b622e311e6ad00d7afe63276f1e3a0121",
  "js/eventos.js": "cc0b9392c5c91ace26eca4289c7696bc555f2c03738b0a21dd9a5bba7f263e60",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "c1194d7d8e92ff2e980d8de9427ea3a8c8b015e73decbddeb641e2ed82cc9a73",
  "js/minuta.js": "c34668a73e7a88d3ccbafa3e7574e2f8e906603c592e1fc134e826b084a6612b",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
