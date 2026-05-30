import { Rack } from '@/types';
import { useDataCenterStore } from '@/store/dataCenterStore';

interface RackCardProps {
  rack: Rack;
}

export default function RackCard({ rack }: RackCardProps) {
  const { selectedRack, setSelectedRack } = useDataCenterStore();
  const isSelected = selectedRack?.id === rack.id;
  const powerPercentage = Math.round((rack.current_power / rack.power_capacity) * 100);

  const getPowerColor = () => {
    if (rack.is_overloaded) return 'text-red-400';
    if (powerPercentage > 80) return 'text-amber-400';
    return 'text-emerald-400';
  };

  const getRingColor = () => {
    if (rack.is_overloaded) return '#f87171';
    if (powerPercentage > 80) return '#fbbf24';
    return '#34d399';
  };

  const circumference = 2 * Math.PI * 28;
  const strokeDashoffset = circumference - (Math.min(powerPercentage, 100) / 100) * circumference;

  return (
    <div
      onClick={() => setSelectedRack(isSelected ? null : rack)}
      className={`relative bg-slate-800/80 backdrop-blur border-2 rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:scale-[1.02] ${
        isSelected
          ? 'border-cyan-500 shadow-lg shadow-cyan-500/20'
          : rack.is_overloaded
          ? 'border-red-500/50 shadow-lg shadow-red-500/10'
          : 'border-slate-700 hover:border-slate-600'
      }`}
    >
      {rack.is_overloaded && (
        <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-medium animate-pulse">
          超载
        </div>
      )}

      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-bold text-white">{rack.name}</h3>
          <p className="text-slate-400 text-sm">
            U位: {rack.used_units}/{rack.total_units}
          </p>
        </div>

        <div className="relative w-16 h-16">
          <svg className="w-16 h-16 transform -rotate-90">
            <circle
              cx="32"
              cy="32"
              r="28"
              stroke="#334155"
              strokeWidth="4"
              fill="none"
            />
            <circle
              cx="32"
              cy="32"
              r="28"
              stroke={getRingColor()}
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${getPowerColor()} font-mono`}>
            {powerPercentage}%
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400">功率</span>
          <span className={`font-mono font-medium ${getPowerColor()}`}>
            {rack.current_power.toLocaleString()}W
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400">散热</span>
          <span className="text-orange-400 font-mono">
            {rack.heat_dissipation.toLocaleString()}W
          </span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-700">
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: rack.total_units }).map((_, i) => {
            const unitNum = i + 1;
            const server = rack.servers.find(
              (s) => unitNum >= s.start_unit! && unitNum < s.start_unit! + s.unit_size
            );
            const isFirstUnitOfServer = server && server.start_unit === unitNum;

            return (
              <div
                key={i}
                className={`w-2 h-1.5 rounded-sm ${
                  server
                    ? server.start_unit === unitNum
                      ? 'bg-cyan-500'
                      : 'bg-cyan-400/70'
                    : 'bg-slate-600'
                }`}
                title={server && isFirstUnitOfServer ? `${server.name} - ${server.model}` : ''}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
