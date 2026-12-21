export const SYSTEM_VERSION = '1.0.8';
export const RELEASE_DATE = '2026-12-21';
export const RELEASE_NAME = "Acceso a la configuración durante la pausa";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "ceeb23296a5403389003c38c2da62537be52786db1f16065f0e406f4197ef41e",
  "js/eventos.js": "acbbea97eb78d167c8eec0aa718b0b61ede3d1c53c2f4e9c2f5cf64d52a88cf4",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "2e88d0f1aae1b122b0791d7484ffca3f4373d3c3761c1aae96d7b2fa60450374",
  "js/minuta.js": "c34668a73e7a88d3ccbafa3e7574e2f8e906603c592e1fc134e826b084a6612b",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
