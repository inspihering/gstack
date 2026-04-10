/**
 * Minimal Apify REST API client.
 *
 * Docs: https://docs.apify.com/api/v2
 */

import { requireApiKey } from "./auth.ts";

const BASE_URL = "https://api.apify.com/v2";

export interface ActorRun {
  id: string;
  actId: string;
  status: string;
  startedAt: string;
  finishedAt?: string;
  defaultDatasetId: string;
  defaultKeyValueStoreId: string;
}

export interface Dataset {
  id: string;
  name?: string;
  itemCount: number;
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<unknown> {
  const apiKey = requireApiKey();
  const url = `${BASE_URL}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Apify API error ${res.status}: ${body}`);
  }

  return res.json();
}

/**
 * Get the authenticated user's profile (useful for verifying the key works).
 */
export async function getUser(): Promise<{ data: { username: string; email: string } }> {
  return apiFetch("/users/me") as Promise<{ data: { username: string; email: string } }>;
}

/**
 * Run an Apify actor and return the run record.
 *
 * @param actorId - Actor ID or name, e.g. "apify/web-scraper"
 * @param input   - JSON input for the actor
 * @param waitSecs - How long to wait for the run to finish (0 = fire-and-forget)
 */
export async function runActor(
  actorId: string,
  input: Record<string, unknown> = {},
  waitSecs = 0,
): Promise<{ data: ActorRun }> {
  const query = waitSecs > 0 ? `?waitForFinish=${waitSecs}` : "";
  return apiFetch(`/acts/${encodeURIComponent(actorId)}/runs${query}`, {
    method: "POST",
    body: JSON.stringify(input),
  }) as Promise<{ data: ActorRun }>;
}

/**
 * Get a run by its ID.
 */
export async function getRun(runId: string): Promise<{ data: ActorRun }> {
  return apiFetch(`/actor-runs/${runId}`) as Promise<{ data: ActorRun }>;
}

/**
 * Fetch items from a dataset.
 */
export async function getDatasetItems(
  datasetId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<{ data: { items: unknown[]; total: number } }> {
  const params = new URLSearchParams();
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.offset !== undefined) params.set("offset", String(options.offset));
  const query = params.toString() ? `?${params}` : "";
  return apiFetch(`/datasets/${datasetId}/items${query}`) as Promise<{
    data: { items: unknown[]; total: number };
  }>;
}

/**
 * Read a value from a key-value store.
 */
export async function getKeyValueStoreRecord(
  storeId: string,
  key: string,
): Promise<unknown> {
  return apiFetch(`/key-value-stores/${storeId}/records/${encodeURIComponent(key)}`);
}
