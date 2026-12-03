import {AuthTokenResponse} from '../types';

/**
 * In-memory token store only (never stored in localStorage/sessionStorage
 * to prevent token exfiltration via XSS).
 */
class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private readonly baseUrl: string;
  private refreshPromise: Promise<boolean> | null = null;

  constructor() {
    const configured = import.meta.env.VITE_API_URL as string | undefined;
    this.baseUrl = configured ? configured.replace(/\/$/, '') : '/api/v1';
  }

  public setTokens(accessToken: string | null, refreshToken: string | null) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }

  public clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
  }

  public hasToken(): boolean {
    return Boolean(this.accessToken);
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  private async tryRefresh(): Promise<boolean> {
    if (!this.refreshToken) return false;
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const res = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({refreshToken: this.refreshToken}),
        });
        if (!res.ok) {
          this.clearTokens();
          return false;
        }
        const data = (await res.json()) as AuthTokenResponse;
        this.setTokens(data.accessToken, data.refreshToken);
        return true;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  public async request<T>(
    path: string,
    options: RequestInit = {},
    retryOnUnauthorized = true
  ): Promise<T> {
    const headers = new Headers(options.headers);
    // Con FormData el navegador define el multipart con su boundary:
    // forzar Content-Type aquí lo rompería (FastAPI respondería 422).
    const isFormData =
      typeof FormData !== 'undefined' && options.body instanceof FormData;
    if (!headers.has('Content-Type') && options.body && !isFormData) {
      headers.set('Content-Type', 'application/json');
    }
    if (this.accessToken) {
      headers.set('Authorization', `Bearer ${this.accessToken}`);
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    });

    if (response.status === 401 && retryOnUnauthorized && this.refreshToken) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        return this.request<T>(path, options, false);
      }
    }

    if (!response.ok) {
      let message = `Error ${response.status}`;
      try {
        const errBody = (await response.json()) as {
          detail?: string | {msg?: string}[];
        };
        if (typeof errBody.detail === 'string') {
          message = errBody.detail;
        } else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) {
          message = errBody.detail[0].msg;
        } else if (errBody.detail) {
          message = JSON.stringify(errBody.detail);
        }
      } catch {
        // Ignore invalid JSON error bodies
      }
      const error = new Error(message) as Error & {status?: number};
      error.status = response.status;
      throw error;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }
}

export const apiClient = new ApiClient();
