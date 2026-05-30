import { create } from 'zustand';
import { Rack, Server, Stats, PowerAnomaly } from '@/types';
import { mockRacks, mockUnassignedServers, mockStats, mockPowerAnomalies } from '@/mock/data';

interface DataCenterState {
  racks: Rack[];
  unassignedServers: Server[];
  stats: Stats | null;
  anomalies: PowerAnomaly[];
  selectedRack: Rack | null;
  isLoading: boolean;
  isOperating: boolean;
  useMockData: boolean;
  alertMessage: {
    type: 'success' | 'error' | 'warning';
    message: string;
    visible: boolean;
  } | null;

  fetchData: () => Promise<void>;
  setSelectedRack: (rack: Rack | null) => void;
  setAlert: (type: 'success' | 'error' | 'warning', message: string) => void;
  clearAlert: () => void;
  mountServer: (serverId: number, rackId: number, startUnit: number) => Promise<{ success: boolean; error?: string; message?: string; excess?: number }>;
  unmountServer: (serverId: number) => Promise<{ success: boolean; error?: string; message?: string }>;
}

const API_BASE = 'http://localhost:3001/api';
const REQUEST_TIMEOUT_MS = 10000;

function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  return fetch(url, {
    ...options,
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeoutId);
  });
}

export const useDataCenterStore = create<DataCenterState>((set, get) => ({
  racks: [],
  unassignedServers: [],
  stats: null,
  anomalies: [],
  selectedRack: null,
  isLoading: false,
  isOperating: false,
  useMockData: false,
  alertMessage: null,

  fetchData: async () => {
    set({ isLoading: true });
    try {
      const [racksRes, serversRes, statsRes] = await Promise.all([
        fetchWithTimeout(`${API_BASE}/racks`),
        fetchWithTimeout(`${API_BASE}/servers/unassigned`),
        fetchWithTimeout(`${API_BASE}/stats`),
      ]);

      const racksData = await racksRes.json();
      const serversData = await serversRes.json();
      const statsData = await statsRes.json();

      if (racksData.success === false || !racksData.racks) {
        throw new Error('API unavailable');
      }

      const currentSelected = get().selectedRack;
      const updatedSelected = currentSelected
        ? racksData.racks.find((r: Rack) => r.id === currentSelected.id) || null
        : null;

      set({
        racks: racksData.racks || [],
        unassignedServers: serversData.servers || [],
        stats: statsData,
        anomalies: racksData.anomalies || [],
        selectedRack: updatedSelected,
        isLoading: false,
        useMockData: false,
      });
    } catch (error) {
      console.log('Using mock data (API unavailable)');
      const currentSelected = get().selectedRack;
      const updatedSelected = currentSelected
        ? mockRacks.find((r: Rack) => r.id === currentSelected.id) || null
        : null;
      
      set({
        racks: JSON.parse(JSON.stringify(mockRacks)),
        unassignedServers: JSON.parse(JSON.stringify(mockUnassignedServers)),
        stats: mockStats,
        anomalies: JSON.parse(JSON.stringify(mockPowerAnomalies)),
        selectedRack: updatedSelected,
        isLoading: false,
        useMockData: true,
      });
    }
  },

  setSelectedRack: (rack) => set({ selectedRack: rack }),

  setAlert: (type, message) => {
    set({ alertMessage: { type, message, visible: true } });
    setTimeout(() => {
      set({ alertMessage: null });
    }, 5000);
  },

  clearAlert: () => set({ alertMessage: null }),

  mountServer: async (serverId: number, rackId: number, startUnit: number) => {
    const state = get();
    if (state.isOperating) {
      return { success: false, error: 'OPERATION_IN_PROGRESS', message: '当前有操作正在进行，请稍后再试' };
    }

    set({ isOperating: true });

    try {
      if (state.useMockData) {
        await new Promise(resolve => setTimeout(resolve, 200));

        const server = state.unassignedServers.find(s => s.id === serverId);
        if (!server) {
          return { success: false, error: 'SERVER_NOT_FOUND', message: '服务器不存在' };
        }

        const rack = state.racks.find(r => r.id === rackId);
        if (!rack) {
          return { success: false, error: 'RACK_NOT_FOUND', message: '机柜不存在' };
        }

        const occupiedUnits = new Set<number>();
        rack.servers.forEach((s) => {
          for (let i = s.start_unit!; i < s.start_unit! + s.unit_size; i++) {
            occupiedUnits.add(i);
          }
        });

        for (let i = startUnit; i < startUnit + server.unit_size; i++) {
          if (occupiedUnits.has(i) || i > rack.total_units) {
            return { success: false, error: 'UNIT_OCCUPIED', message: '目标U位已被占用或超出机柜范围' };
          }
        }

        const newPower = rack.current_power + server.power_watts;
        if (newPower > rack.power_capacity) {
          const excess = newPower - rack.power_capacity;
          return {
            success: false,
            error: 'POWER_OVERLOAD',
            message: `机柜总功率 ${newPower}W 超过额定上限 ${rack.power_capacity}W，上架操作已回滚`,
            excess,
          };
        }

        const mountedServer: Server = {
          ...server,
          rack_id: rackId,
          start_unit: startUnit,
        };

        const updatedRacks = state.racks.map(r => {
          if (r.id === rackId) {
            return {
              ...r,
              current_power: newPower,
              heat_dissipation: r.heat_dissipation + server.heat_watts,
              used_units: r.used_units + server.unit_size,
              remaining_power: r.power_capacity - newPower,
              servers: [...r.servers, mountedServer],
            };
          }
          return r;
        });

        const updatedUnassigned = state.unassignedServers.filter(s => s.id !== serverId);
        const newStats = {
          ...state.stats!,
          total_power: state.stats!.total_power + server.power_watts,
          total_servers: state.stats!.total_servers,
        };

        const newSelected = get().selectedRack?.id === rackId
          ? updatedRacks.find(r => r.id === rackId) || null
          : get().selectedRack;

        set({
          racks: updatedRacks,
          unassignedServers: updatedUnassigned,
          stats: newStats,
          selectedRack: newSelected,
        });

        return { success: true };
      }

      const response = await fetchWithTimeout(`${API_BASE}/servers/${serverId}/mount`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rack_id: rackId, start_unit: startUnit }),
      });

      const result = await response.json();
      
      if (result.success) {
        await get().fetchData();
      }

      return result;
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        return { success: false, error: 'TIMEOUT', message: '请求超时，可能是服务器繁忙或发生死锁，请稍后重试' };
      }
      return { success: false, error: 'NETWORK_ERROR', message: '网络错误，请稍后重试' };
    } finally {
      set({ isOperating: false });
    }
  },

  unmountServer: async (serverId: number) => {
    const state = get();
    if (state.isOperating) {
      return { success: false, error: 'OPERATION_IN_PROGRESS', message: '当前有操作正在进行，请稍后再试' };
    }

    set({ isOperating: true });

    try {
      if (state.useMockData) {
        await new Promise(resolve => setTimeout(resolve, 200));

        const rack = state.racks.find(r => r.servers.some(s => s.id === serverId));
        if (!rack) {
          return { success: false, error: 'SERVER_NOT_FOUND', message: '服务器不存在或未上架' };
        }

        const server = rack.servers.find(s => s.id === serverId)!;
        const newPower = rack.current_power - server.power_watts;

        const unassignedServer: Server = {
          ...server,
          rack_id: null,
          start_unit: null,
        };

        const updatedRacks = state.racks.map(r => {
          if (r.id === rack.id) {
            return {
              ...r,
              current_power: newPower,
              heat_dissipation: r.heat_dissipation - server.heat_watts,
              used_units: r.used_units - server.unit_size,
              remaining_power: r.power_capacity - newPower,
              servers: r.servers.filter(s => s.id !== serverId),
            };
          }
          return r;
        });

        const updatedUnassigned = [...state.unassignedServers, unassignedServer];
        const newStats = {
          ...state.stats!,
          total_power: state.stats!.total_power - server.power_watts,
        };

        const newSelected = get().selectedRack?.id === rack.id
          ? updatedRacks.find(r => r.id === rack.id) || null
          : get().selectedRack;

        set({
          racks: updatedRacks,
          unassignedServers: updatedUnassigned,
          stats: newStats,
          selectedRack: newSelected,
        });

        return { success: true };
      }

      const response = await fetchWithTimeout(`${API_BASE}/servers/${serverId}/unmount`, {
        method: 'POST',
      });

      const result = await response.json();
      
      if (result.success) {
        await get().fetchData();
      }

      return result;
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        return { success: false, error: 'TIMEOUT', message: '请求超时，可能是服务器繁忙或发生死锁，请稍后重试' };
      }
      return { success: false, error: 'NETWORK_ERROR', message: '网络错误，请稍后重试' };
    } finally {
      set({ isOperating: false });
    }
  },
}));
