/**
 * Punto de integración con el molino (torniquete) de acceso.
 *
 * Hoy se usa `MolinoSimulado`. Cuando esté el hardware se agrega otra implementación
 * (por ejemplo un relé USB por Web Serial, o un bridge HTTP local / controladora tipo
 * ZKTeco) y se cambia en `crearMolino()`. El kiosco no necesita saber cuál es.
 */
export interface Molino {
  /** Libera el molino para un paso. */
  abrir(): Promise<void>
  /** Feedback de acceso denegado (buzzer, luz roja…). Opcional. */
  rechazar?(): Promise<void>
}

let audio: AudioContext | null = null
function beep(frecuencia: number, ms: number, veces = 1) {
  try {
    audio ??= new AudioContext()
    const ctx = audio
    for (let i = 0; i < veces; i++) {
      const t = ctx.currentTime + (i * ms * 1.6) / 1000
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = frecuencia
      gain.gain.setValueAtTime(0.2, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + ms / 1000)
    }
  } catch {
    // Sin audio disponible: no pasa nada.
  }
}

export class MolinoSimulado implements Molino {
  async abrir() {
    console.info('[molino] ABRIR (simulado)')
    beep(880, 150)
  }
  async rechazar() {
    console.info('[molino] RECHAZO (simulado)')
    beep(220, 200, 2)
  }
}

export function crearMolino(): Molino {
  return new MolinoSimulado()
}
