const getColor = (score) => {
  if (score >= 80) return "#1a7f37";
  if (score >= 50) return "#b98900";
  return "#c53030";
};

const CompatibilityBadge = ({ score, explanation, source }) => {
  if (score === null || score === undefined) return null;
  return (
    <div className="compat-badge" style={{ borderColor: getColor(score) }}>
      <div className="compat-score" style={{ color: getColor(score) }}>
        {score}<span className="compat-max">/100</span>
      </div>
      <div className="compat-details">
        <div className="compat-explanation">{explanation}</div>
        <div className="compat-source">{source === "llm" ? "AI-scored" : "Rule-based estimate"}</div>
      </div>
    </div>
  );
};

export default CompatibilityBadge;
