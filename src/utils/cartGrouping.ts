import {
  CartItem,
  FreightMode,
  HarvestLot,
  TruckOption,
} from '../types';

export const DEFAULT_FREIGHT_RATE_PER_KM = 50;

export interface DetailedCartItem {
  item: CartItem;
  lot: HarvestLot;
}

export interface ProducerCartGroup {
  producerKey: string;
  producerName: string;
  cooperativeName: string;
  province: string;
  municipality: string;
  verified: boolean;
  items: DetailedCartItem[];
  subtotalRD: number;
  totalUnits: number;
  truckOption: TruckOption;
  freightMode: FreightMode;
  freightRatePerKmRD: number;
}

const PROVINCE_COORDS: Record<string, {lat: number; lng: number}> = {
  Azua: {lat: 18.453, lng: -70.735},
  Baoruco: {lat: 18.487, lng: -71.418},
  Barahona: {lat: 18.208, lng: -71.101},
  Dajabón: {lat: 19.549, lng: -71.708},
  Duarte: {lat: 19.301, lng: -70.252},
  'El Seibo': {lat: 18.765, lng: -69.039},
  'Elías Piña': {lat: 18.878, lng: -71.705},
  Espaillat: {lat: 19.393, lng: -70.526},
  'Hato Mayor': {lat: 18.763, lng: -69.257},
  'Hermanas Mirabal': {lat: 19.374, lng: -70.358},
  Independencia: {lat: 18.491, lng: -71.857},
  'La Altagracia': {lat: 18.615, lng: -68.708},
  'La Romana': {lat: 18.427, lng: -68.973},
  'La Vega': {lat: 19.222, lng: -70.529},
  'María Trinidad Sánchez': {lat: 19.375, lng: -69.852},
  'Monseñor Nouel': {lat: 18.937, lng: -70.409},
  'Monte Cristi': {lat: 19.848, lng: -71.646},
  'Monte Plata': {lat: 18.807, lng: -69.784},
  Pedernales: {lat: 18.038, lng: -71.744},
  Peravia: {lat: 18.279, lng: -70.332},
  'Puerto Plata': {lat: 19.793, lng: -70.688},
  Samaná: {lat: 19.205, lng: -69.336},
  'San Cristóbal': {lat: 18.416, lng: -70.106},
  'San José de Ocoa': {lat: 18.547, lng: -70.506},
  'San Juan': {lat: 18.806, lng: -71.229},
  'San Pedro de Macorís': {lat: 18.454, lng: -69.308},
  'Sánchez Ramírez': {lat: 19.054, lng: -70.149},
  Santiago: {lat: 19.451, lng: -70.697},
  'Santiago Rodríguez': {lat: 19.471, lng: -71.341},
  'Santo Domingo': {lat: 18.486, lng: -69.931},
  Valverde: {lat: 19.552, lng: -71.078},
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function detectProvinceFromText(
  text: string,
  fallbackProvince = 'Santo Domingo'
): string {
  const normalized = normalizeText(text);
  for (const province of Object.keys(PROVINCE_COORDS)) {
    if (normalized.includes(normalizeText(province))) {
      return province;
    }
  }
  if (normalized.includes('distrito nacional') || normalized.includes('duarte')) {
    return 'Santo Domingo';
  }
  if (normalized.includes('bani')) return 'Peravia';
  if (normalized.includes('constanza') || normalized.includes('jarabacoa')) {
    return 'La Vega';
  }
  if (normalized.includes('san francisco')) return 'Duarte';
  if (normalized.includes('higuey') || normalized.includes('punta cana')) {
    return 'La Altagracia';
  }
  return fallbackProvince;
}

export function estimateDistanceKm(
  fromProvince: string,
  toDestinationOrProvince: string,
  fallbackProvince = 'Santo Domingo'
): number {
  const targetProvince = detectProvinceFromText(
    toDestinationOrProvince,
    fallbackProvince
  );
  const origin = PROVINCE_COORDS[fromProvince];
  const dest = PROVINCE_COORDS[targetProvince];

  if (!origin || !dest) return 110;
  if (fromProvince === targetProvince) return 22;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(dest.lat - origin.lat);
  const dLng = toRad(dest.lng - origin.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(origin.lat)) *
      Math.cos(toRad(dest.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;

  return Math.max(18, Math.round(straightKm * 1.28));
}

export function calculateFreightByKm(
  distanceKm: number,
  ratePerKmRD: number
): number {
  const safeKm = Math.max(0, Math.round(distanceKm));
  const safeRate = Math.max(0, Math.round(ratePerKmRD));
  return safeKm * safeRate;
}

export function getProducerKey(
  lot: Pick<HarvestLot, 'producerName' | 'province'>
): string {
  return `${lot.producerName}::${lot.province}`;
}

export function getLotLogisticsSummary(
  lot: Pick<HarvestLot, 'truckOption' | 'freightMode' | 'freightRatePerKmRD'>
): string {
  const truckOption = lot.truckOption ?? 'ambos';
  const freightMode = lot.freightMode ?? 'por_km';
  const rate = lot.freightRatePerKmRD ?? DEFAULT_FREIGHT_RATE_PER_KM;

  if (truckOption === 'solo_comprador') {
    return 'Comprador lo lleva (Retiro en finca)';
  }
  if (freightMode === 'incluido') {
    return truckOption === 'incluido_flete'
      ? 'Incluye camión sin costo extra'
      : 'Camión incluido o retiro en finca';
  }
  if (freightMode === 'negociable') {
    return truckOption === 'incluido_flete'
      ? 'Camión disponible · Flete a negociar'
      : 'Camión (flete a negociar) o comprador lo lleva';
  }
  return truckOption === 'incluido_flete'
    ? `Camión disponible · RD$ ${rate}/km`
    : `Camión RD$ ${rate}/km o comprador lo lleva`;
}

export function groupCartByProducer(
  cart: CartItem[],
  lots: HarvestLot[]
): ProducerCartGroup[] {
  const groupMap = new Map<string, ProducerCartGroup>();

  for (const item of cart) {
    const lot = lots.find((l) => l.id === item.lotId);
    if (!lot) continue;

    const producerKey = getProducerKey(lot);
    const lotTruck: TruckOption = lot.truckOption ?? 'ambos';
    const lotFreightMode: FreightMode = lot.freightMode ?? 'por_km';
    const lotRate = lot.freightRatePerKmRD ?? DEFAULT_FREIGHT_RATE_PER_KM;

    let group = groupMap.get(producerKey);
    if (!group) {
      group = {
        producerKey,
        producerName: lot.producerName,
        cooperativeName: lot.cooperativeName,
        province: lot.province,
        municipality: lot.municipality,
        verified: lot.verified,
        items: [],
        subtotalRD: 0,
        totalUnits: 0,
        truckOption: lotTruck,
        freightMode: lotFreightMode,
        freightRatePerKmRD: lotRate,
      };
      groupMap.set(producerKey, group);
    } else {
      if (lotTruck !== 'solo_comprador' && group.truckOption === 'solo_comprador') {
        group.truckOption = 'ambos';
      }
      if (lotFreightMode === 'por_km' && group.freightMode !== 'por_km') {
        group.freightMode = 'por_km';
        group.freightRatePerKmRD = lotRate;
      } else if (lotRate > 0 && group.freightRatePerKmRD === 0) {
        group.freightRatePerKmRD = lotRate;
      }
    }

    group.items.push({item, lot});
    group.subtotalRD += item.quantity * lot.priceRD;
    group.totalUnits += item.quantity;
  }

  return Array.from(groupMap.values());
}
