import { useEffect } from 'react';
import { Server as ServerIcon, RefreshCw } from 'lucide-react';
import { useDataCenterStore } from '@/store/dataCenterStore';
import StatsDashboard from '@/components/StatsDashboard';
import RackCard from '@/components/RackCard';
import RackDetail from '@/components/RackDetail';
import UnassignedServerList from '@/components/UnassignedServerList';
import AlertMessage from '@/components/AlertMessage';
import CriticalAlertBar from '@/components/CriticalAlertBar';

export default function Home() {
  const { racks, fetchData, isLoading } = useDataCenterStore();

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-slate-900">
      <CriticalAlertBar />
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
      </div>

      <div className="relative z-10">
        <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-40">
          <div className="max-w-[1600px] mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
                  <ServerIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">智能机房电力监控系统</h1>
                  <p className="text-slate-400 text-sm">DataCenter Power Monitor</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={fetchData}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                  刷新数据
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-[1600px] mx-auto px-6 py-6">
          <StatsDashboard />

          <div className="flex gap-6">
            <div className="w-80 flex-shrink-0">
              <UnassignedServerList />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white">机房机柜拓扑</h2>
                <p className="text-slate-400 text-sm">点击机柜查看详情 · 拖拽服务器到机柜上架</p>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="bg-slate-800/50 rounded-2xl h-48 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-4">
                  {racks.map((rack) => (
                    <RackCard key={rack.id} rack={rack} />
                  ))}
                </div>
              )}

              <div className="mt-8 p-5 bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl">
                <h3 className="text-white font-bold mb-3">操作说明</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-start gap-2">
                    <span className="w-6 h-6 rounded bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
                    <p className="text-slate-300">从左侧"待上架服务器"列表拖拽服务器卡片</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-6 h-6 rounded bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
                    <p className="text-slate-300">点击任意机柜卡片打开右侧详情面板</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-6 h-6 rounded bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
                    <p className="text-slate-300">在详情面板的U位示意图中放置服务器</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-6 h-6 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-bold flex-shrink-0">!</span>
                    <p className="text-slate-300">系统自动校验功率，超过 8000W 自动回滚</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <RackDetail />
      <AlertMessage />
    </div>
  );
}
