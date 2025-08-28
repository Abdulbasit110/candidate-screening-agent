import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Calendar, Star, Eye, UserCheck, UserX } from "lucide-react"

interface Candidate {
  id: number
  name: string
  position: string
  score: number
  experience: string
  skills: string[]
  status: string
  appliedDate: string
  avatar: string
}

interface CandidateCardProps {
  candidate: Candidate
  onAction?: (action: string) => void
}

export function CandidateCard({ candidate, onAction }: CandidateCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "shortlisted":
        return "bg-green-100 text-green-800 border-green-200"
      case "interview":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "reviewing":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600"
    if (score >= 80) return "text-blue-600"
    if (score >= 70) return "text-yellow-600"
    return "text-red-600"
  }

  return (
    <Card className="hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4 flex-1">
            <Avatar className="h-12 w-12">
              <AvatarImage src={candidate.avatar || "/placeholder.svg"} alt={candidate.name} />
              <AvatarFallback>
                {candidate.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{candidate.name}</h3>
                  <p className="text-muted-foreground">{candidate.position}</p>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>Applied {new Date(candidate.appliedDate).toLocaleDateString()}</span>
                    </span>
                    <span>{candidate.experience} experience</span>
                  </div>
                </div>

                <div className="text-right space-y-2">
                  <div className="flex items-center space-x-2">
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span className={`text-2xl font-bold ${getScoreColor(candidate.score)}`}>{candidate.score}</span>
                    <span className="text-sm text-muted-foreground">/100</span>
                  </div>
                  <Progress value={candidate.score} className="w-20" />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.slice(0, 3).map((skill) => (
                      <Badge key={skill} variant="outline" className="text-xs">
                        {skill}
                      </Badge>
                    ))}
                    {candidate.skills.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{candidate.skills.length - 3} more
                      </Badge>
                    )}
                  </div>

                  <Badge className={`text-xs ${getStatusColor(candidate.status)}`}>
                    {candidate.status.charAt(0).toUpperCase() + candidate.status.slice(1)}
                  </Badge>
                </div>

                <div className="flex items-center space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onAction?.("view")}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="bg-accent hover:bg-accent/90"
                    onClick={() => onAction?.("shortlist")}
                    disabled={candidate.status === "shortlisted"}
                  >
                    <UserCheck className="h-4 w-4 mr-1" />
                    Shortlist
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive bg-transparent"
                    onClick={() => onAction?.("reject")}
                    disabled={candidate.status === "rejected"}
                  >
                    <UserX className="h-4 w-4 mr-1" />
                    Reject
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
