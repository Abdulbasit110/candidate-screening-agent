import express from 'express';
import { run } from '@openai/agents';
import { agentConfigs, getAgent } from '../agents/index.js';
import upload from '../middleware/upload.js';
import { parseResumeFile, validateResumeText, sanitizeInput } from '../utils/fileParser.js';

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Candidate screening service is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Screen candidate with resume file upload
router.post('/screen', upload.single('resume'), async (req, res) => {
  try {
    const { 
      jobTitle, 
      jobRequirements, 
      agentType = 'comprehensive',
      candidateName,
      candidateEmail 
    } = req.body;

    // Validate required fields
    if (!jobTitle || !jobRequirements) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'jobTitle and jobRequirements are required'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
        message: 'Please upload a resume file'
      });
    }

    // Parse the uploaded resume
    const resumeData = await parseResumeFile(req.file);
    
    // Sanitize inputs
    const sanitizedJobTitle = sanitizeInput(jobTitle);
    const sanitizedJobRequirements = sanitizeInput(jobRequirements);
    const sanitizedCandidateName = candidateName ? sanitizeInput(candidateName) : null;
    
    // Get the appropriate agent
    const agent = getAgent(agentType);
    
    // Prepare the screening prompt
    const screeningPrompt = `
Please screen this candidate for the position of ${sanitizedJobTitle}.

Candidate Information:
${sanitizedCandidateName ? `Name: ${sanitizedCandidateName}` : ''}
${candidateEmail ? `Email: ${candidateEmail}` : ''}

Job Requirements:
${sanitizedJobRequirements}

Resume Content:
${resumeData.text}

Please provide a comprehensive evaluation including:
1. Overall candidate assessment and recommendation
2. Technical skills analysis
3. Experience relevance and level
4. Strengths and areas for improvement
5. Cultural fit indicators
6. Suggested interview questions
7. Final scoring and ranking recommendation

Be thorough but concise in your analysis.
    `.trim();

    // Run the screening analysis
    const result = await run(agent, screeningPrompt);

    res.json({
      success: true,
      data: {
        candidateInfo: {
          name: sanitizedCandidateName,
          email: candidateEmail,
          resumeFilename: resumeData.filename,
          resumeSize: resumeData.size
        },
        jobInfo: {
          title: sanitizedJobTitle,
          requirements: sanitizedJobRequirements
        },
        screening: {
          agent: result.finalAgent?.name || agentType,
          analysis: result.finalOutput,
          timestamp: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    console.error('Screening error:', error);
    res.status(500).json({
      success: false,
      error: 'Screening failed',
      message: error.message
    });
  }
});

// Screen candidate with text input (no file upload)
router.post('/screen-text', async (req, res) => {
  try {
    const { 
      resumeText, 
      jobTitle, 
      jobRequirements, 
      agentType = 'comprehensive',
      candidateName,
      candidateEmail 
    } = req.body;

    // Validate required fields
    if (!resumeText || !jobTitle || !jobRequirements) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'resumeText, jobTitle, and jobRequirements are required'
      });
    }

    // Validate resume text
    validateResumeText(resumeText);
    
    // Sanitize inputs
    const sanitizedResumeText = sanitizeInput(resumeText);
    const sanitizedJobTitle = sanitizeInput(jobTitle);
    const sanitizedJobRequirements = sanitizeInput(jobRequirements);
    const sanitizedCandidateName = candidateName ? sanitizeInput(candidateName) : null;
    
    // Get the appropriate agent
    const agent = getAgent(agentType);
    
    // Prepare the screening prompt
    const screeningPrompt = `
Please screen this candidate for the position of ${sanitizedJobTitle}.

Candidate Information:
${sanitizedCandidateName ? `Name: ${sanitizedCandidateName}` : ''}
${candidateEmail ? `Email: ${candidateEmail}` : ''}

Job Requirements:
${sanitizedJobRequirements}

Resume Content:
${sanitizedResumeText}

Please provide a comprehensive evaluation including:
1. Overall candidate assessment and recommendation
2. Technical skills analysis
3. Experience relevance and level
4. Strengths and areas for improvement
5. Cultural fit indicators
6. Suggested interview questions
7. Final scoring and ranking recommendation

Be thorough but concise in your analysis.
    `.trim();

    // Run the screening analysis
    const result = await run(agent, screeningPrompt);

    res.json({
      success: true,
      data: {
        candidateInfo: {
          name: sanitizedCandidateName,
          email: candidateEmail
        },
        jobInfo: {
          title: sanitizedJobTitle,
          requirements: sanitizedJobRequirements
        },
        screening: {
          agent: result.finalAgent?.name || agentType,
          analysis: result.finalOutput,
          timestamp: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    console.error('Screening error:', error);
    res.status(500).json({
      success: false,
      error: 'Screening failed',
      message: error.message
    });
  }
});

// Compare multiple candidates
router.post('/compare', async (req, res) => {
  try {
    const { candidates, jobTitle, jobRequirements, jobPriorities } = req.body;

    if (!candidates || !Array.isArray(candidates) || candidates.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Invalid candidates data',
        message: 'At least 2 candidates are required for comparison'
      });
    }

    if (!jobTitle || !jobRequirements) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'jobTitle and jobRequirements are required'
      });
    }

    // Get the ranking agent
    const agent = getAgent('candidateRanking');
    
    // Prepare comparison prompt
    const comparisonPrompt = `
Please rank and compare these candidates for the position of ${sanitizeInput(jobTitle)}.

Job Requirements:
${sanitizeInput(jobRequirements)}

${jobPriorities ? `Job Priorities: ${JSON.stringify(jobPriorities)}` : ''}

Candidates:
${candidates.map((candidate, index) => `
Candidate ${index + 1}:
Name: ${candidate.name || 'Not provided'}
Resume: ${sanitizeInput(candidate.resumeText || candidate.resume || '')}
${candidate.email ? `Email: ${candidate.email}` : ''}
${candidate.previousScore ? `Previous Score: ${candidate.previousScore}` : ''}
`).join('\n')}

Please provide:
1. Detailed ranking with justifications
2. Comparative analysis of strengths and weaknesses
3. Recommendation for each candidate (hire/interview/reject)
4. Best fit assessment for the role
5. Alternative role suggestions if applicable
    `.trim();

    const result = await run(agent, comparisonPrompt);

    res.json({
      success: true,
      data: {
        jobInfo: {
          title: sanitizeInput(jobTitle),
          requirements: sanitizeInput(jobRequirements),
          priorities: jobPriorities
        },
        comparison: {
          totalCandidates: candidates.length,
          analysis: result.finalOutput,
          agent: result.finalAgent?.name || 'candidateRanking',
          timestamp: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    console.error('Comparison error:', error);
    res.status(500).json({
      success: false,
      error: 'Comparison failed',
      message: error.message
    });
  }
});

// Generate interview questions
router.post('/interview-questions', async (req, res) => {
  try {
    const { 
      candidateProfile, 
      jobRole, 
      questionType = 'mixed',
      experienceLevel = 'mid-level',
      numberOfQuestions = 5 
    } = req.body;

    if (!candidateProfile || !jobRole) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'candidateProfile and jobRole are required'
      });
    }

    // Get the interview questions agent
    const agent = getAgent('interviewQuestions');
    
    const questionsPrompt = `
Generate ${numberOfQuestions} tailored interview questions for this candidate.

Job Role: ${sanitizeInput(jobRole)}
Experience Level: ${experienceLevel}
Question Type: ${questionType}

Candidate Profile:
${sanitizeInput(candidateProfile)}

Please provide:
1. ${numberOfQuestions} well-crafted interview questions
2. Expected answer guidelines for each question
3. Evaluation criteria and scoring rubric
4. Question difficulty level and time estimates
5. Follow-up probe questions
6. Alternative phrasings for different scenarios

Focus on questions that will effectively assess the candidate's fit for this specific role.
    `.trim();

    const result = await run(agent, questionsPrompt);

    res.json({
      success: true,
      data: {
        jobRole: sanitizeInput(jobRole),
        questionType,
        experienceLevel,
        numberOfQuestions,
        questions: {
          generated: result.finalOutput,
          agent: result.finalAgent?.name || 'interviewQuestions',
          timestamp: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    console.error('Interview questions generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate interview questions',
      message: error.message
    });
  }
});

// Get available agents
router.get('/agents', (req, res) => {
  res.json({
    success: true,
    data: {
      agents: Object.keys(agentConfigs).map(key => ({
        name: key,
        displayName: agentConfigs[key].name,
        description: getAgentDescription(key)
      }))
    }
  });
});

function getAgentDescription(agentType) {
  const descriptions = {
    triage: 'Main orchestrator that routes to appropriate specialized agents',
    resumeAnalysis: 'Specializes in detailed resume analysis and job matching',
    technicalScreening: 'Focuses on technical competency assessment',
    behavioralAssessment: 'Evaluates soft skills and cultural fit',
    candidateRanking: 'Provides comparative analysis and ranking',
    interviewQuestions: 'Generates tailored interview questions',
    comprehensive: 'Performs end-to-end candidate evaluation'
  };
  
  return descriptions[agentType] || 'Specialized AI agent for candidate screening';
}

export default router;
