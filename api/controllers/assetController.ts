import { Request, Response } from 'express';
import pool from '../config/database';
import { PowerCalcService } from '../services/PowerCalcService';
import { MountService } from '../services/MountService';
import { PowerAnomalyService } from '../services/PowerAnomalyService';
import { RowDataPacket } from 'mysql2';

export const getRacks = async (req: Request, res: Response) => {
  try {
    const [racks] = await pool.query<RowDataPacket[]>('SELECT * FROM racks ORDER BY name');
    
    const anomalies = await PowerAnomalyService.detectAnomalies(24);
    const anomalyMap = new Map(anomalies.map(a => [a.server_id, a]));
    
    const racksWithDetails = [];
    
    for (const rack of racks as any[]) {
      const [servers] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM servers WHERE rack_id = ? ORDER BY start_unit',
        [rack.id]
      );
      
      const powerStats = await PowerCalcService.calculateRackPower(rack.id);
      
      racksWithDetails.push({
        id: rack.id,
        name: rack.name,
        total_units: rack.total_units,
        power_capacity: parseFloat(rack.power_capacity),
        current_power: powerStats.current_power,
        heat_dissipation: powerStats.heat_dissipation,
        used_units: powerStats.used_units,
        remaining_power: powerStats.remaining_power,
        is_overloaded: powerStats.is_overloaded,
        servers: servers.map((s: any) => {
          const anomaly = anomalyMap.get(s.id);
          return {
            id: s.id,
            name: s.name,
            model: s.model,
            power_watts: parseFloat(s.power_watts),
            heat_watts: parseFloat(s.heat_watts),
            start_unit: s.start_unit,
            unit_size: s.unit_size,
            power_anomaly: anomaly ? {
              avg_power_24h: anomaly.avg_power_24h,
              power_ratio: anomaly.power_ratio,
              is_critical: anomaly.is_critical,
              trend: anomaly.trend,
            } : null,
          };
        })
      });
    }
    
    res.json({ racks: racksWithDetails, anomalies });
  } catch (error: any) {
    console.error('Get racks error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getUnassignedServers = async (req: Request, res: Response) => {
  try {
    const [servers] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM servers WHERE rack_id IS NULL ORDER BY name'
    );
    
    res.json({
      servers: servers.map((s: any) => ({
        id: s.id,
        name: s.name,
        model: s.model,
        power_watts: parseFloat(s.power_watts),
        heat_watts: parseFloat(s.heat_watts),
        unit_size: s.unit_size
      }))
    });
  } catch (error: any) {
    console.error('Get unassigned servers error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const mountServer = async (req: Request, res: Response) => {
  try {
    const serverId = parseInt(req.params.id);
    const { rack_id, start_unit } = req.body;
    
    if (!rack_id || !start_unit) {
      return res.status(400).json({ 
        success: false, 
        error: 'MISSING_PARAMS', 
        message: '缺少必要参数: rack_id 和 start_unit' 
      });
    }
    
    const result = await MountService.mountServer(serverId, rack_id, start_unit);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.json(result);
  } catch (error: any) {
    console.error('Mount server error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const unmountServer = async (req: Request, res: Response) => {
  try {
    const serverId = parseInt(req.params.id);
    
    const result = await MountService.unmountServer(serverId);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.json(result);
  } catch (error: any) {
    console.error('Unmount server error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getStats = async (req: Request, res: Response) => {
  try {
    const [racksCount] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM racks');
    const [serversCount] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM servers');
    const [totalPowerResult] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(power_watts), 0) as total FROM servers WHERE rack_id IS NOT NULL'
    );
    const [totalCapacityResult] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(power_capacity), 0) as total FROM racks'
    );
    
    const totalPower = parseFloat((totalPowerResult[0] as any).total);
    const totalCapacity = parseFloat((totalCapacityResult[0] as any).total);
    
    let overloadedCount = 0;
    const [racks] = await pool.query<RowDataPacket[]>('SELECT id FROM racks');
    
    for (const rack of racks as any[]) {
      const stats = await PowerCalcService.calculateRackPower(rack.id);
      if (stats.is_overloaded) {
        overloadedCount++;
      }
    }
    
    res.json({
      total_racks: (racksCount[0] as any).count,
      total_servers: (serversCount[0] as any).count,
      total_power: Math.round(totalPower),
      total_capacity: Math.round(totalCapacity),
      avg_pue: 1.35,
      alert_count: overloadedCount
    });
  } catch (error: any) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getPowerAnomalies = async (req: Request, res: Response) => {
  try {
    const hours = parseInt(req.query.hours as string) || 24;
    const anomalies = await PowerAnomalyService.detectAnomalies(hours);
    res.json({ anomalies });
  } catch (error: any) {
    console.error('Get power anomalies error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getServerPowerHistory = async (req: Request, res: Response) => {
  try {
    const serverId = parseInt(req.params.id);
    const hours = parseInt(req.query.hours as string) || 24;
    const history = await PowerAnomalyService.getServerPowerHistory(serverId, hours);
    res.json({ history });
  } catch (error: any) {
    console.error('Get server power history error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
