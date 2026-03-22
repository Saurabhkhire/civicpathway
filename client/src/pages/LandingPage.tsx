import { Link } from 'react-router-dom'

export function LandingPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-stone-50/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-xl font-semibold text-stone-900 tracking-tight">
            Civic Pathways
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/intake"
              className="text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
            >
              Get involved
            </Link>
            <Link
              to="/admin/dashboard"
              className="text-sm font-medium px-4 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors"
            >
              Admin
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-stone-900 tracking-tight leading-[1.1]">
            Turn community interest into
            <span className="text-amber-600"> action</span>
          </h1>
          <p className="mt-6 text-xl text-stone-600 max-w-2xl mx-auto leading-relaxed">
            Civic Pathways connects residents who want to get involved with organizers who need them. One intake form, one live dashboard, and AI that helps coordinators triage and assign — so nobody falls through the cracks.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/intake"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-medium rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors shadow-lg shadow-amber-600/25"
            >
              Share your voice →
            </Link>
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-medium rounded-xl border-2 border-stone-300 text-stone-700 hover:border-stone-400 hover:bg-stone-100 transition-colors"
            >
              Coordinator dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* What it does */}
      <section className="py-16 px-6 bg-white border-y border-stone-200">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-stone-900 text-center mb-12">
            How it works
          </h2>
          <div className="grid md:grid-cols-3 gap-10">
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="font-semibold text-stone-900 mb-2">Residents submit</h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                A simple 4-step form: contact info, what matters to them, how they want to help, and when they’re available. Every submission becomes a structured record.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-stone-200 text-stone-700 flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="font-semibold text-stone-900 mb-2">Coordinators see it live</h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                One dashboard with charts, filters, and real-time updates. No spreadsheets, no scattered forms. Everyone in one place.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="font-semibold text-stone-900 mb-2">AI assists, humans decide</h3>
              <p className="text-stone-600 text-sm leading-relaxed">
                AI suggests tags, roles, and event ideas. Coordinators review and approve. Nothing auto-assigns — you stay in control.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-stone-900 text-center mb-12">
            Built for real civic work
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Intake & triage', desc: 'Structured form → live database. Filter by issue, engagement, status.' },
              { title: 'Role assignments', desc: 'Assign residents to roles. AI suggests top candidates per role or issue.' },
              { title: 'Events', desc: 'AI event ideas with suggested organizers and volunteers. Create drafts, assign people.' },
              { title: 'Social outreach', desc: 'AI-generated social posts per theme. Share what your community cares about.' },
              { title: 'Theme clustering', desc: 'See common themes from free-text responses. Understand the pulse of your area.' },
              { title: 'Live updates', desc: 'Realtime sync. New submissions appear without refresh.' },
            ].map((f) => (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-white border border-stone-200 hover:border-amber-200 hover:shadow-md transition-all"
              >
                <h3 className="font-semibold text-stone-900 mb-2">{f.title}</h3>
                <p className="text-stone-600 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="py-16 px-6 bg-stone-900 text-stone-100">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-6">
            For neighborhood groups, campaigns & mutual aid hubs
          </h2>
          <p className="text-stone-300 leading-relaxed">
            Interest comes in through forms, DMs, and events — data gets messy. Civic Pathways gives you one source of truth, so you can focus on connecting people to the work that matters.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-stone-900 mb-4">
            Ready to get started?
          </h2>
          <p className="text-stone-600 mb-8">
            Residents: share what matters to you. Coordinators: see your dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/intake"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-medium rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors"
            >
              Share your voice
            </Link>
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-medium rounded-xl border-2 border-stone-300 text-stone-700 hover:border-stone-400 transition-colors"
            >
              Open dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-stone-200">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-sm text-stone-500">Civic Pathways — civic tech for real organizers</span>
          <Link to="/intake" className="text-sm text-amber-600 hover:text-amber-700 font-medium">
            Get involved
          </Link>
        </div>
      </footer>
    </div>
  )
}
