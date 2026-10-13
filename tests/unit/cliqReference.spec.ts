import { describe, it, expect } from 'vitest'
import { generateCliqReference } from '../../server/utils/cliq'

describe('generateCliqReference', () => {
  it('uses the MSK- prefix and only unambiguous characters', () => {
    for (let i = 0; i < 200; i++) {
      expect(generateCliqReference()).toMatch(/^MSK-[A-HJKMNP-Z2-9]{6}$/)
    }
  })

  it('does not repeat across many draws', () => {
    const codes = new Set(Array.from({ length: 500 }, generateCliqReference))
    expect(codes.size).toBe(500)
  })
})
