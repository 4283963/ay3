import pool from '../config/database';
import { RowDataPacket } from 'mysql2';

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

export class PowerAnomalyService {
  static readonly ANOMALY_THRESHOLD_RATIO = 2.0;
  static readonly CRITICAL_THRESHOLD_RATIO = 3.0;

  static async detectAnomalies(hours: number = 24): Promise<PowerAnomaly[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `
      SELECT
        s.id as server_id,
        s.name as server_name,
        s.rack_id,
        r.name as rack_name,
        s.power_watts as nominal_power,
        AVG(pm.power_watts) as avg_power_24h,
        (AVG(pm.power_watts) / s.power_watts) as power_ratio,
        (
          SELECT AVG(pm_recent.power_watts)
          FROM power_metrics pm_recent
          WHERE pm_recent.server_id = s.id
            AND pm_recent.sample_time >= NOW() - INTERVAL 2 HOUR
        ) as avg_power_2h
      FROM servers s
      LEFT JOIN racks r ON s.rack_id = r.id
      INNER JOIN power_metrics pm ON s.id = pm.server_id
      WHERE pm.sample_time >= NOW() - INTERVAL ? HOUR
        AND s.rack_id IS NOT NULL
      GROUP BY s.id, s.name, s.power_watts, s.rack_id, r.name
      HAVING power_ratio >= ?
      ORDER BY power_ratio DESC
      `,
      [hours, this.ANOMALY_THRESHOLD_RATIO * 0.5]
    );

    return rows.map((row: any) => {
      const avg2h = parseFloat(row.avg_power_2h || row.avg_power_24h);
      const avg24h = parseFloat(row.avg_power_24h);
      const diff = avg2h - avg24h * (2 / 24);

      let trend: 'rising' | 'falling' | 'stable' = 'stable';
      if (diff > avg24h * 0.1) {
        trend = 'rising';
      } else if (diff < -avg24h * 0.1) {
        trend = 'falling';
      }

      return {
        server_id: row.server_id,
        server_name: row.server_name,
        rack_id: row.rack_id,
        rack_name: row.rack_name,
        avg_power_24h: Math.round(avg24h),
        nominal_power: parseFloat(row.nominal_power),
        power_ratio: parseFloat(row.power_ratio),
        is_critical: parseFloat(row.power_ratio) >= this.CRITICAL_THRESHOLD_RATIO,
        trend,
      };
    });
  }

  static async getServerPowerHistory(
    serverId: number,
    hours: number = 24
  ): Promise<Array<{ time: string; power: number }>> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `
      SELECT
        DATE_FORMAT(sample_time, '%Y-%m-%d %H:00') as time,
        AVG(power_watts) as power
      FROM power_metrics
      WHERE server_id = ?
        AND sample_time >= NOW() - INTERVAL ? HOUR
      GROUP BY DATE_FORMAT(sample_time, '%Y-%m-%d %H:00')
      ORDER BY time DESC
      `,
      [serverId, hours]
    );

    return rows.map((row: any) => ({
      time: row.time,
      power: Math.round(parseFloat(row.power)),
    }));
  }

  static async insertPowerSample(serverId: number, rackId: number | null, powerWatts: number): Promise<void> {
    await pool.query(
      'INSERT INTO power_metrics (server_id, rack_id, power_watts) VALUES (?, ?, ?)',
      [serverId, rackId, powerWatts]
    );
  }
}
