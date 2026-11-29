import { describe, expect, it } from 'vitest'
import { onBack, runBack } from './back'

describe('pila del botón atrás', () => {
  it('sin ventanas abiertas no hace nada', () => {
    expect(runBack()).toBe(false)
  })

  it('cierra primero la última ventana abierta', () => {
    const closed: string[] = []
    const offA = onBack(() => closed.push('a'))
    const offB = onBack(() => closed.push('b'))
    expect(runBack()).toBe(true)
    expect(closed).toEqual(['b'])
    offB()
    expect(runBack()).toBe(true)
    expect(closed).toEqual(['b', 'a'])
    offA()
    expect(runBack()).toBe(false)
  })
})
