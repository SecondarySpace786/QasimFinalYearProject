import { useMemo } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, CalendarRange, GraduationCap, PieChart as PieIcon, TrendingUp } from 'lucide-react'
import { STATUS } from '../../config/constants'
import { AXIS, ChartCard, ChartTooltip, GRID, Legend, SERIES, STATUS_COLOR } from './ChartKit'

const DAY = 86400000
const dayKey = (d) => new Date(d).toISOString().slice(0, 10)

/** Aggregations behind the dashboard charts; `rows` are joined applications. */
function useChartData(rows) {
  return useMemo(() => {
    const count = (keyFn) => {
      const m = new Map()
      rows.forEach((r) => { const k = keyFn(r); if (k) m.set(k, (m.get(k) || 0) + 1) })
      return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
    }
    const byDept = count((r) => r.department?.code || r.department?.name)
    const byProgram = count((r) => r.program?.name).slice(0, 8)
    const today = new Date()
    const daily = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today.getTime() - (29 - i) * DAY)
      return { key: dayKey(d), name: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), value: 0 }
    })
    const dailyIdx = new Map(daily.map((d, i) => [d.key, i]))
    rows.forEach((r) => { const i = dailyIdx.get(dayKey(r.submittedAt)); if (i !== undefined) daily[i].value++ })
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - (5 - i), 1)
      return { key: `${d.getFullYear()}-${d.getMonth()}`, name: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), value: 0 }
    })
    rows.forEach((r) => { const d = new Date(r.submittedAt); const m = monthly.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`); if (m) m.value++ })
    const byStatus = count((r) => r.status).map((s) => ({ ...s, label: STATUS[s.name]?.label || s.name, color: STATUS_COLOR[STATUS[s.name]?.tone] || STATUS_COLOR.neutral }))
    return { byDept, byProgram, daily, monthly, byStatus }
  }, [rows])
}

const TABLE_COLS = [{ key: 'name', label: 'Category' }, { key: 'value', label: 'Applications' }]

export function DashboardCharts({ rows }) {
  const { byDept, byProgram, daily, monthly, byStatus } = useChartData(rows)
  const total = rows.length
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Applications by department" subtitle="All sessions" icon={BarChart3} rows={byDept} columns={TABLE_COLS}>
        <ResponsiveContainer>
          <BarChart data={byDept} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="name" {...AXIS} />
            <YAxis allowDecimals={false} {...AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F3F5F9' }} />
            <Bar dataKey="value" name="Applications" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={900} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Top programmes" subtitle="Applications per programme" icon={GraduationCap} rows={byProgram} columns={TABLE_COLS}>
        <ResponsiveContainer>
          <BarChart data={byProgram} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid {...GRID} vertical horizontal={false} />
            <XAxis type="number" allowDecimals={false} {...AXIS} />
            <YAxis type="category" dataKey="name" width={150} {...AXIS} tick={{ ...AXIS.tick, fontSize: 11 }} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F3F5F9' }} />
            <Bar dataKey="value" name="Applications" fill={SERIES[1]} radius={[0, 4, 4, 0]} maxBarSize={18} animationDuration={900} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Daily submissions" subtitle="Last 30 days" icon={TrendingUp} rows={daily} columns={[{ key: 'name', label: 'Day' }, { key: 'value', label: 'Applications' }]}>
        <ResponsiveContainer>
          <AreaChart data={daily} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="dash-daily" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SERIES[0]} stopOpacity={0.22} />
                <stop offset="100%" stopColor={SERIES[0]} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="name" {...AXIS} interval={6} />
            <YAxis allowDecimals={false} {...AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#9DABC4', strokeDasharray: '3 3' }} />
            <Area type="monotone" dataKey="value" name="Applications" stroke={SERIES[0]} strokeWidth={2} fill="url(#dash-daily)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} animationDuration={1000} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Monthly trend" subtitle="Last 6 months" icon={CalendarRange} rows={monthly} columns={[{ key: 'name', label: 'Month' }, { key: 'value', label: 'Applications' }]}>
        <ResponsiveContainer>
          <BarChart data={monthly} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="name" {...AXIS} />
            <YAxis allowDecimals={false} {...AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F3F5F9' }} />
            <Bar dataKey="value" name="Applications" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={900} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard className="xl:col-span-2" title="Status distribution" subtitle={`${total} applications`} icon={PieIcon} height={240}
        rows={byStatus.map((s) => ({ name: s.label, value: s.value }))} columns={[{ key: 'name', label: 'Status' }, { key: 'value', label: 'Applications' }]}>
        <div className="flex h-full flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-[200px] w-[200px] shrink-0">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="label" innerRadius={62} outerRadius={92} paddingAngle={1} stroke="#fff" strokeWidth={2} animationDuration={900}>
                  {byStatus.map((s) => <Cell key={s.name} fill={s.color} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-semibold text-ink-900">{total}</span>
              <span className="text-[11px] text-ink-500">total</span>
            </div>
          </div>
          <Legend items={byStatus.map((s) => ({ label: s.label, color: s.color, value: s.value }))} />
        </div>
      </ChartCard>
    </div>
  )
}
