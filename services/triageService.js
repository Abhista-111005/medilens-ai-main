const NORMAL_RANGES = {
  hemoglobin: { min: 13, max: 17, keywords: ["hemoglobin", "haemoglobin", "hb"] },
  wbc: { min: 4000, max: 11000, keywords: ["wbc", "white blood cell"] },
  platelets: { min: 150000, max: 450000, keywords: ["platelet"] },
  glucose: { min: 70, max: 140, keywords: ["glucose", "blood sugar"] },
};

const ISSUE_RULES = {
  hemoglobin: {
    label: "Hemoglobin",
    issue: "Possible Anemia",
    evaluate: (value) => value < 12,
    action: "Increase iron-rich foods (spinach, dates, jaggery)"
  },
  wbc: {
    label: "WBC",
    issue: "Possible Infection",
    evaluate: (value) => value > 11000,
    action: "Monitor for signs of infection; consult doctor if symptomatic"
  },
  platelets: {
    label: "Platelets",
    issue: "Low Platelet Count",
    evaluate: (value) => value < 150000,
    action: "Avoid activities that may cause bleeding; consult doctor"
  },
  glucose: {
    label: "Glucose",
    issue: "High Blood Sugar",
    evaluate: (value) => value > 140,
    action: "Reduce sugar intake and monitor blood sugar levels"
  },
};

const parseNumericValue = (rawValue) => {
  if (!rawValue) return null;
  const normalizedValue = String(rawValue).replace(/,/g, "").replace(/[^\d.]/g, "").trim();
  const parsedValue = Number.parseFloat(normalizedValue);
  return Number.isFinite(parsedValue) ? parsedValue : null;
};

const getRiskLevel = (severityScore) => {
  if (severityScore >= 4) return "HIGH";
  if (severityScore >= 2) return "MEDIUM";
  return "LOW";
};

/**
 * Triage engine based on structured JSON data.
 * @param {Object} structuredData The JSON object containing patient, doctor, tests, remarks
 */
const triageReport = (structuredData = {}) => {
  const tests = structuredData.tests || [];
  const remarks = (structuredData.remarks || "").toLowerCase();

  let severityScore = 0;
  const issues = [];
  const actions = [];
  let testsFound = 0;

  // Process known test parameters for specific rules and actions
  for (const test of tests) {
    const testName = (test.name || "").toLowerCase();
    const rawValue = test.value;
    const value = parseNumericValue(rawValue);

    if (value === null) continue;
    testsFound++;

    // Find if this test matches any of our known parameters
    for (const [key, range] of Object.entries(NORMAL_RANGES)) {
      if (range.keywords.some(kw => testName.includes(kw))) {
        const rule = ISSUE_RULES[key];
        if (rule && rule.evaluate(value)) {
          severityScore += 2;
          // Use normal range from structured data if available, else fallback to hardcoded
          const displayRange = test.normalRange || `${range.min}-${range.max}`;
          issues.push(`${rule.label}: ${rawValue} ❌ (Normal: ${displayRange})`);
          if (rule.action && !actions.includes(rule.action)) {
            actions.push(rule.action);
          }
        } else if (value < range.min || value > range.max) {
          // It's outside normal range but doesn't hit the specific 'evaluate' threshold, 
          // still mark as an issue with lower severity
          severityScore += 1;
          const displayRange = test.normalRange || `${range.min}-${range.max}`;
          issues.push(`${rule.label}: ${rawValue} ⚠️ (Normal: ${displayRange})`);
        }
      }
    }
  }

  // Also check remarks for critical keywords
  if (remarks.includes("ulcer")) {
    issues.push("Detected ulcer mentioned in remarks");
    severityScore += 2;
  }
  if (remarks.includes("blood clot")) {
    issues.push("Blood clot detected in remarks");
    severityScore += 2;
  }
  if (remarks.includes("no evidence of malignancy")) {
    severityScore -= 1;
  }

  const riskLevel = getRiskLevel(severityScore);
  const priority = riskLevel === "HIGH" ? "CRITICAL" : riskLevel === "MEDIUM" ? "MODERATE" : "SAFE";
  
  if (riskLevel === "HIGH") {
    actions.push("Consult doctor immediately");
  } else if (riskLevel === "MEDIUM") {
    actions.push("Consult doctor within a few days");
  } else if (actions.length === 0) {
    actions.push("Maintain healthy lifestyle");
  }

  const confidence = testsFound >= 2 ? "85%" : "60%";

  if (issues.length === 0) {
    return {
      riskLevel: "LOW",
      priority: "SAFE",
      severityScore: 0,
      reason: "No major abnormalities detected",
      issues: [],
      actions: ["Maintain healthy lifestyle"],
      confidence: "70%",
    };
  }

  return {
    riskLevel,
    priority,
    severityScore,
    reason: issues.join(", "),
    issues,
    actions,
    confidence,
  };
};

module.exports = {
  triageReport,
};
