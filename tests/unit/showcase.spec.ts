import { describe, expect, it } from 'vitest'
import { decodeJwtPayload, isShowcaseClaims } from '../../server/utils/showcase'

const token = (payload: object) => `h.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.s`

describe('showcase detection', () => {
  it('flags tokens whose app_metadata marks a showcase account', () => {
    expect(isShowcaseClaims(decodeJwtPayload(token({ app_metadata: { showcase: true } })))).toBe(true)
  })

  it('ignores regular accounts and user-editable metadata', () => {
    expect(isShowcaseClaims(decodeJwtPayload(token({ app_metadata: {} })))).toBe(false)
    expect(isShowcaseClaims(decodeJwtPayload(token({ user_metadata: { showcase: true } })))).toBe(false)
    expect(isShowcaseClaims(decodeJwtPayload(token({ app_metadata: { showcase: 'true' } })))).toBe(false)
  })

  it('treats missing or malformed tokens as not showcase', () => {
    expect(decodeJwtPayload(undefined)).toBeNull()
    expect(decodeJwtPayload('not-a-jwt')).toBeNull()
    expect(decodeJwtPayload('a.%%%.b')).toBeNull()
    expect(isShowcaseClaims(null)).toBe(false)
  })
})
