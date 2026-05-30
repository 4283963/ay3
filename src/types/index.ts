export interface PowerAnomalyInfo {
  avg_power_24h: number;
  power_ratio: number;
  is_critical: boolean;
  trend: 'rising' | 'falling' | 'stable';
}

export interface Server {
  id: number;
  name: string;
  model: string;
  unit_size: number;
  power_watts: number;
  heat_watts: number;
  rack_id: number | null;
  start_unit: number | null;
  power_anomaly: PowerAnomalyInfo | null;
}

export interface PowerAnomaly {
  server_id: number;
  server_name: string;
  rack_id: number | null;
  rack_name: string | null;
  avg_power_24h: number;
  nominal_power: number;
  power_ratio: number;
  is_critical: boolean;
  trend: 'rising' | 'falling' | 'stable';
}

export interface Rack {
  id: number;
  name: string;
  total_units: number;
  power_capacity: number;
  current_power: number;
  heat_dissipation: number;
  used_units: number;
  remaining_power: number;
  is_overloaded: boolean;
  servers: Server[];
}

export interface Stats {
  total_racks: number;
  total_servers: number;
  total_power: number;
  total_capacity: number;
  avg_pue: number;
  alert_count: number;
}

export interface MountResult {
  success: boolean;
  error?: string;
  message?: string;
  rack?: {
    id: number;
    current_power: number;
    power_capacity: number;
    remaining_power: number;
    heat_dissipation: number;
    used_units: number;
    total_units: number;
  };
  current_power?: number;
  power_capacity?: number;
  excess?: number;
}
