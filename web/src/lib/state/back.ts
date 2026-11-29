/**
 * Pila de acciones para el botón «atrás» de Android.
 * Cada ventana abierta (Sheet) registra cómo cerrarse; el botón atrás cierra la de más arriba.
 */
const handlers: Array<() => void> = []

/** Registra una acción y devuelve la función para quitarla. */
export function onBack(fn: () => void): () => void {
  handlers.push(fn)
  return () => {
    const i = handlers.lastIndexOf(fn)
    if (i >= 0) handlers.splice(i, 1)
  }
}

/** Ejecuta la última acción registrada. Devuelve false si no había ninguna. */
export function runBack(): boolean {
  const top = handlers.at(-1)
  if (!top) return false
  top()
  return true
}
