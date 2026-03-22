import { IntakeForm } from '../components/intake/IntakeForm'
import { createResident } from '../lib/api'

export function IntakePage() {

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">
          Civic Pathways
        </h1>
        <p className="text-gray-600 text-center mb-10">
          Share your voice. Get involved.
        </p>
        <IntakeForm onSubmit={async (data) => { await createResident(data) }} />
      </div>
    </div>
  )
}
