/* src/services/api.ts - Native Fetch Wrapper for Backend API Integration */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
}

// Client-side helper to get stored JWT token
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('ghost_coach_token');
  }
  return null;
};

// Client-side helper to get stored Refresh token
export const getRefreshToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('ghost_coach_refresh_token');
  }
  return null;
};

// Client-side helper to save authentication data
export const setAuthData = (token: string, refreshToken: string, user: any) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('ghost_coach_token', token);
    localStorage.setItem('ghost_coach_refresh_token', refreshToken);
    localStorage.setItem('ghost_coach_user', JSON.stringify(user));
  }
};

// Client-side helper to clear auth data on logout
export const clearAuthData = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('ghost_coach_token');
    localStorage.removeItem('ghost_coach_refresh_token');
    localStorage.removeItem('ghost_coach_user');
  }
};

// Client-side helper to get current logged-in user profile
export const getCurrentUser = (): any | null => {
  if (typeof window !== 'undefined') {
    const user = localStorage.getItem('ghost_coach_user');
    return user ? JSON.parse(user) : null;
  }
  return null;
};

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

// Core fetch wrapper
async function request(endpoint: string, options: RequestOptions = {}): Promise<any> {
  const url = `${BASE_URL}${endpoint}`;
  
  // Build headers
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...options.headers,
  };

  // Add auth header if token exists
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Parse body if it exists and is not FormData
  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body,
    });

    if (!response.ok) {
      // Handle 401 Unauthorized globally (session expired)
      if (response.status === 401 && !endpoint.includes('/api/auth/refreshtoken') && !endpoint.includes('/api/auth/login') && !endpoint.includes('/api/auth/register')) {
        if (isRefreshing) {
          return new Promise((resolve) => {
            subscribeTokenRefresh((newToken) => {
              // retry request with the new token
              const retryHeaders = {
                ...options.headers,
                'Authorization': `Bearer ${newToken}`,
              };
              resolve(request(endpoint, { ...options, headers: retryHeaders }));
            });
          });
        }

        isRefreshing = true;
        const refreshToken = getRefreshToken();

        if (refreshToken) {
          try {
            const refreshRes = await fetch(`${BASE_URL}/api/auth/refreshtoken`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refreshToken }),
            });

            if (refreshRes.ok) {
              const refreshData = await refreshRes.json();
              const newAccessToken = refreshData.accessToken;
              const newRefreshToken = refreshData.refreshToken || refreshToken;
              const user = getCurrentUser();
              setAuthData(newAccessToken, newRefreshToken, user);

              isRefreshing = false;
              onRefreshed(newAccessToken);

              // Retry original request
              const retryHeaders = {
                ...options.headers,
                'Authorization': `Bearer ${newAccessToken}`,
              };
              return await request(endpoint, { ...options, headers: retryHeaders });
            }
          } catch (refreshErr) {
            console.error('Failed to refresh token:', refreshErr);
          }
        }

        // If refresh failed or there was no token, log out
        isRefreshing = false;
        refreshSubscribers = [];
        clearAuthData();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        throw new Error('Session expired. Please sign in again.');
      }

      // Try to parse error message from API
      let errorMessage = 'An error occurred during the request.';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (_) {
        // Fallback to text or status text
        try {
          const textError = await response.text();
          errorMessage = textError || errorMessage;
        } catch (__) {}
      }

      throw new Error(errorMessage);
    }

    // Return empty object for empty responses (like 204 No Content)
    if (response.status === 204) {
      return {};
    }

    return await response.json();
  } catch (error: any) {
    throw error;
  }
}

// HTTP helper functions
export const api = {
  get: (endpoint: string) => request(endpoint, { method: 'GET' }),
  
  post: (endpoint: string, body: any) => request(endpoint, { method: 'POST', body }),
  
  put: (endpoint: string, body: any) => request(endpoint, { method: 'PUT', body }),
  
  delete: (endpoint: string) => request(endpoint, { method: 'DELETE' }),
  
  // Custom file upload helper for stance image multipart/form-data
  // Accepts an optional userContext string (e.g. "I am the third person in blue jersey")
  upload: (endpoint: string, file: File, userContext?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (userContext && userContext.trim()) {
      formData.append('userContext', userContext.trim());
    }
    return request(endpoint, {
      method: 'POST',
      body: formData,
    });
  },
};
