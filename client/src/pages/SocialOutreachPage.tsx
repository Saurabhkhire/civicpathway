import { useState } from 'react'
import { suggestSocialPosts } from '../lib/api'
import type { SocialPostForTheme } from '../lib/types'

export function SocialOutreachPage() {
  const [postsByTheme, setPostsByTheme] = useState<SocialPostForTheme[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [zip, setZip] = useState('')

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    setPostsByTheme([])
    try {
      const { postsByTheme: p } = await suggestSocialPosts({
        zip: zip.trim() || undefined,
      })
      setPostsByTheme(p)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate posts')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Social outreach</h1>
        <p className="text-gray-600 text-sm mt-1">
          AI suggests social media posts for each community theme. Copy and post to raise awareness or invite action.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-gray-800">Generate posts by theme</h2>
        <div className="flex flex-wrap gap-2 items-center">
          <input
            type="text"
            placeholder="ZIP (optional)"
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))}
            maxLength={5}
            className="px-3 py-2 border rounded-lg w-24"
          />
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Generating…' : 'Generate posts'}
          </button>
        </div>
        <p className="text-xs text-gray-500">
          Uses themes from resident intake. Run with ZIP to limit to that area.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      {postsByTheme.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-semibold text-gray-800">Posts by theme</h2>
          {postsByTheme.map((item) => (
            <div
              key={`${item.issue}-${item.theme}`}
              className="bg-white border border-gray-200 rounded-xl p-4 space-y-3"
            >
              <div>
                <h3 className="font-medium text-gray-900">{item.issue} — &quot;{item.theme}&quot;</h3>
              </div>
              <ul className="space-y-2">
                {item.posts.map((post, i) => (
                  <li
                    key={i}
                    className="flex gap-2 items-start p-3 bg-gray-50 rounded-lg text-sm text-gray-800"
                  >
                    <span className="text-gray-400 shrink-0">{i + 1}.</span>
                    <span className="flex-1 whitespace-pre-wrap">{post}</span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(post)}
                      className="text-indigo-600 hover:text-indigo-800 text-xs shrink-0"
                    >
                      Copy
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {!loading && postsByTheme.length === 0 && !error && (
        <p className="text-gray-500 text-sm">
          Click &quot;Generate posts&quot; to create social media post suggestions for each theme from resident intake.
        </p>
      )}
    </div>
  )
}
