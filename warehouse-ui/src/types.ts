export type UserRole = 'Admin' | 'Auditor' | 'Technician';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  date_joined?: string;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  status: 'STORED' | 'UNLOADED';
  location_code?: string | null;
  loaded_by_username?: string | null;
  unloaded_by_username?: string | null;
  created_at: string;
  updated_at: string;
  unloaded_at?: string | null;
}

export interface LocationSlot {
  id: number;
  code: string;
  row: number;
  col: string;
  is_transfer_point: boolean;
  is_occupied: boolean;
  pallet?: Pallet | null;
}

export interface Shuttle {
  id: number;
  shuttle_id: string;
  status: string;
  battery_percentage: number;
  last_position: string;
  updated_at: string;
}

export interface HistoricalRecord {
  id: number;
  date: string;
  occupied_count: number;
  free_count: number;
  total_locations: number;
  occupancy_percentage: number;
  notes?: string;
}

export interface AuditLog {
  id: number;
  action: string;
  pallet_number: string;
  location_code: string;
  performed_by_username: string;
  timestamp: string;
  details: string;
}

export interface DashboardData {
  current_statistics: {
    total_storage_locations: number;
    occupied_locations: number;
    free_locations: number;
    occupancy_percentage: number;
  };
  history_7_days: HistoricalRecord[];
  recent_audit_logs: AuditLog[];
  explanation: string;
}
