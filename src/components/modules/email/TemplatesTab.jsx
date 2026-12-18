import { useState } from 'react'
import { FileText, Pencil, Plus, Send, Trash2 } from 'lucide-react'
import { Button, IconButton } from '../../ui/Button'
import { Badge, Card, EmptyState, SkeletonRows } from '../../ui/Display'
import { Input, Select } from '../../ui/Field'
import { SearchInput } from '../../ui/Inputs'
import { ConfirmDialog, Modal } from '../../ui/Overlay'
import { TEMPLATE_VARIABLES } from '../../../data/emailTemplates'
import { deleteTemplate, saveTemplate, templateVars } from '../../../services/emailService'
import { useDb } from '../../../store/db'
import { formatDate, renderTemplate } from '../../../lib/utils'
import { useRunner, useSimulatedLoad } from '../common'
import { EmailBody, RichTextEditor } from './RichText'

const CATEGORIES = ['Account', 'Application', 'Decision', 'Merit', 'Reminder', 'General']
const SAMPLE = { user: { name: 'Ayesha Khan', email: 'ayesha.khan@example.com' }, remarks: 'Please upload a clear scan of your Intermediate result card.' }

function TemplateModal({ template, onClose }) {
  const db = useDb()
  const [t, setT] = useState(template ? { ...template } : { name: '', category: 'General', subject: '', body: '' })
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()
  const vars = templateVars(db, { ...SAMPLE, app: db.applications[0] })

  const submit = async () => {
    const e = {}
    if (!t.name.trim()) e.name = 'Template name is required'
    if (!t.subject.trim()) e.subject = 'Subject is required'
    if (!t.body.trim()) e.body = 'Body is required'
    const unknown = [...`${t.subject} ${t.body}`.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).filter((v) => !TEMPLATE_VARIABLES.includes(v))
    if (unknown.length) e.body = `Unknown variable(s): ${[...new Set(unknown)].join(', ')}`
    setErrors(e)
    if (Object.keys(e).length) return
    const { ok } = await run('save', () => saveTemplate(t), template ? 'Template updated' : 'Template created')
    if (ok) onClose()
  }

  return (
    <Modal open onClose={onClose} size="xl" icon={FileText} title={template ? `Edit “${template.name}”` : 'New email template'}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy === 'save'} onClick={submit}>Save template</Button></>}>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <Input label="Template name" required value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} error={errors.name} />
            <Select label="Category" placeholder={null} options={CATEGORIES} value={t.category} onChange={(e) => setT({ ...t, category: e.target.value })} />
          </div>
          <Input label="Subject" required value={t.subject} onChange={(e) => setT({ ...t, subject: e.target.value })} error={errors.subject} />
          <div>
            <p className="label">Body</p>
            <RichTextEditor value={t.body} onChange={(body) => setT({ ...t, body })} rows={10} />
            {errors.body && <p className="error-text" role="alert">{errors.body}</p>}
          </div>
          <div className="rounded-xl bg-ink-50 p-3">
            <p className="text-xs font-semibold text-ink-600">Available variables</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {TEMPLATE_VARIABLES.map((v) => (
                <button key={v} type="button" onClick={() => setT({ ...t, body: `${t.body}{{${v}}}` })} className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] text-ink-700 ring-1 ring-ink-100 hover:ring-brand-2" title="Append to body">{`{{${v}}}`}</button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Preview with sample data</p>
          <div className="rounded-2xl border border-ink-100 bg-ivory-50 p-4 text-sm">
            <p className="border-b border-ink-100 pb-2 font-semibold text-ink-900">{renderTemplate(t.subject, vars) || '(no subject)'}</p>
            <EmailBody text={renderTemplate(t.body, vars)} className="mt-3 space-y-1 leading-relaxed text-ink-700" />
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function TemplatesTab({ onUse }) {
  const templates = useDb((db) => db.emailTemplates)
  const loading = useSimulatedLoad(350)
  const { busy, run } = useRunner()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const term = q.trim().toLowerCase()
  const list = templates.filter((t) => !term || `${t.name} ${t.category} ${t.subject}`.toLowerCase().includes(term))

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search templates…" className="min-w-[12rem] flex-1" />
        <Button icon={Plus} onClick={() => setEditing({ template: null })}>New template</Button>
      </Card>
      {loading ? <Card><SkeletonRows rows={4} /></Card> : list.length === 0 ? (
        <Card><EmptyState icon={FileText} title="No templates found" /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => (
            <Card key={t.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-ink-900">{t.name}</h3>
                <Badge tone="gold">{t.category}</Badge>
              </div>
              <p className="mt-1 text-sm font-medium text-ink-600">{t.subject}</p>
              <p className="mt-2 line-clamp-3 whitespace-pre-line text-xs text-ink-500">{t.body}</p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink-50 pt-3">
                <span className="text-xs text-ink-400">Updated {formatDate(t.updatedAt)}</span>
                <div className="flex items-center">
                  <Button size="xs" variant="ghost" icon={Send} onClick={() => onUse(t)}>Use</Button>
                  <IconButton icon={Pencil} label={`Edit ${t.name}`} onClick={() => setEditing({ template: t })} />
                  <IconButton icon={Trash2} label={`Delete ${t.name}`} onClick={() => setConfirm(t)} className="hover:text-red-600" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && <TemplateModal key={editing.template?.id || 'new'} template={editing.template} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={`Delete “${confirm?.name}”?`} confirmLabel="Delete template" loading={busy === 'del'}
        message="Automatic decision emails that rely on this template will no longer be sent. This cannot be undone."
        onConfirm={async () => { await run('del', () => deleteTemplate(confirm.id), 'Template deleted'); setConfirm(null) }} />
    </div>
  )
}
