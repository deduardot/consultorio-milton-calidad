export function esFechaValidaParaCita(fechaSeleccionada, fechaHoyISO) {
  if (!fechaSeleccionada) return false;
  return fechaSeleccionada >= fechaHoyISO;
}

export function esTelefonoValido(telefono) {
  return /^[0-9]{8}$/.test(String(telefono || '').trim());
}