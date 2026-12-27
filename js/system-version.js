export const SYSTEM_VERSION = '1.0.15';
export const RELEASE_DATE = '2026-12-26';
export const RELEASE_NAME = "Mejoras de lectura, temporadas y recuperación de actualizaciones";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "f1f640b9b28f76cfcfbb36ffee2c5ca306f12a09aeb30edd34ac7778623f8bcc",
  "js/eventos.js": "39380f25f3e48f537db0b406bc26bde19e287e171dcea2d0c94800bb52c82e0d",
  "css/eventos.css": "6a15fdccc4c496b5f63ba7848c905eb982c4ec1303bfdc7051f4f0534d8642ca",
  "minuta.html": "2e88d0f1aae1b122b0791d7484ffca3f4373d3c3761c1aae96d7b2fa60450374",
  "js/minuta.js": "d680e5b7086051fab33220c4fbd52a45d73e50930297e6fcf6832ad3f1c44d21",
  "css/minuta.css": "f5d83cefbd90d38fd5e068303b9dc4d69449e0f2e9ed59bf4f9ba2a7a0ced24d"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
