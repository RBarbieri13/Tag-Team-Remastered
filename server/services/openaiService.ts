import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export interface ContentAnalysis {
  name: string;
  category: string;
  subCategory: string;
  description: string;
  company: string;
  tags: string[];
}

export interface VideoSummary {
  title: string;
  summary: string;
  keywords: string[];
}

export async function analyzeWebContent(url: string, content: string): Promise<ContentAnalysis> {
  try {
    const prompt = `
    Analyze the following web page content and URL to extract structured information.
    
    URL: ${url}
    Content: ${content.substring(0, 2000)}...
    
    Extract and return the following information in JSON format:
    {
      "name": "Clear, descriptive name for this resource",
      "category": "Main category (AI Tools, Programming, Articles, News, etc.)",
      "subCategory": "More specific subcategory",
      "description": "Concise description of what this resource is and what it does",
      "company": "Company or organization behind this resource",
      "tags": ["relevant", "keywords", "and", "tags"]
    }
    
    Guidelines:
    - Name should be the actual product/service/article name
    - Category should be one of: AI Tools, Programming, Articles, News, Research, Documentation, or similar
    - Description should be 1-2 sentences explaining the resource
    - Company should be the organization behind it (extract from URL if needed)
    - Tags should be relevant keywords (3-8 tags)
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert content analyst. Extract structured information from web content and respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      name: result.name || "Unknown Resource",
      category: result.category || "Other",
      subCategory: result.subCategory || "",
      description: result.description || "",
      company: result.company || "",
      tags: result.tags || []
    };
  } catch (error) {
    console.error("Error analyzing content with OpenAI:", error);
    // Return fallback analysis
    return {
      name: "Web Resource",
      category: "Other",
      subCategory: "",
      description: "Unable to analyze content automatically",
      company: extractCompanyFromUrl(url),
      tags: ["web", "resource"]
    };
  }
}

export async function summarizeYouTubeVideo(title: string, transcript: string): Promise<VideoSummary> {
  try {
    const prompt = `
    Analyze the following YouTube video title and transcript to create a summary and extract keywords.
    
    Title: ${title}
    Transcript: ${transcript.substring(0, 3000)}...
    
    Return the following information in JSON format:
    {
      "title": "Clean version of the video title",
      "summary": "Concise 2-3 sentence summary of the video content",
      "keywords": ["relevant", "keywords", "from", "video"]
    }
    
    Guidelines:
    - Title should be cleaned up (remove excessive caps, weird characters)
    - Summary should capture the main points and value of the video
    - Keywords should be relevant topics, concepts, or technologies mentioned (5-10 keywords)
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert video content analyst. Create concise summaries and extract relevant keywords from video content. Respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      title: result.title || title,
      summary: result.summary || "Video content summary unavailable",
      keywords: result.keywords || []
    };
  } catch (error) {
    console.error("Error summarizing video with OpenAI:", error);
    return {
      title: title,
      summary: "Unable to generate summary automatically",
      keywords: ["video", "content"]
    };
  }
}

export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-ada-002",
      input: text,
    });

    return response.data[0].embedding;
  } catch (error) {
    console.error("Error generating embedding:", error);
    return [];
  }
}

function extractCompanyFromUrl(url: string): string {
  try {
    const domain = new URL(url).hostname;
    const parts = domain.split('.');
    const company = parts[parts.length - 2]; // Get the main domain part
    return company.charAt(0).toUpperCase() + company.slice(1);
  } catch {
    return "";
  }
}
