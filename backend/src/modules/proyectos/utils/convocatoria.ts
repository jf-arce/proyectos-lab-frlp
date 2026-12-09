const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

/** Fecha actual en la zona horaria de la facultad, en formato YYYY-MM-DD. */
export function fechaDeHoy(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_HORARIA }).format(
    new Date(),
  );
}

/** La convocatoria sigue abierta durante todo el día de la fecha de cierre. */
export function convocatoriaVencida(fechaCierre: string | null): boolean {
  return fechaCierre !== null && fechaCierre < fechaDeHoy();
}
