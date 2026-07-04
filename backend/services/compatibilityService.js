const { scoreWithLLM } = require("./llmService");

/**
 * Deterministic rule-based fallback scorer used when the LLM is unavailable
 * or returns an invalid response. Scores purely on budget and location match,
 * mirroring the LLM's stated criteria.
 */
const ruleBasedScore = (listing, tenantProfile) => {
  let score = 0;
  const reasons = [];

  // Budget match (up to 60 points)
  const { rent } = listing;
  const { budgetMin, budgetMax } = tenantProfile;
  if (rent >= budgetMin && rent <= budgetMax) {
    score += 60;
    reasons.push("rent falls within the tenant's budget range");
  } else {
    const nearestBound = rent < budgetMin ? budgetMin : budgetMax;
    const diff = Math.abs(rent - nearestBound);
    const tolerance = Math.max(budgetMax * 0.2, 1000);
    const proportion = Math.max(0, 1 - diff / tolerance);
    const partial = Math.round(60 * proportion);
    score += partial;
    reasons.push(
      partial > 0
        ? "rent is close to the tenant's budget range"
        : "rent is significantly outside the tenant's budget range"
    );
  }

  // Location match (up to 40 points)
  const listingLoc = (listing.location || "").toLowerCase().trim();
  const tenantLoc = (tenantProfile.preferredLocation || "").toLowerCase().trim();
  if (listingLoc && tenantLoc) {
    if (listingLoc === tenantLoc) {
      score += 40;
      reasons.push("location matches exactly");
    } else if (listingLoc.includes(tenantLoc) || tenantLoc.includes(listingLoc)) {
      score += 25;
      reasons.push("location partially matches");
    } else {
      reasons.push("location does not match preference");
    }
  }

  // Room type bonus (small nudge, capped so total stays within 100)
  if (
    tenantProfile.preferredRoomType &&
    tenantProfile.preferredRoomType !== "any" &&
    tenantProfile.preferredRoomType === listing.roomType
  ) {
    score = Math.min(100, score + 5);
    reasons.push("room type matches preference");
  }

  score = Math.max(0, Math.min(100, score));

  return {
    score,
    explanation: `Rule-based score: ${reasons.join("; ")}.`,
    source: "rule-based",
  };
};

/**
 * Computes a compatibility score, trying the LLM first and gracefully
 * falling back to the rule-based engine on any failure.
 */
const computeCompatibility = async (listing, tenantProfile) => {
  try {
    const result = await scoreWithLLM(listing, tenantProfile);
    return result;
  } catch (err) {
    console.warn(`LLM scoring failed, falling back to rule-based: ${err.message}`);
    return ruleBasedScore(listing, tenantProfile);
  }
};

module.exports = { computeCompatibility, ruleBasedScore };
