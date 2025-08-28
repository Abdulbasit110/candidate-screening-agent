"use client"

import { apiClient, type Candidate, type ScreeningResult, parseAIScore, extractSkills, determineStatus } from "./api"

// Local storage key for candidate data
const CANDIDATES_STORAGE_KEY = "hr_candidates"

// Mock data for initial state
const MOCK_CANDIDATES: Candidate[] = [
  {
    id: 1,
    name: "Sarah Chen",
    position: "Senior Frontend Developer",
    score: 92,
    experience: "5 years",
    skills: ["React", "TypeScript", "Node.js"],
    status: "shortlisted",
    appliedDate: "2024-01-15",
    avatar: "/professional-woman-diverse.png",
    email: "sarah.chen@email.com",
    technicalScore: 95,
    behavioralScore: 88,
    experienceScore: 92,
  },
  {
    id: 2,
    name: "Marcus Johnson",
    position: "UX Designer",
    score: 88,
    experience: "3 years",
    skills: ["Figma", "User Research", "Prototyping"],
    status: "reviewing",
    appliedDate: "2024-01-14",
    avatar: "/professional-man.png",
    email: "marcus.johnson@email.com",
    technicalScore: 85,
    behavioralScore: 92,
    experienceScore: 87,
  },
  {
    id: 3,
    name: "Elena Rodriguez",
    position: "Data Scientist",
    score: 95,
    experience: "7 years",
    skills: ["Python", "Machine Learning", "SQL"],
    status: "interview",
    appliedDate: "2024-01-13",
    avatar: "/professional-woman-scientist.png",
    email: "elena.rodriguez@email.com",
    technicalScore: 98,
    behavioralScore: 92,
    experienceScore: 95,
  },
  {
    id: 4,
    name: "David Kim",
    position: "Backend Engineer",
    score: 85,
    experience: "4 years",
    skills: ["Java", "Spring Boot", "AWS"],
    status: "reviewing",
    appliedDate: "2024-01-12",
    avatar: "/professional-engineer.png",
    email: "david.kim@email.com",
    technicalScore: 88,
    behavioralScore: 80,
    experienceScore: 87,
  },
  {
    id: 5,
    name: "Priya Patel",
    position: "Product Manager",
    score: 90,
    experience: "6 years",
    skills: ["Strategy", "Analytics", "Agile"],
    status: "shortlisted",
    appliedDate: "2024-01-11",
    avatar: "/professional-woman-manager.png",
    email: "priya.patel@email.com",
    technicalScore: 85,
    behavioralScore: 95,
    experienceScore: 90,
  },
  {
    id: 6,
    name: "Alex Thompson",
    position: "DevOps Engineer",
    score: 87,
    experience: "5 years",
    skills: ["Docker", "Kubernetes", "CI/CD"],
    status: "reviewing",
    appliedDate: "2024-01-10",
    avatar: "/professional-person-devops.png",
    email: "alex.thompson@email.com",
    technicalScore: 90,
    behavioralScore: 82,
    experienceScore: 89,
  },
]

class CandidateService {
  private candidates: Candidate[] = []
  private listeners: Array<(candidates: Candidate[]) => void> = []

  constructor() {
    this.loadCandidates()
  }

  // Load candidates from localStorage or use mock data
  private loadCandidates() {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(CANDIDATES_STORAGE_KEY)
        if (stored) {
          this.candidates = JSON.parse(stored)
        } else {
          this.candidates = MOCK_CANDIDATES
          this.saveCandidates()
        }
      } catch (error) {
        console.error("Failed to load candidates from storage:", error)
        this.candidates = MOCK_CANDIDATES
      }
    } else {
      this.candidates = MOCK_CANDIDATES
    }
  }

  // Save candidates to localStorage
  private saveCandidates() {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(CANDIDATES_STORAGE_KEY, JSON.stringify(this.candidates))
      } catch (error) {
        console.error("Failed to save candidates to storage:", error)
      }
    }
  }

  // Subscribe to candidate updates
  subscribe(listener: (candidates: Candidate[]) => void) {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  // Notify all listeners
  private notify() {
    this.listeners.forEach(listener => listener(this.candidates))
  }

  // Get all candidates
  getCandidates(): Candidate[] {
    return [...this.candidates]
  }

  // Get candidate by ID
  getCandidate(id: number): Candidate | undefined {
    return this.candidates.find(c => c.id === id)
  }

  // Add a new candidate from screening result
  addCandidateFromScreening(screeningResult: ScreeningResult): Candidate {
    const scores = parseAIScore(screeningResult.screening.analysis)
    const skills = extractSkills(screeningResult.screening.analysis)
    const overallScore = scores.overallScore || 
      Math.round(((scores.technicalScore || 75) + (scores.behavioralScore || 75) + (scores.experienceScore || 75)) / 3)

    const newCandidate: Candidate = {
      id: Date.now(), // Simple ID generation
      name: screeningResult.candidateInfo.name || "Anonymous Candidate",
      position: screeningResult.jobInfo.title,
      score: overallScore,
      experience: this.extractExperience(screeningResult.screening.analysis),
      skills: skills.slice(0, 5), // Limit to 5 skills
      status: determineStatus(overallScore),
      appliedDate: new Date().toISOString().split('T')[0],
      email: screeningResult.candidateInfo.email,
      technicalScore: scores.technicalScore,
      behavioralScore: scores.behavioralScore,
      experienceScore: scores.experienceScore,
      analysis: screeningResult.screening.analysis,
      resumeText: undefined, // Don't store full resume text
    }

    this.candidates.unshift(newCandidate) // Add to beginning
    this.saveCandidates()
    this.notify()
    
    return newCandidate
  }

  // Update candidate status
  updateCandidateStatus(id: number, status: Candidate['status']) {
    const candidate = this.candidates.find(c => c.id === id)
    if (candidate) {
      candidate.status = status
      this.saveCandidates()
      this.notify()
    }
  }

  // Delete candidate
  deleteCandidate(id: number) {
    this.candidates = this.candidates.filter(c => c.id !== id)
    this.saveCandidates()
    this.notify()
  }

  // Get filtered candidates
  getFilteredCandidates(filters: {
    status?: string
    position?: string
    scoreRange?: string
    searchQuery?: string
  }): Candidate[] {
    let filtered = [...this.candidates]

    if (filters.status && filters.status !== "all") {
      filtered = filtered.filter(c => c.status === filters.status)
    }

    if (filters.position && filters.position !== "all") {
      const positionMap: Record<string, string[]> = {
        frontend: ["frontend", "react", "vue", "angular"],
        backend: ["backend", "server", "api", "java", "python", "node"],
        designer: ["designer", "ux", "ui", "design"],
        data: ["data", "scientist", "analyst", "ml", "machine learning"],
        product: ["product", "manager", "pm"],
      }
      
      const keywords = positionMap[filters.position] || [filters.position]
      filtered = filtered.filter(c => 
        keywords.some(keyword => 
          c.position.toLowerCase().includes(keyword.toLowerCase())
        )
      )
    }

    if (filters.scoreRange && filters.scoreRange !== "all") {
      const ranges: Record<string, [number, number]> = {
        "90+": [90, 100],
        "80-89": [80, 89],
        "70-79": [70, 79],
        "<70": [0, 69],
      }
      
      const range = ranges[filters.scoreRange]
      if (range) {
        filtered = filtered.filter(c => c.score >= range[0] && c.score <= range[1])
      }
    }

    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase()
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.position.toLowerCase().includes(query) ||
        c.skills.some(skill => skill.toLowerCase().includes(query)) ||
        (c.email && c.email.toLowerCase().includes(query))
      )
    }

    return filtered
  }

  // Get statistics
  getStats() {
    const total = this.candidates.length
    const avgScore = total > 0 ? 
      Math.round(this.candidates.reduce((sum, c) => sum + c.score, 0) / total * 10) / 10 : 0
    
    const statusCounts = this.candidates.reduce((acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // Calculate changes (mock data for demo)
    const changes = {
      total: "+12%",
      avgScore: "+5.2%",
      pending: "-8%",
      shortlisted: "+15%",
    }

    return {
      totalCandidates: total,
      avgScore,
      pendingReview: statusCounts.reviewing || 0,
      shortlisted: statusCounts.shortlisted || 0,
      interview: statusCounts.interview || 0,
      rejected: statusCounts.rejected || 0,
      changes,
    }
  }

  // Sort candidates
  sortCandidates(sortBy: string): Candidate[] {
    const sorted = [...this.candidates]
    
    switch (sortBy) {
      case "score":
        return sorted.sort((a, b) => b.score - a.score)
      case "date":
        return sorted.sort((a, b) => new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime())
      case "name":
        return sorted.sort((a, b) => a.name.localeCompare(b.name))
      case "experience":
        return sorted.sort((a, b) => {
          const aYears = parseInt(a.experience) || 0
          const bYears = parseInt(b.experience) || 0
          return bYears - aYears
        })
      default:
        return sorted
    }
  }

  // Extract experience from analysis text
  private extractExperience(analysis: string): string {
    const experiencePatterns = [
      /(\d+)\+?\s*years?\s*(?:of\s*)?experience/i,
      /(\d+)\+?\s*yrs?\s*experience/i,
      /experience[:\s]*(\d+)\+?\s*years?/i,
    ]
    
    for (const pattern of experiencePatterns) {
      const match = analysis.match(pattern)
      if (match) {
        return `${match[1]} years`
      }
    }
    
    return "Not specified"
  }

  // Generate interview questions for a candidate
  async generateInterviewQuestions(candidateId: number): Promise<string> {
    const candidate = this.getCandidate(candidateId)
    if (!candidate) {
      throw new Error("Candidate not found")
    }

    try {
      const result = await apiClient.generateInterviewQuestions(
        candidate.analysis || `${candidate.name} - ${candidate.position} with ${candidate.experience} experience in ${candidate.skills.join(", ")}`,
        candidate.position,
        "mixed",
        this.getExperienceLevel(candidate.experience),
        6
      )
      
      return result.questions.generated
    } catch (error) {
      console.error("Failed to generate interview questions:", error)
      throw error
    }
  }

  // Get experience level from experience string
  private getExperienceLevel(experience: string): "junior" | "mid-level" | "senior" | "expert" {
    const years = parseInt(experience) || 0
    if (years < 2) return "junior"
    if (years < 5) return "mid-level"
    if (years < 10) return "senior"
    return "expert"
  }

  // Reset to mock data (for demo purposes)
  resetToMockData() {
    this.candidates = [...MOCK_CANDIDATES]
    this.saveCandidates()
    this.notify()
  }

  // Clear all candidates
  clearAllCandidates() {
    this.candidates = []
    this.saveCandidates()
    this.notify()
  }
}

// Create and export singleton instance
export const candidateService = new CandidateService()

// Export types
export type { Candidate }
export type CandidateFilters = {
  status?: string
  position?: string
  scoreRange?: string
  searchQuery?: string
}
