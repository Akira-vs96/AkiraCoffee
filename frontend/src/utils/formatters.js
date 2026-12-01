export function formatPrice(price) {
  const numeric = Number(price)
  if (!Number.isFinite(numeric)) return price
  return Number.isInteger(numeric)
    ? numeric.toLocaleString('ru-RU')
    : numeric.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}
