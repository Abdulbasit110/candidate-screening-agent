import express from 'express';
import { run } from '@openai/agents';
import { getAgent } from '../agents/index.js';
import upload from '../middleware/upload.js';
import { parseResumeFile, validateResumeText, sanitizeInput } from '../utils/fileParser.js';

const router = express.Router();

// Stream candidate screening with file upload
router.post('/screen-stream', upload.single('resume'), async (req, res) => {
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

    // Set up Server-Sent Events
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // Send initial status
    res.write(`data: ${JSON.stringify({
      type: 'status',
      message: 'Processing resume...',
      timestamp: new Date().toISOString()
    })}\n\n`);

    try {
      // Parse the uploaded resume
      const resumeData = await parseResumeFile(req.file);
      
      res.write(`data: ${JSON.stringify({
        type: 'status',
        message: 'Resume parsed successfully. Starting AI analysis...',
        timestamp: new Date().toISOString()
      })}\n\n`);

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

      // Run the screening analysis with streaming
      const stream = await run(agent, screeningPrompt, { stream: true });

      // Handle the text stream
      const textStream = stream.toTextStream({ compatibleWithNodeStreams: true });
      
      textStream.on('data', (chunk) => {
        res.write(`data: ${JSON.stringify({
          type: 'content',
          data: chunk.toString(),
          timestamp: new Date().toISOString()
        })}\n\n`);
      });

      // Handle stream events
      for await (const event of stream) {
        if (event.type === 'agent_updated_stream_event') {
          res.write(`data: ${JSON.stringify({
            type: 'agent_update',
            agent: event.agent.name,
            timestamp: new Date().toISOString()
          })}\n\n`);
        }
        
        if (event.type === 'run_item_stream_event') {
          res.write(`data: ${JSON.stringify({
            type: 'run_event',
            event: event.name,
            item: event.item,
            timestamp: new Date().toISOString()
          })}\n\n`);
        }
      }

      // Wait for completion
      await stream.completed;

      // Send completion message
      res.write(`data: ${JSON.stringify({
        type: 'complete',
        message: 'Screening analysis completed',
        candidateInfo: {
          name: sanitizedCandidateName,
          email: candidateEmail,
          resumeFilename: resumeData.filename
        },
        jobInfo: {
          title: sanitizedJobTitle,
          requirements: sanitizedJobRequirements
        },
        agent: agentType,
        timestamp: new Date().toISOString()
      })}\n\n`);

    } catch (analysisError) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: 'Analysis failed',
        message: analysisError.message,
        timestamp: new Date().toISOString()
      })}\n\n`);
    }

    res.end();

  } catch (error) {
    console.error('Streaming screening error:', error);
    
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: 'Streaming failed',
        message: error.message
      });
    } else {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: 'Streaming failed',
        message: error.message,
        timestamp: new Date().toISOString()
      })}\n\n`);
      res.end();
    }
  }
});

// Stream candidate screening with text input
router.post('/screen-text-stream', async (req, res) => {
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

    // Set up Server-Sent Events
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // Send initial status
    res.write(`data: ${JSON.stringify({
      type: 'status',
      message: 'Starting AI analysis...',
      timestamp: new Date().toISOString()
    })}\n\n`);

    try {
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

      // Run the screening analysis with streaming
      const stream = await run(agent, screeningPrompt, { stream: true });

      // Handle the text stream
      const textStream = stream.toTextStream({ compatibleWithNodeStreams: true });
      
      textStream.on('data', (chunk) => {
        res.write(`data: ${JSON.stringify({
          type: 'content',
          data: chunk.toString(),
          timestamp: new Date().toISOString()
        })}\n\n`);
      });

      // Handle stream events
      for await (const event of stream) {
        if (event.type === 'agent_updated_stream_event') {
          res.write(`data: ${JSON.stringify({
            type: 'agent_update',
            agent: event.agent.name,
            timestamp: new Date().toISOString()
          })}\n\n`);
        }
        
        if (event.type === 'run_item_stream_event') {
          res.write(`data: ${JSON.stringify({
            type: 'run_event',
            event: event.name,
            item: event.item,
            timestamp: new Date().toISOString()
          })}\n\n`);
        }
      }

      // Wait for completion
      await stream.completed;

      // Send completion message
      res.write(`data: ${JSON.stringify({
        type: 'complete',
        message: 'Screening analysis completed',
        candidateInfo: {
          name: sanitizedCandidateName,
          email: candidateEmail
        },
        jobInfo: {
          title: sanitizedJobTitle,
          requirements: sanitizedJobRequirements
        },
        agent: agentType,
        timestamp: new Date().toISOString()
      })}\n\n`);

    } catch (analysisError) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: 'Analysis failed',
        message: analysisError.message,
        timestamp: new Date().toISOString()
      })}\n\n`);
    }

    res.end();

  } catch (error) {
    console.error('Streaming screening error:', error);
    
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: 'Streaming failed',
        message: error.message
      });
    } else {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: 'Streaming failed',
        message: error.message,
        timestamp: new Date().toISOString()
      })}\n\n`);
      res.end();
    }
  }
});

// Stream interview questions generation
router.post('/interview-questions-stream', async (req, res) => {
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

    // Set up Server-Sent Events
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // Send initial status
    res.write(`data: ${JSON.stringify({
      type: 'status',
      message: 'Generating interview questions...',
      timestamp: new Date().toISOString()
    })}\n\n`);

    try {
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

      // Run with streaming
      const stream = await run(agent, questionsPrompt, { stream: true });

      // Handle the text stream
      const textStream = stream.toTextStream({ compatibleWithNodeStreams: true });
      
      textStream.on('data', (chunk) => {
        res.write(`data: ${JSON.stringify({
          type: 'content',
          data: chunk.toString(),
          timestamp: new Date().toISOString()
        })}\n\n`);
      });

      // Handle stream events
      for await (const event of stream) {
        if (event.type === 'agent_updated_stream_event') {
          res.write(`data: ${JSON.stringify({
            type: 'agent_update',
            agent: event.agent.name,
            timestamp: new Date().toISOString()
          })}\n\n`);
        }
      }

      // Wait for completion
      await stream.completed;

      // Send completion message
      res.write(`data: ${JSON.stringify({
        type: 'complete',
        message: 'Interview questions generated successfully',
        jobRole: sanitizeInput(jobRole),
        questionType,
        experienceLevel,
        numberOfQuestions,
        timestamp: new Date().toISOString()
      })}\n\n`);

    } catch (analysisError) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: 'Question generation failed',
        message: analysisError.message,
        timestamp: new Date().toISOString()
      })}\n\n`);
    }

    res.end();

  } catch (error) {
    console.error('Streaming interview questions error:', error);
    
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: 'Streaming failed',
        message: error.message
      });
    } else {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: 'Streaming failed',
        message: error.message,
        timestamp: new Date().toISOString()
      })}\n\n`);
      res.end();
    }
  }
});

export default router;
