import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Filter, SortDesc } from "lucide-react"
import { type CandidateFilters } from "@/lib/candidates"

interface FilterBarProps {
  onFilterChange?: (filters: CandidateFilters) => void
  onSortChange?: (sortBy: string) => void
  candidateCount?: number
}

export function FilterBar({ onFilterChange, onSortChange, candidateCount = 0 }: FilterBarProps) {
  return (
    <div className="flex items-center justify-between bg-card p-4 rounded-lg border border-border">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">Filters:</span>
        </div>

        <Select 
          defaultValue="all" 
          onValueChange={(value) => onFilterChange?.({ status: value })}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="reviewing">Reviewing</SelectItem>
            <SelectItem value="shortlisted">Shortlisted</SelectItem>
            <SelectItem value="interview">Interview</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        <Select 
          defaultValue="all"
          onValueChange={(value) => onFilterChange?.({ position: value })}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Position" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Positions</SelectItem>
            <SelectItem value="frontend">Frontend Developer</SelectItem>
            <SelectItem value="backend">Backend Engineer</SelectItem>
            <SelectItem value="designer">UX Designer</SelectItem>
            <SelectItem value="data">Data Scientist</SelectItem>
            <SelectItem value="product">Product Manager</SelectItem>
          </SelectContent>
        </Select>

        <Select 
          defaultValue="all"
          onValueChange={(value) => onFilterChange?.({ scoreRange: value })}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="AI Score" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Scores</SelectItem>
            <SelectItem value="90+">90+ Score</SelectItem>
            <SelectItem value="80-89">80-89 Score</SelectItem>
            <SelectItem value="70-79">70-79 Score</SelectItem>
            <SelectItem value="<70">Below 70</SelectItem>
          </SelectContent>
        </Select>

        <Badge variant="secondary" className="text-xs">
          {candidateCount} candidates found
        </Badge>
      </div>

      <div className="flex items-center space-x-2">
        <SortDesc className="h-4 w-4 text-muted-foreground" />
        <Select 
          defaultValue="score"
          onValueChange={(value) => onSortChange?.(value)}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score">AI Score (High to Low)</SelectItem>
            <SelectItem value="date">Application Date</SelectItem>
            <SelectItem value="name">Name (A-Z)</SelectItem>
            <SelectItem value="experience">Experience</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
