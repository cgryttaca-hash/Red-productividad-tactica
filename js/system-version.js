export const SYSTEM_VERSION = '6.1.2';
export const RELEASE_DATE = '2026-12-09';
export const RELEASE_NAME = 'Escala compacta y actualizaciones verificadas';
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "fe0d035e3dd3aa704ff67c0f345e868cef8ecc1d30745221c895fb435b0e13aa",
  "js/eventos.js": "dda50d39441f1ef690a1e55134b3fab51fe721cac81f34205021602bd3c20282",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "8cc90da9c0b6fe0563c84db6efd7b622f1717d5dadd3dc132ca51c11fb8f90da",
  "js/minuta.js": "c34668a73e7a88d3ccbafa3e7574e2f8e906603c592e1fc134e826b084a6612b",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
