import { InspectionRecord, ProductCategory } from '../types';

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error ?? `Database API request failed (${response.status}).`);
  }

  return response.json() as Promise<T>;
}

let saveQueue = Promise.resolve();

function serializeSave<T>(save: () => Promise<T>): Promise<T> {
  const result = saveQueue.then(save);
  saveQueue = result.then(() => undefined, () => undefined);
  return result;
}

export function bootstrapDatabase(
  records: InspectionRecord[],
  categories: ProductCategory[]
) {
  return requestJson<{ records: InspectionRecord[]; categories: ProductCategory[] }>(
    '/api/bootstrap',
    { method: 'POST', body: JSON.stringify({ records, categories }) }
  );
}

export function saveRecords(records: InspectionRecord[]) {
  return serializeSave(() =>
    requestJson<InspectionRecord[]>('/api/records', {
      method: 'PUT',
      body: JSON.stringify(records),
    })
  );
}

export function saveCategories(categories: ProductCategory[]) {
  return serializeSave(() =>
    requestJson<ProductCategory[]>('/api/categories', {
      method: 'PUT',
      body: JSON.stringify(categories),
    })
  );
}