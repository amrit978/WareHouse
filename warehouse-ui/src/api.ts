import { User, LocationSlot, Shuttle, DashboardData, Pallet } from './types';

// Read API_BASE_URL from Vite, CRA, or standard browser environment variables
export const API_BASE_URL =
  (import.meta as any).env?.VITE_API_BASE_URL ||
  (import.meta as any).env?.API_BASE_URL ||
  (import.meta as any).env?.REACT_APP_API_BASE_URL ||
  (typeof window !== 'undefined' && (window as any).__API_BASE_URL__) ||
  'http://127.0.0.1:8000';

class ApiClient {
  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    const token = localStorage.getItem('warehouse_token');
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 401) {
      localStorage.removeItem('warehouse_token');
      localStorage.removeItem('warehouse_user');
      window.dispatchEvent(new Event('auth_state_changed'));
      throw new Error('Session expired or unauthorized. Please log in again.');
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errorMsg =
        data.error ||
        data.detail ||
        (typeof data === 'object' ? Object.values(data).flat().join(' ') : 'An API error occurred.');
      throw new Error(errorMsg || `Request failed with status ${response.status}`);
    }
    return data as T;
  }

  // Health
  async checkHealth(): Promise<{ status: string }> {
    const res = await fetch(`${API_BASE_URL}/api/health/`);
    return this.handleResponse(res);
  }

  // Auth
  async login(credentials: { username: string; password: string }): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE_URL}/api/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return this.handleResponse(res);
  }

  async getCurrentUser(): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/api/auth/me/`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout/`, {
        method: 'POST',
        headers: this.getHeaders(),
      });
    } finally {
      localStorage.removeItem('warehouse_token');
      localStorage.removeItem('warehouse_user');
      window.dispatchEvent(new Event('auth_state_changed'));
    }
  }

  // Warehouse operations
  async getLocations(): Promise<LocationSlot[]> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/locations/`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }

  async getLocationDetail(code: string): Promise<LocationSlot> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/locations/${code}/`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }

  async loadPallet(payload: {
    pallet_number: string;
    barcode: string;
    product_name: string;
    quantity: number;
    destination: string;
  }): Promise<{ message: string; pallet: Pallet; location: LocationSlot }> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/load/`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse(res);
  }

  async unloadPallet(location_code: string): Promise<{ message: string; location: LocationSlot }> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/unload/`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ location_code }),
    });
    return this.handleResponse(res);
  }

  async transferPallet(payload: {
    pallet_number?: string;
    pallet_id?: number;
    target_location: string;
  }): Promise<{ message: string; pallet: Pallet; source_location: string; target_location: string }> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/transfer/`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse(res);
  }

  async getShuttleStatus(): Promise<Shuttle> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/shuttle/`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }

  async getDashboardData(): Promise<DashboardData> {
    const res = await fetch(`${API_BASE_URL}/api/warehouse/dashboard/`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }

  // Admin User Management
  async getUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE_URL}/api/users/`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }

  async createUser(payload: { username: string; email: string; password: string; role: string }): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/api/users/`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse(res);
  }

  async updateUser(id: number, payload: { role?: string; is_active?: boolean; email?: string }): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/api/users/${id}/`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse(res);
  }

  async resetPassword(userId: number, new_password: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE_URL}/api/users/${userId}/reset-password/`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ new_password }),
    });
    return this.handleResponse(res);
  }

  async deleteUser(userId: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE_URL}/api/users/${userId}/`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse(res);
  }
}

export const api = new ApiClient();
