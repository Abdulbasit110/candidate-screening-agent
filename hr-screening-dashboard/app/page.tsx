"use client"

import { useState, useEffect } from "react"
import { CandidateCard } from "@/components/candidate-card"
import { DemoScreening } from "@/components/demo-screening"
import { DashboardHeader } from "@/components/dashboard-header"
import { FilterBar } from "@/components/filter-bar"
import { StatsOverview } from "@/components/stats-overview"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Users } from "lucide-react"
import { candidateService, type Candidate, type CandidateFilters } from "@/lib/candidates"
import { type ScreeningResult } from "@/lib/api"

export default function Dashboard() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>([])
  const [filters, setFilters] = useState<CandidateFilters>({})
  const [sortBy, setSortBy] = useState("score")
  const [activeTab, setActiveTab] = useState("candidates")
  const [stats, setStats] = useState({
    totalCandidates: 0,
    avgScore: 0,
    pendingReview: 0,
    shortlisted: 0,
    changes: {
      total: "+0%",
      avgScore: "+0%",
      pending: "+0%",
      shortlisted: "+0%",
    }
  })

  // Load candidates and subscribe to updates
  useEffect(() => {
    const loadCandidates = () => {
      const allCandidates = candidateService.getCandidates()
      setCandidates(allCandidates)
      setStats(candidateService.getStats())
    }

    loadCandidates()
    
    // Subscribe to candidate updates
    const unsubscribe = candidateService.subscribe(loadCandidates)
    
    return unsubscribe
  }, [])

  // Apply filters and sorting when candidates or filters change
  useEffect(() => {
    let filtered = candidateService.getFilteredCandidates(filters)
    filtered = candidateService.sortCandidates(sortBy)
    setFilteredCandidates(filtered)
  }, [candidates, filters, sortBy])

  const handleScreeningComplete = (result: ScreeningResult) => {
    // Add the new candidate to the list
    candidateService.addCandidateFromScreening(result)
    
    // Switch to candidates tab to show the result
    setActiveTab("candidates")
  }

  const handleFilterChange = (newFilters: CandidateFilters) => {
    setFilters(newFilters)
  }

  const handleSortChange = (newSortBy: string) => {
    setSortBy(newSortBy)
  }

  const handleCandidateAction = (candidateId: number, action: string) => {
    switch (action) {
      case "shortlist":
        candidateService.updateCandidateStatus(candidateId, "shortlisted")
        break
      case "interview":
        candidateService.updateCandidateStatus(candidateId, "interview")
        break
      case "reject":
        candidateService.updateCandidateStatus(candidateId, "rejected")
        break
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <main className="container mx-auto px-6 py-8">
        <div className="space-y-8">
          <StatsOverview stats={stats} />

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="candidates" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Candidates ({candidates.length})
              </TabsTrigger>
              <TabsTrigger value="screening" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Demo Screening
              </TabsTrigger>
            </TabsList>

            <TabsContent value="candidates" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-foreground">Candidate Rankings</h2>
                  <p className="text-muted-foreground">AI-powered candidate screening and ranking</p>
                </div>
                
                <Button 
                  onClick={() => setActiveTab("screening")}
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Try Demo
                </Button>
              </div>

              <FilterBar 
                onFilterChange={handleFilterChange}
                onSortChange={handleSortChange}
                candidateCount={filteredCandidates.length}
              />

              <div className="grid gap-4">
                {filteredCandidates.length > 0 ? (
                  filteredCandidates.map((candidate) => (
                    <CandidateCard 
                      key={candidate.id} 
                      candidate={candidate}
                      onAction={(action) => handleCandidateAction(candidate.id, action)}
                    />
                  ))
                ) : (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">No candidates found</h3>
                    <p className="text-muted-foreground mb-4">
                      {candidates.length === 0 
                        ? "Start by trying our demo screening!"
                        : "Try adjusting your filters or search criteria."
                      }
                    </p>
                    <Button 
                      onClick={() => setActiveTab("screening")}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Try Demo
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="screening" className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-foreground">Demo AI Screening</h2>
                <p className="text-muted-foreground">Try our AI-powered candidate analysis with pre-loaded demo data</p>
              </div>

              <DemoScreening onScreeningComplete={handleScreeningComplete} />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
