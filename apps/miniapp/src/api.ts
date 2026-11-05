import { isCityId, type CityId, type CityOffer } from "@vkidon/domain";

export type RemoteCatalog = {
  preview: boolean;
  items: CityOffer[];
};

export type RemoteOrder = {
  number: string;
  status: "CREATED" | "CONFIRMED" | "READY" | "COMPLETED" | "CANCELLED" | "EXPIRED" | "FAILED";
  cityId: CityId;
  fulfillment: string;
  totalCents: number;
  createdAt: string;
  lines: Array<{ variantId: string; name: string; qty: number; unitCents: number; lineCents: number }>;
};

export class ApiClientError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

export function apiUrl(): string {
  return (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
}

export function apiEnabled(): boolean {
  return apiUrl().length > 0;
}

async function request<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (init.token) headers.set("authorization", `Bearer ${init.token}`);
  const response = await fetch(`${apiUrl()}${path}`, { ...init, headers });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = body && typeof body === "object" && "error" in body && typeof body.error === "string" ? body.error : "internal";
    throw new ApiClientError(code, response.status);
  }
  return body as T;
}

type RawCatalog = {
  preview?: boolean;
  items?: Array<{
    variant: Omit<CityOffer["variant"], "category" | "active"> & { category: string };
    offer: { variantId: string; cityId: string; priceCents: number; available: number };
  }>;
};

export async function fetchCatalog(cityId: CityId): Promise<RemoteCatalog> {
  const body = await request<RawCatalog>(`/v1/catalog?city=${cityId}`);
  const items = (body.items ?? []).flatMap((item): CityOffer[] => {
    if (item.variant.category !== "pouch" || !isCityId(item.offer.cityId)) return [];
    return [
      {
        variant: { ...item.variant, category: "pouch", active: true },
        offer: { ...item.offer, cityId: item.offer.cityId },
      },
    ];
  });
  return { preview: body.preview === true, items };
}

export async function createOrder(
  token: string,
  idempotencyKey: string,
  input: { cityId: CityId; lines: Array<{ variantId: string; qty: number }> },
): Promise<RemoteOrder> {
  return request<RemoteOrder>("/v1/orders", {
    method: "POST",
    token,
    headers: { "idempotency-key": idempotencyKey },
    body: JSON.stringify({ ...input, fulfillment: "pickup" }),
  });
}

export async function fetchOrders(token: string): Promise<RemoteOrder[]> {
  const body = await request<{ orders: RemoteOrder[] }>("/v1/orders", { token });
  return body.orders ?? [];
}

export async function fetchOrder(token: string, number: string): Promise<RemoteOrder> {
  return request<RemoteOrder>(`/v1/orders/${number}`, { token });
}

export type RemoteCity = {
  id: CityId;
  name: string;
  fulfillment: string;
  place: string | null;
  hours: string | null;
};

export async function fetchCities(): Promise<RemoteCity[]> {
  const body = await request<{ cities?: Array<Omit<RemoteCity, "id"> & { id: string }> }>("/v1/cities");
  return (body.cities ?? []).flatMap((city) => (isCityId(city.id) ? [{ ...city, id: city.id }] : []));
}

export async function login(initData: string): Promise<string> {
  const body = await request<{ token: string }>("/v1/auth/telegram", {
    method: "POST",
    body: JSON.stringify({ initData }),
  });
  return body.token;
}
