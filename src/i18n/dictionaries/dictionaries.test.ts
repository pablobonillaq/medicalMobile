import { en } from './en'
import { es } from './es'

// The paths of every text: "home.title", "theme.legend"... (as in medical-web)
const keysOf = (value: object, prefix = ''): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  )

describe('dictionaries', () => {
  it('have the same texts in every language, none of them empty', () => {
    expect(keysOf(en)).toEqual(keysOf(es))
    expect(keysOf(es).length).toBeGreaterThan(0)

    for (const dictionary of [es, en]) {
      expect(JSON.stringify(dictionary)).not.toContain('""')
    }
  })
})
