// Barra de los calendarios: filtro por folio y totales de lo que se ve (horas facturables y no facturables, importe,
// facturado y, cuando el servidor lo manda, cobrado). Mismo archivo en los cuatro calendarios (lib/totales.ts).
import { Hash, X } from 'lucide-react'
import type { TotalMoneda } from '../lib/totales'

const dinero = (n: number) => '$' + new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
const horas = (n: number) => new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)

export function BarraTotales({ totales, conHoras, folio, onFolio, ejemploFolio = '123', alcance }: {
  totales: TotalMoneda[]
  conHoras: boolean
  folio: string
  onFolio: (v: string) => void
  ejemploFolio?: string
  alcance: string            // "en el listado" o "en diciembre 2026"…
}) {
  const conCobrado = totales.some(t => t.cobrado != null)
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-2 text-xs print:hidden" data-barra-totales>
      <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 focus-within:border-brand-400 focus-within:bg-white">
        <Hash className="h-3.5 w-3.5 text-slate-400" aria-hidden />
        <input
          value={folio}
          onChange={e => onFolio(e.target.value)}
          placeholder={`Folio (p. ej. ${ejemploFolio})`}
          aria-label="Buscar por folio"
          className="w-36 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
          inputMode="text"
        />
        {folio && <button type="button" onClick={() => onFolio('')} className="text-slate-400 hover:text-slate-600" aria-label="Quitar folio"><X className="h-3.5 w-3.5" /></button>}
      </label>
      {!totales.length ? (
        <span className="text-slate-400">Sin registros {alcance}.</span>
      ) : totales.map(t => (
        <div key={t.moneda} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600" data-total-moneda={t.moneda}>
          <span className="rounded-md bg-brand-50 px-1.5 py-0.5 font-bold text-brand-700">{t.moneda}</span>
          <span><b className="text-slate-800 tabular-nums">{t.registros}</b> registro{t.registros === 1 ? '' : 's'}</span>
          {conHoras && <span title="Horas facturables / no facturables">Horas <b className="text-slate-800 tabular-nums">{horas(t.horasFacturables)}</b> fact. · <b className="text-slate-800 tabular-nums">{horas(t.horasNoFacturables)}</b> no fact.</span>}
          <span>Importe <b className="text-slate-900 tabular-nums">{dinero(t.importe)}</b></span>
          <span>Facturado <b className="text-slate-800 tabular-nums">{dinero(t.facturado)}</b></span>
          {conCobrado && <span title="Lo que ya pagó el cliente de lo facturado">Cobrado <b className="text-emerald-700 tabular-nums">{dinero(t.cobrado ?? 0)}</b></span>}
        </div>
      ))}
      <span className="ml-auto text-[11px] text-slate-400">Totales {alcance}</span>
    </div>
  )
}
