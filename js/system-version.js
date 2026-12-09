export const SYSTEM_VERSION = '6.1.1';
export const RELEASE_DATE = '2026-12-09';
export const RELEASE_NAME = 'Diseño corporativo y administración centralizada';
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "69cb0802320f68f1cc39ae53937d62aad588f282e7ca48d2ce6c900b151c0eb1",
  "js/eventos.js": "cc0b9392c5c91ace26eca4289c7696bc555f2c03738b0a21dd9a5bba7f263e60",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "2c5a7a6c7802cffea78644ed7a13af401ffb9ecf1184991218b9b872ef14114c",
  "js/minuta.js": "c34668a73e7a88d3ccbafa3e7574e2f8e906603c592e1fc134e826b084a6612b",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
