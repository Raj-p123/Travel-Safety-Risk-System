const Destination = require('../models/Destination');
const HealthAlert = require('../models/HealthAlert');
const PoliticalAlert = require('../models/PoliticalAlert');
const RiskAlert = require('../models/RiskAlert');
const TravelTip = require('../models/TravelTip');
const WeatherAlert = require('../models/WeatherAlert');

const sampleDestinations = [
  {
    name: 'Tokyo',
    country: 'Japan',
    region: 'East Asia',
    description:
      'Major metropolitan destination with strong transport, healthcare, and emergency response infrastructure.',
    overallRiskScore: 28,
    riskLevel: 'Low',
    travelAdvice:
      'Travel is generally safe. Monitor typhoon updates during late summer and follow local earthquake preparedness guidance.',
    imageUrl:
      'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
    weatherSummary: '31°C · Cloudy',
    popularityScore: 95
  },
  {
    name: 'Reykjavik',
    country: 'Iceland',
    region: 'Northern Europe',
    description:
      'Compact capital city with low crime and reliable services, with weather and volcanic activity as the primary travel concerns.',
    overallRiskScore: 34,
    riskLevel: 'Low',
    travelAdvice:
      'Use official road and weather updates before excursions, especially in winter or when visiting volcanic areas.',
    imageUrl:
      'https://images.unsplash.com/photo-1504829857797-ddff29c27927?auto=format&fit=crop&w=900&q=80',
    weatherSummary: '9°C · Windy',
    popularityScore: 91
  },
  {
    name: 'Bangkok',
    country: 'Thailand',
    region: 'Southeast Asia',
    description:
      'High-volume travel hub with seasonal flooding, heat exposure, and localized civic disruption risks.',
    overallRiskScore: 57,
    riskLevel: 'Moderate',
    travelAdvice:
      'Stay hydrated, check flood-prone routes during monsoon season, and monitor official advisories for large gatherings.',
    imageUrl:
      'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=900&q=80',
    weatherSummary: '34°C · Rain',
    popularityScore: 88
  },
  {
    name: 'Lima',
    country: 'Peru',
    region: 'South America',
    description:
      'Coastal gateway with moderate crime exposure, periodic demonstrations, and earthquake preparedness considerations.',
    overallRiskScore: 63,
    riskLevel: 'Moderate',
    travelAdvice:
      'Use trusted transport, avoid protest areas, and confirm travel routes before onward trips to regional destinations.',
    imageUrl:
      'https://images.unsplash.com/photo-1531968455001-5c5272a41129?auto=format&fit=crop&w=900&q=80',
    weatherSummary: '20°C · Fog',
    popularityScore: 76
  },
  {
    name: 'Port-au-Prince',
    country: 'Haiti',
    region: 'Caribbean',
    description:
      'Destination currently affected by elevated security, infrastructure, and emergency access risks.',
    overallRiskScore: 86,
    riskLevel: 'High',
    travelAdvice:
      'Avoid non-essential travel in high-risk districts and follow government security advisories closely.',
    imageUrl:
      'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?auto=format&fit=crop&w=900&q=80',
    weatherSummary: '32°C · Storm watch',
    popularityScore: 42
  }
];

const sampleTravelTips = [
  {
    title: 'Weather check',
    message: 'Always check weather alerts before travelling.',
    category: 'Weather'
  },
  {
    title: 'Emergency readiness',
    message: 'Save local emergency numbers and embassy contacts before departure.',
    category: 'Emergency'
  },
  {
    title: 'Health planning',
    message: 'Carry required medication and review destination health advisories.',
    category: 'Health'
  }
];

const alertTemplates = {
  Tokyo: {
    weather: ['Seasonal Typhoon Watch', 'Moderate', 31, 'Heavy rain and strong wind bands may affect rail and airport schedules.'],
    health: ['Routine Travel Health', 'Low', 'Carry standard medications and confirm routine vaccinations.'],
    political: ['Stable Civic Environment', 'Low', 'Low risk of travel disruption from political activity.'],
    risk: [
      ['Natural Disaster', 'Earthquake Preparedness', 'Moderate', 'Japan remains seismically active. Know evacuation routes and hotel safety procedures.']
    ]
  },
  Reykjavik: {
    weather: ['Rapid Weather Change', 'Moderate', 9, 'Wind and visibility may change quickly outside the city.'],
    health: ['Low Communicable Disease Risk', 'Low', 'No special health measures beyond routine travel precautions.'],
    political: ['Stable Governance', 'Low', 'Political disruption risk remains low.'],
    risk: [
      ['Natural Disaster', 'Volcanic Activity Monitoring', 'Moderate', 'Check official notices before visiting volcanic zones or geothermal areas.']
    ]
  },
  Bangkok: {
    weather: ['Monsoon Flooding Advisory', 'Moderate', 34, 'Localized flooding can delay road travel during intense rain.'],
    health: ['Mosquito-Borne Illness Advisory', 'Moderate', 'Use insect repellent and choose accommodation with screens or air conditioning.'],
    political: ['Localized Demonstration Advisory', 'Moderate', 'Avoid large gatherings and allow extra travel time near government districts.'],
    risk: [
      ['Weather', 'Urban Flood Disruption', 'Moderate', 'Expect traffic and transit disruption after heavy rainfall.']
    ]
  },
  Lima: {
    weather: ['Coastal Fog and Visibility', 'Low', 20, 'Morning visibility can affect road and airport timing.'],
    health: ['Food and Water Precautions', 'Moderate', 'Use bottled water and choose well-reviewed food vendors.'],
    political: ['Demonstration Disruption Risk', 'Moderate', 'Protests may affect central routes and intercity travel corridors.'],
    risk: [
      ['Natural Disaster', 'Earthquake Readiness', 'Moderate', 'Review earthquake safety steps and keep essentials accessible.']
    ]
  },
  'Port-au-Prince': {
    weather: ['Tropical Storm Season', 'Moderate', 32, 'Storm systems can disrupt utilities and transport access.'],
    health: ['Healthcare Access Constraint', 'High', 'Medical access may be limited. Carry essential medication and insurance details.'],
    political: ['Security Instability Warning', 'High', 'Civil unrest and security incidents may affect movement with little notice.'],
    risk: [
      ['Political', 'Elevated Security Risk', 'High', 'Avoid high-risk areas and reassess essential travel plans.'],
      ['Natural Disaster', 'Hurricane Preparedness', 'Moderate', 'Confirm shelter plans and monitor storm alerts during hurricane season.']
    ]
  }
};

const ensureSampleData = async () => {
  const destinationCount = await Destination.countDocuments();

  if (destinationCount === 0) {
    const destinations = await Destination.insertMany(sampleDestinations);

    await Promise.all(
      destinations.map(async (destination) => {
        const template = alertTemplates[destination.name];

        await Promise.all([
          WeatherAlert.create({
            destination: destination._id,
            condition: template.weather[0],
            severity: template.weather[1],
            temperatureCelsius: template.weather[2],
            message: template.weather[3]
          }),
          HealthAlert.create({
            destination: destination._id,
            diseaseRisk: template.health[0],
            severity: template.health[1],
            recommendation: template.health[2]
          }),
          PoliticalAlert.create({
            destination: destination._id,
            advisoryType: template.political[0],
            severity: template.political[1],
            summary: template.political[2]
          }),
          RiskAlert.insertMany(
            template.risk.map(([category, title, severity, description]) => ({
              destination: destination._id,
              category,
              title,
              severity,
              description
            }))
          )
        ]);
      })
    );
  }

  await Promise.all(
    sampleDestinations.map((destination) =>
      Destination.updateOne(
        { name: destination.name, country: destination.country },
        {
          $set: {
            imageUrl: destination.imageUrl,
            weatherSummary: destination.weatherSummary,
            popularityScore: destination.popularityScore
          }
        }
      )
    )
  );

  const tipCount = await TravelTip.countDocuments();

  if (tipCount === 0) {
    await TravelTip.insertMany(sampleTravelTips);
  }

  // Ensure default admin user exists
  try {
    const { seedAdminUser } = require('../scripts/seedAdmin');
    await seedAdminUser();
  } catch (adminSeedError) {
    console.error('Admin seed auto-check encountered an error:', adminSeedError.message);
  }
};

module.exports = ensureSampleData;
