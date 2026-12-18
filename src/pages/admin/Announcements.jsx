import { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, Globe, Megaphone, Pencil, Pin, Plus, Send, Trash2, Users } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/Button'
import { Badge, Card, EmptyState, PageHeader, SkeletonRows, Tabs } from '../../components/ui/Display'
import { Input, RadioCards, Textarea, Toggle } from '../../components/ui/Field'
import { SearchInput } from '../../components/ui/Inputs'
import { ConfirmDialog, Modal } from '../../components/ui/Overlay'
import { Notice, useRunner, useSimulatedLoad } from '../../components/modules/common'
import { deleteAnnouncement, saveAnnouncement } from '../../services/adminService'
import { useDb } from '../../store/db'
import { formatDate, nowIso } from '../../lib/utils'

const EMPTY = { title: '', body: '', audience: 'public', pinned: false, status: 'draft', publishedAt: null }

function AnnouncementPreview({ a }) {
  return (
    <article className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {a.pinned && <Badge tone="gold"><Pin className="h-3 w-3" />Pinned</Badge>}
        <span className="text-ink-400">{a.publishedAt ? formatDate(a.publishedAt) : 'Not yet published'}</span>
      </div>
      <h3 className="mt-2 font-display text-lg font-semibold text-ink-900">{a.title || 'Announcement title'}</h3>
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-600">{a.body || 'Announcement text will appear here.'}</p>
    </article>
  )
}

function AnnouncementModal({ announcement, onClose }) {
  const [a, setA] = useState(announcement ? { ...announcement } : EMPTY)
  const [errors, setErrors] = useState({})
  const { busy, run } = useRunner()

  const save = async (publish) => {
    const e = {}
    if (a.title.trim().length < 4) e.title = 'Title must be at least 4 characters'
    if (a.body.trim().length < 10) e.body = 'Write at least 10 characters'
    setErrors(e)
    if (Object.keys(e).length) return
    const status = publish ? 'published' : 'draft'
    const next = { ...a, title: a.title.trim(), status, publishedAt: publish ? a.publishedAt || nowIso() : null }
    const { ok } = await run(publish ? 'pub' : 'draft', () => saveAnnouncement(next), publish ? 'Announcement published' : 'Saved as draft')
    if (ok) onClose()
  }

  return (
    <Modal open onClose={onClose} size="xl" icon={Megaphone} title={announcement ? 'Edit announcement' : 'New announcement'}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant="ghost" loading={busy === 'draft'} onClick={() => save(false)}>{a.status === 'published' ? 'Unpublish to draft' : 'Save draft'}</Button>
        <Button icon={Send} loading={busy === 'pub'} onClick={() => save(true)}>{a.status === 'published' ? 'Update' : 'Publish'}</Button>
      </>}>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <Input label="Title" required value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} error={errors.title} />
          <Textarea label="Message" required rows={6} value={a.body} onChange={(e) => setA({ ...a, body: e.target.value })} error={errors.body} />
          <div>
            <p className="label">Audience</p>
            <RadioCards name="audience" className="grid-cols-2" value={a.audience} onChange={(audience) => setA({ ...a, audience })}
              options={[{ value: 'public', label: 'Public (landing page)' }, { value: 'students', label: 'Students only' }]} />
          </div>
          <div className="rounded-xl bg-ink-50 p-3.5"><Toggle label="Pin to top" description="Pinned announcements are shown first." checked={a.pinned} onChange={(pinned) => setA({ ...a, pinned })} /></div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Preview</p>
          <AnnouncementPreview a={a} />
          <p className="hint mt-3">{a.audience === 'public' ? 'Published public announcements appear on the landing page.' : 'Shown on student dashboards after sign-in.'}</p>
        </div>
      </div>
    </Modal>
  )
}

export default function Announcements() {
  const items = useDb((db) => db.announcements)
  const loading = useSimulatedLoad()
  const { busy, run } = useRunner()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [preview, setPreview] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const term = q.trim().toLowerCase()
  const list = items
    .filter((a) => (tab === 'all' || a.status === tab) && (!term || `${a.title} ${a.body}`.toLowerCase().includes(term)))
    .sort((x, y) => Number(y.pinned) - Number(x.pinned) || new Date(y.publishedAt || y.createdAt || 0) - new Date(x.publishedAt || x.createdAt || 0))

  const togglePublish = (a) => run(`pub-${a.id}`, () => saveAnnouncement({ ...a, status: a.status === 'published' ? 'draft' : 'published', publishedAt: a.status === 'published' ? null : nowIso() }), a.status === 'published' ? 'Moved to drafts' : 'Announcement published')

  return (
    <div>
      <PageHeader eyebrow="Communication" title="Announcements" subtitle="News and notices for applicants and the public."
        actions={<Button icon={Plus} onClick={() => setEditing({ item: null })}>New announcement</Button>} />
      <Notice icon={Globe} tone="royal" className="mb-5">Published <strong>public</strong> announcements appear on the landing page immediately; <strong>students</strong> announcements appear only inside the applicant portal.</Notice>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All', count: items.length }, { value: 'published', label: 'Published', count: items.filter((a) => a.status === 'published').length }, { value: 'draft', label: 'Drafts', count: items.filter((a) => a.status === 'draft').length }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Search announcements…" className="min-w-[12rem] flex-1" />
      </div>

      {loading ? <Card><SkeletonRows rows={4} /></Card> : list.length === 0 ? (
        <Card><EmptyState icon={Megaphone} title="No announcements" description="Create one to inform applicants about deadlines and events." /></Card>
      ) : (
        <div className="space-y-3">
          {list.map((a, i) => (
            <motion.div key={a.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={a.status === 'published' ? 'emerald' : 'neutral'} dot>{a.status === 'published' ? 'Published' : 'Draft'}</Badge>
                    <Badge tone={a.audience === 'public' ? 'royal' : 'violet'}>{a.audience === 'public' ? <Globe className="h-3 w-3" /> : <Users className="h-3 w-3" />}{a.audience === 'public' ? 'Public' : 'Students'}</Badge>
                    {a.pinned && <Badge tone="gold"><Pin className="h-3 w-3" />Pinned</Badge>}
                    <span className="text-xs text-ink-400">{a.publishedAt ? `Published ${formatDate(a.publishedAt)}` : 'Not published'}</span>
                  </div>
                  <h3 className="mt-1.5 font-semibold text-ink-900">{a.title}</h3>
                  <p className="line-clamp-2 text-sm text-ink-500">{a.body}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button size="xs" variant="outline" loading={busy === `pub-${a.id}`} onClick={() => togglePublish(a)}>{a.status === 'published' ? 'Unpublish' : 'Publish'}</Button>
                  <IconButton icon={Eye} label={`Preview ${a.title}`} onClick={() => setPreview(a)} />
                  <IconButton icon={Pencil} label={`Edit ${a.title}`} onClick={() => setEditing({ item: a })} />
                  <IconButton icon={Trash2} label={`Delete ${a.title}`} onClick={() => setConfirm(a)} className="hover:text-red-600" />
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {editing && <AnnouncementModal key={editing.item?.id || 'new'} announcement={editing.item} onClose={() => setEditing(null)} />}
      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title="Announcement preview" icon={Eye}>
        {preview && <AnnouncementPreview a={preview} />}
      </Modal>
      <ConfirmDialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Delete announcement?" confirmLabel="Delete" loading={busy === 'del'}
        message={`“${confirm?.title}” will be removed${confirm?.status === 'published' ? ' from the public site' : ''}.`}
        onConfirm={async () => { await run('del', () => deleteAnnouncement(confirm.id), 'Announcement deleted'); setConfirm(null) }} />
    </div>
  )
}
