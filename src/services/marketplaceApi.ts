import {
  AdminOverview,
  AppNotification,
  AuthTokenResponse,
  CartItem,
  HarvestLot,
  LotStatus,
  MultiProducerCheckoutPayload,
  NegotiationThread,
  Order,
  RouteIncident,
  UserProfile,
  UserRole,
} from '../types';
import {apiClient} from './apiClient';

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  organization: string;
  role: Exclude<UserRole, 'admin'>;
  province: string;
  phone: string;
  documentId?: string;
}

export const marketplaceApi = {
  async checkBackendAvailable(): Promise<boolean> {
    try {
      const base = apiClient.getBaseUrl().replace(/\/api\/v1$/, '');
      const res = await fetch(`${base || ''}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(1500),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async login(email: string, password: string): Promise<AuthTokenResponse> {
    const res = await apiClient.request<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({email, password}),
    });
    apiClient.setTokens(res.accessToken, res.refreshToken);
    return res;
  },

  async register(payload: RegisterPayload): Promise<AuthTokenResponse> {
    const res = await apiClient.request<AuthTokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    apiClient.setTokens(res.accessToken, res.refreshToken);
    return res;
  },

  logout() {
    apiClient.clearTokens();
  },

  async updateProfile(profile: Partial<UserProfile>): Promise<UserProfile> {
    return apiClient.request<UserProfile>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify({
        name: profile.name,
        organization: profile.organization,
        role: profile.role === 'admin' ? undefined : profile.role,
        province: profile.province,
        phone: profile.phone,
        savedAddress: profile.savedAddress,
        documentId: profile.documentId,
      }),
    });
  },

  /** Sube la foto de perfil (comprador o productor) y devuelve el perfil actualizado. */
  async uploadProfileImage(file: File): Promise<UserProfile> {
    const form = new FormData();
    form.append('file', file);
    return apiClient.request<UserProfile>('/uploads/profile-image', {
      method: 'POST',
      body: form,
    });
  },

  async listProducts(): Promise<HarvestLot[]> {
    return apiClient.request<HarvestLot[]>('/products/');
  },

  async createProduct(lot: Omit<HarvestLot, 'id'>): Promise<HarvestLot> {
    return apiClient.request<HarvestLot>('/products/', {
      method: 'POST',
      body: JSON.stringify(lot),
    });
  },

  async updateProduct(
    lotId: string,
    updates: Partial<HarvestLot>
  ): Promise<HarvestLot> {
    return apiClient.request<HarvestLot>(`/products/${encodeURIComponent(lotId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async adjustProductStock(lotId: string, delta: number): Promise<HarvestLot> {
    return apiClient.request<HarvestLot>(
      `/products/${encodeURIComponent(lotId)}/stock`,
      {
        method: 'PATCH',
        body: JSON.stringify({delta}),
      }
    );
  },

  async updateProductStatus(
    lotId: string,
    status: LotStatus
  ): Promise<HarvestLot> {
    return apiClient.request<HarvestLot>(`/products/${encodeURIComponent(lotId)}`, {
      method: 'PATCH',
      body: JSON.stringify({status}),
    });
  },

  async deleteProduct(lotId: string): Promise<void> {
    return apiClient.request<void>(`/products/${encodeURIComponent(lotId)}`, {
      method: 'DELETE',
    });
  },

  async listOrders(): Promise<Order[]> {
    return apiClient.request<Order[]>('/orders/');
  },

  async checkout(
    cart: CartItem[],
    payload: MultiProducerCheckoutPayload
  ): Promise<Order[]> {
    return apiClient.request<Order[]>('/orders/checkout', {
      method: 'POST',
      body: JSON.stringify({
        items: cart,
        dispatchByProducer: payload.dispatchByProducer,
        paymentMethod: payload.paymentMethod,
        destination: payload.destination,
      }),
    });
  },

  async advanceOrderStage(orderId: string): Promise<Order> {
    return apiClient.request<Order>(
      `/orders/${encodeURIComponent(orderId)}/stage`,
      {method: 'PATCH'}
    );
  },

  async reportRouteIncident(
    orderId: string,
    incident: Omit<RouteIncident, 'id' | 'reportedAt' | 'resolved'>
  ): Promise<Order> {
    return apiClient.request<Order>(
      `/orders/${encodeURIComponent(orderId)}/incident`,
      {
        method: 'POST',
        body: JSON.stringify(incident),
      }
    );
  },

  async resolveRouteIncident(orderId: string): Promise<Order> {
    return apiClient.request<Order>(
      `/orders/${encodeURIComponent(orderId)}/incident/resolve`,
      {method: 'PATCH'}
    );
  },

  async cancelOrder(orderId: string): Promise<void> {
    return apiClient.request<void>(`/orders/${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
    });
  },

  async listThreads(): Promise<NegotiationThread[]> {
    return apiClient.request<NegotiationThread[]>('/messages/threads');
  },

  async openOrCreateThread(
    lotId: string,
    initialText?: string,
    offer?: {proposedPriceRD: number; quantity: number}
  ): Promise<NegotiationThread> {
    return apiClient.request<NegotiationThread>('/messages/threads', {
      method: 'POST',
      body: JSON.stringify({lotId, initialText, offer}),
    });
  },

  async sendMessage(
    threadId: string,
    text: string,
    offer?: {proposedPriceRD: number; quantity: number}
  ): Promise<NegotiationThread> {
    return apiClient.request<NegotiationThread>(
      `/messages/threads/${encodeURIComponent(threadId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({text, offer}),
      }
    );
  },

  async markThreadRead(threadId: string): Promise<NegotiationThread> {
    return apiClient.request<NegotiationThread>(
      `/messages/threads/${encodeURIComponent(threadId)}/read`,
      {method: 'PATCH'}
    );
  },

  async respondOffer(
    messageId: string,
    decision: 'aceptada' | 'rechazada'
  ): Promise<NegotiationThread> {
    return apiClient.request<NegotiationThread>(
      `/messages/messages/${encodeURIComponent(messageId)}/offer`,
      {
        method: 'PATCH',
        body: JSON.stringify({decision}),
      }
    );
  },

  async listNotifications(): Promise<AppNotification[]> {
    return apiClient.request<AppNotification[]>('/notifications/');
  },

  async markNotificationRead(id: string): Promise<AppNotification> {
    return apiClient.request<AppNotification>(
      `/notifications/${encodeURIComponent(id)}/read`,
      {method: 'PATCH'}
    );
  },

  async markAllNotificationsRead(): Promise<void> {
    return apiClient.request<void>('/notifications/read-all', {
      method: 'POST',
    });
  },

  async getAdminOverview(): Promise<AdminOverview> {
    return apiClient.request<AdminOverview>('/admin/overview');
  },

  async adminListUsers(): Promise<UserProfile[]> {
    return apiClient.request<UserProfile[]>('/admin/users');
  },

  async adminListOrders(): Promise<Order[]> {
    return apiClient.request<Order[]>('/admin/orders');
  },

  async adminVerifyUser(
    userId: string,
    verified: boolean,
    isActive?: boolean
  ): Promise<UserProfile> {
    return apiClient.request<UserProfile>(
      `/users/${encodeURIComponent(userId)}/verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({verified, isActive}),
      }
    );
  },
};
