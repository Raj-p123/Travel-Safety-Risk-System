const healthService = require('./healthService');

const getHealthRisk = async ({ city, country }) => {
  const healthAdvisory = await healthService.getHealthAdvisory({
    city,
    country
  });

  return healthService.toRiskCategory(healthAdvisory);
};

module.exports = {
  getHealthRisk
};
