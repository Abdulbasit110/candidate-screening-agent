import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // OpenAI Configuration
  openaiApiKey: process.env.OPENAI_API_KEY,
  
  // Server Configuration
  port: parseInt(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Application Configuration
  screeningLookbackDays: parseInt(process.env.SCREENING_LOOKBACK_DAYS) || 7,
  maxResumeSizeMb: parseInt(process.env.MAX_RESUME_SIZE_MB) || 5,
  candidatePoolSize: parseInt(process.env.CANDIDATE_POOL_SIZE) || 100,
  
  // Scoring Configuration
  scoring: {
    technicalWeight: parseFloat(process.env.TECHNICAL_WEIGHT) || 0.4,
    behavioralWeight: parseFloat(process.env.BEHAVIORAL_WEIGHT) || 0.3,
    experienceWeight: parseFloat(process.env.EXPERIENCE_WEIGHT) || 0.3,
    minPassingScore: parseInt(process.env.MIN_PASSING_SCORE) || 70
  }
};

// Validate required environment variables
const requiredEnvVars = ['OPENAI_API_KEY'];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Required environment variable ${envVar} is not set`);
  }
}
