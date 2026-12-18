import { useState } from 'react'
import { BarChart3, Table2 } from 'lucide-react'
import { Card, CardHeader } from '../ui/Display'

/** Categorical order validated for CVD separation on white (gold carries direct labels / table view). */
export const SERIES = ['#2A4FC2', '#16896A', '#C9A24B', '#B4532A', '#6D3FC0', '#5B82F0']

/** Status colours are reserved for application states and always shown with a label. */
export const STATUS_COLOR = {
  neutral: '#9DABC4', royal: '#3B63DB', violet: '#6D3FC0', gold: '#C9A24B', orange: '#D9822B', emerald: '#16896A', red: '#C93C3C',
}

export const AXIS = { tick: { fill: '#6B7D9E', fontSize: 12 }, axisLine: false, tickLine: false }
export const GRID = { stroke: '#E4E8F0', strokeDasharray: '0', vertical: false }

export function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-ink-100 bg-white px-3 py-2 text-xs shadow-lift">
      {label !== undefined && <p className="mb-1 font-semibold text-ink-800">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-ink-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill || p.payload?.color }} aria-hidden />
          {p.name}: <span className="font-semibold text-ink-900">{p.value}{unit}</span>
        </p>
      ))}
    </div>
  )
}

/** Card with an accessible chart figure and a toggleable data-table view. */
export function ChartCard({ title, subtitle, icon, rows, columns, height = 260, className, children }) {
  const [table, setTable] = useState(false)
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} icon={icon}
        action={rows && (
          <button type="button" onClick={() => setTable((t) => !t)} aria-pressed={table} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-50 hover:text-ink-800">
            {table ? <BarChart3 className="h-3.5 w-3.5" aria-hidden /> : <Table2 className="h-3.5 w-3.5" aria-hidden />}{table ? 'Chart' : 'Table'}
          </button>
        )} />
      <div className="p-4 sm:p-5">
        {table ? (
          <div className="max-h-[300px] overflow-auto scrollbar-thin">
            <table className="table-base">
              <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}>{columns.map((c) => <td key={c.key}>{r[c.key]}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : (
          <figure aria-label={`${title}${subtitle ? ` — ${subtitle}` : ''}`} style={{ height }} className="w-full">{children}</figure>
        )}
      </div>
    </Card>
  )
}

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-600">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} aria-hidden />{i.label}
          {i.value !== undefined && <span className="font-semibold text-ink-900">{i.value}</span>}
        </li>
      ))}
    </ul>
  )
}
