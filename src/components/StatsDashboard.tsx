import { Zap, Server, ThermometerSun, AlertTriangle } from 'lucide-react';
import { useDataCenterStore } from '@/store/dataCenterStore';

export default function StatsDashboard() {
  const { stats } = useDataCenterStore();

  if (!stats || stats.total_power === undefined || stats.total_capacity === undefined) return null;

  const powerPercentage = stats.total_capacity > 0 
    ? Math.round((stats.total_power / stats.total_capacity) * 100) 
    : 0;

  return (
    <div className="bg-slate-800/80 backdrop-blur border border-slate-700 rounded-2xl p-6 mb-6">
      <div className="grid grid-cols-4 gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <Server className="w-7 h-7 text-emerald-400" />
          </div>
          <div>
            <p className="text-slate-400 text-sm">机柜总数</p>
            <p className="text-2xl font-bold text-white font-mono">{stats.total_racks}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-cyan-500/20 flex items-center justify-center">
            <Server className="w-7 h-7 text-cyan-400" />
          </div>
          <div>
            <p className="text-slate-400 text-sm">服务器总数</p>
            <p className="text-2xl font-bold text-white font-mono">{stats.total_servers}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <Zap className="w-7 h-7 text-amber-400" />
          </div>
          <div>
            <p className="text-slate-400 text-sm">总功率 / 容量</p>
            <p className="text-2xl font-bold text-white font-mono">
              {stats.total_power.toLocaleString()}
              <span className="text-base text-slate-400">/{stats.total_capacity.toLocaleString()}W</span>
            </p>
            <div className="w-32 h-2 bg-slate-700 rounded-full mt-1 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  powerPercentage > 90 ? 'bg-red-500' : powerPercentage > 70 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(powerPercentage, 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
            stats.alert_count > 0 ? 'bg-red-500/20 animate-pulse' : 'bg-emerald-500/20'
          }`}>
            <AlertTriangle className={`w-7 h-7 ${stats.alert_count > 0 ? 'text-red-400' : 'text-emerald-400'}`} />
          </div>
          <div>
            <p className="text-slate-400 text-sm">告警数量</p>
            <p className={`text-2xl font-bold font-mono ${stats.alert_count > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {stats.alert_count}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
