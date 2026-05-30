import { X, Zap, ThermometerSun } from 'lucide-react';
import { useDataCenterStore } from '@/store/dataCenterStore';
import { useState } from 'react';

interface DropZoneProps {
  rackId: number;
  startUnit: number;
  isOccupied: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  onDrop: (rackId: number, startUnit: number) => void;
}

function DropZone({ rackId, startUnit, isOccupied, isDragging, isDropTarget, onDrop }: DropZoneProps) {
  const handleDragOver = (e: React.DragEvent) => {
    if (!isOccupied) {
      e.preventDefault();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isOccupied) {
      onDrop(rackId, startUnit);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`h-6 border-b border-slate-700/50 transition-all duration-200 ${
        isOccupied ? 'bg-slate-700/30' : 'bg-slate-800/50'
      } ${
        isDropTarget && !isOccupied && isDragging
          ? 'bg-emerald-500/30 border-emerald-500 ring-1 ring-emerald-400'
          : ''
      } ${
        !isOccupied && isDragging ? 'hover:bg-slate-600/30' : ''
      }`}
    />
  );
}

export default function RackDetail() {
  const { selectedRack, setSelectedRack, unassignedServers, setAlert, mountServer, unmountServer, isOperating } = useDataCenterStore();
  const [draggingServer, setDraggingServer] = useState<number | null>(null);
  const [dropTargetUnit, setDropTargetUnit] = useState<number | null>(null);

  if (!selectedRack) return null;

  const powerPercentage = selectedRack.power_capacity > 0 
    ? Math.round((selectedRack.current_power / selectedRack.power_capacity) * 100) 
    : 0;

  const handleDragStart = (e: React.DragEvent, serverId: number) => {
    if (isOperating) return;
    setDraggingServer(serverId);
    e.dataTransfer.setData('serverId', String(serverId));
  };

  const handleDragEnd = () => {
    setDraggingServer(null);
    setDropTargetUnit(null);
  };

  const handleDrop = async (rackId: number, startUnit: number) => {
    if (!draggingServer || isOperating) return;

    try {
      const result = await mountServer(draggingServer, rackId, startUnit);

      if (result.success) {
        setAlert('success', `服务器上架成功！`);
      } else {
        setAlert('error', result.message || '上架失败');
      }
    } catch (error) {
      setAlert('error', '网络错误，请稍后重试');
    } finally {
      handleDragEnd();
    }
  };

  const handleUnmount = async (serverId: number) => {
    if (isOperating) return;
    try {
      const result = await unmountServer(serverId);

      if (result.success) {
        setAlert('success', '服务器已下架');
      } else {
        setAlert('error', result.message || '下架失败');
      }
    } catch (error) {
      setAlert('error', '网络错误，请稍后重试');
    }
  };

  const getOccupiedUnits = () => {
    const occupied = new Set<number>();
    selectedRack.servers.forEach((server) => {
      for (let i = server.start_unit!; i < server.start_unit! + server.unit_size; i++) {
        occupied.add(i);
      }
    });
    return occupied;
  };

  const occupiedUnits = getOccupiedUnits();

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-slate-900/95 backdrop-blur-xl border-l border-slate-700 z-50 flex flex-col">
      <div className="p-6 border-b border-slate-700 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">机柜 {selectedRack.name}</h2>
          <p className="text-slate-400 text-sm">
            {selectedRack.servers.length} 台服务器
          </p>
        </div>
        <button
          onClick={() => setSelectedRack(null)}
          className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="p-6 border-b border-slate-700 space-y-4">
        <div className="flex items-center gap-3">
          <Zap className={`w-5 h-5 ${selectedRack.is_overloaded ? 'text-red-400' : 'text-emerald-400'}`} />
          <div className="flex-1">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">功率负载</span>
              <span className={`font-mono font-medium ${selectedRack.is_overloaded ? 'text-red-400' : 'text-white'}`}>
                {selectedRack.current_power.toLocaleString()}W / {selectedRack.power_capacity.toLocaleString()}W
              </span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full mt-1 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  selectedRack.is_overloaded ? 'bg-red-500 animate-pulse' : powerPercentage > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(powerPercentage, 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ThermometerSun className="w-5 h-5 text-orange-400" />
          <div className="flex-1">
            <span className="text-slate-400 text-sm">散热功耗: </span>
            <span className="text-orange-400 font-mono font-medium">
              {selectedRack.heat_dissipation.toLocaleString()}W
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <p className="text-slate-400 text-sm mb-4">U位示意图（拖拽服务器到空位上架）</p>
        
        <div className="relative bg-slate-800 rounded-xl p-3 border border-slate-700">
          <div className="absolute left-0 top-3 bottom-3 w-8 flex flex-col justify-between text-xs text-slate-500 text-center">
            <span>42U</span>
            <span>1U</span>
          </div>
          
          <div className="ml-10">
            {Array.from({ length: selectedRack.total_units }).map((_, index) => {
              const unitNum = selectedRack.total_units - index;
              const isOccupied = occupiedUnits.has(unitNum);
              const server = selectedRack.servers.find(
                (s) => unitNum >= s.start_unit! && unitNum < s.start_unit! + s.unit_size
              );
              const isFirstUnit = server && server.start_unit === unitNum;

              if (server && isFirstUnit) {
                const isCritical = server.power_anomaly?.is_critical;
                return (
                  <div
                    key={unitNum}
                    className={`relative rounded-lg p-2 mb-1 group transition-all ${
                      isCritical
                        ? 'bg-gradient-to-r from-red-600 to-red-500 animate-critical-pulse ring-2 ring-red-400'
                        : 'bg-gradient-to-r from-cyan-600 to-cyan-500'
                    }`}
                    style={{
                      height: `${server.unit_size * 24 + (server.unit_size - 1) * 1}px`,
                    }}
                  >
                    <div className="flex items-center justify-between h-full">
                      <div className="text-white text-xs">
                        <p className="font-medium flex items-center gap-1">
                          {server.name}
                          {isCritical && (
                            <span className="inline-flex items-center">
                              <span className="w-2 h-2 bg-yellow-400 rounded-full animate-flicker" />
                            </span>
                          )}
                        </p>
                        <p className={`opacity-75 ${isCritical ? 'text-red-200' : 'text-cyan-200'}`}>
                          {server.power_watts}W
                          {isCritical && (
                            <span className="ml-1">
                              → {server.power_anomaly?.avg_power_24h}W!
                            </span>
                          )}
                        </p>
                      </div>
                      <button
                        onClick={() => handleUnmount(server.id)}
                        className="opacity-0 group-hover:opacity-100 bg-red-700 hover:bg-red-800 text-white px-2 py-1 rounded text-xs transition-opacity"
                      >
                        下架
                      </button>
                    </div>
                  </div>
                );
              }

              if (server && !isFirstUnit) {
                return null;
              }

              return (
                <DropZone
                  key={unitNum}
                  rackId={selectedRack.id}
                  startUnit={unitNum}
                  isOccupied={isOccupied}
                  isDragging={draggingServer !== null}
                  isDropTarget={dropTargetUnit === unitNum}
                  onDrop={handleDrop}
                />
              );
            }).reverse()}
          </div>
        </div>

        <div className="mt-6">
          <h4 className="text-white font-medium mb-3">机柜内服务器</h4>
          <div className="space-y-2">
            {selectedRack.servers.map((server) => {
              const isCritical = server.power_anomaly?.is_critical;
              return (
                <div
                  key={server.id}
                  className={`rounded-lg p-3 border transition-all ${
                    isCritical
                      ? 'bg-red-900/50 border-red-500 animate-critical-pulse'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white text-sm font-medium flex items-center gap-2">
                        {server.name}
                        {isCritical && (
                          <span className="inline-flex items-center px-2 py-0.5 bg-red-600 rounded text-xs animate-flicker">
                            🔥 功耗异常
                          </span>
                        )}
                      </p>
                      <p className="text-slate-400 text-xs">{server.model}</p>
                      {isCritical && server.power_anomaly && (
                        <p className="text-red-400 text-xs mt-1">
                          24h平均: {server.power_anomaly.avg_power_24h}W 
                          ({(server.power_anomaly.power_ratio * 100).toFixed(0)}% 额定)
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-cyan-400 text-sm font-mono">U{server.start_unit}-{server.start_unit! + server.unit_size - 1}</p>
                      <p className={`text-xs font-mono ${isCritical ? 'text-red-400' : 'text-amber-400'}`}>
                        {server.power_watts}W
                        {isCritical && server.power_anomaly && ` → ${server.power_anomaly.avg_power_24h}W`}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            {selectedRack.servers.length === 0 && (
              <p className="text-slate-500 text-sm text-center py-4">暂无服务器</p>
            )}
          </div>
        </div>
      </div>

      <div className="p-6 border-t border-slate-700">
        <h4 className="text-white font-medium mb-3">快速上架 - 待部署服务器</h4>
        <div className="space-y-2 max-h-40 overflow-auto">
          {unassignedServers.map((server) => (
            <div
              key={server.id}
              draggable
              onDragStart={(e) => handleDragStart(e, server.id)}
              onDragEnd={handleDragEnd}
              className={`bg-slate-800 rounded-lg p-3 border border-slate-700 cursor-grab active:cursor-grabbing transition-all ${
                draggingServer === server.id ? 'opacity-50 scale-95' : 'hover:border-cyan-500/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white text-sm font-medium">{server.name}</p>
                  <p className="text-slate-400 text-xs">{server.model} · {server.unit_size}U</p>
                </div>
                <span className="text-amber-400 text-sm font-mono">{server.power_watts}W</span>
              </div>
            </div>
          ))}
          {unassignedServers.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-2">无待部署服务器</p>
          )}
        </div>
      </div>
    </div>
  );
}
