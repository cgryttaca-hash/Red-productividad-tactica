export const SYSTEM_VERSION = '1.0';
export const RELEASE_DATE = '2026-12-13';
export const RELEASE_NAME = "Red de Productividad Táctica · Edición integral";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "83754eb7111a44d864efb69200b7075633c430139808a6be92ebb8b14b444886",
  "js/eventos.js": "235f584a4ded217e71e69525582ebbd9cb88c8feec17094dd56d5e0408efe55c",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "47eb52fd2dd41bf84773342cb8931ce3b4a9242bd7a6e425feeda2ddf675c86b",
  "js/minuta.js": "16489780cf2fb64f53fcec628eb2ad682dd37ad34f178bbcb7bab4d0e19ced2c",
  "css/minuta.css": "9c9074cfc87e5334ac936f8c91662568658356a535f9fac2fe0eea279d21cbd3"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
