const axios = require("axios");

/**
 * Calls an OpenAI-compatible chat completions endpoint to score compatibility
 * between a tenant profile and a room listing.
 *
 * Prompt (per spec):
 * "Given this room listing: <listing> and this tenant profile: <profile>,
 *  compute a compatibility score from 0 to 100 based on budget and location match.
 *  Return JSON: { score: number, explanation: string }"
 *
 * Throws on any failure so the caller can fall back to rule-based scoring.
 */
const scoreWithLLM = async (listing, tenantProfile) => {
  if (!process.env.LLM_API_KEY || process.env.LLM_API_KEY === "your_llm_api_key_here") {
    throw new Error("LLM_API_KEY not configured");
  }

  const listingSummary = {
    title: listing.title,
    location: listing.location,
    rent: listing.rent,
    availableFrom: listing.availableFrom,
    roomType: listing.roomType,
    furnishingStatus: listing.furnishingStatus,
    description: listing.description,
  };

  const tenantSummary = {
    preferredLocation: tenantProfile.preferredLocation,
    budgetMin: tenantProfile.budgetMin,
    budgetMax: tenantProfile.budgetMax,
    moveInDate: tenantProfile.moveInDate,
    preferredRoomType: tenantProfile.preferredRoomType,
    lifestyleNotes: tenantProfile.lifestyleNotes,
  };

  const systemPrompt =
    "You are a compatibility scoring engine for a room rental platform. " +
    "You must respond with ONLY valid JSON, no markdown, no commentary. " +
    'Schema: { "score": number (0-100), "explanation": string (1-2 sentences) }';

  const userPrompt = `Given this room listing: ${JSON.stringify(
    listingSummary
  )} and this tenant profile: ${JSON.stringify(
    tenantSummary
  )}, compute a compatibility score from 0 to 100 based on budget and location match. Return JSON: { score: number, explanation: string }`;

  const response = await axios.post(
    process.env.LLM_API_URL,
    {
      model: process.env.LLM_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 300,
    },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.LLM_API_KEY}`,
      },
      timeout: 10000,
    }
  );

  const rawContent = response.data?.choices?.[0]?.message?.content;
  if (!rawContent) throw new Error("Empty LLM response");

  const cleaned = rawContent.replace(/```json/gi, "").replace(/```/g, "").trim();
  const parsed = JSON.parse(cleaned);

  if (typeof parsed.score !== "number" || parsed.score < 0 || parsed.score > 100) {
    throw new Error("LLM returned invalid score");
  }

  return {
    score: Math.round(parsed.score),
    explanation: parsed.explanation || "No explanation provided.",
    source: "llm",
  };
};

module.exports = { scoreWithLLM };
