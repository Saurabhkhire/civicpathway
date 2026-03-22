import { IssueBarChart } from './IssueBarChart'

interface BarItem {
  label: string
  count: number
}

interface EngagementChartProps {
  data: BarItem[]
}

export function EngagementChart({ data }: EngagementChartProps) {
  return <IssueBarChart data={data} title="By Engagement" />
}
