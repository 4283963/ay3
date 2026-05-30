import { useState } from 'react';
import { Server, Zap, Package } from 'lucide-react';
import { useDataCenterStore } from '@/store/dataCenterStore';

export default function UnassignedServerList() {
  const { unassignedServers, selectedRack, setAlert, mountServer, isOperating } = useDataCenterStore();
  const [draggingServer, setDraggingServer] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, serverId: number) => {
    if (isOperating) return;
    setDraggingServer(serverId);
    e.dataTransfer.setData('serverId', String(serverId));
  };

  const handleDragEnd = () => {
    setDraggingServer(null);
  };

  const quickMount = async (serverId: number) => {
    if (isOperating) return;
    if (!selectedRack) {
      setAlert('warning', '请先点击选择一个机柜');
      return;
    }

    const server = unassignedServers.find(srv => srv.id === serverId);
    const size = server?.unit_size || 2;

    let availableUnit = 1;
    for (let u = 1; u <= selectedRack.total_units; u++) {
      const conflict = selectedRack.servers.some((s) => {
        return !(u + size - 1 < s.start_unit! || u > s.start_unit! + s.unit_size - 1);
      });
      if (!conflict && u + size - 1 <= selectedRack.total_units) {
        availableUnit = u;
        break;
      }
    }

    try {
      const result = await mountServer(serverId, selectedRack.id, availableUnit);

      if (result.success) {
        setAlert('success', `服务器上架成功！`);
      } else {
        setAlert('error', result.message || '上架失败');
      }
    } catch (error) {
      setAlert('error', '网络错误，请稍后重试');
    }
  };

  return (
    <div className="bg-slate-800/80 backdrop-blur border border-slate-700 rounded-2xl p-5 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Package className="w-5 h-5 text-cyan-400" />
        <h3 className="text-lg font-bold text-white">待上架服务器</h3>
        <span className="bg-cyan-500/20 text-cyan-400 text-xs px-2 py-0.5 rounded-full">
          {unassignedServers.length}
        </span>
      </div>

      <p className="text-slate-400 text-sm mb-4">
        拖拽服务器到右侧机柜U位，或点击"快速上架"
      </p>

      <div className="space-y-3 overflow-auto max-h-[calc(100vh-300px)] pr-2">
        {unassignedServers.map((server) => (
          <div
            key={server.id}
            draggable
            onDragStart={(e) => handleDragStart(e, server.id)}
            onDragEnd={handleDragEnd}
            className={`bg-slate-700/50 rounded-xl p-4 border border-slate-600 transition-all duration-200 ${
              draggingServer === server.id
                ? 'opacity-50 scale-95'
                : 'hover:border-cyan-500/50 hover:bg-slate-700/70 cursor-grab active:cursor-grabbing'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                <Server className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{server.name}</p>
                <p className="text-slate-400 text-sm truncate">{server.model}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs bg-slate-600 px-2 py-1 rounded text-slate-300">
                    {server.unit_size}U
                  </span>
                  <span className="flex items-center gap-1 text-xs text-amber-400">
                    <Zap className="w-3 h-3" />
                    {server.power_watts}W
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => quickMount(server.id)}
              disabled={isOperating}
              className={`w-full mt-3 text-white text-sm py-2 rounded-lg transition-colors font-medium ${
                isOperating
                  ? 'bg-slate-600 cursor-not-allowed'
                  : 'bg-cyan-600 hover:bg-cyan-500'
              }`}
            >
              {isOperating ? '操作中...' : '快速上架'}
            </button>
          </div>
        ))}

        {unassignedServers.length === 0 && (
          <div className="text-center py-8">
            <Package className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500">所有服务器已上架</p>
          </div>
        )}
      </div>
    </div>
  );
}
