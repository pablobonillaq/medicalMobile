// "30 minutos", "30 minutes", as medical-web says them. Not every phone's Intl knows units: then
// "30 min", which reads the same in Spanish and English
export function formatMinutes(locale: string, minutes: number) {
  try {
    const text = new Intl.NumberFormat(locale, {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'long',
    }).format(minutes)
    // An Intl that ignores the unit gives the number alone
    if (/\D/.test(text)) return text
  } catch {}
  return `${minutes} min`
}
