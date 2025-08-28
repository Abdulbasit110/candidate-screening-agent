import { tool } from '@openai/agents';
import { z } from 'zod';
import { config } from '../config/environment.js';

// Resume Analysis Tool
export const analyzeResume = tool({
  name: 'analyze_resume',
  description: 'Analyze a candidate resume and extract key information including skills, experience, education, and work history',
  parameters: z.object({
    resumeText: z.string().describe('The text content of the resume'),
    jobRequirements: z.string().describe('The job requirements to match against')
  }),
  execute: async ({ resumeText, jobRequirements }) => {
    // Parse resume content and extract structured information
    const analysis = {
      skills: extractSkills(resumeText),
      experience: extractExperience(resumeText),
      education: extractEducation(resumeText),
      workHistory: extractWorkHistory(resumeText),
      keywordsMatch: calculateKeywordMatch(resumeText, jobRequirements),
      overallQuality: assessResumeQuality(resumeText)
    };
    
    return {
      success: true,
      analysis,
      summary: `Resume analyzed for ${analysis.skills.length} skills, ${analysis.experience.years} years experience, ${analysis.education.length} education entries`
    };
  }
});

// Score Calculation Tool
export const calculateCandidateScore = tool({
  name: 'calculate_candidate_score',
  description: 'Calculate an overall candidate score based on technical, behavioral, and experience factors',
  parameters: z.object({
    technicalScore: z.number().min(0).max(100).describe('Technical assessment score (0-100)'),
    behavioralScore: z.number().min(0).max(100).describe('Behavioral assessment score (0-100)'),
    experienceScore: z.number().min(0).max(100).describe('Experience relevance score (0-100)')
  }),
  execute: async ({ technicalScore, behavioralScore, experienceScore }) => {
    const weights = config.scoring;
    
    const overallScore = (
      technicalScore * weights.technicalWeight +
      behavioralScore * weights.behavioralWeight +
      experienceScore * weights.experienceWeight
    );
    
    const recommendation = overallScore >= config.scoring.minPassingScore ? 'RECOMMEND' : 'REJECT';
    const confidence = calculateConfidence(technicalScore, behavioralScore, experienceScore);
    
    return {
      overallScore: Math.round(overallScore * 100) / 100,
      recommendation,
      confidence,
      breakdown: {
        technical: { score: technicalScore, weight: weights.technicalWeight },
        behavioral: { score: behavioralScore, weight: weights.behavioralWeight },
        experience: { score: experienceScore, weight: weights.experienceWeight }
      },
      reasoning: generateScoreReasoning(technicalScore, behavioralScore, experienceScore, overallScore)
    };
  }
});

// Job Matching Tool
export const matchJobRequirements = tool({
  name: 'match_job_requirements',
  description: 'Match candidate profile against specific job requirements and identify gaps',
  parameters: z.object({
    candidateProfile: z.object({
      skills: z.array(z.string()),
      experience: z.object({
        years: z.number(),
        domains: z.array(z.string())
      }),
      education: z.array(z.string())
    }).describe('Candidate profile data'),
    jobRequirements: z.object({
      requiredSkills: z.array(z.string()),
      preferredSkills: z.array(z.string()),
      minExperience: z.number(),
      requiredEducation: z.array(z.string())
    }).describe('Job requirements to match against')
  }),
  execute: async ({ candidateProfile, jobRequirements }) => {
    const skillsMatch = calculateSkillsMatch(candidateProfile.skills, jobRequirements);
    const experienceMatch = calculateExperienceMatch(candidateProfile.experience, jobRequirements);
    const educationMatch = calculateEducationMatch(candidateProfile.education, jobRequirements);
    
    const overallMatch = (skillsMatch.percentage + experienceMatch.percentage + educationMatch.percentage) / 3;
    
    return {
      overallMatchPercentage: Math.round(overallMatch * 100) / 100,
      skillsMatch,
      experienceMatch,
      educationMatch,
      gaps: identifyGaps(candidateProfile, jobRequirements),
      strengths: identifyStrengths(candidateProfile, jobRequirements)
    };
  }
});

// Interview Questions Generator Tool
export const generateInterviewQuestions = tool({
  name: 'generate_interview_questions',
  description: 'Generate tailored interview questions based on candidate profile and job requirements',
  parameters: z.object({
    candidateProfile: z.string().describe('Summary of candidate profile'),
    jobRole: z.string().describe('The job role/position'),
    questionType: z.enum(['technical', 'behavioral', 'situational', 'mixed']).describe('Type of questions to generate')
  }),
  execute: async ({ candidateProfile, jobRole, questionType }) => {
    const questions = await generateQuestionsByType(candidateProfile, jobRole, questionType);
    
    return {
      questions,
      questionType,
      totalQuestions: questions.length,
      estimatedDuration: questions.length * 5, // 5 minutes per question
      difficulty: assessQuestionDifficulty(questions)
    };
  }
});

// Candidate Ranking Tool
export const rankCandidates = tool({
  name: 'rank_candidates',
  description: 'Rank multiple candidates based on their scores and fit for the position',
  parameters: z.object({
    candidates: z.array(z.object({
      id: z.string(),
      name: z.string(),
      overallScore: z.number(),
      technicalScore: z.number(),
      behavioralScore: z.number(),
      experienceScore: z.number()
    })).describe('Array of candidate data to rank'),
    jobPriorities: z.object({
      technical: z.number().min(0).max(1),
      behavioral: z.number().min(0).max(1),
      experience: z.number().min(0).max(1)
    }).describe('Priority weights for this specific job')
  }),
  execute: async ({ candidates, jobPriorities }) => {
    const rankedCandidates = candidates
      .map(candidate => ({
        ...candidate,
        weightedScore: calculateWeightedScore(candidate, jobPriorities),
        rank: 0
      }))
      .sort((a, b) => b.weightedScore - a.weightedScore)
      .map((candidate, index) => ({
        ...candidate,
        rank: index + 1
      }));
    
    return {
      rankedCandidates,
      totalCandidates: candidates.length,
      topPercentile: rankedCandidates.slice(0, Math.ceil(candidates.length * 0.1)),
      recommendations: generateRankingRecommendations(rankedCandidates)
    };
  }
});

// Helper functions
function extractSkills(resumeText) {
  // Simple skill extraction - in production, use more sophisticated NLP
  const commonSkills = [
    'JavaScript', 'Python', 'Java', 'React', 'Node.js', 'SQL', 'AWS', 'Docker',
    'Kubernetes', 'Machine Learning', 'Data Analysis', 'Project Management',
    'Agile', 'Scrum', 'Leadership', 'Communication'
  ];
  
  return commonSkills.filter(skill => 
    resumeText.toLowerCase().includes(skill.toLowerCase())
  );
}

function extractExperience(resumeText) {
  // Extract years of experience using regex patterns
  const experiencePatterns = [
    /(\d+)\+?\s*years?\s*(?:of\s*)?experience/i,
    /(\d+)\+?\s*yrs?\s*experience/i,
    /experience[:\s]*(\d+)\+?\s*years?/i
  ];
  
  let years = 0;
  for (const pattern of experiencePatterns) {
    const match = resumeText.match(pattern);
    if (match) {
      years = Math.max(years, parseInt(match[1]));
    }
  }
  
  return { years, level: categorizeExperienceLevel(years) };
}

function extractEducation(resumeText) {
  const educationKeywords = ['Bachelor', 'Master', 'PhD', 'Degree', 'University', 'College'];
  const educationEntries = [];
  
  for (const keyword of educationKeywords) {
    if (resumeText.toLowerCase().includes(keyword.toLowerCase())) {
      educationEntries.push(keyword);
    }
  }
  
  return [...new Set(educationEntries)];
}

function extractWorkHistory(resumeText) {
  // Simple work history extraction
  const lines = resumeText.split('\n');
  const workHistory = [];
  
  for (const line of lines) {
    if (line.match(/\d{4}\s*-\s*(\d{4}|present|current)/i)) {
      workHistory.push(line.trim());
    }
  }
  
  return workHistory;
}

function calculateKeywordMatch(resumeText, jobRequirements) {
  const jobKeywords = jobRequirements.toLowerCase().split(/\s+/);
  const resumeWords = resumeText.toLowerCase().split(/\s+/);
  
  const matches = jobKeywords.filter(keyword => 
    resumeWords.some(word => word.includes(keyword))
  );
  
  return {
    matchedKeywords: matches,
    matchPercentage: (matches.length / jobKeywords.length) * 100
  };
}

function assessResumeQuality(resumeText) {
  let score = 50; // Base score
  
  // Length check
  if (resumeText.length > 1000) score += 10;
  if (resumeText.length > 2000) score += 10;
  
  // Structure indicators
  if (resumeText.includes('Experience') || resumeText.includes('Work History')) score += 10;
  if (resumeText.includes('Education')) score += 10;
  if (resumeText.includes('Skills')) score += 10;
  
  // Contact information
  if (resumeText.match(/@/)) score += 5; // Email
  if (resumeText.match(/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/)) score += 5; // Phone
  
  return Math.min(score, 100);
}

function calculateConfidence(technical, behavioral, experience) {
  const variance = Math.pow(technical - behavioral, 2) + 
                   Math.pow(behavioral - experience, 2) + 
                   Math.pow(experience - technical, 2);
  
  const consistency = Math.max(0, 100 - variance / 100);
  return Math.round(consistency * 100) / 100;
}

function generateScoreReasoning(technical, behavioral, experience, overall) {
  const reasons = [];
  
  if (technical >= 80) reasons.push("Strong technical capabilities");
  else if (technical < 60) reasons.push("Technical skills need improvement");
  
  if (behavioral >= 80) reasons.push("Excellent interpersonal skills");
  else if (behavioral < 60) reasons.push("Behavioral aspects need attention");
  
  if (experience >= 80) reasons.push("Highly relevant experience");
  else if (experience < 60) reasons.push("Limited relevant experience");
  
  if (overall >= config.scoring.minPassingScore) {
    reasons.push("Meets minimum requirements for recommendation");
  } else {
    reasons.push("Does not meet minimum passing criteria");
  }
  
  return reasons.join('; ');
}

function calculateSkillsMatch(candidateSkills, jobRequirements) {
  const requiredMatches = jobRequirements.requiredSkills.filter(skill =>
    candidateSkills.some(candidateSkill => 
      candidateSkill.toLowerCase().includes(skill.toLowerCase())
    )
  );
  
  const preferredMatches = jobRequirements.preferredSkills.filter(skill =>
    candidateSkills.some(candidateSkill => 
      candidateSkill.toLowerCase().includes(skill.toLowerCase())
    )
  );
  
  const requiredPercentage = (requiredMatches.length / jobRequirements.requiredSkills.length) * 100;
  const preferredPercentage = (preferredMatches.length / jobRequirements.preferredSkills.length) * 100;
  
  return {
    percentage: (requiredPercentage * 0.7 + preferredPercentage * 0.3),
    requiredMatches,
    preferredMatches,
    requiredPercentage,
    preferredPercentage
  };
}

function calculateExperienceMatch(candidateExperience, jobRequirements) {
  const experienceScore = candidateExperience.years >= jobRequirements.minExperience ? 100 : 
    (candidateExperience.years / jobRequirements.minExperience) * 100;
  
  return {
    percentage: Math.min(experienceScore, 100),
    candidateYears: candidateExperience.years,
    requiredYears: jobRequirements.minExperience,
    meetsRequirement: candidateExperience.years >= jobRequirements.minExperience
  };
}

function calculateEducationMatch(candidateEducation, jobRequirements) {
  const matches = jobRequirements.requiredEducation.filter(reqEd =>
    candidateEducation.some(candEd => 
      candEd.toLowerCase().includes(reqEd.toLowerCase())
    )
  );
  
  return {
    percentage: (matches.length / jobRequirements.requiredEducation.length) * 100,
    matches,
    meetsRequirement: matches.length > 0
  };
}

function identifyGaps(candidateProfile, jobRequirements) {
  const skillGaps = jobRequirements.requiredSkills.filter(skill =>
    !candidateProfile.skills.some(candidateSkill => 
      candidateSkill.toLowerCase().includes(skill.toLowerCase())
    )
  );
  
  const experienceGap = Math.max(0, jobRequirements.minExperience - candidateProfile.experience.years);
  
  return {
    skills: skillGaps,
    experience: experienceGap,
    education: jobRequirements.requiredEducation.filter(reqEd =>
      !candidateProfile.education.some(candEd => 
        candEd.toLowerCase().includes(reqEd.toLowerCase())
      )
    )
  };
}

function identifyStrengths(candidateProfile, jobRequirements) {
  const skillStrengths = candidateProfile.skills.filter(skill =>
    jobRequirements.requiredSkills.some(reqSkill => 
      skill.toLowerCase().includes(reqSkill.toLowerCase())
    ) || jobRequirements.preferredSkills.some(prefSkill => 
      skill.toLowerCase().includes(prefSkill.toLowerCase())
    )
  );
  
  return {
    skills: skillStrengths,
    experienceAdvantage: Math.max(0, candidateProfile.experience.years - jobRequirements.minExperience),
    educationAdvantage: candidateProfile.education.length > jobRequirements.requiredEducation.length
  };
}

async function generateQuestionsByType(candidateProfile, jobRole, questionType) {
  // In a real implementation, this could use the OpenAI API directly or predefined templates
  const questionTemplates = {
    technical: [
      `Given your experience with ${jobRole}, how would you approach...?`,
      `Describe a challenging technical problem you solved in your previous role.`,
      `How do you stay updated with the latest technologies in your field?`
    ],
    behavioral: [
      `Tell me about a time when you had to work with a difficult team member.`,
      `Describe a situation where you had to meet a tight deadline.`,
      `How do you handle constructive criticism?`
    ],
    situational: [
      `If you were given a project with unclear requirements, how would you proceed?`,
      `How would you prioritize tasks when everything seems urgent?`,
      `What would you do if you disagreed with your manager's decision?`
    ]
  };
  
  if (questionType === 'mixed') {
    return [
      ...questionTemplates.technical.slice(0, 2),
      ...questionTemplates.behavioral.slice(0, 2),
      ...questionTemplates.situational.slice(0, 1)
    ];
  }
  
  return questionTemplates[questionType] || questionTemplates.technical;
}

function assessQuestionDifficulty(questions) {
  // Simple difficulty assessment based on question complexity
  const avgLength = questions.reduce((sum, q) => sum + q.length, 0) / questions.length;
  
  if (avgLength > 100) return 'High';
  if (avgLength > 60) return 'Medium';
  return 'Low';
}

function calculateWeightedScore(candidate, jobPriorities) {
  return (
    candidate.technicalScore * jobPriorities.technical +
    candidate.behavioralScore * jobPriorities.behavioral +
    candidate.experienceScore * jobPriorities.experience
  );
}

function generateRankingRecommendations(rankedCandidates) {
  const recommendations = [];
  
  if (rankedCandidates.length > 0) {
    recommendations.push(`Top candidate: ${rankedCandidates[0].name} with weighted score ${rankedCandidates[0].weightedScore.toFixed(2)}`);
  }
  
  const topTier = rankedCandidates.filter(c => c.weightedScore >= 80);
  if (topTier.length > 0) {
    recommendations.push(`${topTier.length} candidates in top tier (80+ score)`);
  }
  
  const needsImprovement = rankedCandidates.filter(c => c.weightedScore < 60);
  if (needsImprovement.length > 0) {
    recommendations.push(`${needsImprovement.length} candidates may need additional screening`);
  }
  
  return recommendations;
}

function categorizeExperienceLevel(years) {
  if (years < 2) return 'Junior';
  if (years < 5) return 'Mid-level';
  if (years < 10) return 'Senior';
  return 'Expert';
}
