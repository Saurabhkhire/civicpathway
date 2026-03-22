interface BarItem {
  label: string
  count: number
}

interface ZipChartProps {
  data: BarItem[]
}

export function ZipChart({ data }: ZipChartProps) {
  const max = Math.max(...data.map((d) => d.count), 1)
  const top6 = [...data].sort((a, b) => b.count - a.count).slice(0, 6)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="font-semibold text-gray-800 mb-4">Top ZIP Codes</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {top6.length === 0 ? (
          <p className="text-gray-500 text-sm col-span-full">No data yet</p>
        ) : (
          top6.map((d) => (
            <div key={d.label} className="flex items-center gap-3">
              <div className="w-16 text-sm font-medium text-gray-700">{d.label}</div>
              <div className="flex-1 h-5 bg-gray-100 rounded overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded transition-all duration-600 ease-out"
                  style={{ width: `${(d.count / max) * 100}%` }}
                />
              </div>
              <div className="w-6 text-sm text-gray-600">{d.count}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
