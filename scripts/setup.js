import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

console.log('🚀 Setting up Candidate Screening Agent...\n');

// Create .env file if it doesn't exist
const envPath = path.join(rootDir, '.env');
const envExamplePath = path.join(rootDir, 'env.example');

if (!fs.existsSync(envPath)) {
  if (fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('✅ Created .env file from example');
  } else {
    // Create basic .env file
    const envContent = `# OpenAI Configuration
OPENAI_API_KEY=sk-your-openai-api-key-here

# Server Configuration
PORT=3000
NODE_ENV=development

# Application Configuration
SCREENING_LOOKBACK_DAYS=7
MAX_RESUME_SIZE_MB=5
CANDIDATE_POOL_SIZE=100

# Scoring Configuration
TECHNICAL_WEIGHT=0.4
BEHAVIORAL_WEIGHT=0.3
EXPERIENCE_WEIGHT=0.3
MIN_PASSING_SCORE=70`;

    fs.writeFileSync(envPath, envContent);
    console.log('✅ Created .env file');
  }
} else {
  console.log('ℹ️  .env file already exists');
}

// Create logs directory
const logsDir = path.join(rootDir, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
  console.log('✅ Created logs directory');
}

// Create uploads directory (if needed for temporary files)
const uploadsDir = path.join(rootDir, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
  console.log('✅ Created uploads directory');
}

console.log('\n🎯 Setup complete! Next steps:');
console.log('1. Add your OpenAI API key to .env file');
console.log('2. Run: npm install');
console.log('3. Run: npm start or npm run dev');
console.log('4. Visit: http://localhost:3000');
console.log('\n📚 Documentation: http://localhost:3000/api/docs');
console.log('💡 Check README.md for detailed usage examples');
console.log('\nHappy screening! 🚀');
