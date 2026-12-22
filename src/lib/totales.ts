// Folio y totales de los calendarios (tiempos, gastos, honorarios fijos y el general). Mismo archivo en los cuatro.
// Sin React, para poder probarlo solo. Lo cobrado llega del servidor en cada registro (`cobrado`, docs/CONTRATO_COBRADO.md);
// mientras no llegue, los totales muestran lo facturado y no inventan lo cobrado.
export type TipoRegistro = 'tiempo' | 'gasto' | 'cargo'
export const PREFIJO_FOLIO: Record<TipoRegistro, string> = { tiempo: 'T', gasto: 'G', cargo: 'HF' }

// Folio que se ve: "#123" en un calendario de un solo tipo; "T-123", "G-45" o "HF-7" en el general (los ids se repiten entre tipos).
export function folio(id: number | string, tipo?: TipoRegistro): string {
  return tipo ? `${PREFIJO_FOLIO[tipo]}-${id}` : `#${id}`
}

// ¿El registro coincide con lo escrito en el filtro de folio? Vacío = todos. Acepta "123", "#123", "T-123", "t123",
// y varios separados por coma o espacio ("12, 15"). La coincidencia es exacta: "12" no encuentra el 123.
// Con prefijo (T, G, HF) solo coincide el tipo indicado; sin prefijo, cualquier tipo con ese número.
export function coincideFolio(busqueda: string, id: number | string, tipo?: TipoRegistro): boolean {
  const partes = String(busqueda ?? '').split(/[,;\s]+/).map(p => p.trim()).filter(Boolean)
  if (!partes.length) return true
  return partes.some(p => {
    const m = /^#?\s*(hf|t|g)?\s*[-#]?\s*(\d+)$/i.exec(p)
    if (!m) return false
    if (m[1] && tipo && PREFIJO_FOLIO[tipo] !== m[1].toUpperCase()) return false
    return Number(m[2]) === Number(id)
  })
}

// Lo que cada pantalla sabe de un registro, ya en una sola forma.
export interface Medida {
  moneda: string
  importe: number
  horas?: number | null      // solo tiempos
  facturable: boolean
  facturado: boolean
  cobrado?: number | null    // del servidor; null/ausente = sin dato
}

export interface TotalMoneda {
  moneda: string
  registros: number
  horasFacturables: number
  horasNoFacturables: number
  importe: number            // todo lo que se ve
  importeFacturable: number  // sin lo no facturable
  facturado: number          // importe de lo ya facturado
  cobrado: number | null     // null: el servidor todavía no manda lo cobrado
}

const r2 = (n: number) => Math.round(n * 100) / 100
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v)) || 0

// `cobrado` del registro, si el servidor lo manda: número ≥ 0 en la moneda del registro.
export function cobradoDe(r: Record<string, unknown>): number | null {
  if (!r || !('cobrado' in r) || r.cobrado === null || r.cobrado === '') return null
  const n = Number(r.cobrado)
  return Number.isFinite(n) && n >= 0 ? n : null
}

// ¿El servidor ya manda lo cobrado? Basta con que algún registro traiga el campo.
export const hayCobrado = (filas: Record<string, unknown>[]) => filas.some(r => r && 'cobrado' in r)

// Totales por moneda (no se suman monedas distintas), en el orden en que aparecen salvo que se dé `orden`.
export function calcularTotales(medidas: Medida[], { conCobrado = false, orden }: { conCobrado?: boolean; orden?: (a: string, b: string) => number } = {}): TotalMoneda[] {
  const porMoneda = new Map<string, TotalMoneda>()
  for (const m of medidas) {
    const moneda = m.moneda || '—'
    const t = porMoneda.get(moneda) ?? { moneda, registros: 0, horasFacturables: 0, horasNoFacturables: 0, importe: 0, importeFacturable: 0, facturado: 0, cobrado: conCobrado ? 0 : null }
    const importe = num(m.importe), horas = num(m.horas)
    t.registros++
    if (m.facturable) { t.horasFacturables += horas; t.importeFacturable += importe } else t.horasNoFacturables += horas
    t.importe += importe
    if (m.facturado) t.facturado += importe
    if (conCobrado && m.cobrado != null) t.cobrado = (t.cobrado ?? 0) + num(m.cobrado)
    porMoneda.set(moneda, t)
  }
  const lista = [...porMoneda.values()].map(t => ({
    ...t, horasFacturables: r2(t.horasFacturables), horasNoFacturables: r2(t.horasNoFacturables),
    importe: r2(t.importe), importeFacturable: r2(t.importeFacturable), facturado: r2(t.facturado), cobrado: t.cobrado == null ? null : r2(t.cobrado),
  }))
  return orden ? lista.sort((a, b) => orden(a.moneda, b.moneda)) : lista
}

// Registros del periodo que se ve en el calendario: el mes, la semana (lunes a domingo, como la vista) o el día.
export function enPeriodo(fecha: string, actual: Date, vista: 'month' | 'week' | 'day'): boolean {
  if (!fecha) return false
  const f = fecha.slice(0, 10)
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (vista === 'day') return f === iso(actual)
  if (vista === 'month') return f.slice(0, 7) === iso(actual).slice(0, 7)
  const inicio = new Date(actual.getFullYear(), actual.getMonth(), actual.getDate())
  const dia = inicio.getDay()
  inicio.setDate(inicio.getDate() - dia + (dia === 0 ? -6 : 1))
  const fin = new Date(inicio); fin.setDate(inicio.getDate() + 6)
  return f >= iso(inicio) && f <= iso(fin)
}
