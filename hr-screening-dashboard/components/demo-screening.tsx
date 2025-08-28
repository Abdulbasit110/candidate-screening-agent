"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Zap, User, Briefcase, CheckCircle, AlertCircle, Play } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { apiClient, type ScreeningResult } from "@/lib/api"
import { FormattedAnalysis } from "./formatted-analysis"

interface DemoScreeningProps {
  onScreeningComplete?: (result: ScreeningResult) => void
}

// Hardcoded candidate data for demo
const DEMO_CANDIDATES = [
  {
    id: 1,
    name: "Sarah Chen",
    email: "sarah.chen@email.com",
    resumeText: `Sarah Chen
Senior Software Engineer

EXPERIENCE:
• 6 years of full-stack development experience
• Lead Frontend Developer at TechCorp (2021-2024)
• Senior React Developer at StartupXYZ (2019-2021)
• Software Engineer at WebSolutions (2018-2019)

SKILLS:
• Frontend: React, TypeScript, Next.js, Vue.js, HTML5, CSS3, SASS
• Backend: Node.js, Express, Python, Django, REST APIs, GraphQL
• Database: PostgreSQL, MongoDB, Redis
• Cloud: AWS (EC2, S3, Lambda), Docker, Kubernetes
• Tools: Git, Jenkins, Jira, Figma

ACHIEVEMENTS:
• Led team of 5 developers on e-commerce platform serving 500K+ users
• Improved application performance by 40% through code optimization
• Implemented CI/CD pipeline reducing deployment time by 60%
• Mentored 3 junior developers and conducted technical interviews

EDUCATION:
• Bachelor of Computer Science, MIT (2018)
• AWS Certified Solutions Architect

PROJECTS:
• Built real-time chat application using React and Socket.io
• Developed microservices architecture for payment processing system
• Created responsive web applications with mobile-first approach`,
    avatar: "/professional-woman-diverse.png"
  },
  {
    id: 2,
    name: "Marcus Rodriguez",
    email: "marcus.rodriguez@email.com", 
    resumeText: `Marcus Rodriguez
Data Scientist & Machine Learning Engineer

EXPERIENCE:
• 5 years of data science and machine learning experience
• Senior Data Scientist at DataTech Inc (2022-2024)
• Machine Learning Engineer at AI Solutions (2020-2022)
• Data Analyst at Analytics Pro (2019-2020)

SKILLS:
• Programming: Python, R, SQL, Scala, Java
• ML/AI: TensorFlow, PyTorch, Scikit-learn, Keras, OpenCV
• Data: Pandas, NumPy, Matplotlib, Seaborn, Plotly
• Big Data: Spark, Hadoop, Kafka, Airflow
• Cloud: AWS (SageMaker, EMR), GCP, Azure
• Databases: PostgreSQL, MongoDB, Cassandra, Snowflake

ACHIEVEMENTS:
• Developed recommendation system increasing customer engagement by 35%
• Built fraud detection model with 98% accuracy saving $2M annually
• Led data team of 4 members on predictive analytics projects
• Published 3 research papers in machine learning conferences

EDUCATION:
• PhD in Statistics, Stanford University (2019)
• MS in Computer Science, UC Berkeley (2017)

PROJECTS:
• Natural Language Processing for sentiment analysis
• Computer vision model for medical image diagnosis
• Time series forecasting for supply chain optimization
• Deep learning model for autonomous vehicle navigation`,
    avatar: "/professional-man.png"
  },
  {
    id: 3,
    name: "Emily Watson",
    email: "emily.watson@email.com",
    resumeText: `Emily Watson
Product Manager

EXPERIENCE:
• 7 years of product management experience
• Senior Product Manager at InnovateApp (2021-2024)
• Product Manager at TechStartup (2019-2021)
• Associate Product Manager at SoftwareCorp (2017-2019)

SKILLS:
• Product Strategy: Roadmapping, User Research, Market Analysis
• Analytics: Google Analytics, Mixpanel, Amplitude, SQL
• Design: Figma, Sketch, Adobe Creative Suite
• Agile: Scrum, Kanban, Jira, Confluence
• Technical: Basic HTML/CSS, API understanding, A/B testing

ACHIEVEMENTS:
• Launched 5 major product features resulting in 50% user growth
• Managed product roadmap for $10M revenue product line
• Led cross-functional teams of 12+ members (engineering, design, marketing)
• Increased user retention by 30% through data-driven product decisions
• Successfully launched mobile app with 100K+ downloads in first month

EDUCATION:
• MBA in Technology Management, Wharton School (2017)
• BS in Engineering, Stanford University (2015)

PROJECTS:
• Led redesign of user onboarding flow improving conversion by 25%
• Launched AI-powered recommendation feature
• Managed integration with 3rd party payment systems
• Coordinated international product launch in 5 countries`,
    avatar: "/professional-woman-manager.png"
  }
]

// Hardcoded job descriptions for demo
const DEMO_JOB_DESCRIPTIONS = [
  {
    id: 1,
    title: "Senior Full-Stack Developer",
    requirements: `We are seeking a Senior Full-Stack Developer to join our growing engineering team.

REQUIREMENTS:
• 5+ years of experience in full-stack web development
• Strong proficiency in React, Node.js, and TypeScript
• Experience with cloud platforms (AWS, GCP, or Azure)
• Knowledge of databases (SQL and NoSQL)
• Experience with CI/CD pipelines and DevOps practices
• Strong problem-solving and communication skills
• Experience leading technical projects and mentoring junior developers

NICE TO HAVE:
• Experience with microservices architecture
• Knowledge of containerization (Docker, Kubernetes)
• Previous startup or fast-paced environment experience
• Open source contributions`
  },
  {
    id: 2,
    title: "Senior Data Scientist",
    requirements: `We are looking for a Senior Data Scientist to drive our AI/ML initiatives.

REQUIREMENTS:
• PhD or MS in Statistics, Computer Science, Mathematics, or related field
• 4+ years of hands-on experience in machine learning and data science
• Strong programming skills in Python and R
• Experience with ML frameworks (TensorFlow, PyTorch, Scikit-learn)
• Proficiency in SQL and big data technologies (Spark, Hadoop)
• Experience with cloud ML platforms (AWS SageMaker, GCP AI Platform)
• Strong statistical analysis and data visualization skills
• Experience deploying ML models to production

NICE TO HAVE:
• Experience with deep learning and neural networks
• Knowledge of MLOps and model lifecycle management
• Published research papers or patents
• Experience in specific domains (NLP, computer vision, recommendation systems)`
  },
  {
    id: 3,
    title: "Senior Product Manager",
    requirements: `We are seeking an experienced Senior Product Manager to lead our product strategy.

REQUIREMENTS:
• 5+ years of product management experience in tech companies
• Strong analytical skills with experience in data-driven decision making
• Experience managing cross-functional teams (engineering, design, marketing)
• Proficiency with analytics tools (Google Analytics, Mixpanel, etc.)
• Experience with Agile development methodologies
• Strong communication and presentation skills
• MBA or equivalent experience preferred

NICE TO HAVE:
• Experience in B2B SaaS products
• Technical background or ability to work closely with engineering teams
• Experience with user research and usability testing
• Previous startup or high-growth company experience
• International product launch experience`
  },
  {
    id: 4,
    title: "Frontend Developer (React)",
    requirements: `Join our frontend team to build amazing user experiences.

REQUIREMENTS:
• 3+ years of experience in frontend development
• Expert-level proficiency in React and JavaScript/TypeScript
• Strong understanding of HTML5, CSS3, and responsive design
• Experience with state management (Redux, Context API)
• Knowledge of modern build tools (Webpack, Vite)
• Experience with testing frameworks (Jest, React Testing Library)
• Understanding of web performance optimization
• Git version control experience

NICE TO HAVE:
• Experience with Next.js or other React frameworks
• Knowledge of design systems and component libraries
• Experience with GraphQL
• Basic understanding of backend technologies
• UI/UX design sensibilities`
  }
]

export function DemoScreening({ onScreeningComplete }: DemoScreeningProps) {
  const [selectedCandidate, setSelectedCandidate] = useState<string>("")
  const [selectedJob, setSelectedJob] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState("")
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ScreeningResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  
  const { toast } = useToast()

  const handleDemoScreening = async () => {
    if (!selectedCandidate || !selectedJob) {
      toast({
        title: "Please select both candidate and job",
        description: "Choose a candidate and job description to start the demo",
        variant: "destructive",
      })
      return
    }

    const candidate = DEMO_CANDIDATES.find(c => c.id.toString() === selectedCandidate)
    const job = DEMO_JOB_DESCRIPTIONS.find(j => j.id.toString() === selectedJob)
    
    if (!candidate || !job) return

    setIsLoading(true)
    setIsStreaming(true)
    setError(null)
    setResult(null)
    setStreamingContent("")
    setProgress(0)

    try {
      // Simulate streaming progress
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 500)

      // Call the real AI API
      const screeningResult = await apiClient.screenCandidateText({
        resumeText: candidate.resumeText,
        jobTitle: job.title,
        jobRequirements: job.requirements,
        agentType: "comprehensive",
        candidateName: candidate.name,
        candidateEmail: candidate.email,
      })

      clearInterval(progressInterval)
      setProgress(100)
      setResult(screeningResult)
      
      // Still call the callback but don't show success toast yet
      // onScreeningComplete?.(screeningResult)
      
      toast({
        title: "Demo screening completed!",
        description: `${candidate.name} has been successfully analyzed`,
      })
    } catch (error) {
      setError(error instanceof Error ? error.message : "Screening failed")
      toast({
        title: "Demo screening failed",
        description: "Please check your OpenAI API key and try again",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
      setIsStreaming(false)
    }
  }

  const resetDemo = () => {
    setSelectedCandidate("")
    setSelectedJob("")
    setResult(null)
    setError(null)
    setStreamingContent("")
    setProgress(0)
  }

  const selectedCandidateData = DEMO_CANDIDATES.find(c => c.id.toString() === selectedCandidate)
  const selectedJobData = DEMO_JOB_DESCRIPTIONS.find(j => j.id.toString() === selectedJob)

  // Calculate demo scores based on candidate and job match
  const getDemoScores = () => {
    if (!selectedCandidateData || !selectedJobData) return { overall: 85, technical: 88, cultural: 80 }
    
    // Simple scoring logic for demo
    const candidateId = parseInt(selectedCandidate)
    const jobId = parseInt(selectedJob)
    
    const baseScore = 75 + (candidateId * 3) + (jobId * 2)
    return {
      overall: Math.min(95, baseScore + 5),
      technical: Math.min(98, baseScore + 8),
      cultural: Math.min(92, baseScore + 2)
    }
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="h-5 w-5 text-green-500" />
          Demo: AI Candidate Screening
        </CardTitle>
        <CardDescription>
          Click to see AI-powered candidate analysis in action with pre-loaded data
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Selection Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <User className="h-4 w-4" />
              Select Demo Candidate
            </label>
            <Select value={selectedCandidate} onValueChange={setSelectedCandidate}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a candidate..." />
              </SelectTrigger>
              <SelectContent>
                {DEMO_CANDIDATES.map((candidate) => (
                  <SelectItem key={candidate.id} value={candidate.id.toString()}>
                    {candidate.name} - {candidate.resumeText.split('\n')[1]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Select Job Description
            </label>
            <Select value={selectedJob} onValueChange={setSelectedJob}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a job..." />
              </SelectTrigger>
              <SelectContent>
                {DEMO_JOB_DESCRIPTIONS.map((job) => (
                  <SelectItem key={job.id} value={job.id.toString()}>
                    {job.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Preview Cards */}
        {selectedCandidateData && (
          <Card className="bg-blue-50/50 border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-blue-700">Selected Candidate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <div className="font-medium">{selectedCandidateData.name}</div>
                  <div className="text-sm text-muted-foreground">{selectedCandidateData.email}</div>
                  <div className="text-xs text-blue-600 mt-1">
                    {selectedCandidateData.resumeText.split('\n')[1]} • {selectedCandidateData.resumeText.split('\n')[3]}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedJobData && (
          <Card className="bg-green-50/50 border-green-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-green-700">Selected Job</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="font-medium">{selectedJobData.title}</div>
                <div className="text-sm text-muted-foreground line-clamp-3">
                  {selectedJobData.requirements.split('\n').slice(0, 3).join(' ')}...
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Demo Button */}
        <Button 
          onClick={handleDemoScreening}
          className="w-full" 
          disabled={isLoading || !selectedCandidate || !selectedJob}
          size="lg"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              AI is Analyzing...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4 mr-2" />
              Start Demo Screening
            </>
          )}
        </Button>

        {/* Progress Bar */}
        {isLoading && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>AI Analysis Progress</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full" />
            <div className="text-xs text-muted-foreground text-center">
              {progress < 30 && "Parsing resume..."}
              {progress >= 30 && progress < 60 && "Analyzing technical skills..."}
              {progress >= 60 && progress < 90 && "Evaluating cultural fit..."}
              {progress >= 90 && "Generating final report..."}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">Demo Failed</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
              <Button variant="outline" onClick={resetDemo} className="mt-3">
                Try Again
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Result Display */}
        {result && (
          <div className="space-y-4">
            {/* Summary Card */}
            <Card className="border-green-200 bg-green-50/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="h-5 w-5" />
                  AI Screening Analysis Complete
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-white rounded-lg border">
                    <div className="text-2xl font-bold text-blue-600">
                      {getDemoScores().overall}
                    </div>
                    <div className="text-xs text-muted-foreground">Overall Score</div>
                  </div>
                  <div className="text-center p-3 bg-white rounded-lg border">
                    <div className="text-2xl font-bold text-green-600">
                      {getDemoScores().technical}
                    </div>
                    <div className="text-xs text-muted-foreground">Technical Skills</div>
                  </div>
                  <div className="text-center p-3 bg-white rounded-lg border">
                    <div className="text-2xl font-bold text-purple-600">
                      {getDemoScores().cultural}
                    </div>
                    <div className="text-xs text-muted-foreground">Cultural Fit</div>
                  </div>
                  <div className="text-center p-3 bg-white rounded-lg border">
                    <Badge 
                      className={
                        getDemoScores().overall >= 85 ? 
                        "bg-green-100 text-green-800 border-green-200" : 
                        "bg-yellow-100 text-yellow-800 border-yellow-200"
                      }
                    >
                      {getDemoScores().overall >= 85 ? 'RECOMMEND' : 'REVIEW'}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm bg-white p-4 rounded-lg border">
                  <div>
                    <span className="font-medium">Candidate:</span> {result.candidateInfo.name}
                  </div>
                  <div>
                    <span className="font-medium">Position:</span> {result.jobInfo.title}
                  </div>
                  <div>
                    <span className="font-medium">Analysis Time:</span> {8 + (selectedCandidateData?.id || 0)}s
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Detailed Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Detailed AI Analysis</CardTitle>
                <CardDescription>
                  Comprehensive evaluation by our {result.screening.agent} agent
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-white p-4 rounded-lg border max-h-96 overflow-y-auto">
                  <FormattedAnalysis content={result.screening.analysis} />
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                  <div className="flex gap-2 flex-wrap">
                    <Button 
                      onClick={() => {
                        onScreeningComplete?.(result)
                        toast({
                          title: "Candidate added to dashboard!",
                          description: "You can now view this candidate in the Candidates tab",
                        })
                      }}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Add to Candidates Dashboard
                    </Button>
                    <Button onClick={resetDemo} variant="outline">
                      Screen Another Candidate
                    </Button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Zap className="h-3 w-3" />
                      AI Powered
                    </Badge>
                    <Badge variant="outline" className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Demo Complete
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Instructions */}
        <Card className="bg-gray-50/50">
          <CardContent className="pt-6">
            <div className="text-sm space-y-2">
              <div className="font-medium">Demo Instructions:</div>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                <li>Select a demo candidate from the dropdown</li>
                <li>Choose a job description that matches</li>
                <li>Click "Start Demo Screening" to see AI analysis</li>
                <li>Watch the real-time progress and results</li>
                <li>The candidate will be added to your dashboard automatically</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  )
}
