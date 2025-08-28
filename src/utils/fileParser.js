// import pdf from 'pdf-parse'; // Temporarily disabled due to startup issues

export async function parseResumeFile(file) {
  try {
    let text = '';
    
    switch (file.mimetype) {
      case 'application/pdf':
        // Temporarily disabled PDF parsing - will be implemented later
        throw new Error('PDF parsing temporarily unavailable. Please use TXT files for now.');
        break;
        
      case 'text/plain':
        text = file.buffer.toString('utf-8');
        break;
        
      case 'application/msword':
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        // For production, you might want to use a library like mammoth for DOCX parsing
        throw new Error('Word document parsing not implemented yet. Please use PDF or TXT files.');
        
      default:
        throw new Error(`Unsupported file type: ${file.mimetype}`);
    }
    
    if (!text || text.trim().length === 0) {
      throw new Error('No text content found in the file');
    }
    
    return {
      text: text.trim(),
      filename: file.originalname,
      size: file.size,
      type: file.mimetype
    };
    
  } catch (error) {
    throw new Error(`Failed to parse resume file: ${error.message}`);
  }
}

export function validateResumeText(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Resume text is required and must be a string');
  }
  
  if (text.trim().length < 50) {
    throw new Error('Resume text is too short. Minimum 50 characters required.');
  }
  
  if (text.length > 50000) {
    throw new Error('Resume text is too long. Maximum 50,000 characters allowed.');
  }
  
  return true;
}

export function sanitizeInput(input) {
  if (typeof input !== 'string') {
    return input;
  }
  
  // Remove potential XSS and injection attempts
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}
