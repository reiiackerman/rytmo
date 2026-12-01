// Di web (Vite dev) kosong: request lewat proxy /api. Di aplikasi native, isi
// VITE_API_BASE dengan alamat publik backend, mis. https://rytmo-api.example.com
export const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');
