export const SYSTEM_VERSION = '1.0.4';
export const RELEASE_DATE = '2026-12-20';
export const RELEASE_NAME = "Acceso original y programación compartida";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "f8a80d7b8b1030ea3994acfebd315307944c1ace95e576dfde2edba0df214c0a",
  "js/eventos.js": "d70b8cc77f89bbd27fd695d71f74ed919cce717e297131bf559cfbccf45cb731",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "47eb52fd2dd41bf84773342cb8931ce3b4a9242bd7a6e425feeda2ddf675c86b",
  "js/minuta.js": "c34668a73e7a88d3ccbafa3e7574e2f8e906603c592e1fc134e826b084a6612b",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
