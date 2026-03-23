import { useState } from 'react'
import { friendlyNetworkError } from '../../lib/api'
import { ISSUES, ENGAGEMENTS, SKILLS, AVAILABILITIES } from '../../lib/constants'
import type { ResidentCreateInput, ResidentPathway } from '../../lib/types'

interface IntakeFormProps {
  onSubmit: (data: ResidentCreateInput) => Promise<void>
}

const PATHWAYS: { value: ResidentPathway; title: string; desc: string }[] = [
  { value: 'volunteer', title: 'Volunteer and supporter', desc: 'Lend a hand at events and activities' },
  { value: 'advocate', title: 'Issue advocate', desc: 'Speak up on specific issues' },
  { value: 'leader', title: 'Community leader', desc: 'Organize and lead initiatives' },
  { value: 'exploring', title: 'Still exploring', desc: 'Not sure yet how to get involved' },
]

export function IntakeForm({ onSubmit }: IntakeFormProps) {
  const [step, setStep] = useState(1)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState<Partial<ResidentCreateInput>>({
    name: '',
    email: '',
    phone: '',
    zip: '',
    issue: '',
    issue_detail: '',
    urgency: 3,
    engagement_types: [],
    skills: [],
    availability: '',
    pathway: undefined,
  })

  const update = (key: keyof ResidentCreateInput, value: unknown) => {
    setForm((f) => ({ ...f, [key]: value }))
  }

  const toggleArray = (key: 'engagement_types' | 'skills', value: string) => {
    setForm((f) => {
      const arr = (f[key] || []) as string[]
      const next = arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value]
      return { ...f, [key]: next }
    })
  }

  const canProceedStep1 = form.name?.trim() && form.email?.trim() && form.zip?.trim()

  const handleSubmit = async () => {
    if (!form.pathway) return
    setLoading(true)
    try {
      await onSubmit({
        name: form.name!,
        email: form.email!,
        phone: form.phone?.trim() || undefined,
        zip: form.zip!,
        issue: form.issue || undefined,
        issue_detail: form.issue_detail || undefined,
        urgency: form.urgency ?? 3,
        engagement_types: form.engagement_types || [],
        availability: form.availability || undefined,
        skills: form.skills || [],
        pathway: form.pathway,
      })
      setSubmitted(true)
    } catch (err) {
      alert(friendlyNetworkError(err))
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto p-8 bg-green-50 rounded-xl border border-green-200 text-center">
        <h2 className="text-2xl font-semibold text-green-800 mb-2">Thank you!</h2>
        <p className="text-green-700">
          Your voice is in the system. A coordinator will reach out soon.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Progress bar */}
      <div className="flex gap-1 mb-8">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className="h-2 flex-1 rounded bg-gray-200 transition-all duration-300"
            style={{ backgroundColor: step >= s ? 'rgb(34 197 94)' : undefined }}
          />
        ))}
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Contact info</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={form.name || ''}
              onChange={(e) => update('name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e) => update('email', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="tel"
              value={form.phone || ''}
              onChange={(e) => update('phone', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ZIP code *</label>
            <input
              type="text"
              maxLength={5}
              value={form.zip || ''}
              onChange={(e) => update('zip', e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="12345"
            />
          </div>
          <button
            onClick={() => setStep(2)}
            disabled={!canProceedStep1}
            className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">The issue</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">What matters to you? *</label>
            <select
              value={form.issue || ''}
              onChange={(e) => update('issue', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="">Select an issue</option>
              {ISSUES.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tell us more</label>
            <textarea
              value={form.issue_detail || ''}
              onChange={(e) => update('issue_detail', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Describe the specific problem in your own words"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">How urgent? (1–5)</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => update('urgency', n)}
                  className={`w-12 h-12 rounded-lg font-medium ${
                    form.urgency === n
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setStep(1)}
              className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Skills & availability</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">How do you want to engage?</label>
            <div className="flex flex-wrap gap-2">
              {ENGAGEMENTS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => toggleArray('engagement_types', e)}
                  className={`px-4 py-2 rounded-full text-sm font-medium ${
                    form.engagement_types?.includes(e)
                      ? 'bg-teal-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
            <div className="flex flex-wrap gap-2">
              {SKILLS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleArray('skills', s)}
                  className={`px-3 py-1.5 rounded-full text-sm ${
                    form.skills?.includes(s)
                      ? 'bg-teal-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Availability</label>
            <select
              value={form.availability || ''}
              onChange={(e) => update('availability', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="">Select</option>
              {AVAILABILITIES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setStep(2)}
              className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300"
            >
              Back
            </button>
            <button
              onClick={() => setStep(4)}
              className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 4 */}
      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Your pathway</h2>
          <div className="space-y-3">
            {PATHWAYS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => update('pathway', p.value)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${
                  form.pathway === p.value
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-medium text-gray-800">{p.title}</div>
                <div className="text-sm text-gray-600">{p.desc}</div>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setStep(3)}
              className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300"
            >
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={!form.pathway || loading}
              className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
