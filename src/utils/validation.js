import { z } from 'zod';

// Validation schemas
export const screeningRequestSchema = z.object({
  jobTitle: z.string().min(1, 'Job title is required').max(200, 'Job title too long'),
  jobRequirements: z.string().min(10, 'Job requirements must be at least 10 characters').max(5000, 'Job requirements too long'),
  agentType: z.enum(['triage', 'resumeAnalysis', 'technicalScreening', 'behavioralAssessment', 'candidateRanking', 'interviewQuestions', 'comprehensive']).optional().default('comprehensive'),
  candidateName: z.string().max(100, 'Candidate name too long').optional(),
  candidateEmail: z.string().email('Invalid email format').optional()
});

export const screeningTextRequestSchema = screeningRequestSchema.extend({
  resumeText: z.string().min(50, 'Resume text must be at least 50 characters').max(50000, 'Resume text too long')
});

export const compareRequestSchema = z.object({
  candidates: z.array(z.object({
    name: z.string().optional(),
    resumeText: z.string().min(50, 'Resume text must be at least 50 characters'),
    email: z.string().email().optional(),
    previousScore: z.number().min(0).max(100).optional()
  })).min(2, 'At least 2 candidates required for comparison').max(10, 'Maximum 10 candidates allowed'),
  jobTitle: z.string().min(1, 'Job title is required').max(200, 'Job title too long'),
  jobRequirements: z.string().min(10, 'Job requirements must be at least 10 characters').max(5000, 'Job requirements too long'),
  jobPriorities: z.object({
    technical: z.number().min(0).max(1),
    behavioral: z.number().min(0).max(1),
    experience: z.number().min(0).max(1)
  }).optional()
});

export const interviewQuestionsRequestSchema = z.object({
  candidateProfile: z.string().min(20, 'Candidate profile must be at least 20 characters').max(2000, 'Candidate profile too long'),
  jobRole: z.string().min(1, 'Job role is required').max(100, 'Job role too long'),
  questionType: z.enum(['technical', 'behavioral', 'situational', 'mixed']).optional().default('mixed'),
  experienceLevel: z.enum(['junior', 'mid-level', 'senior', 'expert']).optional().default('mid-level'),
  numberOfQuestions: z.number().min(1, 'At least 1 question required').max(20, 'Maximum 20 questions allowed').optional().default(5)
});

// Validation helper function
export function validateRequest(schema, data) {
  try {
    return {
      success: true,
      data: schema.parse(data),
      errors: null
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        data: null,
        errors: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      };
    }
    
    return {
      success: false,
      data: null,
      errors: [{ field: 'general', message: error.message }]
    };
  }
}

// File validation
export const allowedMimeTypes = [
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

export const allowedExtensions = ['.pdf', '.txt', '.doc', '.docx'];

export function validateFileType(file) {
  if (!file) {
    return { valid: false, error: 'No file provided' };
  }
  
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return { 
      valid: false, 
      error: `Invalid file type. Allowed types: ${allowedMimeTypes.join(', ')}` 
    };
  }
  
  const extension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
  if (!allowedExtensions.includes(extension)) {
    return { 
      valid: false, 
      error: `Invalid file extension. Allowed extensions: ${allowedExtensions.join(', ')}` 
    };
  }
  
  return { valid: true, error: null };
}

// Rate limiting helpers
export class RateLimiter {
  constructor(maxRequests = 100, windowMs = 60000) { // 100 requests per minute by default
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }
  
  isAllowed(identifier) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    // Get requests for this identifier
    const userRequests = this.requests.get(identifier) || [];
    
    // Filter out old requests
    const recentRequests = userRequests.filter(timestamp => timestamp > windowStart);
    
    // Check if under limit
    if (recentRequests.length >= this.maxRequests) {
      return { allowed: false, resetTime: Math.min(...recentRequests) + this.windowMs };
    }
    
    // Add current request
    recentRequests.push(now);
    this.requests.set(identifier, recentRequests);
    
    return { allowed: true, resetTime: null };
  }
  
  // Clean up old entries periodically
  cleanup() {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    
    for (const [identifier, requests] of this.requests.entries()) {
      const recentRequests = requests.filter(timestamp => timestamp > cutoff);
      if (recentRequests.length === 0) {
        this.requests.delete(identifier);
      } else {
        this.requests.set(identifier, recentRequests);
      }
    }
  }
}

// Create global rate limiter instance
export const rateLimiter = new RateLimiter();

// Cleanup every 5 minutes
setInterval(() => {
  rateLimiter.cleanup();
}, 5 * 60 * 1000);

// Input sanitization helpers
export function sanitizeText(text) {
  if (typeof text !== 'string') return text;
  
  return text
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: URLs
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .trim();
}

export function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) return obj;
  
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeText(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

// Agent validation
export const validAgentTypes = [
  'triage',
  'resumeAnalysis', 
  'technicalScreening',
  'behavioralAssessment',
  'candidateRanking',
  'interviewQuestions',
  'comprehensive'
];

export function isValidAgentType(agentType) {
  return validAgentTypes.includes(agentType);
}

// Response formatting helpers
export function formatSuccessResponse(data, message = null) {
  return {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString()
  };
}

export function formatErrorResponse(error, message = null, statusCode = 500) {
  return {
    success: false,
    error,
    message: message || 'An error occurred',
    statusCode,
    timestamp: new Date().toISOString()
  };
}

// Scoring validation
export function validateScores(scores) {
  const requiredFields = ['technicalScore', 'behavioralScore', 'experienceScore'];
  const errors = [];
  
  for (const field of requiredFields) {
    if (typeof scores[field] !== 'number') {
      errors.push(`${field} must be a number`);
    } else if (scores[field] < 0 || scores[field] > 100) {
      errors.push(`${field} must be between 0 and 100`);
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}
