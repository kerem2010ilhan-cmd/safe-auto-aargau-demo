const chf = new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF', maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('de-CH')

export const formatChf = (n: number) => chf.format(n)
export const formatKm = (n: number) => `${num.format(n)} km`
export const formatNum = (n: number) => num.format(n)
