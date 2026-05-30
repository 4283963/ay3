import pool from '../config/database';
import { PowerCalcResult } from './PowerCalcService';
import { RowDataPacket } from 'mysql2';
import { PoolConnection } from 'mysql2/promise';

export interface MountResult {
  success: boolean;
  error?: string;
  message?: string;
  rack?: PowerCalcResult;
  current_power?: number;
  power_capacity?: number;
  excess?: number;
}

const MAX_DEADLOCK_RETRIES = 3;
const DEADLOCK_ERROR_CODE = 1213;

function isDeadlockError(error: any): boolean {
  return (
    error?.code === 'ER_LOCK_DEADLOCK' ||
    error?.errno === DEADLOCK_ERROR_CODE ||
    (error?.message && error.message.includes('Deadlock found'))
  );
}

async function withDeadlockRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = MAX_DEADLOCK_RETRIES
): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (isDeadlockError(error) && attempt < maxRetries) {
        const delay = Math.min(100 * Math.pow(2, attempt - 1), 1000);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export class MountService {
  static async mountServer(
    serverId: number,
    rackId: number,
    startUnit: number
  ): Promise<MountResult> {
    return withDeadlockRetry(async () => {
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        const [racks] = await connection.query<RowDataPacket[]>(
          'SELECT * FROM racks WHERE id = ? FOR UPDATE',
          [rackId]
        );

        if (racks.length === 0) {
          await connection.rollback();
          return { success: false, error: 'RACK_NOT_FOUND', message: '目标机柜不存在' };
        }

        await connection.query<RowDataPacket[]>(
          'SELECT * FROM servers WHERE rack_id = ? ORDER BY id FOR UPDATE',
          [rackId]
        );

        const [servers] = await connection.query<RowDataPacket[]>(
          'SELECT * FROM servers WHERE id = ? FOR UPDATE',
          [serverId]
        );

        if (servers.length === 0) {
          await connection.rollback();
          return { success: false, error: 'SERVER_NOT_FOUND', message: '服务器不存在' };
        }

        const server = servers[0] as any;
        const unitSize = parseInt(server.unit_size);

        if (server.rack_id && server.rack_id !== rackId) {
          await connection.query<RowDataPacket[]>(
            'SELECT * FROM servers WHERE rack_id = ? ORDER BY id FOR UPDATE',
            [server.rack_id]
          );
        }

        const isAvailable = await MountService.checkUnitAvailabilityInTx(
          connection,
          rackId,
          startUnit,
          unitSize,
          serverId
        );

        if (!isAvailable) {
          await connection.rollback();
          return { success: false, error: 'UNIT_OCCUPIED', message: '目标U位已被占用或超出机柜范围' };
        }

        const [powerBeforeResult] = await connection.query<RowDataPacket[]>(
          'SELECT COALESCE(SUM(power_watts), 0) as current_power FROM servers WHERE rack_id = ?',
          [rackId]
        );
        const powerBefore = parseFloat((powerBeforeResult[0] as any).current_power);

        await connection.query(
          'UPDATE servers SET rack_id = ?, start_unit = ? WHERE id = ?',
          [rackId, startUnit, serverId]
        );

        const [powerAfterResult] = await connection.query<RowDataPacket[]>(
          'SELECT COALESCE(SUM(power_watts), 0) as current_power FROM servers WHERE rack_id = ?',
          [rackId]
        );
        const powerAfter = parseFloat((powerAfterResult[0] as any).current_power);

        const powerCapacity = parseFloat((racks[0] as any).power_capacity);

        if (powerAfter > powerCapacity) {
          await connection.rollback();

          try {
            await pool.query(
              `INSERT INTO audit_log (action, server_id, rack_id, power_before, power_after, result, error_message)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                'MOUNT',
                serverId,
                rackId,
                powerBefore,
                powerAfter,
                'ROLLBACK',
                `功率超载: ${powerAfter}W > ${powerCapacity}W`
              ]
            );
          } catch {}

          return {
            success: false,
            error: 'POWER_OVERLOAD',
            message: `机柜总功率 ${Math.round(powerAfter)}W 超过额定上限 ${powerCapacity}W，上架操作已回滚`,
            current_power: Math.round(powerAfter),
            power_capacity: powerCapacity,
            excess: Math.round(powerAfter - powerCapacity)
          };
        }

        await connection.commit();

        try {
          await pool.query(
            `INSERT INTO audit_log (action, server_id, rack_id, power_before, power_after, result)
             VALUES (?, ?, ?, ?, ?, ?)`,
            ['MOUNT', serverId, rackId, powerBefore, powerAfter, 'SUCCESS']
          );
        } catch {}

        const rackStats = await MountService.calculateRackPowerInTx(connection, rackId);

        return {
          success: true,
          rack: rackStats
        };
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    });
  }

  static async unmountServer(serverId: number): Promise<MountResult> {
    return withDeadlockRetry(async () => {
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        const [servers] = await connection.query<RowDataPacket[]>(
          'SELECT * FROM servers WHERE id = ? FOR UPDATE',
          [serverId]
        );

        if (servers.length === 0) {
          await connection.rollback();
          return { success: false, error: 'SERVER_NOT_FOUND', message: '服务器不存在' };
        }

        const server = servers[0] as any;
        const rackId = server.rack_id;

        if (!rackId) {
          await connection.rollback();
          return { success: false, error: 'SERVER_NOT_MOUNTED', message: '服务器未上架' };
        }

        const [racks] = await connection.query<RowDataPacket[]>(
          'SELECT * FROM racks WHERE id = ? FOR UPDATE',
          [rackId]
        );

        await connection.query<RowDataPacket[]>(
          'SELECT * FROM servers WHERE rack_id = ? ORDER BY id FOR UPDATE',
          [rackId]
        );

        const [powerBeforeResult] = await connection.query<RowDataPacket[]>(
          'SELECT COALESCE(SUM(power_watts), 0) as current_power FROM servers WHERE rack_id = ?',
          [rackId]
        );
        const powerBefore = parseFloat((powerBeforeResult[0] as any).current_power);

        await connection.query(
          'UPDATE servers SET rack_id = NULL, start_unit = NULL WHERE id = ?',
          [serverId]
        );

        const [powerAfterResult] = await connection.query<RowDataPacket[]>(
          'SELECT COALESCE(SUM(power_watts), 0) as current_power FROM servers WHERE rack_id = ?',
          [rackId]
        );
        const powerAfter = parseFloat((powerAfterResult[0] as any).current_power);

        await connection.commit();

        try {
          await pool.query(
            `INSERT INTO audit_log (action, server_id, rack_id, power_before, power_after, result)
             VALUES (?, ?, ?, ?, ?, ?)`,
            ['UNMOUNT', serverId, rackId, powerBefore, powerAfter, 'SUCCESS']
          );
        } catch {}

        const rackStats = await MountService.calculateRackPowerInTx(connection, rackId);

        return {
          success: true,
          rack: rackStats
        };
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    });
  }

  private static async checkUnitAvailabilityInTx(
    connection: PoolConnection,
    rackId: number,
    startUnit: number,
    unitSize: number,
    excludeServerId?: number
  ): Promise<boolean> {
    const [racks] = await connection.query<RowDataPacket[]>(
      'SELECT total_units FROM racks WHERE id = ?',
      [rackId]
    );

    if (racks.length === 0) return false;

    const totalUnits = (racks[0] as any).total_units;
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

    const [existingServers] = await connection.query<RowDataPacket[]>(sql, params);

    for (const srv of existingServers as any[]) {
      const sStart = parseInt(srv.start_unit);
      const sEnd = sStart + parseInt(srv.unit_size) - 1;

      if (!(endUnit < sStart || startUnit > sEnd)) {
        return false;
      }
    }

    return true;
  }

  private static async calculateRackPowerInTx(
    connection: PoolConnection,
    rackId: number
  ): Promise<PowerCalcResult> {
    const [racks] = await connection.query<RowDataPacket[]>(
      'SELECT * FROM racks WHERE id = ?',
      [rackId]
    );

    if (racks.length === 0) {
      throw new Error('Rack not found');
    }

    const rack = racks[0];

    const [servers] = await connection.query<RowDataPacket[]>(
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
}
