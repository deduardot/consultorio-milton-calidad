import { describe, expect, it } from 'vitest';
import { esFechaValidaParaCita, esTelefonoValido } from './validacionesCita';

describe('Validaciones de formulario - Consultorio Milton', () => {
  it('rechaza una fecha anterior al día actual', () => {
    // Preparar
    const hoy = '2026-12-13';
    const fechaPasada = '2026-12-10';

    // Actuar
    const resultado = esFechaValidaParaCita(fechaPasada, hoy);

    // Comprobar
    expect(resultado).toBe(false);
  });

  it('valida que el teléfono tenga exactamente 8 dígitos numéricos', () => {
    expect(esTelefonoValido('75012345')).toBe(true);
    expect(esTelefonoValido('750abc')).toBe(false);
  });
});