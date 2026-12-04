// Limita intentos fallidos por IP y correo durante 10 minutos.
// El contador se reinicia al reiniciar el servidor.

const MAX_FALLOS = 5;
const VENTANA_MS = 10 * 60 * 1000;

const intentos = new Map();

function vigente(registro) {
  return registro && Date.now() - registro.desde < VENTANA_MS;
}

export const loginLimiter = {
  secondsToWait(clave) {
    const r = intentos.get(clave);
    if (!vigente(r)) {
      intentos.delete(clave);
      return 0;
    }
    if (r.fallos < MAX_FALLOS) return 0;
    return Math.ceil((r.desde + VENTANA_MS - Date.now()) / 1000);
  },
  fail(clave) {
    const r = intentos.get(clave);
    if (vigente(r)) r.fallos += 1;
    else intentos.set(clave, { fallos: 1, desde: Date.now() });
  },
  reset(clave) {
    intentos.delete(clave);
  },
};

setInterval(() => {
  for (const [clave, r] of intentos) if (!vigente(r)) intentos.delete(clave);
}, VENTANA_MS).unref();
