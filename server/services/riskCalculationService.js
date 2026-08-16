const CATEGORY_WEIGHTS = {
  weatherRisk: 30,
  airQualityRisk: 20,
  politicalRisk: 30,
  healthRisk: 10,
  disasterRisk: 10
};

const getRiskLevel = (score) => {
  if (score <= 30) {
    return 'LOW';
  }

  if (score <= 60) {
    return 'MODERATE';
  }

  return 'HIGH';
};

const clampScore = (score) => Math.min(100, Math.max(0, Math.round(score)));

const calculateOverallRisk = (categories) => {
  const availableEntries = Object.entries(categories).filter(
    ([, category]) => category?.available && typeof category.score === 'number'
  );

  if (availableEntries.length === 0) {
    return {
      overallScore: null,
      overallRiskLevel: 'UNAVAILABLE',
      unavailableCategories: Object.keys(categories)
    };
  }

  const availableWeight = availableEntries.reduce(
    (total, [key]) => total + CATEGORY_WEIGHTS[key],
    0
  );

  const weightedScore = availableEntries.reduce((total, [key, category]) => {
    const normalizedWeight = CATEGORY_WEIGHTS[key] / availableWeight;
    return total + category.score * normalizedWeight;
  }, 0);

  const overallScore = clampScore(weightedScore);

  return {
    overallScore,
    overallRiskLevel: getRiskLevel(overallScore),
    unavailableCategories: Object.entries(categories)
      .filter(([, category]) => !category?.available)
      .map(([key]) => key)
  };
};

module.exports = {
  calculateOverallRisk,
  clampScore,
  getRiskLevel
};
