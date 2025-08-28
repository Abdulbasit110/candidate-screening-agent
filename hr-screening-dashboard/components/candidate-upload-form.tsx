"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Upload, FileText, User, Briefcase, Zap, AlertCircle, CheckCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { apiClient, type ScreeningResult } from "@/lib/api"

interface CandidateUploadFormProps {
  onScreeningComplete?: (result: ScreeningResult) => void
}

export function CandidateUploadForm({ onScreeningComplete }: CandidateUploadFormProps) {
  const [formData, setFormData] = useState({
    candidateName: "",
    candidateEmail: "",
    jobTitle: "",
    jobRequirements: "",
    agentType: "comprehensive",
    resumeText: "",
  })
  const [file, setFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState("")
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ScreeningResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  
  const { toast } = useToast()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: "File too large",
          description: "Please select a file smaller than 5MB",
          variant: "destructive",
        })
        return
      }
      
      const allowedTypes = ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
      if (!allowedTypes.includes(selectedFile.type)) {
        toast({
          title: "Invalid file type",
          description: "Please select a PDF, DOC, DOCX, or TXT file",
          variant: "destructive",
        })
        return
      }
      
      setFile(selectedFile)
      setFormData(prev => ({ ...prev, resumeText: "" })) // Clear text if file is selected
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (field === "resumeText" && value) {
      setFile(null) // Clear file if text is entered
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.jobTitle || !formData.jobRequirements) {
      toast({
        title: "Missing required fields",
        description: "Please fill in job title and requirements",
        variant: "destructive",
      })
      return
    }

    if (!file && !formData.resumeText) {
      toast({
        title: "No resume provided",
        description: "Please upload a resume file or enter resume text",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    setIsStreaming(true)
    setError(null)
    setResult(null)
    setStreamingContent("")
    setProgress(0)

    try {
      if (file) {
        // File upload with streaming
        await apiClient.createFileScreeningStream(
          file,
          formData.jobTitle,
          formData.jobRequirements,
          formData.agentType,
          formData.candidateName || undefined,
          formData.candidateEmail || undefined,
          (data) => {
            handleStreamingMessage(data)
          },
          (error) => {
            setError(error.message)
            setIsLoading(false)
            setIsStreaming(false)
            toast({
              title: "Screening failed",
              description: error.message,
              variant: "destructive",
            })
          },
          () => {
            setIsLoading(false)
            setIsStreaming(false)
            setProgress(100)
          }
        )
      } else {
        // Text input screening
        const result = await apiClient.screenCandidateText({
          resumeText: formData.resumeText,
          jobTitle: formData.jobTitle,
          jobRequirements: formData.jobRequirements,
          agentType: formData.agentType,
          candidateName: formData.candidateName || undefined,
          candidateEmail: formData.candidateEmail || undefined,
        })
        
        setResult(result)
        setProgress(100)
        onScreeningComplete?.(result)
        
        toast({
          title: "Screening completed",
          description: "Candidate has been successfully screened",
        })
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "An error occurred")
      toast({
        title: "Screening failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
      setIsStreaming(false)
    }
  }

  const handleStreamingMessage = (data: any) => {
    switch (data.type) {
      case 'status':
        setProgress(prev => Math.min(prev + 10, 80))
        break
      case 'content':
        setStreamingContent(prev => prev + data.data)
        break
      case 'complete':
        setProgress(100)
        const mockResult: ScreeningResult = {
          candidateInfo: {
            name: formData.candidateName,
            email: formData.candidateEmail,
            resumeFilename: file?.name,
          },
          jobInfo: {
            title: formData.jobTitle,
            requirements: formData.jobRequirements,
          },
          screening: {
            agent: formData.agentType,
            analysis: streamingContent,
            timestamp: new Date().toISOString(),
          },
        }
        setResult(mockResult)
        onScreeningComplete?.(mockResult)
        
        toast({
          title: "Screening completed",
          description: "Candidate has been successfully screened",
        })
        break
      case 'error':
        setError(data.message)
        break
    }
  }

  const resetForm = () => {
    setFormData({
      candidateName: "",
      candidateEmail: "",
      jobTitle: "",
      jobRequirements: "",
      agentType: "comprehensive",
      resumeText: "",
    })
    setFile(null)
    setResult(null)
    setError(null)
    setStreamingContent("")
    setProgress(0)
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-blue-500" />
          AI Candidate Screening
        </CardTitle>
        <CardDescription>
          Upload a resume or paste resume text to get AI-powered candidate analysis
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Candidate Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="candidateName" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Candidate Name (Optional)
              </Label>
              <Input
                id="candidateName"
                value={formData.candidateName}
                onChange={(e) => handleInputChange("candidateName", e.target.value)}
                placeholder="John Doe"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="candidateEmail">Email (Optional)</Label>
              <Input
                id="candidateEmail"
                type="email"
                value={formData.candidateEmail}
                onChange={(e) => handleInputChange("candidateEmail", e.target.value)}
                placeholder="john.doe@email.com"
              />
            </div>
          </div>

          {/* Job Information */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="jobTitle" className="flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Job Title *
              </Label>
              <Input
                id="jobTitle"
                value={formData.jobTitle}
                onChange={(e) => handleInputChange("jobTitle", e.target.value)}
                placeholder="Senior Software Engineer"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="jobRequirements">Job Requirements *</Label>
              <Textarea
                id="jobRequirements"
                value={formData.jobRequirements}
                onChange={(e) => handleInputChange("jobRequirements", e.target.value)}
                placeholder="5+ years experience with React, Node.js, TypeScript. Strong problem-solving skills and team collaboration experience."
                className="min-h-[100px]"
                required
              />
            </div>
          </div>

          {/* AI Agent Selection */}
          <div className="space-y-2">
            <Label htmlFor="agentType">AI Agent Type</Label>
            <Select value={formData.agentType} onValueChange={(value) => handleInputChange("agentType", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="comprehensive">Comprehensive (Recommended)</SelectItem>
                <SelectItem value="technicalScreening">Technical Screening</SelectItem>
                <SelectItem value="behavioralAssessment">Behavioral Assessment</SelectItem>
                <SelectItem value="resumeAnalysis">Resume Analysis</SelectItem>
                <SelectItem value="triage">Triage Agent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Resume Upload */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Resume Upload
              </Label>
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <Label htmlFor="resumeFile" className="cursor-pointer">
                  <span className="text-sm text-muted-foreground">
                    Choose a file (PDF, DOC, DOCX, TXT) or drag and drop
                  </span>
                  <Input
                    id="resumeFile"
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={handleFileChange}
                  />
                </Label>
                {file && (
                  <div className="mt-2 text-sm text-foreground">
                    Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-px bg-border flex-1" />
              <span className="text-sm text-muted-foreground">OR</span>
              <div className="h-px bg-border flex-1" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="resumeText">Paste Resume Text</Label>
              <Textarea
                id="resumeText"
                value={formData.resumeText}
                onChange={(e) => handleInputChange("resumeText", e.target.value)}
                placeholder="Paste the candidate's resume text here..."
                className="min-h-[200px]"
                disabled={!!file}
              />
            </div>
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading}
            size="lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                {isStreaming ? "AI Analyzing..." : "Processing..."}
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                Screen Candidate
              </>
            )}
          </Button>
        </form>

        {/* Progress Bar */}
        {isLoading && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Screening Progress</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        {/* Streaming Content */}
        {isStreaming && streamingContent && (
          <Card className="bg-muted/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">AI Analysis (Live)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm whitespace-pre-wrap max-h-60 overflow-y-auto">
                {streamingContent}
                <span className="animate-pulse">|</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error Display */}
        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">Error</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Result Display */}
        {result && (
          <Card className="border-green-200 bg-green-50/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-green-700">
                <CheckCircle className="h-5 w-5" />
                Screening Complete
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Candidate:</span> {result.candidateInfo.name || "Anonymous"}
                </div>
                <div>
                  <span className="font-medium">Position:</span> {result.jobInfo.title}
                </div>
                <div>
                  <span className="font-medium">AI Agent:</span> {result.screening.agent}
                </div>
                <div>
                  <span className="font-medium">Screened:</span> {new Date(result.screening.timestamp).toLocaleString()}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="font-medium">AI Analysis:</Label>
                <div className="bg-white p-4 rounded-md border text-sm whitespace-pre-wrap max-h-60 overflow-y-auto">
                  {result.screening.analysis}
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={resetForm}>
                  Screen Another Candidate
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  )
}
