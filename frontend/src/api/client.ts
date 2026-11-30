import type {
  ApiErrorResponse,
  CategoriesResponse,
  CategoryDetailResponse,
  DispatchedEmail,
  EnquiryRequest,
  EnquiryResponse,
  FeaturedProductsResponse,
  ProductDetailResponse,
  ProductSearchResponse,
} from '@catalogue/shared';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = data as ApiErrorResponse | null;
    throw new ApiClientError(
      response.status,
      parsedError?.error?.code ?? 'REQUEST_FAILED',
      parsedError?.error?.message ??
        `Request failed with status ${response.status}`,
      parsedError?.error?.details,
    );
  }

  return data as T;
}

export interface DevInboxResponse {
  salesInboxEmail: string;
  deliveryMode: string;
  emails: DispatchedEmail[];
}

export interface HealthResponse {
  status: string;
  devInboxEnabled: boolean;
  providers: {
    catalog: string;
    email: string;
  };
}

export const apiClient = {
  getFeaturedProducts(): Promise<FeaturedProductsResponse> {
    return requestJson<FeaturedProductsResponse>('/api/products/featured');
  },

  getCategories(): Promise<CategoriesResponse> {
    return requestJson<CategoriesResponse>('/api/categories');
  },

  getCategoryDetail(slug: string): Promise<CategoryDetailResponse> {
    return requestJson<CategoryDetailResponse>(
      `/api/categories/${encodeURIComponent(slug)}`,
    );
  },

  searchProducts(query: string): Promise<ProductSearchResponse> {
    const params = new URLSearchParams();
    if (query.trim()) {
      params.set('q', query.trim());
    }
    const qs = params.toString();
    return requestJson<ProductSearchResponse>(
      `/api/products${qs ? `?${qs}` : ''}`,
    );
  },

  getProductDetail(id: number): Promise<ProductDetailResponse> {
    return requestJson<ProductDetailResponse>(`/api/products/${id}`);
  },

  submitEnquiry(payload: EnquiryRequest): Promise<EnquiryResponse> {
    return requestJson<EnquiryResponse>('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>('/api/health');
  },

  getDevInbox(): Promise<DevInboxResponse> {
    return requestJson<DevInboxResponse>('/api/dev/inbox');
  },

  clearDevInbox(): Promise<void> {
    return requestJson<void>('/api/dev/inbox', { method: 'DELETE' });
  },
};
