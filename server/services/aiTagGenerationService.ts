import OpenAI from 'openai';

interface TagSuggestion {
  tag: string;
  confidence: number;
  category: 'ai' | 'topic' | 'domain' | 'skill' | 'tool';
  reasoning?: string;
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function generateSmartTags(
  content: string, 
  existingTags: string[] = [], 
  maxSuggestions: number = 15
): Promise<TagSuggestion[]> {
  try {
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert knowledge organizer. Analyze the provided content and suggest relevant tags for categorization. 

          Categories:
          - ai: AI/ML technologies, algorithms, models
          - topic: General subject matters, themes
          - domain: Professional fields, industries
          - skill: Abilities, competencies, techniques
          - tool: Software, platforms, applications

          Return tags as JSON array with this structure:
          {
            "suggestions": [
              {
                "tag": "machine-learning",
                "confidence": 0.95,
                "category": "ai",
                "reasoning": "Content discusses ML algorithms and training"
              }
            ]
          }

          Rules:
          - Suggest ${maxSuggestions} most relevant tags
          - Use lowercase, hyphenated format
          - Confidence between 0.6-1.0
          - Avoid existing tags: ${existingTags.join(', ')}
          - Focus on specific, actionable tags
          - Prioritize technical accuracy`
        },
        {
          role: "user",
          content: `Analyze this content and suggest relevant tags:\n\n${content.slice(0, 2000)}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const result = JSON.parse(response.choices[0].message.content || '{"suggestions": []}');
    
    // Filter out existing tags and validate structure
    const validSuggestions = (result.suggestions || [])
      .filter((suggestion: any) => 
        suggestion.tag && 
        suggestion.confidence >= 0.6 && 
        !existingTags.includes(suggestion.tag.toLowerCase())
      )
      .map((suggestion: any) => ({
        tag: suggestion.tag.toLowerCase(),
        confidence: Math.min(1.0, Math.max(0.6, suggestion.confidence)),
        category: validateCategory(suggestion.category),
        reasoning: suggestion.reasoning || ''
      }))
      .slice(0, maxSuggestions);

    return validSuggestions;

  } catch (error) {
    console.error('Error generating AI tags:', error);
    
    // Fallback to content-based tag extraction
    return generateFallbackTags(content, existingTags, maxSuggestions);
  }
}

function validateCategory(category: string): 'ai' | 'topic' | 'domain' | 'skill' | 'tool' {
  const validCategories = ['ai', 'topic', 'domain', 'skill', 'tool'];
  return validCategories.includes(category) ? category as any : 'topic';
}

function generateFallbackTags(
  content: string, 
  existingTags: string[], 
  maxSuggestions: number
): TagSuggestion[] {
  const commonTechTerms = [
    { pattern: /artificial intelligence|AI/gi, tag: 'artificial-intelligence', category: 'ai' as const },
    { pattern: /machine learning|ML/gi, tag: 'machine-learning', category: 'ai' as const },
    { pattern: /deep learning/gi, tag: 'deep-learning', category: 'ai' as const },
    { pattern: /neural network/gi, tag: 'neural-networks', category: 'ai' as const },
    { pattern: /natural language processing|NLP/gi, tag: 'nlp', category: 'ai' as const },
    { pattern: /computer vision/gi, tag: 'computer-vision', category: 'ai' as const },
    { pattern: /data science/gi, tag: 'data-science', category: 'domain' as const },
    { pattern: /python/gi, tag: 'python', category: 'tool' as const },
    { pattern: /javascript/gi, tag: 'javascript', category: 'tool' as const },
    { pattern: /react/gi, tag: 'react', category: 'tool' as const },
    { pattern: /typescript/gi, tag: 'typescript', category: 'tool' as const },
    { pattern: /web development/gi, tag: 'web-development', category: 'domain' as const },
    { pattern: /software development/gi, tag: 'software-development', category: 'domain' as const },
    { pattern: /programming/gi, tag: 'programming', category: 'skill' as const },
    { pattern: /algorithm/gi, tag: 'algorithms', category: 'topic' as const },
    { pattern: /database/gi, tag: 'database', category: 'tool' as const },
    { pattern: /automation/gi, tag: 'automation', category: 'topic' as const },
    { pattern: /cloud computing/gi, tag: 'cloud-computing', category: 'domain' as const },
    { pattern: /api/gi, tag: 'api', category: 'tool' as const },
    { pattern: /workflow/gi, tag: 'workflow', category: 'topic' as const }
  ];

  const suggestions: TagSuggestion[] = [];
  
  for (const term of commonTechTerms) {
    const matches = content.match(term.pattern);
    if (matches && matches.length > 0 && !existingTags.includes(term.tag)) {
      const confidence = Math.min(0.9, 0.6 + (matches.length * 0.1));
      suggestions.push({
        tag: term.tag,
        confidence,
        category: term.category,
        reasoning: `Found ${matches.length} reference(s) in content`
      });
    }
  }

  // Sort by confidence and return top suggestions
  return suggestions
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, maxSuggestions);
}