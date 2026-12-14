import { API_URL, apiUrl } from './env'

describe('apiUrl', () => {
  it('points to the API on this computer while developing, and to the real one in a release', () => {
    expect(apiUrl(true)).toBe('http://localhost:3000')
    expect(apiUrl(false)).toBe('https://api.clinica.example')
    // Jest runs as development
    expect(API_URL).toBe('http://localhost:3000')
  })
})
