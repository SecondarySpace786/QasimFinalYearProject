import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Table2 } from 'lucide-react'
import { Card, CardHeader, EmptyState } from '../../ui/Display'
import { cn } from '../../../lib/utils'
import { SERIES } from './reportData'

const AXIS = { fontSize: 11, fill: '#6B7D9E' }
const TOOLTIP = { contentStyle: { borderRadius: 12, border: '1px solid #E4E8F0', fontSize: 12, boxShadow: '0 8px 24px -8px rgba(11,31,58,.2)' }, cursor: { fill: 'rgba(11,31,58,.04)' } }
const BAR_COLOR = SERIES[0]

/** Card with a chart/table switch so no chart relies on colour or hover alone. */
export function ChartCard({ title, subtitle, rows, columns = ['Category', 'Value'], className, children, height = 260 }) {
  const [table, setTable] = useState(false)
  const empty = !rows?.length
  return (
    <Card className={cn('print-area break-inside-avoid', className)}>
      <CardHeader title={title} subtitle={subtitle} action={!empty && (
        <button type="button" onClick={() => setTable(!table)} className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-50" aria-pressed={table}>
          {table ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}{table ? 'Chart' : 'Table'}
        </button>
      )} />
      {empty ? <EmptyState icon={BarChart3} title="No data in this range" className="py-10" /> : table ? (
        <div className="max-h-[300px] overflow-auto scrollbar-thin">
          <table className="table-base">
            <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r.name || r.label}>{Object.values(r).slice(0, columns.length).map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <div className="px-2 py-4 sm:px-4" style={{ height }}>{children}</div>}
    </Card>
  )
}

export function TimelineChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={BAR_COLOR} stopOpacity={0.25} /><stop offset="100%" stopColor={BAR_COLOR} stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#EEF1F6" />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip {...TOOLTIP} cursor={{ stroke: '#9DABC4', strokeDasharray: 4 }} />
        <Area type="monotone" dataKey="value" name="Applications" stroke={BAR_COLOR} strokeWidth={2} fill="url(#tl)" activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function HBarChart({ data, name = 'Applications', suffix = '', color = BAR_COLOR }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }} barCategoryGap={6}>
        <CartesianGrid horizontal={false} stroke="#EEF1F6" />
        <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} unit={suffix} />
        <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={130} />
        <Tooltip {...TOOLTIP} formatter={(v) => [`${v}${suffix}`, name]} />
        <Bar dataKey="value" name={name} fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function VBarChart({ data, name = 'Applications', colors }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#EEF1F6" />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} interval={0} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip {...TOOLTIP} />
        <Bar dataKey="value" name={name} fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={36}>
          {colors && data.map((d, i) => <Cell key={d.name} fill={colors[i] || BAR_COLOR} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function DonutChart({ data, colors = SERIES }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="#fff" strokeWidth={2}>
          {data.map((d, i) => <Cell key={d.name} fill={colors[i % colors.length]} />)}
        </Pie>
        <Tooltip {...TOOLTIP} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} formatter={(v, e) => <span className="text-ink-700">{v} ({e.payload.value})</span>} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function StackedAgreementChart({ data, colors }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#EEF1F6" />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} interval={0} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip {...TOOLTIP} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="approved" name="Human: approved" stackId="a" fill={colors.approved} stroke="#fff" strokeWidth={2} maxBarSize={40} />
        <Bar dataKey="rejected" name="Human: rejected" stackId="a" fill={colors.rejected} stroke="#fff" strokeWidth={2} maxBarSize={40} />
        <Bar dataKey="other" name="Human: documents / other" stackId="a" fill={colors.flagged} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  )
}
