export const SYSTEM_VERSION = '1.0';
export const RELEASE_DATE = '2026-12-10';
export const RELEASE_NAME = "Red de Productividad Táctica 1.0";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "1002e3bdf5ae48d6fd2b36a6d47635cf7adb949ccef192ced60b3fb0f76afb72",
  "js/eventos.js": "ef808c1d8d305ed87b364ed4e18f0e21be08f35f27fa5ab3f9dca86897c3db9a",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "067384755d21bfffec3f2d66f473374d3f2f77f8c1fac00daa6a88610d4da017",
  "js/minuta.js": "c34668a73e7a88d3ccbafa3e7574e2f8e906603c592e1fc134e826b084a6612b",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
