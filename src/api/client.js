const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('lokalkoneksi_token');
  const isFormData = options.body instanceof FormData;
  const headers = {
    Accept: 'application/json',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Pastikan backend NestJS (npm run start:dev) sedang berjalan.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(
      data?.errors
        ? Object.values(data.errors).flat().join(', ')
        : data?.message || `Error ${res.status}`,
    );
    err.status = res.status;
    err.errors = data?.errors || null;
    throw err;
  }
  return data;
}
