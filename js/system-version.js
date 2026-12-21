export const SYSTEM_VERSION = '1.0.9';
export const RELEASE_DATE = '2026-12-21';
export const RELEASE_NAME = "Carga y ajuste de la Minuta";
export const PROTECTED_MODULES = Object.freeze({
  "eventos.html": "ceeb23296a5403389003c38c2da62537be52786db1f16065f0e406f4197ef41e",
  "js/eventos.js": "2cc90d8b34081a7836621f9ab6ae57edeb9267e5071d026adf6eb6539af3af56",
  "css/eventos.css": "9f01c8cc6b63fce8add3694d8a81c5d47a7859b394f622be0097b5c516aecba9",
  "minuta.html": "2e88d0f1aae1b122b0791d7484ffca3f4373d3c3761c1aae96d7b2fa60450374",
  "js/minuta.js": "d680e5b7086051fab33220c4fbd52a45d73e50930297e6fcf6832ad3f1c44d21",
  "css/minuta.css": "b8542048fb1a76e2c7ef7bc00483ebe2c389c5b144c365a8085c8212f4eeed1d"
});
export function versionLabel(){return `Versión ${SYSTEM_VERSION} · ${RELEASE_DATE}`;}
