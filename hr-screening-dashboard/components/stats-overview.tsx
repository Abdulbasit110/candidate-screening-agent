import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, Users, Clock, CheckCircle } from "lucide-react"

interface StatsOverviewProps {
  stats?: {
    totalCandidates: number
    avgScore: number
    pendingReview: number
    shortlisted: number
    changes: {
      total: string
      avgScore: string
      pending: string
      shortlisted: string
    }
  }
}

export function StatsOverview({ stats: providedStats }: StatsOverviewProps) {
  const stats = [
    {
      title: "Total Candidates",
      value: providedStats?.totalCandidates.toString() || "0",
      change: providedStats?.changes.total || "+0%",
      icon: Users,
      trend: providedStats?.changes.total.startsWith("+") ? "up" : "down",
    },
    {
      title: "Avg. AI Score",
      value: providedStats?.avgScore.toString() || "0",
      change: providedStats?.changes.avgScore || "+0%",
      icon: TrendingUp,
      trend: providedStats?.changes.avgScore.startsWith("+") ? "up" : "down",
    },
    {
      title: "Pending Review",
      value: providedStats?.pendingReview.toString() || "0",
      change: providedStats?.changes.pending || "+0%",
      icon: Clock,
      trend: providedStats?.changes.pending.startsWith("+") ? "up" : "down",
    },
    {
      title: "Shortlisted",
      value: providedStats?.shortlisted.toString() || "0",
      change: providedStats?.changes.shortlisted || "+0%",
      icon: CheckCircle,
      trend: providedStats?.changes.shortlisted.startsWith("+") ? "up" : "down",
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stat.value}</div>
            <p className={`text-xs ${stat.trend === "up" ? "text-green-600" : "text-red-600"}`}>
              {stat.change} from last month
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
