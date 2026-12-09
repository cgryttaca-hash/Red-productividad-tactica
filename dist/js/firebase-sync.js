// La publicación ya no usa permisos del navegador ni escribe directamente en Firestore.
import {loadOfficial,program} from './services/program.js';
import {notify,button,el,dialog,formatDate} from './components/enterprise-ui.js';
export async function publishIfReady(){return program();}
export async function publish(){await loadOfficial();notify('Programación comprobada con el servidor. Cada cambio autorizado publica la Agenda Móvil en la misma operación.');return program();}
export function openPanel(){dialog('Firebase · Programación oficial',node=>{const value=program();node.append(el('p',`Versión de datos: ${value.revision}. Eventos: ${value.rows.length}. Última publicación: ${formatDate(value.updatedAt)}.`),el('p','La importación y los cambios autorizados se guardan y publican juntos. Los campos privados no se incluyen en la Agenda Móvil.'),button('Comprobar conexión',publish));});}
window.FirebaseEventPublisher=Object.freeze({publish,openPanel});
