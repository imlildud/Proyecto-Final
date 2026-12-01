// Límite sencillo de intentos fallidos de inicio de sesión (en memoria).
// Si una misma IP falla 5 veces con el mismo correo, se le pide esperar hasta 10 minutos.
// Se cuenta por IP + correo para que alguien no pueda dejar fuera a otra persona
// solo escribiendo su correo desde otra computadora.
// Nota: al estar en memoria, se reinicia cuando el servidor se reinicia.

const MAX_FALLOS = 5;
const VENTANA_MS = 10 * 60 * 1000;

const intentos = new Map(); // clave -> { fallos, desde }

function vigente(registro) {
  return registro && Date.now() - registro.desde < VENTANA_MS;
}

export const loginLimiter = {
  // Segundos que faltan para poder volver a intentar (0 si no está bloqueado)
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

// Limpieza de registros viejos para que el Map no crezca sin límite
setInterval(() => {
  for (const [clave, r] of intentos) if (!vigente(r)) intentos.delete(clave);
}, VENTANA_MS).unref();
