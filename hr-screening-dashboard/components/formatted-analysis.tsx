"use client"

interface FormattedAnalysisProps {
  content: string
}

export function FormattedAnalysis({ content }: FormattedAnalysisProps) {
  // Simple markdown-like formatting without external dependencies
  const formatContent = (text: string) => {
    // Split into lines for processing
    const lines = text.split('\n')
    const formatted: React.ReactNode[] = []
    
    lines.forEach((line, index) => {
      const trimmedLine = line.trim()
      
      // Skip empty lines
      if (!trimmedLine) {
        formatted.push(<br key={`br-${index}`} />)
        return
      }
      
      // Headers (### ## #)
      if (trimmedLine.startsWith('### ')) {
        formatted.push(
          <h3 key={index} className="text-lg font-semibold text-blue-700 mt-4 mb-2">
            {trimmedLine.replace('### ', '')}
          </h3>
        )
      } else if (trimmedLine.startsWith('## ')) {
        formatted.push(
          <h2 key={index} className="text-xl font-bold text-green-700 mt-6 mb-3">
            {trimmedLine.replace('## ', '')}
          </h2>
        )
      } else if (trimmedLine.startsWith('# ')) {
        formatted.push(
          <h1 key={index} className="text-2xl font-bold text-foreground mt-6 mb-4">
            {trimmedLine.replace('# ', '')}
          </h1>
        )
      }
      // Bold text (**text**)
      else if (trimmedLine.includes('**')) {
        const parts = trimmedLine.split('**')
        const formattedParts = parts.map((part, partIndex) => 
          partIndex % 2 === 1 ? <strong key={partIndex} className="font-semibold text-blue-600">{part}</strong> : part
        )
        formatted.push(
          <p key={index} className="mb-2 text-sm leading-relaxed">
            {formattedParts}
          </p>
        )
      }
      // List items (- or 1. 2. etc)
      else if (trimmedLine.match(/^[\d]+\.\s/) || trimmedLine.startsWith('- ')) {
        const isNumbered = trimmedLine.match(/^[\d]+\.\s/)
        const content = isNumbered 
          ? trimmedLine.replace(/^[\d]+\.\s/, '')
          : trimmedLine.replace(/^-\s/, '')
        
        formatted.push(
          <div key={index} className="flex items-start gap-2 mb-1 ml-4">
            <span className="text-blue-500 font-medium min-w-[20px]">
              {isNumbered ? trimmedLine.match(/^[\d]+/)?.[0] + '.' : '•'}
            </span>
            <span className="text-sm">{content}</span>
          </div>
        )
      }
      // Score lines (Score: XX/100)
      else if (trimmedLine.includes('Score:') || trimmedLine.includes('/100')) {
        formatted.push(
          <div key={index} className="bg-blue-50 border-l-4 border-blue-400 p-3 my-2 rounded-r">
            <p className="text-sm font-medium text-blue-800">{trimmedLine}</p>
          </div>
        )
      }
      // Recommendation lines
      else if (trimmedLine.toLowerCase().includes('recommend')) {
        const isReject = trimmedLine.toLowerCase().includes('reject')
        formatted.push(
          <div key={index} className={`border-l-4 p-3 my-2 rounded-r ${
            isReject 
              ? 'bg-red-50 border-red-400 text-red-800'
              : 'bg-green-50 border-green-400 text-green-800'
          }`}>
            <p className="text-sm font-medium">{trimmedLine}</p>
          </div>
        )
      }
      // Special sections with indentation (starts with spaces)
      else if (line.startsWith('   - ') || line.startsWith('     ')) {
        formatted.push(
          <div key={index} className="ml-6 mb-1">
            <span className="text-sm text-gray-600">{trimmedLine.replace(/^-\s*/, '• ')}</span>
          </div>
        )
      }
      // Regular paragraphs
      else {
        formatted.push(
          <p key={index} className="mb-2 text-sm leading-relaxed text-gray-700">
            {trimmedLine}
          </p>
        )
      }
    })
    
    return formatted
  }

  return (
    <div className="prose prose-sm max-w-none">
      {formatContent(content)}
    </div>
  )
}
