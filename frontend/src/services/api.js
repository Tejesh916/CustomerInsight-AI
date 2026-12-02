const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getApiBaseUrl() {
  return API_BASE_URL;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error(
      'API base URL is not configured. Set VITE_API_BASE_URL in your environment.'
    );
  }

  const url = `${API_BASE_URL}${path}`;
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers || {}),
      },
    });
  } catch (networkErr) {
    throw new Error(
      `Unable to reach the ChurnIQ ML backend (${API_BASE_URL}). Verify the backend server is running and CORS is configured.`
    );
  }

  if (!res.ok) {
    let detail = `Request failed with status ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson?.detail) {
        detail = Array.isArray(errJson.detail)
          ? errJson.detail.map((d) => `${d.loc?.slice(-1)[0] || 'field'}: ${d.msg}`).join('; ')
          : String(errJson.detail);
      }
    } catch {
      // keep default detail
    }
    throw new Error(detail);
  }

  return res.json();
}

export const api = {
  getHealth: () => request('/api/health'),
  getDashboardSummary: (filters) => request(`/api/dashboard/summary${buildQuery(filters)}`),
  getChurnDistribution: (filters) =>
    request(`/api/dashboard/churn-distribution${buildQuery(filters)}`),
  getInsights: (filters) => request(`/api/dashboard/insights${buildQuery(filters)}`),
  getCustomers: (params) => request(`/api/customers${buildQuery(params)}`),
  getCustomerProfile: (customerId) =>
    request(`/api/customers/${encodeURIComponent(customerId)}`),
  getModelPerformance: () => request('/api/model/performance'),
  getFeatureImportance: () => request('/api/model/feature-importance'),
  predictCustomer: (payload) =>
    request('/api/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  predictBatchCsv: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/predict/batch', {
      method: 'POST',
      body: formData,
    });
  },
  uploadAuditCsv: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/data/upload', {
      method: 'POST',
      body: formData,
    });
  },
  getExportDatasetUrl: () => `${API_BASE_URL}/api/data/export`,
};
