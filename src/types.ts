export type TabId =
  | 'mercado'
  | 'pedidos'
  | 'vender'
  | 'mensajes'
  | 'perfil'
  | 'admin';

export type CategoryId =
  | 'todos'
  | 'platanos'
  | 'vegetales'
  | 'frutas'
  | 'granos'
  | 'cafe_cacao';

export type LotStatus = 'Disponible ahora' | 'En Cosecha' | 'Agotado';

export type UserRole = 'comprador' | 'productor' | 'admin';

export type TruckOption = 'incluido_flete' | 'solo_comprador' | 'ambos';

export type FreightMode = 'por_km' | 'negociable' | 'incluido';

export type FreightPricingChoice = 'por_km' | 'negociar' | 'gratis_incluido';

export interface HarvestLot {
  id: string;
  producerId?: string;
  name: string;
  category: Exclude<CategoryId, 'todos'>;
  province: string;
  municipality: string;
  producerName: string;
  cooperativeName: string;
  verified: boolean;
  priceRD: number;
  unit: string;
  availableQty: number;
  minOrderQty: number;
  status: LotStatus;
  harvestDate: string;
  qualityGrade: string;
  description: string;
  imageUrl: string;
  isMine?: boolean;
  truckOption?: TruckOption;
  freightMode?: FreightMode;
  freightRatePerKmRD?: number;
}

export interface CartItem {
  lotId: string;
  quantity: number;
}

export type OrderStage = 'En Proceso' | 'En Camino' | 'Entregado';

export type RouteIncidentSeverity = 'demora' | 'alerta';

export interface RouteIncident {
  id: string;
  title: string;
  detail: string;
  location: string;
  reportedAt: string;
  delayMinutes?: number;
  severity: RouteIncidentSeverity;
  resolved: boolean;
}

export interface OrderLineItem {
  lotId: string;
  lotName: string;
  producerName: string;
  province: string;
  unit: string;
  unitPriceRD: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  buyerId?: string;
  producerId?: string;
  createdAt: string;
  stage: OrderStage;
  deliveryMethod:
    | 'cooperativa'
    | 'finca'
    | 'camion_productor'
    | 'comprador_lleva';
  deliveryFeeRD: number;
  freightPricing?: FreightPricingChoice;
  distanceKm?: number;
  ratePerKmRD?: number;
  paymentMethod: 'contra_entrega' | 'transferencia';
  destination: string;
  items: OrderLineItem[];
  totalRD: number;
  routeIncident?: RouteIncident;
}

export interface ProducerDispatchConfig {
  deliveryMethod: 'camion_productor' | 'comprador_lleva';
  freightPricing: FreightPricingChoice;
  distanceKm: number;
}

export interface MultiProducerCheckoutPayload {
  dispatchByProducer: Record<string, ProducerDispatchConfig>;
  paymentMethod: 'contra_entrega' | 'transferencia';
  destination: string;
}

export interface OfferPayload {
  proposedPriceRD: number;
  quantity: number;
  unit: string;
  offerStatus: 'pendiente' | 'aceptada' | 'rechazada';
}

export interface ChatMessage {
  id: string;
  sender: 'yo' | 'productor';
  text: string;
  timestamp: string;
  offer?: OfferPayload;
}

export interface NegotiationThread {
  id: string;
  lotId: string;
  lotName: string;
  lotImageUrl: string;
  listPriceRD: number;
  unit: string;
  producerName: string;
  province: string;
  verified: boolean;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface MarketReferencePrice {
  product: string;
  unit: string;
  region: string;
  priceRD: number;
  deltaPercent: number;
}

export interface UserProfile {
  id?: string;
  name: string;
  email?: string;
  organization: string;
  role: UserRole;
  province: string;
  phone: string;
  jadCode: string;
  verified: boolean;
  isActive?: boolean;
  savedAddress: string;
  documentId?: string;
  profileImageUrl?: string;
}

export type NotificationCategory = 'pedido' | 'percance' | 'oferta' | 'sistema';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  isRead: boolean;
  relatedId?: string | null;
  createdAt: string;
}

export interface AdminOverview {
  totalUsers: number;
  verifiedProducers: number;
  totalProducts: number;
  activeOrders: number;
  openIncidents: number;
  totalVolumeRD: number;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: UserProfile;
}
