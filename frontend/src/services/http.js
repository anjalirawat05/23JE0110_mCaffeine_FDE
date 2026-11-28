const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

export async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, { credentials: 'include', ...options });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }
  if (response.status === 204) return null;
  let data;
  try { data = await response.json(); } catch {
    throw new Error('Unexpected server response. Please try again.');
  }
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    error.fields = data.fields;
    error.fieldErrors = data.errors;
    if (response.status === 401 && !path.startsWith('/auth')) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    throw error;
  }
  return data;
}

export function jsonBody(body) {
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
