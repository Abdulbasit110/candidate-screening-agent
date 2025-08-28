import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/environment.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import screeningRoutes from './routes/screening.js';
import streamingRoutes from './routes/streaming.js';

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// CORS configuration
app.use(cors({
  origin: config.nodeEnv === 'production' 
    ? ['https://your-frontend-domain.com'] // Replace with your actual frontend domain
    : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Candidate Screening Agent API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv
  });
});

// API routes
app.use('/api/screening', screeningRoutes);
app.use('/api/streaming', streamingRoutes);

// API documentation endpoint
app.get('/api/docs', (req, res) => {
  res.json({
    success: true,
    documentation: {
      title: 'Candidate Screening Agent API',
      version: '1.0.0',
      description: 'AI-powered candidate screening and evaluation system',
      endpoints: {
        screening: {
          'POST /api/screening/screen': {
            description: 'Screen candidate with resume file upload',
            parameters: {
              body: {
                jobTitle: 'string (required)',
                jobRequirements: 'string (required)',
                agentType: 'string (optional, default: comprehensive)',
                candidateName: 'string (optional)',
                candidateEmail: 'string (optional)'
              },
              files: {
                resume: 'file (required) - PDF, DOC, DOCX, or TXT'
              }
            }
          },
          'POST /api/screening/screen-text': {
            description: 'Screen candidate with text input',
            parameters: {
              body: {
                resumeText: 'string (required)',
                jobTitle: 'string (required)',
                jobRequirements: 'string (required)',
                agentType: 'string (optional, default: comprehensive)',
                candidateName: 'string (optional)',
                candidateEmail: 'string (optional)'
              }
            }
          },
          'POST /api/screening/compare': {
            description: 'Compare multiple candidates',
            parameters: {
              body: {
                candidates: 'array (required) - Array of candidate objects',
                jobTitle: 'string (required)',
                jobRequirements: 'string (required)',
                jobPriorities: 'object (optional) - Weighting for different criteria'
              }
            }
          },
          'POST /api/screening/interview-questions': {
            description: 'Generate tailored interview questions',
            parameters: {
              body: {
                candidateProfile: 'string (required)',
                jobRole: 'string (required)',
                questionType: 'string (optional) - technical|behavioral|situational|mixed',
                experienceLevel: 'string (optional) - junior|mid-level|senior|expert',
                numberOfQuestions: 'number (optional, default: 5)'
              }
            }
          },
          'GET /api/screening/agents': {
            description: 'Get list of available AI agents',
            parameters: 'none'
          }
        },
        streaming: {
          'POST /api/streaming/screen-stream': {
            description: 'Stream candidate screening with file upload (Server-Sent Events)',
            parameters: 'Same as /api/screening/screen',
            response: 'text/event-stream'
          },
          'POST /api/streaming/screen-text-stream': {
            description: 'Stream candidate screening with text input (Server-Sent Events)',
            parameters: 'Same as /api/screening/screen-text',
            response: 'text/event-stream'
          },
          'POST /api/streaming/interview-questions-stream': {
            description: 'Stream interview question generation (Server-Sent Events)',
            parameters: 'Same as /api/screening/interview-questions',
            response: 'text/event-stream'
          }
        }
      },
      agents: {
        triage: 'Main orchestrator that routes to appropriate specialized agents',
        resumeAnalysis: 'Specializes in detailed resume analysis and job matching',
        technicalScreening: 'Focuses on technical competency assessment',
        behavioralAssessment: 'Evaluates soft skills and cultural fit',
        candidateRanking: 'Provides comparative analysis and ranking',
        interviewQuestions: 'Generates tailored interview questions',
        comprehensive: 'Performs end-to-end candidate evaluation (recommended)'
      },
      streamingEvents: {
        status: 'Processing status updates',
        content: 'Streaming AI analysis content',
        agent_update: 'Agent handoff notifications',
        run_event: 'Internal processing events',
        complete: 'Analysis completion with summary',
        error: 'Error messages and failure notifications'
      }
    }
  });
});

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

// Start server
const server = app.listen(config.port, () => {
  console.log(`
🚀 Candidate Screening Agent API Server Started
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Server Information:
   Port: ${config.port}
   Environment: ${config.nodeEnv}
   Node Version: ${process.version}
   
🔗 API Endpoints:
   Health Check: http://localhost:${config.port}/
   Documentation: http://localhost:${config.port}/api/docs
   Screening: http://localhost:${config.port}/api/screening/*
   Streaming: http://localhost:${config.port}/api/streaming/*
   
🤖 AI Agents Available:
   • Triage Agent (orchestrator)
   • Resume Analysis Agent
   • Technical Screening Agent
   • Behavioral Assessment Agent
   • Candidate Ranking Agent
   • Interview Questions Agent
   • Comprehensive Agent (recommended)
   
📝 Configuration:
   Max Resume Size: ${config.maxResumeSizeMb}MB
   Candidate Pool Size: ${config.candidatePoolSize}
   Lookback Days: ${config.screeningLookbackDays}
   Min Passing Score: ${config.scoring.minPassingScore}%
   
🔧 Scoring Weights:
   Technical: ${(config.scoring.technicalWeight * 100).toFixed(0)}%
   Behavioral: ${(config.scoring.behavioralWeight * 100).toFixed(0)}%
   Experience: ${(config.scoring.experienceWeight * 100).toFixed(0)}%

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📚 Quick Start:
   1. Set OPENAI_API_KEY in your environment
   2. Upload a resume: POST /api/screening/screen
   3. Or use text input: POST /api/screening/screen-text
   4. Try streaming: POST /api/streaming/screen-stream
   
💡 Pro Tips:
   • Use 'comprehensive' agent for best results
   • Enable streaming for real-time feedback
   • Check /api/docs for detailed API documentation
   • Use /api/screening/agents to see all available agents
   
Ready to screen candidates! 🎯
  `);
});

export default app;
