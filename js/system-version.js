export const SYSTEM_VERSION = '1.0';
export const RELEASE_DATE = '2026-12-19';
export const RELEASE_NAME = "Ajustes de acceso, alimentación y actualización";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "83754eb7111a44d864efb69200b7075633c430139808a6be92ebb8b14b444886",
  "js/eventos.js": "f57c3a5fe7bee765e97f4620475c178204f7fdea5149047c9594920245595606",
  "css/eventos.css": "fd0afc3f23926c86a1f5682886eab4e1822ea37d87eb8d77d12effacbf7490cc",
  "minuta.html": "47eb52fd2dd41bf84773342cb8931ce3b4a9242bd7a6e425feeda2ddf675c86b",
  "js/minuta.js": "16489780cf2fb64f53fcec628eb2ad682dd37ad34f178bbcb7bab4d0e19ced2c",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
