import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { OrganizationService } from '@/services'
import { Select } from '@/components/ui/Select'
import toast from 'react-hot-toast'

const INDUSTRIES = [
  'Software & Technology', 'E-Commerce', 'Healthcare', 'Finance & Banking',
  'Education', 'Manufacturing', 'Retail', 'Media & Entertainment',
  'Consulting', 'Government', 'Non-Profit', 'Other',
].map(v => ({ value: v, label: v }))

const SIZES = ['1 (Just me)', '2–10', '11–50', '51–200', '201–500', '500+']
  .map(v => ({ value: v, label: v }))

const ORG_TYPES = [
  { value: 'company',   label: 'Company'   },
  { value: 'team',      label: 'Team'      },
  { value: 'personal',  label: 'Personal'  },
  { value: 'freelance', label: 'Freelance' },
  { value: 'other',     label: 'Other'     },
]

interface CreateOrganizationFormProps {
  onSuccess: () => void
}

export function CreateOrganizationForm({ onSuccess }: CreateOrganizationFormProps) {
  const { currentUser } = useAuth()
  const { switchOrganization } = useOrganization()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    type: 'company',
    industry: '',
    size: '',
    location: '',
    website: '',
  })

  const set = (field: string, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser || !form.name.trim()) return
    setLoading(true)
    try {
      const orgId = await OrganizationService.create(currentUser.uid, {
        name: form.name.trim(),
        description: form.description.trim(),
        type: form.type as any,
        industry: form.industry,
        size: form.size,
        location: form.location.trim(),
        website: form.website.trim(),
        logo: null,
      })
      switchOrganization(orgId)
      toast.success(`"${form.name.trim()}" created!`)
      onSuccess()
    } catch (err: any) {
      const msg = err?.code === 'permission-denied'
        ? 'Permission denied — set Firestore rules to test mode in Firebase Console'
        : err?.message ?? 'Failed to create organization'
      toast.error(msg, { duration: 6000 })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Name */}
      <div>
        <label className="label">Organization Name *</label>
        <input
          className="input"
          value={form.name}
          onChange={e => set('name', e.target.value)}
          placeholder="e.g. Acme Technologies"
          required
          autoFocus
        />
      </div>

      {/* Type */}
      <div>
        <label className="label">Type</label>
        <div className="grid grid-cols-5 gap-2">
          {ORG_TYPES.map(t => (
            <button
              key={t.value}
              type="button"
              onClick={() => set('type', t.value)}
              className={`py-2 px-1 rounded-xl text-xs font-semibold border-2 transition-all ${
                form.type === t.value
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="label">Description</label>
        <textarea
          className="input resize-none"
          rows={2}
          value={form.description}
          onChange={e => set('description', e.target.value)}
          placeholder="What does this organization do?"
        />
      </div>

      {/* Industry + Size */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Industry</label>
          <Select
            value={form.industry}
            onChange={v => set('industry', v)}
            options={INDUSTRIES}
            placeholder="Select industry…"
          />
        </div>
        <div>
          <label className="label">Team Size</label>
          <Select
            value={form.size}
            onChange={v => set('size', v)}
            options={SIZES}
            placeholder="Select size…"
          />
        </div>
      </div>

      {/* Location + Website */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Location</label>
          <input
            className="input"
            value={form.location}
            onChange={e => set('location', e.target.value)}
            placeholder="City, Country"
          />
        </div>
        <div>
          <label className="label">Website</label>
          <input
            className="input"
            type="url"
            value={form.website}
            onChange={e => set('website', e.target.value)}
            placeholder="https://example.com"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating…' : 'Create Organization'}
        </button>
      </div>
    </form>
  )
}
