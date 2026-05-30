import { AlertTriangle, Flame } from 'lucide-react';
import { useDataCenterStore } from '@/store/dataCenterStore';

export default function CriticalAlertBar() {
  const { anomalies, setSelectedRack, racks } = useDataCenterStore();
  
  const criticalAnomalies = anomalies.filter(a => a.is_critical);
  
  if (criticalAnomalies.length === 0) return null;

  const handleClickAnomaly = (rackId: number | null) => {
    if (!rackId) return;
    const rack = racks.find(r => r.id === rackId);
    if (rack) {
      setSelectedRack(rack);
    }
  };

  const marqueeContent = [
    ...criticalAnomalies,
    ...criticalAnomalies,
  ].map((anomaly, index) => (
    <span
      key={`${anomaly.server_id}-${index}`}
      className="inline-flex items-center gap-3 mx-12 cursor-pointer hover:underline"
      onClick={() => handleClickAnomaly(anomaly.rack_id)}
    >
      <Flame className="w-5 h-5 text-yellow-400 animate-flicker" />
      <span className="font-bold">
        ⚠️ {anomaly.server_name} @ 机柜 {anomaly.rack_name || '未知'}
      </span>
      <span className="text-yellow-200">
        功耗异常: {anomaly.avg_power_24h}W ({(anomaly.power_ratio * 100).toFixed(0)}% 额定值)
      </span>
      <span className="text-red-200 font-mono">
        趋势: {anomaly.trend === 'rising' ? '📈 持续攀升' : anomaly.trend === 'falling' ? '📉 下降' : '➡️ 稳定'}
      </span>
    </span>
  ));

  return (
    <div className="bg-gradient-to-r from-red-600 via-red-500 to-red-600 text-white py-3 overflow-hidden relative">
      <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-red-600 to-transparent z-10" />
      <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-red-600 to-transparent z-10" />
      
      <div className="flex items-center">
        <div className="flex-shrink-0 px-6 flex items-center gap-2 z-20">
          <AlertTriangle className="w-6 h-6 animate-pulse" />
          <span className="font-bold whitespace-nowrap">
            🔥 紧急告警 ({criticalAnomalies.length} 台)
          </span>
        </div>
        
        <div className="overflow-hidden flex-1">
          <div className="flex whitespace-nowrap animate-marquee">
            {marqueeContent}
          </div>
        </div>
      </div>
    </div>
  );
}
