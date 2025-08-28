// API client for the candidate screening backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export interface Candidate {
  id: number
  name: string
  position: string
  score: number
  experience: string
  skills: string[]
  status: 'reviewing' | 'shortlisted' | 'interview' | 'rejected'
  appliedDate: string
  avatar?: string
  email?: string
  technicalScore?: number
  behavioralScore?: number
  experienceScore?: number
  analysis?: string
  resumeText?: string
}

export interface ScreeningResult {
  candidateInfo: {
    name?: string
    email?: string
    resumeFilename?: string
    resumeSize?: number
  }
  jobInfo: {
    title: string
    requirements: string
  }
  screening: {
    agent: string
    analysis: string
    timestamp: string
  }
}

export interface ScreeningRequest {
  resumeText?: string
  jobTitle: string
  jobRequirements: string
  agentType?: string
  candidateName?: string
  candidateEmail?: string
}

export interface InterviewQuestions {
  questions: {
    generated: string
    agent: string
    timestamp: string
  }
  jobRole: string
  questionType: string
  experienceLevel: string
  numberOfQuestions: number
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(url, config)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.message || 'API request failed')
      }

      return data.data
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  // Health check
  async health(): Promise<any> {
    return this.request('/')
  }

  // Screen candidate with text
  async screenCandidateText(request: ScreeningRequest): Promise<ScreeningResult> {
    return this.request('/api/screening/screen-text', {
      method: 'POST',
      body: JSON.stringify(request),
    })
  }

  // Screen candidate with file upload
  async screenCandidateFile(
    file: File,
    jobTitle: string,
    jobRequirements: string,
    agentType: string = 'comprehensive',
    candidateName?: string,
    candidateEmail?: string
  ): Promise<ScreeningResult> {
    const formData = new FormData()
    formData.append('resume', file)
    formData.append('jobTitle', jobTitle)
    formData.append('jobRequirements', jobRequirements)
    formData.append('agentType', agentType)
    if (candidateName) formData.append('candidateName', candidateName)
    if (candidateEmail) formData.append('candidateEmail', candidateEmail)

    return this.request('/api/screening/screen', {
      method: 'POST',
      headers: {}, // Remove Content-Type to let browser set it for FormData
      body: formData,
    })
  }

  // Compare multiple candidates
  async compareCandidates(
    candidates: Array<{
      name?: string
      resumeText: string
      email?: string
      previousScore?: number
    }>,
    jobTitle: string,
    jobRequirements: string,
    jobPriorities?: {
      technical: number
      behavioral: number
      experience: number
    }
  ): Promise<any> {
    return this.request('/api/screening/compare', {
      method: 'POST',
      body: JSON.stringify({
        candidates,
        jobTitle,
        jobRequirements,
        jobPriorities,
      }),
    })
  }

  // Generate interview questions
  async generateInterviewQuestions(
    candidateProfile: string,
    jobRole: string,
    questionType: string = 'mixed',
    experienceLevel: string = 'mid-level',
    numberOfQuestions: number = 5
  ): Promise<InterviewQuestions> {
    return this.request('/api/screening/interview-questions', {
      method: 'POST',
      body: JSON.stringify({
        candidateProfile,
        jobRole,
        questionType,
        experienceLevel,
        numberOfQuestions,
      }),
    })
  }

  // Get available agents
  async getAgents(): Promise<Array<{
    name: string
    displayName: string
    description: string
  }>> {
    return this.request('/api/screening/agents')
  }

  // Create streaming connection for real-time screening
  createScreeningStream(
    request: ScreeningRequest,
    onMessage: (data: any) => void,
    onError: (error: Error) => void,
    onComplete: () => void
  ): EventSource {
    const url = `${this.baseUrl}/api/streaming/screen-text-stream`
    
    // For streaming, we need to use EventSource with POST data
    // This is a simplified version - in production you might want to use fetch with ReadableStream
    const eventSource = new EventSource(url)
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        onMessage(data)
        
        if (data.type === 'complete') {
          onComplete()
          eventSource.close()
        }
      } catch (error) {
        onError(new Error('Failed to parse streaming data'))
      }
    }

    eventSource.onerror = () => {
      onError(new Error('Streaming connection failed'))
    }

    return eventSource
  }

  // File upload streaming (for resume files)
  async createFileScreeningStream(
    file: File,
    jobTitle: string,
    jobRequirements: string,
    agentType: string = 'comprehensive',
    candidateName?: string,
    candidateEmail?: string,
    onMessage: (data: any) => void,
    onError: (error: Error) => void,
    onComplete: () => void
  ): Promise<void> {
    const formData = new FormData()
    formData.append('resume', file)
    formData.append('jobTitle', jobTitle)
    formData.append('jobRequirements', jobRequirements)
    formData.append('agentType', agentType)
    if (candidateName) formData.append('candidateName', candidateName)
    if (candidateEmail) formData.append('candidateEmail', candidateEmail)

    try {
      const response = await fetch(`${this.baseUrl}/api/streaming/screen-stream`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response body')
      }

      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
          onComplete()
          break
        }

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              onMessage(data)
              
              if (data.type === 'complete') {
                onComplete()
                return
              }
            } catch (error) {
              // Ignore parsing errors for incomplete chunks
            }
          }
        }
      }
    } catch (error) {
      onError(error as Error)
    }
  }
}

// Create and export a default instance
export const apiClient = new ApiClient()

// Export the class for custom instances
export { ApiClient }

// Utility functions
export function parseAIScore(analysis: string): {
  technicalScore?: number
  behavioralScore?: number
  experienceScore?: number
  overallScore?: number
} {
  const scores: any = {}
  
  // Try to extract scores from the AI analysis text
  const technicalMatch = analysis.match(/technical\s*score[:\s]*(\d+)/i)
  if (technicalMatch) scores.technicalScore = parseInt(technicalMatch[1])
  
  const behavioralMatch = analysis.match(/behavioral\s*score[:\s]*(\d+)/i)
  if (behavioralMatch) scores.behavioralScore = parseInt(behavioralMatch[1])
  
  const experienceMatch = analysis.match(/experience\s*score[:\s]*(\d+)/i)
  if (experienceMatch) scores.experienceScore = parseInt(experienceMatch[1])
  
  const overallMatch = analysis.match(/overall\s*score[:\s]*(\d+)/i)
  if (overallMatch) scores.overallScore = parseInt(overallMatch[1])
  
  return scores
}

export function extractSkills(analysis: string): string[] {
  const skills: string[] = []
  
  // Common skill patterns to look for
  const skillPatterns = [
    /skills?[:\s]*([^\.]+)/i,
    /technologies?[:\s]*([^\.]+)/i,
    /experience\s+with[:\s]*([^\.]+)/i,
  ]
  
  for (const pattern of skillPatterns) {
    const match = analysis.match(pattern)
    if (match) {
      const skillsText = match[1]
      const extractedSkills = skillsText
        .split(/[,;&]/)
        .map(skill => skill.trim())
        .filter(skill => skill.length > 0 && skill.length < 30)
      
      skills.push(...extractedSkills)
    }
  }
  
  return [...new Set(skills)].slice(0, 10) // Remove duplicates and limit
}

export function determineStatus(score: number): Candidate['status'] {
  if (score >= 90) return 'shortlisted'
  if (score >= 80) return 'interview'
  if (score >= 70) return 'reviewing'
  return 'rejected'
}
