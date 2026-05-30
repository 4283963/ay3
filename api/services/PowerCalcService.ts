import pool from '../config/database';
import { RowDataPacket, OkPacket } from 'mysql2';

export interface Server {
  id: number;
  name: string;
  model: string;
  unit_size: number;
  power_watts: number;
  heat_watts: number;
  rack_id: number | null;
  start_unit: number | null;
}

export interface Rack {
  id: number;
  name: string;
  total_units: number;
  power_capacity: number;
  current_power: number;
  heat_dissipation: number;
  used_units: number;
  servers: Server[];
}

export interface PowerCalcResult {
  current_power: number;
  power_capacity: number;
  remaining_power: number;
  heat_dissipation: number;
  used_units: number;
  total_units: number;
  is_overloaded: boolean;
  excess_power: number;
}

export class PowerCalcService {
  static async calculateRackPower(rackId: number): Promise<PowerCalcResult> {
    const [racks] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM racks WHERE id = ?',
      [rackId]
    );

    if (racks.length === 0) {
      throw new Error('Rack not found');
    }

    const rack = racks[0];

    const [servers] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM servers WHERE rack_id = ?',
      [rackId]
    );

    const currentPower = servers.reduce(
      (sum: number, s: any) => sum + parseFloat(s.power_watts),
      0
    );

    const heatDissipation = servers.reduce(
      (sum: number, s: any) => sum + parseFloat(s.heat_watts),
      0
    );

    const usedUnits = servers.reduce(
      (sum: number, s: any) => sum + parseInt(s.unit_size),
      0
    );

    const powerCapacity = parseFloat(rack.power_capacity);
    const isOverloaded = currentPower > powerCapacity;

    return {
      current_power: Math.round(currentPower),
      power_capacity: powerCapacity,
      remaining_power: Math.round(Math.max(0, powerCapacity - currentPower)),
      heat_dissipation: Math.round(heatDissipation),
      used_units: usedUnits,
      total_units: rack.total_units,
      is_overloaded: isOverloaded,
      excess_power: Math.round(Math.max(0, currentPower - powerCapacity))
    };
  }

  static async checkUnitAvailability(
    rackId: number,
    startUnit: number,
    unitSize: number,
    excludeServerId?: number
  ): Promise<boolean> {
    const [racks] = await pool.query<RowDataPacket[]>(
      'SELECT total_units FROM racks WHERE id = ?',
      [rackId]
    );

    if (racks.length === 0) {
      throw new Error('Rack not found');
    }

    const totalUnits = racks[0].total_units;
    const endUnit = startUnit + unitSize - 1;

    if (startUnit < 1 || endUnit > totalUnits) {
      return false;
    }

    let sql = `
      SELECT start_unit, unit_size 
      FROM servers 
      WHERE rack_id = ? 
        AND start_unit IS NOT NULL
    `;
    
    const params: any[] = [rackId];
    
    if (excludeServerId) {
      sql += ' AND id != ?';
      params.push(excludeServerId);
    }

    const [servers] = await pool.query<RowDataPacket[]>(sql, params);

    for (const server of servers as any[]) {
      const sStart = parseInt(server.start_unit);
      const sEnd = sStart + parseInt(server.unit_size) - 1;
      
      if (!(endUnit < sStart || startUnit > sEnd)) {
        return false;
      }
    }

    return true;
  }
}
