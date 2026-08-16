const { getCountryByName } = require('./countryService');
const weatherService = require('./weatherService');
const travelOptionsService = require('./travelOptionsService');
const AppError = require('../utils/appError');

// Reliable official public emergency numbers by ISO 2-letter Country Code
const EMERGENCY_DATABASE = {
  IN: {
    country: 'India',
    countryCode: 'IN',
    universal: '112',
    contacts: [
      {
        category: 'Police',
        serviceName: 'National Police Emergency',
        number: '100',
        altNumber: '112',
        description: 'Direct dispatch for law enforcement, crime reporting, and personal security.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'Medical Emergency & Ambulance (EMS)',
        number: '108',
        altNumber: '102',
        description: 'Free emergency ambulance transport and paramedic response.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire & Rescue Services',
        number: '101',
        altNumber: '112',
        description: 'Fire suppression, building rescue, and hazardous material emergencies.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Incredible India 24x7 Tourist Helpline',
        number: '1363',
        altNumber: '1800-11-1363',
        description: 'Multi-lingual tourist support, safety guidance, and travel assistance.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Disaster Management Helpline (NDRF)',
        number: '1078',
        altNumber: '112',
        description: 'National and regional disaster management and civil defense support.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  US: {
    country: 'United States',
    countryCode: 'US',
    universal: '911',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Police Emergency Dispatch',
        number: '911',
        altNumber: '311 (Non-Emergency)',
        description: 'Immediate police response for crimes in progress and urgent threats.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'Emergency Medical Services (EMS)',
        number: '911',
        altNumber: null,
        description: 'Urgent hospital transport, life-saving paramedics, and emergency response.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire Department & Rescue',
        number: '911',
        altNumber: null,
        description: 'Firefighting, chemical hazards, and specialized rescue.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'US Department of State Traveler Support',
        number: '+1-888-407-4747',
        altNumber: '+1-202-501-4444',
        description: 'Consular assistance, passport emergencies, and overseas traveler support.',
        isFree: false,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Poison Control Hotline',
        number: '1-800-222-1222',
        altNumber: '988 (Crisis Line)',
        description: 'Immediate toxic exposure guidance and poison emergency center.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  GB: {
    country: 'United Kingdom',
    countryCode: 'GB',
    universal: '999',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Emergency Police Dispatch',
        number: '999',
        altNumber: '101 (Non-Emergency)',
        description: 'Immediate police emergency response and serious crime incidents.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'NHS Emergency Medical Services',
        number: '999',
        altNumber: '111 (NHS Non-Emergency)',
        description: 'Urgent paramedic care and ambulance hospital transfer.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire and Rescue Service',
        number: '999',
        altNumber: '112',
        description: 'Firefighting and emergency entrapment rescue.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'UK Foreign, Commonwealth & Development Office',
        number: '+44-20-7008-5000',
        altNumber: null,
        description: 'Consular services and international traveler guidance.',
        isFree: false,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'HM Coastguard & Maritime Rescue',
        number: '999',
        altNumber: '112',
        description: 'Coastal distress, sea search and water rescue.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  FR: {
    country: 'France',
    countryCode: 'FR',
    universal: '112',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Police Nationale / Gendarmerie',
        number: '17',
        altNumber: '112',
        description: 'National police response, crime investigation, and public security.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'SAMU (Medical Emergency Service)',
        number: '15',
        altNumber: '112',
        description: 'Mobile emergency medical response and hospital admissions.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Sapeurs-Pompiers (Fire & Rescue)',
        number: '18',
        altNumber: '112',
        description: 'Fire suppression, traffic accidents, and critical rescue.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Tourist Police Help & Lost Property',
        number: '+33-1-53-71-53-71',
        altNumber: '112',
        description: 'Multilingual assistance for international visitors in France.',
        isFree: false,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'European Emergency Hotline',
        number: '112',
        altNumber: '114 (SMS/Deaf)',
        description: 'Universal European emergency dispatcher across France.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  JP: {
    country: 'Japan',
    countryCode: 'JP',
    universal: '110',
    contacts: [
      {
        category: 'Police',
        serviceName: 'National Police Agency Emergency',
        number: '110',
        altNumber: '#9110 (Non-Emergency)',
        description: 'Police emergency call center for crime and accident reporting.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'Emergency Medical & Ambulance Service',
        number: '119',
        altNumber: '#7119 (Medical Advice)',
        description: 'Emergency ambulance dispatch with multilingual phone support in major cities.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire Department',
        number: '119',
        altNumber: null,
        description: 'Fire rescue, earthquake response, and building collapse rescue.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Japan Visitor Hotline (JNTO)',
        number: '050-3816-2720',
        altNumber: '+81-50-3816-2720',
        description: '24/7 tourist helpline supporting English, Chinese, and Korean.',
        isFree: false,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Japan Coast Guard',
        number: '118',
        altNumber: null,
        description: 'Maritime accidents, coastal emergencies, and sea rescue.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  DE: {
    country: 'Germany',
    countryCode: 'DE',
    universal: '112',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Polizei (Police Emergency)',
        number: '110',
        altNumber: '112',
        description: 'National emergency police dispatch.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'Rettungsdienst (Medical Emergency)',
        number: '112',
        altNumber: '116 117 (On-Call Doctor)',
        description: 'Urgent ambulance dispatch and emergency paramedic assistance.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Feuerwehr (Fire Service)',
        number: '112',
        altNumber: null,
        description: 'Fire rescue and catastrophic event assistance.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'German Tourist Board Support',
        number: '+49-69-974-640',
        altNumber: null,
        description: 'Official visitor information and tourist support.',
        isFree: false,
        available24x7: false
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Poison Control Helpline (Giftnotruf)',
        number: '+49-30-19240',
        altNumber: '112',
        description: 'Berlin and nationwide poison emergency center.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  TH: {
    country: 'Thailand',
    countryCode: 'TH',
    universal: '191',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Royal Thai Police Dispatch',
        number: '191',
        altNumber: '112',
        description: 'General emergency police response.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Thailand Tourist Police (English-Speaking)',
        number: '1155',
        altNumber: '+66-2-356-0583',
        description: 'Dedicated multi-lingual police service assisting international travelers.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'National Emergency Medical Response (NIEMS)',
        number: '1669',
        altNumber: '191',
        description: 'Ambulance dispatch and urgent hospital referral.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire and Rescue Department',
        number: '199',
        altNumber: '191',
        description: 'Firefighting and municipal rescue.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Tourist Assistance Center (TAC)',
        number: '+66-2-134-4077',
        altNumber: null,
        description: 'Airport and traveler safety crisis support unit.',
        isFree: false,
        available24x7: true
      }
    ]
  },
  SG: {
    country: 'Singapore',
    countryCode: 'SG',
    universal: '999',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Singapore Police Force (Emergency)',
        number: '999',
        altNumber: '1800-255-0000 (Hotline)',
        description: 'Immediate police response for emergency incidents.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'SCDF Emergency Ambulance',
        number: '995',
        altNumber: '1777 (Non-Emergency)',
        description: 'Civil Defence Force urgent emergency medical dispatch.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Singapore Civil Defence Force (Fire)',
        number: '995',
        altNumber: null,
        description: 'Fire suppression, hazardous rescue, and life-saving units.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Singapore Tourism Board Helpline',
        number: '1800-736-2000',
        altNumber: '+65-6736-2000',
        description: 'Toll-free tourist support and traveler emergency inquiries.',
        isFree: true,
        available24x7: false
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Traffic Police Information & Assistance',
        number: '6547-0000',
        altNumber: null,
        description: 'Road accidents and traffic emergency support.',
        isFree: false,
        available24x7: true
      }
    ]
  },
  AE: {
    country: 'United Arab Emirates',
    countryCode: 'AE',
    universal: '999',
    contacts: [
      {
        category: 'Police',
        serviceName: 'UAE Police Emergency',
        number: '999',
        altNumber: '901 (Non-Emergency)',
        description: 'Direct police response across Dubai, Abu Dhabi, and the Emirates.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'National Ambulance Service',
        number: '998',
        altNumber: '999',
        description: 'Emergency paramedic dispatch and urgent hospital transport.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Civil Defense (Fire & Rescue)',
        number: '997',
        altNumber: '999',
        description: 'Fire and structural rescue services.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Dubai Tourist Police Hotline',
        number: '901',
        altNumber: '+971-800-4888',
        description: 'Multilingual visitor protection, lost property, and tourist aid.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Coast Guard Emergency',
        number: '996',
        altNumber: null,
        description: 'Marine distress and coastline safety.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  AU: {
    country: 'Australia',
    countryCode: 'AU',
    universal: '000',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Emergency Police Dispatch',
        number: '000',
        altNumber: '131 444 (Non-Emergency)',
        description: 'Immediate police response for life-threatening or urgent situations.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'Ambulance Service',
        number: '000',
        altNumber: '112 (Mobile)',
        description: 'Paramedic emergency dispatch and hospital transport.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire and Rescue Services',
        number: '000',
        altNumber: '112',
        description: 'Bushfire, structural fire, and disaster rescue response.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Smartraveller Consular Emergency Centre',
        number: '+61-2-6261-3305',
        altNumber: '1300 555 135',
        description: '24/7 consular emergency assistance and international traveler support.',
        isFree: false,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'State Emergency Service (SES)',
        number: '132 500',
        altNumber: null,
        description: 'Storm, flood, and natural disaster community response.',
        isFree: true,
        available24x7: true
      }
    ]
  },
  CA: {
    country: 'Canada',
    countryCode: 'CA',
    universal: '911',
    contacts: [
      {
        category: 'Police',
        serviceName: 'Emergency Police Services',
        number: '911',
        altNumber: '311 (Non-Emergency)',
        description: 'Urgent police response across all Canadian provinces and territories.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Ambulance',
        serviceName: 'Paramedic Emergency Services',
        number: '911',
        altNumber: '811 (Health Info)',
        description: 'Emergency ambulance dispatch and medical triage.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Fire',
        serviceName: 'Fire and Rescue Department',
        number: '911',
        altNumber: null,
        description: 'Firefighting, rescue, and hazard containment.',
        isFree: true,
        available24x7: true
      },
      {
        category: 'Tourist Assistance',
        serviceName: 'Global Affairs Canada Emergency Watch and Response',
        number: '+1-613-996-8885',
        altNumber: null,
        description: '24/7 international traveler crisis support.',
        isFree: false,
        available24x7: true
      },
      {
        category: 'Local Emergency Services',
        serviceName: 'Canadian Coast Guard',
        number: '1-800-567-5111',
        altNumber: '*16 on Mobile',
        description: 'Marine distress and water rescue response.',
        isFree: true,
        available24x7: true
      }
    ]
  }
};

// Generic International Fallback for countries not yet explicitly listed
const getGenericInternationalEmergency = (countryName, countryCode) => ({
  country: countryName || 'International Destination',
  countryCode: countryCode || 'INTL',
  universal: '112 / 911',
  contacts: [
    {
      category: 'Police',
      serviceName: 'Local Police Dispatch',
      number: '112',
      altNumber: '911',
      description: 'Standard international GSM emergency dispatch for law enforcement.',
      isFree: true,
      available24x7: true
    },
    {
      category: 'Ambulance',
      serviceName: 'Emergency Medical Services (EMS)',
      number: '112',
      altNumber: '911',
      description: 'Urgent medical assistance and ambulance dispatch.',
      isFree: true,
      available24x7: true
    },
    {
      category: 'Fire',
      serviceName: 'Fire & Rescue Services',
      number: '112',
      altNumber: '911',
      description: 'Fire suppression and search & rescue operations.',
      isFree: true,
      available24x7: true
    },
    {
      category: 'Tourist Assistance',
      serviceName: 'National Embassy / Consular Desk',
      number: 'Contact Nearest Embassy',
      altNumber: null,
      description: 'Contact your home country embassy or consulate for consular assistance.',
      isFree: false,
      available24x7: true
    },
    {
      category: 'Local Emergency Services',
      serviceName: 'International Emergency Services',
      number: '112',
      altNumber: '911',
      description: 'Standard GSM emergency frequency routed to local operators.',
      isFree: true,
      available24x7: true
    }
  ]
});

const getEmergencyContacts = async ({ city, country }) => {
  const normalizedCity = (city || '').trim();
  const normalizedCountry = (country || '').trim();

  if (!normalizedCity && !normalizedCountry) {
    throw new AppError('Please provide a destination city or country name.', 400);
  }

  let resolvedCity = normalizedCity;
  let resolvedCountryCode = normalizedCountry ? normalizedCountry.toUpperCase() : null;
  let resolvedCountryName = normalizedCountry;
  let flag = null;

  // Attempt geocoding via weatherService if city was provided
  if (normalizedCity) {
    try {
      const weather = await weatherService.getWeatherByCity(normalizedCity);
      if (weather) {
        resolvedCity = weather.city || normalizedCity;
        if (!resolvedCountryCode && weather.country) {
          resolvedCountryCode = weather.country.toUpperCase();
        }
      }
    } catch {
      // Fallback to travelOptionsService / OSM
    }

    if (!resolvedCountryCode) {
      try {
        const geo = await travelOptionsService.resolveDestinationCoordinates(normalizedCity);
        if (geo && geo.country) {
          resolvedCountryCode = geo.country.toUpperCase();
          resolvedCity = geo.city || resolvedCity;
        }
      } catch {
        // Graceful fallback
      }
    }
  }

  // Attempt country resolution via countryService
  const countryQuery = resolvedCountryCode || normalizedCountry || normalizedCity;
  if (countryQuery) {
    try {
      const countryInfo = await getCountryByName(countryQuery);
      if (countryInfo) {
        resolvedCountryName = countryInfo.countryName || resolvedCountryName;
        if (!resolvedCountryCode && countryInfo.countryCode) {
          resolvedCountryCode = countryInfo.countryCode.toUpperCase();
        }
        flag = countryInfo.flag;
      }
    } catch {
      // Graceful fallback
    }
  }

  // Look up country emergency data
  const countryData = (resolvedCountryCode && EMERGENCY_DATABASE[resolvedCountryCode])
    ? EMERGENCY_DATABASE[resolvedCountryCode]
    : Object.values(EMERGENCY_DATABASE).find(
        (c) =>
          c.country.toLowerCase() === (resolvedCountryName || '').toLowerCase() ||
          c.country.toLowerCase() === (normalizedCity || '').toLowerCase()
      ) || getGenericInternationalEmergency(resolvedCountryName || resolvedCity, resolvedCountryCode);

  return {
    destination: {
      query: normalizedCity || normalizedCountry,
      city: resolvedCity || resolvedCountryName,
      country: countryData.country || resolvedCountryName || 'Global',
      countryCode: countryData.countryCode || resolvedCountryCode || 'INTL',
      flag: flag || `https://flagcdn.com/w320/${(countryData.countryCode || 'un').toLowerCase()}.png`
    },
    universal: countryData.universal,
    contacts: countryData.contacts,
    disclaimer:
      'Emergency numbers and local dispatch protocols are based on official public records. Always verify contact details with local municipal authorities or your national embassy upon arrival.'
  };
};

module.exports = {
  getEmergencyContacts,
  EMERGENCY_DATABASE
};
