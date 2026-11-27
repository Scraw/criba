import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { decide, normalize, rangeOf, validateAllowlistEntry, validateFilter } from './matcher'

const vectors = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../../shared/test-vectors.json', import.meta.url)), 'utf8'),
)

describe('normalize', () => {
  for (const c of vectors.normalize) {
    it(JSON.stringify(c.input), () => expect(normalize(c.input)).toBe(c.expected))
  }
})

describe('rangeOf', () => {
  for (const c of vectors.range) {
    it(c.digits, () => {
      const r = rangeOf(c.digits)
      if (c.from == null) expect(r).toBeNull()
      else expect(r).toEqual({ from: c.from, to: c.to, count: c.count, kind: c.kind })
    })
  }
})

describe('decide', () => {
  for (const c of vectors.decide) {
    it(c.name, () => expect(decide(c.number, c.filters, c.allowlist, c.hiddenAction)).toEqual(c.expected))
  }
})

describe('validateFilter', () => {
  for (const c of vectors.validate) {
    it(c.name, () => {
      const v = validateFilter(c.digits, c.action, c.filters, c.allowlist)
      expect({ errors: v.errors, warnings: v.warnings }).toEqual(c.expected)
    })
  }
})

describe('validateAllowlistEntry', () => {
  for (const c of vectors.validateAllowlist) {
    it(c.input, () => expect(validateAllowlistEntry(c.input, c.allowlist)).toEqual(c.expected))
  }
})
