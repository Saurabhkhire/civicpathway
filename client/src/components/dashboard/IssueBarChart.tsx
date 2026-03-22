interface BarItem {
  label: string
  count: number
}

interface IssueBarChartProps {
  data: BarItem[]
  title?: string
}

export function IssueBarChart({ data, title = 'By Issue' }: IssueBarChartProps) {
  const max = Math.max(...data.map((d) => d.count), 1)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="font-semibold text-gray-800 mb-4">{title}</h3>
      <div className="space-y-3">
        {data.length === 0 ? (
          <p className="text-gray-500 text-sm">No data yet</p>
        ) : (
          data.map((d) => (
            <div key={d.label} className="flex items-center gap-3">
              <div className="w-32 text-sm text-gray-700 truncate">{d.label}</div>
              <div className="flex-1 h-6 bg-gray-100 rounded overflow-hidden">
                <div
                  className="h-full bg-green-600 rounded transition-all duration-600 ease-out"
                  style={{ width: `${(d.count / max) * 100}%` }}
                />
              </div>
              <div className="w-8 text-sm font-medium text-gray-600">{d.count}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
