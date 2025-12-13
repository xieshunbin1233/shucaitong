import { GoogleGenAI } from "@google/genai";
import { ProcurementRecord, Product, Farmer } from "../types";

export const generateInsights = async (
  records: ProcurementRecord[],
  products: Product[],
  farmers: Farmer[]
): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key is missing. Please configure the environment.";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Prepare a summary context for the AI
  const summaryData = {
    totalRecords: records.length,
    totalWeight: records.reduce((sum, r) => sum + r.netWeight, 0),
    farmersCount: farmers.length,
    productsCount: products.length,
    recentTransactions: records.slice(-5).map(r => ({
      product: products.find(p => p.id === r.productId)?.name,
      weight: r.netWeight,
      grade: r.qualityGrade,
      date: new Date(r.createdAt).toLocaleDateString()
    }))
  };

  const prompt = `
    You are an assistant for a vegetable wholesaler. 
    Here is a summary of the current data:
    ${JSON.stringify(summaryData, null, 2)}

    Please provide a concise, 3-bullet point executive summary of the recent procurement activity. 
    Focus on volume, variety, and any potential anomalies. 
    Keep it professional and helpful for a business owner.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No insights generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Failed to generate insights at this time.";
  }
};