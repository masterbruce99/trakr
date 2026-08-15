const API_BASE = '/api/v9';

/**
 * Fetch full database payload from Express API.
 * Returns null if the server is offline or returns an error.
 */
export async function fetchFullDB() {
  try {
    const res = await fetch(`${API_BASE}/db`);
    if (!res.ok) throw new Error('API server returned error code');
    return await res.json();
  } catch (err) {
    console.warn('API Server offline or unreachable. Falling back to offline local storage.', err);
    return null;
  }
}

/**
 * Synchronize full database payload to Express API.
 * Returns true if successful, false otherwise.
 */
export async function syncFullDB(dbData) {
  try {
    const res = await fetch(`${API_BASE}/db`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dbData)
    });
    return res.ok;
  } catch (err) {
    console.warn('API sync failed. Data is safely saved in local storage.', err);
    return false;
  }
}
