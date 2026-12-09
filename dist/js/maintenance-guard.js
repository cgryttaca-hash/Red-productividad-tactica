// En 6.0 el servidor bloquea la operación privada cuando hay mantenimiento.
// La consulta pública conserva la última programación publicada.
document.documentElement.classList.remove('maintenance-pending');
