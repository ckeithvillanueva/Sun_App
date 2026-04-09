import type { LocationType } from '@/types';

const GEOCODE_API = 'https://maps.googleapis.com/maps/api/geocode/json';

export interface GeocodeResult {
  resolvedLocation: string;
  lat: number;
  lon: number;
  locationType: LocationType;
}

// Place types from Google Maps API that indicate outdoor water locations
const OUTDOOR_WATER_TYPES = new Set([
  'swimming_pool',
  'beach',
  'lake',
  'river',
  'marina',
  'aquarium',
  'campground', // often near water
]);

// Place types that indicate indoor locations
const INDOOR_TYPES = new Set([
  'airport',
  'art_gallery',
  'bakery',
  'bank',
  'bar',
  'beauty_salon',
  'bowling_alley',
  'cafe',
  'casino',
  'church',
  'city_hall',
  'convenience_store',
  'courthouse',
  'dentist',
  'department_store',
  'doctor',
  'drugstore',
  'embassy',
  'fire_station',
  'florist',
  'funeral_home',
  'gym',
  'hair_care',
  'hardware_store',
  'hospital',
  'hotel',
  'jewelry_store',
  'laundry',
  'library',
  'lodging',
  'meal_delivery',
  'meal_takeaway',
  'mosque',
  'movie_theater',
  'museum',
  'night_club',
  'parking',
  'pharmacy',
  'physiotherapist',
  'police',
  'post_office',
  'restaurant',
  'school',
  'shopping_mall',
  'spa',
  'stadium',
  'store',
  'subway_station',
  'supermarket',
  'synagogue',
  'train_station',
  'transit_station',
  'university',
  'veterinary_care',
]);

export async function geocodeLocation(locationString: string): Promise<GeocodeResult> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_MAPS_API_KEY is not set');

  const url = new URL(GEOCODE_API);
  url.searchParams.set('address', locationString);
  url.searchParams.set('key', apiKey);

  const res = await fetch(url.toString(), { cache: 'force-cache' }); // geocode results rarely change
  if (!res.ok) {
    throw new Error(`Geocoding API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json() as GoogleGeocodeResponse;

  if (data.status !== 'OK' || data.results.length === 0) {
    throw new Error(`Geocoding failed for "${locationString}": ${data.status}`);
  }

  const result       = data.results[0];
  const { lat, lng } = result.geometry.location;
  const types        = result.types ?? [];

  return {
    resolvedLocation: result.formatted_address,
    lat,
    lon: lng,
    locationType: inferLocationType(types),
  };
}

function inferLocationType(types: string[]): LocationType {
  for (const type of types) {
    if (OUTDOOR_WATER_TYPES.has(type)) return 'outdoor_water';
  }
  for (const type of types) {
    if (INDOOR_TYPES.has(type)) return 'indoor';
  }
  // parks, fields, streets, etc. default to outdoor land
  if (types.includes('street_address') || types.includes('route')) return 'outdoor_land';
  if (types.some(t => t.includes('park') || t === 'natural_feature')) return 'outdoor_land';
  return 'unknown';
}

// ─── Google Geocoding API types (subset) ─────────────────────────────────────

interface GoogleGeocodeResponse {
  status: string;
  results: GoogleGeocodeResult[];
}

interface GoogleGeocodeResult {
  formatted_address: string;
  geometry: { location: { lat: number; lng: number } };
  types: string[];
}
