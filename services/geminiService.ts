
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeBookCover = async (base64Image: string) => {
  // We use the vision model with specific instructions to search global libraries
  // including Amazon, Google Books, and Open Library for maximum accuracy and speed.
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        {
          text: "Identify this book cover. Use Google Search to cross-reference Amazon, Google Books, and global library databases. Extract precise metadata for this specific edition: Title, Author, Primary Genre, a concise Description, Total Page Count, and a direct URL to a preview or purchase page (e.g., Amazon/Google Play). Return strictly JSON.",
        },
      ],
    },
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          author: { type: Type.STRING },
          genre: { type: Type.STRING },
          description: { type: Type.STRING },
          total_pages: { type: Type.NUMBER },
          preview_link: { type: Type.STRING },
        },
        required: ["title", "author", "genre", "description", "total_pages"],
      },
    },
  });

  return JSON.parse(response.text || '{}');
};

export const getVibeSuggestions = async (recentGenres: string[], recentTitles: string[]) => {
  const prompt = `Find 3 trending books similar to: ${recentTitles.join(', ')}. Focus on ${recentGenres.join('/')} vibes. Search Amazon and Google for current bestsellers. Provide title, author, a brief reason why, and a web link. Format as JSON array.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            blurb: { type: Type.STRING },
            link: { type: Type.STRING },
          },
          required: ["title", "author", "blurb", "link"]
        }
      }
    },
  });

  return JSON.parse(response.text || '[]');
};
