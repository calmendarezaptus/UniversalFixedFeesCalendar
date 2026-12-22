import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'

const toModule = source => 'data:text/javascript;base64,' + Buffer.from(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } }).outputText).toString('base64')
const lib = await import(toModule(fs.readFileSync(new URL('../src/lib/totales.ts', import.meta.url), 'utf8')))

test('folio: "#id" en un solo tipo; con prefijo en el general', () => {
  assert.equal(lib.folio(123), '#123')
  assert.equal(lib.folio(7, 'cargo'), 'HF-7')
  assert.equal(lib.folio(45, 'gasto'), 'G-45')
})

test('folio: búsqueda exacta, con o sin prefijo, varios a la vez', () => {
  assert.ok(lib.coincideFolio('', 5))
  for (const q of ['123', '#123', ' 123 ', 'T-123', 't123', '12, 123']) assert.ok(lib.coincideFolio(q, 123, 'tiempo'), q)
  assert.ok(!lib.coincideFolio('12', 123))
  assert.ok(!lib.coincideFolio('G-123', 123, 'tiempo'))
  assert.ok(lib.coincideFolio('HF-7', 7, 'cargo'))
  assert.ok(lib.coincideFolio('hf7', 7))
  assert.ok(!lib.coincideFolio('abc', 7))
})

test('totales: horas facturables y no, importes, facturado; por moneda', () => {
  const t = lib.calcularTotales([
    { moneda: 'MXN', importe: 1000, horas: 2, facturable: true, facturado: true },
    { moneda: 'MXN', importe: 500.555, horas: 1.5, facturable: true, facturado: false },
    { moneda: 'MXN', importe: 0, horas: 0.75, facturable: false, facturado: false },
    { moneda: 'USD', importe: 100, horas: 1, facturable: true, facturado: true },
  ])
  assert.deepEqual(t[0], { moneda: 'MXN', registros: 3, horasFacturables: 3.5, horasNoFacturables: 0.75, importe: 1500.56, importeFacturable: 1500.56, facturado: 1000, cobrado: null })
  assert.equal(t[1].moneda, 'USD')
})

test('totales: lo cobrado solo si el servidor lo manda', () => {
  const filas = [{ id: 1, cobrado: 800 }, { id: 2, cobrado: null }, { id: 3 }]
  assert.ok(lib.hayCobrado(filas)); assert.ok(!lib.hayCobrado([{ id: 1 }]))
  assert.equal(lib.cobradoDe(filas[0]), 800); assert.equal(lib.cobradoDe(filas[1]), null); assert.equal(lib.cobradoDe(filas[2]), null)
  assert.equal(lib.cobradoDe({ cobrado: -3 }), null)
  const t = lib.calcularTotales([{ moneda: 'DOP', importe: 1000, facturable: true, facturado: true, cobrado: 800 }, { moneda: 'DOP', importe: 50, facturable: true, facturado: false, cobrado: null }], { conCobrado: true })
  assert.equal(t[0].cobrado, 800)
  assert.equal(lib.calcularTotales([{ moneda: 'DOP', importe: 1, facturable: true, facturado: false }], { conCobrado: true })[0].cobrado, 0)
})

test('totales: orden de monedas opcional', () => {
  const t = lib.calcularTotales([{ moneda: 'USD', importe: 1, facturable: true, facturado: false }, { moneda: 'DOP', importe: 1, facturable: true, facturado: false }], { orden: (a, b) => (a === 'DOP' ? -1 : b === 'DOP' ? 1 : 0) })
  assert.deepEqual(t.map(x => x.moneda), ['DOP', 'USD'])
})

test('periodo: mes, semana de lunes a domingo y día', () => {
  const miercoles = new Date(2026, 11, 23)
  assert.ok(lib.enPeriodo('2026-12-01', miercoles, 'month')); assert.ok(!lib.enPeriodo('2026-11-30', miercoles, 'month'))
  assert.ok(lib.enPeriodo('2026-12-21', miercoles, 'week')); assert.ok(lib.enPeriodo('2026-12-27', miercoles, 'week'))
  assert.ok(!lib.enPeriodo('2026-12-20', miercoles, 'week')); assert.ok(!lib.enPeriodo('2026-12-28', miercoles, 'week'))
  const domingo = new Date(2026, 11, 27)
  assert.ok(lib.enPeriodo('2026-12-21', domingo, 'week'))
  assert.ok(lib.enPeriodo('2026-12-23', miercoles, 'day')); assert.ok(!lib.enPeriodo('2026-12-24', miercoles, 'day'))
  assert.ok(!lib.enPeriodo('', miercoles, 'day'))
})
