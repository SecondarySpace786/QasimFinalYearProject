import { motion } from 'framer-motion'
import { PIPELINE_STAGES, agentById } from '../../config/agents'

const W = 118
const H = 84
const GAP = 26
const TOP = 18
const x = (i) => 8 + i * (W + GAP)
const MID = TOP + H / 2
const BRANCH_Y = 186
const VIEW_W = x(PIPELINE_STAGES.length - 1) + W + 8

function wrap(text, max = 17) {
  const lines = []
  let line = ''
  for (const word of text.split(' ')) {
    if ((line + ' ' + word).trim().length > max && line) { lines.push(line); line = word } else line = `${line} ${word}`.trim()
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

function Arrow({ d, animated, color = '#9DABC4', label, lx, ly }) {
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth="2" markerEnd="url(#wf-arrow)" strokeDasharray={animated ? '6 4' : undefined} className={animated ? 'animate-dash' : undefined} />
      {label && <text x={lx} y={ly} fontSize="11" fill="#4A5B7C" textAnchor="middle">{label}</text>}
    </g>
  )
}

/**
 * SVG map of the proposal pipeline, including the Agent 1 high-risk branch.
 * `activeId` highlights the running stage; `doneIds` marks completed stages.
 */
export function WorkflowDiagram({ activeId, doneIds = [], running = false, onSelect }) {
  const flaggedX = x(2) + 6
  const flaggedW = x(4) + W - flaggedX - 6
  const hitlX = x(6) + W / 2
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <svg viewBox={`0 0 ${VIEW_W} 232`} className="h-auto w-full min-w-[860px]" role="img" aria-label="Agent workflow: Admission Form Intake, Agents 1 to 4, Verification Scorecard, HITL Review and Email Notification. High tamper risk at Agent 1 routes directly to Flagged for Manual Review.">
        <defs>
          <marker id="wf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill="#6B7D9E" />
          </marker>
        </defs>
        {PIPELINE_STAGES.slice(0, -1).map((s, i) => (
          <Arrow key={s.id} d={`M${x(i) + W + 2} ${MID} H${x(i + 1) - 4}`} animated={running} color={doneIds.includes(s.id) ? '#16896A' : '#9DABC4'} />
        ))}
        <Arrow d={`M${x(1) + W / 2} ${TOP + H + 2} V${BRANCH_Y} H${flaggedX - 4}`} color="#B4532A" animated={running} label="high tamper risk" lx={x(1) + W / 2 + 6} ly={BRANCH_Y - 34} />
        <Arrow d={`M${flaggedX + flaggedW + 2} ${BRANCH_Y} H${hitlX} V${TOP + H + 6}`} color="#B4532A" animated={running} />
        <g>
          <rect x={flaggedX} y={BRANCH_Y - 22} width={flaggedW} height={44} rx="12" fill="#FFF7ED" stroke="#B4532A" strokeDasharray="5 4" />
          <text x={flaggedX + flaggedW / 2} y={BRANCH_Y - 3} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="#9A3412">Flagged for Manual Review</text>
          <text x={flaggedX + flaggedW / 2} y={BRANCH_Y + 13} textAnchor="middle" fontSize="11" fill="#9A3412">Agents 2–4 skipped (gatekeeper rule)</text>
        </g>
        {PIPELINE_STAGES.map((s, i) => {
          const agent = agentById(s.id)
          const active = activeId === s.id
          const done = doneIds.includes(s.id)
          const color = agent?.color || (['hitl', 'email'].includes(s.id) ? '#A9853A' : '#0B1F3A')
          const lines = wrap(agent ? agent.name : s.name)
          const clickable = agent && onSelect
          const activate = () => clickable && onSelect(s.id)
          return (
            <g key={s.id} transform={`translate(${x(i)} ${TOP})`} className={clickable ? 'cursor-pointer outline-none' : undefined}
              {...(clickable ? { role: 'link', tabIndex: 0, 'aria-label': `Open ${s.name}`, onClick: activate, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate() } } } : {})}>
              {active && <motion.rect x="-4" y="-4" width={W + 8} height={H + 8} rx="18" fill="none" stroke={color} strokeWidth="2" initial={{ opacity: 0.2 }} animate={{ opacity: [0.2, 0.9, 0.2] }} transition={{ repeat: Infinity, duration: 1.4 }} />}
              <rect width={W} height={H} rx="14" fill={active ? `${color}14` : '#FFFFFF'} stroke={done ? '#16896A' : color} strokeOpacity={active || done ? 1 : 0.45} strokeWidth={active ? 2 : 1.5} />
              <rect width="5" height={H - 24} y="12" rx="2.5" fill={color} />
              <text x="14" y="20" fontSize="10" fontWeight="700" letterSpacing="1" fill={color}>{agent ? agent.code.toUpperCase() : `STAGE ${i + 1}`}</text>
              {lines.map((l, li) => <text key={li} x="14" y={38 + li * 14} fontSize="11.5" fontWeight="600" fill="#152542">{l}</text>)}
              {done && <circle cx={W - 12} cy="14" r="6" fill="#16896A" />}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
