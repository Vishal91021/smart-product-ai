import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY must be set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ProductAnalysis {
  productName: string;
  category: string;
  description: string;
  confidenceScore: number;
}

export async function analyzeProductImage(
  imageBase64: string,
  mimeType: string,
): Promise<ProductAnalysis> {
  const prompt = `You are a product analysis AI. Analyze this product image and return a JSON object with exactly these fields:
- productName: a concise, marketable product name (string)
- category: the product category, one of: Electronics, Clothing, Food & Beverage, Home & Garden, Beauty & Personal Care, Sports & Outdoors, Toys & Games, Books & Media, Automotive, Health & Wellness, Office Supplies, Pet Supplies, Jewelry & Accessories, Other (string)
- description: a compelling product description suitable for a marketplace listing, 2-4 sentences (string)
- confidenceScore: your confidence in the analysis from 0.0 to 1.0 (number)

Respond with ONLY valid JSON, no markdown, no code blocks.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: prompt },
        ],
      },
    ],
    config: { maxOutputTokens: 8192 },
  });

  const text = response.text ?? "";
  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  let parsed: ProductAnalysis;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Failed to parse AI response: ${text}`);
  }

  return {
    productName: String(parsed.productName || "Unknown Product"),
    category: String(parsed.category || "Other"),
    description: String(parsed.description || ""),
    confidenceScore: Math.min(1, Math.max(0, Number(parsed.confidenceScore) || 0.5)),
  };
}
