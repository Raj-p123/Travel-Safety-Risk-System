const axios = require('axios');

const AppError = require('../utils/appError');

const OPENWEATHER_GEO_URL = 'http://api.openweathermap.org/geo/1.0/direct';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const WIKIPEDIA_API_URL = 'https://en.wikipedia.org/w/api.php';
const OPTION_RADIUS_METERS = 2200;
const MAX_SELECTED_PLACE_POINTS = 6;
const DEFAULT_HTTP_HEADERS = {
  'User-Agent': 'SafeRouteTravelPredictionPlatform/1.0 (https://saferoute.app; travel-safety@saferoute.app)',
  Referer: process.env.CLIENT_URL || 'http://localhost:5000'
};

const toRadians = (value) => (value * Math.PI) / 180;

const calculateDistanceKm = (from, to) => {
  if (!from?.lat || !from?.lon || !to?.lat || !to?.lon) {
    return 0;
  }

  const earthRadiusKm = 6371;
  const dLat = toRadians(to.lat - from.lat);
  const dLon = toRadians(to.lon - from.lon);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  return Number(
    (earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1)
  );
};

const buildOptionsQuery = (coordinatesList) => {
  const selectedCoordinates = coordinatesList.slice(0, MAX_SELECTED_PLACE_POINTS);
  const aroundClauses = selectedCoordinates
    .map(
      ({ lat, lon }) => `
        node["tourism"~"hotel|hostel|guest_house|motel|apartment"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        way["tourism"~"hotel|hostel|guest_house|motel|apartment"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        node["amenity"~"restaurant|cafe|food_court|fast_food"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        way["amenity"~"restaurant|cafe|food_court|fast_food"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        node["amenity"~"taxi|bus_station"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        way["amenity"~"taxi|bus_station"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        node["railway"~"station|subway_entrance|tram_stop"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        way["railway"~"station|subway_entrance|tram_stop"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        node["public_transport"~"station|platform|stop_position"](around:${OPTION_RADIUS_METERS},${lat},${lon});
        way["public_transport"~"station|platform|stop_position"](around:${OPTION_RADIUS_METERS},${lat},${lon});
      `
    )
    .join('\n');

  return `
    [out:json][timeout:25];
    (
      ${aroundClauses}
    );
    out center tags 140;
  `;
};

const getElementCoordinates = (element) => ({
  lat: element.lat || element.center?.lat,
  lon: element.lon || element.center?.lon
});

const getCategory = (tags = {}) => {
  if (tags.tourism && ['hotel', 'hostel', 'guest_house', 'motel', 'apartment'].includes(tags.tourism)) {
    return 'hotels';
  }

  if (['restaurant', 'cafe', 'food_court', 'fast_food'].includes(tags.amenity)) {
    return 'restaurants';
  }

  return 'transport';
};

const getTransportType = (tags = {}) => {
  if (tags.amenity === 'taxi') {
    return 'Taxi / cab stand';
  }

  if (tags.amenity === 'bus_station') {
    return 'Bus station';
  }

  if (tags.railway === 'subway_entrance') {
    return 'Metro / subway entrance';
  }

  if (tags.railway === 'tram_stop') {
    return 'Tram stop';
  }

  if (tags.railway === 'station' || tags.public_transport === 'station') {
    return 'Transit station';
  }

  return 'Transport option';
};

const getNearestDistance = (coordinates, selectedPlaces) =>
  Math.min(
    ...selectedPlaces.map((place) =>
      calculateDistanceKm(place.coordinates, coordinates)
    )
  );

const mapOption = (element, selectedPlaces) => {
  const tags = element.tags || {};
  const coordinates = getElementCoordinates(element);

  if (!tags.name || !coordinates.lat || !coordinates.lon) {
    return null;
  }

  const category = getCategory(tags);

  return {
    sourceId: `${element.type}-${element.id}`,
    source: 'OpenStreetMap',
    category,
    name: tags.name,
    type:
      category === 'transport'
        ? getTransportType(tags)
        : tags.tourism || tags.amenity || 'Place',
    cuisine: tags.cuisine || null,
    distance: Number(getNearestDistance(coordinates, selectedPlaces).toFixed(2)),
    rating: tags.stars || tags.rating || null,
    priceRange: tags['price:range'] || tags.price || null,
    coordinates
  };
};

const groupOptions = (places) =>
  places.reduce(
    (groups, place) => {
      if (!place) {
        return groups;
      }

      const alreadyExists = groups[place.category].some(
        (savedPlace) => savedPlace.sourceId === place.sourceId
      );

      if (!alreadyExists) {
        groups[place.category].push(place);
      }

      return groups;
    },
    {
      hotels: [],
      restaurants: [],
      transport: []
    }
  );

const sortAndLimit = (places, limit = 8) =>
  places.sort((left, right) => left.distance - right.distance).slice(0, limit);

const classifyPlaceCategory = (title, extract, categories = []) => {
  const combined = `${title} ${extract} ${categories.map((c) => c.title || '').join(' ')}`.toLowerCase();

  if (/(temple|mandir|masjid|mosque|gurdwara|church|cathedral|basilica|shrine|worship|synagogue|pagoda|dargah|monastery|stupa|deula)/i.test(combined)) {
    return 'Temples and religious places';
  }

  if (/(museum|gallery|planetarium|memorial|exhibition|mausoleum)/i.test(combined)) {
    return 'Museums';
  }

  if (/(ancient|archaeological|ruins|heritage|historic site|unesco|caves|excavation|antiquity|centuries old|monument)/i.test(combined)) {
    return 'Historical places';
  }

  if (/(fort|palace|minar|gate|tomb|qila|bhavan|tower|castle|statue|observatory|landmark)/i.test(combined)) {
    return 'Famous landmarks';
  }

  if (/(park|garden|zoo|sanctuary|lake|beach|botanical|wildlife|reserve|waterfall|forest|hills|peak|ridge|udyaan)/i.test(combined)) {
    return 'Parks';
  }

  if (/(bazaar|market|street|chowk|promenade|road|drive|square|quarter|district|neighbourhood|plaza|mall|waterfront|coast|ghat)/i.test(combined)) {
    return 'Popular areas';
  }

  if (/(attraction|resort|theme park|amusement|aquarium|viewpoint|lookout)/i.test(combined)) {
    return 'Tourist attractions';
  }

  return 'Other points of interest';
};

const isExcludedWikiPage = (page, cityName = '') => {
  const title = (page.title || '').toLowerCase().trim();
  const extract = (page.extract || '').toLowerCase();
  const categories = (page.categories || []).map((c) => (c.title || '').toLowerCase());
  const combinedCat = categories.join(' ');
  const cleanCity = cityName.toLowerCase().trim();

  if (cleanCity && (title === cleanCity || title === `new ${cleanCity}`)) {
    return true;
  }

  const blacklistedPrefixes = [
    'list of',
    'category:',
    'geography of',
    'history of',
    'economy of',
    'demographics of',
    'transport in',
    'politics of',
    'elections in',
    'timeline of',
    'culture of',
    'architecture of',
    'climate of',
    'education in',
    'mayors of',
    'districts of',
    'hinduism in',
    'islam in',
    'christianity in',
    'sikhism in',
    'outline of',
    'media in',
    'sports in',
    'tourism in',
    'government of',
    'municipal',
    'corporation of'
  ];

  if (blacklistedPrefixes.some((prefix) => title.startsWith(prefix))) {
    return true;
  }

  if (
    /(school|college|university|institute of|iit |polytechnic|derailment|crash|accident|railway zone|metropolitan region|state of|bombings|attack|riot|strike|parade|protest|demonstration|constituency|legislative|corporation|board|council for|prostitution|red-light|crime in|ibm india|tcs |infosys|wipro)/i.test(
      title
    )
  ) {
    return true;
  }

  if (['maharashtra', 'bombay state', 'delhi', 'bhubaneswar', 'bhubaneshwar', 'mumbai'].includes(title)) {
    return true;
  }

  if (title.includes('express') && (title.includes('train') || extract.includes('train') || extract.includes('railways'))) {
    return true;
  }

  if (title.includes('metro station') || title.includes('railway station') || title.includes('airport')) {
    return true;
  }

  if (title.includes('street view') || title.includes('humans in the loop')) {
    return true;
  }

  if (
    /(is an indian (artist|politician|writer|chef|author|actor|actress|cricketer|singer|director|minister|lawyer)|is a (politician|writer|chef|author|actor|actress|cricketer|singer|director)|was an indian (artist|politician|writer|chef)|is an indian sweet|sweet dish|is a dish|pride parade|planned community|is a hindu deity|mythological creature|film written and directed|drama film|is a college|is a public technical university|offers courses at the primarily|is regarded as having|red-light|demonstrations took place|\(born \d{4}\)|\(born \d{1,2} [a-z]+ \d{4}\))/i.test(
      extract
    )
  ) {
    return true;
  }

  if (
    combinedCat.includes('births') ||
    combinedCat.includes('deaths') ||
    combinedCat.includes('living people') ||
    combinedCat.includes('sweet') ||
    combinedCat.includes('cuisine') ||
    combinedCat.includes('films') ||
    combinedCat.includes('universities') ||
    combinedCat.includes('schools') ||
    combinedCat.includes('colleges') ||
    combinedCat.includes('prostitution')
  ) {
    return true;
  }

  return false;
};

const getDestinationContext = async (city) => {
  if (!city || !city.trim()) {
    throw new AppError('City is required.', 400);
  }

  const query = city.trim();

  // Try OpenWeather Geocoding first
  if (process.env.OPENWEATHER_API_KEY) {
    try {
      const response = await axios.get(OPENWEATHER_GEO_URL, {
        params: {
          q: query,
          limit: 1,
          appid: process.env.OPENWEATHER_API_KEY
        },
        timeout: 8000
      });

      const location = response.data?.[0];

      if (location?.lat !== undefined && location?.lon !== undefined) {
        return {
          city: location.name,
          country: location.country || '',
          state: location.state || '',
          coordinates: {
            lat: Number(location.lat),
            lon: Number(location.lon)
          },
          locationLabel: `${location.name}${location.state ? `, ${location.state}` : ''}${location.country ? `, ${location.country}` : ''}`
        };
      }
    } catch {
      // Fallback to Nominatim if OpenWeather fails
    }
  }

  // Fallback to Nominatim
  try {
    const response = await axios.get(NOMINATIM_URL, {
      headers: DEFAULT_HTTP_HEADERS,
      params: {
        addressdetails: 1,
        format: 'jsonv2',
        limit: 1,
        q: query
      },
      timeout: 8000
    });

    const location = response.data?.[0];

    if (!location?.lat || !location?.lon) {
      throw new AppError('Destination was not found. Please check the spelling and try again.', 404);
    }

    const address = location.address || {};
    const resolvedCity =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      query;

    return {
      city: resolvedCity,
      country: address.country_code?.toUpperCase() || address.country || '',
      coordinates: {
        lat: Number(location.lat),
        lon: Number(location.lon)
      },
      locationLabel: location.display_name
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error.response?.status === 429) {
      throw new AppError('Destination lookup rate limit exceeded. Please try again later.', 429);
    }

    if (error.code === 'ECONNABORTED') {
      throw new AppError('Destination lookup timed out. Please try again.', 504);
    }

    throw new AppError('Destination lookup is temporarily unavailable.', 503);
  }
};

const postOverpassQuery = async (query, unavailableMessage) => {
  const endpoints = [
    OVERPASS_URL,
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter'
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await axios.post(
        endpoint,
        `data=${encodeURIComponent(query)}`,
        {
          headers: {
            ...DEFAULT_HTTP_HEADERS,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 12000
        }
      );

      return response.data?.elements || [];
    } catch {
      // Try next endpoint
    }
  }

  throw new AppError(unavailableMessage, 503);
};

const getDestinationPlaces = async (city) => {
  const destination = await getDestinationContext(city);

  try {
    const { lat, lon } = destination.coordinates;

    // 1. Multi-quadrant 10km radius Wikipedia GeoSearch (10000m is the max API radius allowed by Wikipedia)
    const geoCoords = [
      `${lat}|${lon}`,
      `${(lat + 0.07).toFixed(5)}|${lon.toFixed(5)}`,
      `${(lat - 0.07).toFixed(5)}|${lon.toFixed(5)}`,
      `${lat.toFixed(5)}|${(lon + 0.07).toFixed(5)}`,
      `${lat.toFixed(5)}|${(lon - 0.07).toFixed(5)}`
    ];

    const geoPromises = geoCoords.map((coord) =>
      axios
        .get(WIKIPEDIA_API_URL, {
          headers: DEFAULT_HTTP_HEADERS,
          params: {
            action: 'query',
            generator: 'geosearch',
            ggscoord: coord,
            ggsradius: 10000,
            ggslimit: 50,
            prop: 'pageimages|extracts|coordinates|categories',
            piprop: 'thumbnail',
            pithumbsize: 640,
            exintro: true,
            explaintext: true,
            exsentences: 2,
            cllimit: 15,
            format: 'json'
          },
          timeout: 8000
        })
        .catch(() => null)
    );

    const queries = [
      `tourist attractions in ${destination.city}`,
      `famous landmarks in ${destination.city}`,
      `temples in ${destination.city}`,
      `religious places in ${destination.city}`,
      `museums in ${destination.city}`,
      `parks in ${destination.city}`,
      `popular areas in ${destination.city}`,
      `historical places in ${destination.city}`,
      `points of interest in ${destination.city}`
    ];

    const searchPromises = queries.map((q) =>
      axios
        .get(WIKIPEDIA_API_URL, {
          headers: DEFAULT_HTTP_HEADERS,
          params: {
            action: 'query',
            generator: 'search',
            gsrsearch: q,
            gsrlimit: 15,
            prop: 'pageimages|extracts|coordinates|categories',
            piprop: 'thumbnail',
            pithumbsize: 640,
            exintro: true,
            explaintext: true,
            exsentences: 2,
            cllimit: 15,
            format: 'json'
          },
          timeout: 8000
        })
        .catch(() => null)
    );

    const [geoResults, searchResults] = await Promise.all([
      Promise.all(geoPromises),
      Promise.all(searchPromises)
    ]);

    const rawPages = [];
    geoResults.forEach((res) => {
      if (res?.data?.query?.pages) {
        rawPages.push(...Object.values(res.data.query.pages));
      }
    });
    searchResults.forEach((res) => {
      if (res?.data?.query?.pages) {
        rawPages.push(...Object.values(res.data.query.pages));
      }
    });

    const seenIds = new Set();
    const seenNames = new Set();
    const places = [];

    // Process Wikipedia pages first (have rich descriptions and images)
    for (const page of rawPages) {
      if (!page?.pageid || !page?.title || !page?.extract) {
        continue;
      }
      if (seenIds.has(page.pageid)) {
        continue;
      }
      const cleanName = page.title.replace(/\s*\([^)]*\)$/, '').trim();
      const nameKey = cleanName.toLowerCase();
      if (seenNames.has(nameKey)) {
        continue;
      }
      if (isExcludedWikiPage(page, destination.city)) {
        continue;
      }
      if (page.extract.length < 25) {
        continue;
      }

      const pageCoords = page.coordinates?.[0]
        ? { lat: page.coordinates[0].lat, lon: page.coordinates[0].lon }
        : null;

      let distance = 0;
      if (pageCoords) {
        distance = calculateDistanceKm(destination.coordinates, pageCoords);
        if (distance > 35) {
          continue;
        }
      } else {
        if (!page.extract.toLowerCase().includes(destination.city.toLowerCase())) {
          continue;
        }
      }

      seenIds.add(page.pageid);
      seenNames.add(nameKey);

      const category = classifyPlaceCategory(page.title, page.extract, page.categories || []);

      places.push({
        placeId: `wiki-${page.pageid}`,
        sourceId: `wiki-${page.pageid}`,
        source: 'OpenStreetMap & Wikipedia Open Data',
        name: cleanName,
        category,
        description:
          page.extract.length > 180
            ? `${page.extract.slice(0, 177)}...`
            : page.extract,
        location: `${destination.city}${destination.country ? `, ${destination.country}` : ''}`,
        latitude: pageCoords ? pageCoords.lat : destination.coordinates.lat,
        longitude: pageCoords ? pageCoords.lon : destination.coordinates.lon,
        coordinates: pageCoords || destination.coordinates,
        imageUrl: page.thumbnail?.source || null,
        distance: pageCoords ? distance : 0
      });
    }



    places.sort((a, b) => {
      if (a.imageUrl && !b.imageUrl) {
        return -1;
      }
      if (!a.imageUrl && b.imageUrl) {
        return 1;
      }
      return a.distance - b.distance;
    });

    return {
      ...destination,
      places,
      totalPlaces: places.length,
      source: 'OpenStreetMap & Wikipedia Live API',
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error('getDestinationPlaces internal error:', error);
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError('Destination places are temporarily unavailable. Please try again.', 503);
  }
};

const getNearestPlaceInfo = (coordinates, selectedPlaces) => {
  let minDistance = Infinity;
  let nearestPlace = selectedPlaces[0] || { name: 'Destination' };

  for (const place of selectedPlaces) {
    const placeCoord = place.coordinates || {
      lat: Number(place.latitude),
      lon: Number(place.longitude)
    };
    const dist = calculateDistanceKm(placeCoord, coordinates);
    if (dist < minDistance) {
      minDistance = dist;
      nearestPlace = place;
    }
  }

  const roundedDist = Number(minDistance.toFixed(1));

  return {
    distance: roundedDist,
    distanceText: `${roundedDist} km from ${nearestPlace.name || 'selected place'}`,
    nearestPlaceName: nearestPlace.name || 'Selected Place'
  };
};

const formatOsmCategory = (rawCategory, rawType) => {
  const typeStr = (rawType || '').toLowerCase().replace(/_/g, ' ');

  if (rawCategory === 'hotels') {
    if (typeStr.includes('resort')) return 'Resort';
    if (typeStr.includes('guest')) return 'Guest House';
    if (typeStr.includes('hostel')) return 'Hostel';
    if (typeStr.includes('motel')) return 'Motel';
    if (typeStr.includes('apartment')) return 'Apartment';
    return 'Hotel';
  }

  if (rawCategory === 'restaurants') {
    if (typeStr.includes('cafe')) return 'Cafe';
    if (typeStr.includes('food court')) return 'Food Court';
    if (typeStr.includes('fast food')) return 'Fast Food';
    if (typeStr.includes('bakery')) return 'Bakery';
    if (typeStr.includes('bar')) return 'Bar & Diner';
    return 'Restaurant';
  }

  if (typeStr.includes('metro') || typeStr.includes('subway')) return 'Metro Station';
  if (typeStr.includes('railway') || typeStr.includes('train')) return 'Railway Station';
  if (typeStr.includes('bus')) return 'Bus Terminal';
  if (typeStr.includes('taxi')) return 'Taxi Stand';
  return 'Transit Hub';
};

const getCategoryFallbackImage = (category, subCategory) => {
  const sub = (subCategory || '').toLowerCase();

  if (category === 'hotels') {
    if (sub.includes('resort')) {
      return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80';
    }
    if (sub.includes('guest') || sub.includes('hostel')) {
      return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80';
    }
    return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80';
  }

  if (category === 'restaurants') {
    if (sub.includes('cafe')) {
      return 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=600&q=80';
    }
    if (sub.includes('fast')) {
      return 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=600&q=80';
    }
    return 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80';
  }

  // Transport
  if (sub.includes('metro') || sub.includes('subway')) {
    return 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=600&q=80';
  }
  if (sub.includes('train') || sub.includes('railway')) {
    return 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=600&q=80';
  }
  return 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80';
};

const fetchNearbyOsmPoi = async (selectedPlaces, city) => {
  const normalizedPlaces = selectedPlaces
    .map((place) => ({
      name: place.name || 'Selected Place',
      coordinates: place.coordinates || {
        lat: Number(place.latitude),
        lon: Number(place.longitude)
      }
    }))
    .filter(
      (p) =>
        p.coordinates &&
        !isNaN(p.coordinates.lat) &&
        !isNaN(p.coordinates.lon)
    );

  if (normalizedPlaces.length === 0) {
    return { hotels: [], restaurants: [], transport: [] };
  }

  const primaryCoord = normalizedPlaces[0].coordinates;

  const fetchCategoryPhoton = async (queryList, categoryKey) => {
    const categoryResults = [];

    for (const query of queryList) {
      try {
        const response = await axios.get('https://photon.komoot.io/api/', {
          headers: DEFAULT_HTTP_HEADERS,
          params: {
            q: query,
            lat: primaryCoord.lat,
            lon: primaryCoord.lon,
            limit: 10
          },
          timeout: 6500
        });

        const features = response.data?.features || [];

        for (const f of features) {
          if (!f.properties?.name || !f.geometry?.coordinates) continue;

          const [lon, lat] = f.geometry.coordinates;
          const nearest = getNearestPlaceInfo({ lat, lon }, normalizedPlaces);

          if (nearest.distance > 35) continue;

          const rawType = f.properties.osm_value || f.properties.type || query;
          const subCategory = formatOsmCategory(categoryKey, rawType);

          // Build clean, deduplicated address
          const addressParts = [
            f.properties.housenumber
              ? `${f.properties.housenumber} ${f.properties.street || ''}`.trim()
              : f.properties.street,
            f.properties.district || f.properties.locality || f.properties.suburb,
            f.properties.city || city,
            f.properties.state,
            f.properties.postcode,
            f.properties.country
          ].filter(Boolean);

          const formattedAddress =
            addressParts.length > 0
              ? addressParts.join(', ')
              : `${city}, India`;

          // Filter out inappropriate transport results (e.g. police stations)
          if (
            categoryKey === 'transport' &&
            /police|fire|kiosk|office|security/i.test(f.properties.name)
          ) {
            continue;
          }

          categoryResults.push({
            sourceId: `osm-${f.properties.osm_id || f.properties.name}`,
            source: 'OpenStreetMap Live Data',
            category: categoryKey,
            categoryLabel:
              categoryKey === 'hotels'
                ? 'Hotels / Accommodation'
                : categoryKey === 'restaurants'
                ? 'Restaurants / Food'
                : 'Transport & Transit',
            name: f.properties.name,
            type: subCategory,
            subCategory,
            cuisine:
              f.properties.cuisine ||
              (categoryKey === 'restaurants' ? 'Multi-cuisine' : null),
            distance: nearest.distance,
            distanceText: nearest.distanceText,
            nearestPlaceName: nearest.nearestPlaceName,
            rating: f.properties.rating || (f.properties.stars ? `${f.properties.stars} ⭐` : null),
            priceRange: f.properties.price || null,
            address: formattedAddress,
            location: formattedAddress,
            imageUrl: getCategoryFallbackImage(categoryKey, subCategory),
            mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`,
            externalSearchUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${f.properties.name} ${addressParts[0] || city}`
            )}`,
            coordinates: { lat, lon }
          });
        }
      } catch {
        // Continue with other terms
      }
    }

    return categoryResults;
  };

  // Fallback to Nominatim if Photon returns too few items
  const fetchCategoryNominatim = async (queryList, categoryKey) => {
    const results = [];
    for (const query of queryList.slice(0, 2)) {
      try {
        const nomRes = await axios.get(NOMINATIM_URL, {
          headers: DEFAULT_HTTP_HEADERS,
          params: {
            q: `${query} in ${city}`,
            format: 'jsonv2',
            limit: 6,
            addressdetails: 1
          },
          timeout: 6500
        });

        for (const item of nomRes.data || []) {
          if (!item.name && !item.display_name) continue;
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (isNaN(lat) || isNaN(lon)) continue;

          const nearest = getNearestPlaceInfo({ lat, lon }, normalizedPlaces);
          if (nearest.distance > 35) continue;

          const rawType = item.type || query;
          const subCategory = formatOsmCategory(categoryKey, rawType);
          const name = item.name || item.display_name.split(',')[0];

          results.push({
            sourceId: `osm-nom-${item.place_id || item.osm_id}`,
            source: 'OpenStreetMap Nominatim',
            category: categoryKey,
            categoryLabel:
              categoryKey === 'hotels'
                ? 'Hotels / Accommodation'
                : categoryKey === 'restaurants'
                ? 'Restaurants / Food'
                : 'Transport & Transit',
            name,
            type: subCategory,
            subCategory,
            cuisine: categoryKey === 'restaurants' ? 'Multi-cuisine' : null,
            distance: nearest.distance,
            distanceText: nearest.distanceText,
            nearestPlaceName: nearest.nearestPlaceName,
            rating: null,
            priceRange: null,
            address: item.display_name,
            location: item.display_name,
            imageUrl: getCategoryFallbackImage(categoryKey, subCategory),
            mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`,
            externalSearchUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${name} ${city}`
            )}`,
            coordinates: { lat, lon }
          });
        }
      } catch {
        // Ignore fallback error
      }
    }
    return results;
  };

  const dedupeAndSort = (items, limit = 12) => {
    const seen = new Set();
    const unique = [];

    for (const item of items) {
      const key = item.name.toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }

    return unique.sort((a, b) => a.distance - b.distance).slice(0, limit);
  };

  const [photonHotels, photonRestaurants, photonTransport] = await Promise.all([
    fetchCategoryPhoton(['hotel', 'resort', 'guest house', 'hostel'], 'hotels'),
    fetchCategoryPhoton(['restaurant', 'cafe', 'food court', 'fast food'], 'restaurants'),
    fetchCategoryPhoton(['metro station', 'subway station', 'railway station', 'bus station'], 'transport')
  ]);

  let hotels = photonHotels;
  let restaurants = photonRestaurants;
  let transport = photonTransport;

  if (hotels.length < 3) {
    const nomHotels = await fetchCategoryNominatim(['hotel', 'resort'], 'hotels');
    hotels = [...hotels, ...nomHotels];
  }

  if (restaurants.length < 3) {
    const nomRestaurants = await fetchCategoryNominatim(['restaurant', 'cafe'], 'restaurants');
    restaurants = [...restaurants, ...nomRestaurants];
  }

  if (transport.length < 3) {
    const nomTransport = await fetchCategoryNominatim(['metro station', 'railway station', 'bus station'], 'transport');
    transport = [...transport, ...nomTransport];
  }

  return {
    hotels: dedupeAndSort(hotels, 12),
    restaurants: dedupeAndSort(restaurants, 12),
    transport: dedupeAndSort(transport, 12)
  };
};

const getTravelOptionsNearPlaces = async ({ city, places }) => {
  if (!Array.isArray(places) || places.length === 0) {
    throw new AppError('Select at least one place to load nearby options.', 400);
  }

  const destination = await getDestinationContext(city);
  const selectedPlaces = places
    .filter((place) => {
      const lat = place.coordinates?.lat || place.latitude;
      const lon = place.coordinates?.lon || place.longitude;
      return lat !== undefined && lon !== undefined && !isNaN(lat) && !isNaN(lon);
    })
    .slice(0, MAX_SELECTED_PLACE_POINTS);

  if (selectedPlaces.length === 0) {
    throw new AppError('Selected places do not include valid coordinates.', 422);
  }

  try {
    const nearby = await fetchNearbyOsmPoi(selectedPlaces, destination.city);

    return {
      ...destination,
      selectedPlaceCount: selectedPlaces.length,
      hotels: nearby.hotels,
      restaurants: nearby.restaurants,
      transport: nearby.transport,
      totalNearby: nearby.hotels.length + nearby.restaurants.length + nearby.transport.length,
      source: 'OpenStreetMap Live POI & Location API',
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError('Nearby travel options are temporarily unavailable. Please try again.', 503);
  }
};

const getTravelOptionsByCity = async (city) => {
  const destination = await getDestinationContext(city);

  try {
    const nearby = await fetchNearbyOsmPoi(
      [{ name: destination.city, coordinates: destination.coordinates }],
      destination.city
    );

    return {
      ...destination,
      hotels: nearby.hotels.slice(0, 6),
      restaurants: nearby.restaurants.slice(0, 6),
      transport: nearby.transport.slice(0, 6),
      source: 'OpenStreetMap Location API',
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError('Travel options are temporarily unavailable.', 503);
  }
};

module.exports = {
  getDestinationPlaces,
  getTravelOptionsByCity,
  getTravelOptionsNearPlaces
};

