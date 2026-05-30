import { Rack, Server, PowerAnomaly } from '../types';

export const mockPowerAnomalies: PowerAnomaly[] = [
  {
    server_id: 1,
    server_name: 'SRV-001',
    rack_id: 1,
    rack_name: 'A01',
    avg_power_24h: 4200,
    nominal_power: 800,
    power_ratio: 5.25,
    is_critical: true,
    trend: 'rising',
  },
  {
    server_id: 9,
    server_name: 'SRV-009',
    rack_id: 6,
    rack_name: 'B02',
    avg_power_24h: 4000,
    nominal_power: 1800,
    power_ratio: 2.22,
    is_critical: true,
    trend: 'rising',
  },
];

export const mockRacks: Rack[] = [
  {
    id: 1,
    name: 'A01',
    total_units: 42,
    power_capacity: 8000,
    current_power: 5000,
    heat_dissipation: 1360,
    used_units: 4,
    remaining_power: 3000,
    is_overloaded: false,
    servers: [
      { id: 1, name: 'SRV-001', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 1, start_unit: 1, power_anomaly: { avg_power_24h: 4200, power_ratio: 5.25, is_critical: true, trend: 'rising' } },
      { id: 2, name: 'SRV-002', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 1, start_unit: 3, power_anomaly: null },
    ]
  },
  {
    id: 2,
    name: 'A02',
    total_units: 42,
    power_capacity: 8000,
    current_power: 1300,
    heat_dissipation: 1100,
    used_units: 4,
    remaining_power: 6700,
    is_overloaded: false,
    servers: [
      { id: 3, name: 'SRV-003', model: 'HP DL380', unit_size: 2, power_watts: 650, heat_watts: 550, rack_id: 2, start_unit: 1, power_anomaly: null },
      { id: 4, name: 'SRV-004', model: 'HP DL380', unit_size: 2, power_watts: 650, heat_watts: 550, rack_id: 2, start_unit: 3, power_anomaly: null },
    ]
  },
  {
    id: 3,
    name: 'A03',
    total_units: 42,
    power_capacity: 8000,
    current_power: 1500,
    heat_dissipation: 1275,
    used_units: 4,
    remaining_power: 6500,
    is_overloaded: false,
    servers: [
      { id: 5, name: 'SRV-005', model: 'Dell R940', unit_size: 4, power_watts: 1500, heat_watts: 1275, rack_id: 3, start_unit: 1, power_anomaly: null },
    ]
  },
  {
    id: 4,
    name: 'A04',
    total_units: 42,
    power_capacity: 8000,
    current_power: 1400,
    heat_dissipation: 1190,
    used_units: 4,
    remaining_power: 6600,
    is_overloaded: false,
    servers: [
      { id: 6, name: 'SRV-006', model: 'Lenovo SR650', unit_size: 2, power_watts: 700, heat_watts: 595, rack_id: 4, start_unit: 1, power_anomaly: null },
      { id: 7, name: 'SRV-007', model: 'Lenovo SR650', unit_size: 2, power_watts: 700, heat_watts: 595, rack_id: 4, start_unit: 3, power_anomaly: null },
    ]
  },
  {
    id: 5,
    name: 'B01',
    total_units: 42,
    power_capacity: 8000,
    current_power: 800,
    heat_dissipation: 680,
    used_units: 2,
    remaining_power: 7200,
    is_overloaded: false,
    servers: [
      { id: 8, name: 'SRV-008', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 5, start_unit: 1, power_anomaly: null },
    ]
  },
  {
    id: 6,
    name: 'B02',
    total_units: 42,
    power_capacity: 8000,
    current_power: 4600,
    heat_dissipation: 2040,
    used_units: 6,
    remaining_power: 3400,
    is_overloaded: false,
    servers: [
      { id: 9, name: 'SRV-009', model: 'HP DL580', unit_size: 4, power_watts: 1800, heat_watts: 1530, rack_id: 6, start_unit: 1, power_anomaly: { avg_power_24h: 4000, power_ratio: 2.22, is_critical: true, trend: 'rising' } },
      { id: 10, name: 'SRV-010', model: 'Dell R640', unit_size: 2, power_watts: 600, heat_watts: 510, rack_id: 6, start_unit: 5, power_anomaly: null },
    ]
  },
  {
    id: 7,
    name: 'B03',
    total_units: 42,
    power_capacity: 8000,
    current_power: 0,
    heat_dissipation: 0,
    used_units: 0,
    remaining_power: 8000,
    is_overloaded: false,
    servers: []
  },
  {
    id: 8,
    name: 'B04',
    total_units: 42,
    power_capacity: 8000,
    current_power: 7600,
    heat_dissipation: 6460,
    used_units: 20,
    remaining_power: 400,
    is_overloaded: false,
    servers: [
      { id: 19, name: 'SRV-019', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 1, power_anomaly: null },
      { id: 20, name: 'SRV-020', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 3, power_anomaly: null },
      { id: 21, name: 'SRV-021', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 5, power_anomaly: null },
      { id: 22, name: 'SRV-022', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 7, power_anomaly: null },
      { id: 23, name: 'SRV-023', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 9, power_anomaly: null },
      { id: 24, name: 'SRV-024', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 11, power_anomaly: null },
      { id: 25, name: 'SRV-025', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 13, power_anomaly: null },
      { id: 26, name: 'SRV-026', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: 8, start_unit: 15, power_anomaly: null },
      { id: 27, name: 'SRV-027', model: 'Dell R750', unit_size: 2, power_watts: 600, heat_watts: 510, rack_id: 8, start_unit: 17, power_anomaly: null },
    ]
  },
];

export const mockUnassignedServers: Server[] = [
  { id: 11, name: 'SRV-011', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 12, name: 'SRV-012', model: 'HP DL380', unit_size: 2, power_watts: 650, heat_watts: 550, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 13, name: 'SRV-013', model: 'Dell R940', unit_size: 4, power_watts: 1500, heat_watts: 1275, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 14, name: 'SRV-014', model: 'Lenovo SR650', unit_size: 2, power_watts: 700, heat_watts: 595, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 15, name: 'SRV-015', model: 'Dell R750', unit_size: 2, power_watts: 800, heat_watts: 680, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 16, name: 'SRV-016', model: 'HP DL580', unit_size: 4, power_watts: 1800, heat_watts: 1530, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 17, name: 'SRV-017', model: 'Dell R640', unit_size: 2, power_watts: 600, heat_watts: 510, rack_id: null, start_unit: null, power_anomaly: null },
  { id: 18, name: 'SRV-018', model: 'Dell R640', unit_size: 2, power_watts: 600, heat_watts: 510, rack_id: null, start_unit: null, power_anomaly: null },
];

export const mockStats = {
  total_racks: 8,
  total_servers: 26,
  total_power: 16600,
  total_capacity: 64000,
  avg_pue: 1.35,
  alert_count: 0,
};
