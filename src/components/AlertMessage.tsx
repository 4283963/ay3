import { AlertTriangle, CheckCircle, XCircle, X } from 'lucide-react';
import { useDataCenterStore } from '@/store/dataCenterStore';

export default function AlertMessage() {
  const { alertMessage, clearAlert } = useDataCenterStore();

  if (!alertMessage || !alertMessage.visible) return null;

  const icons = {
    success: <CheckCircle className="w-6 h-6 text-emerald-400" />,
    error: <XCircle className="w-6 h-6 text-red-400" />,
    warning: <AlertTriangle className="w-6 h-6 text-amber-400" />,
  };

  const bgColors = {
    success: 'bg-emerald-500/20 border-emerald-500/50',
    error: 'bg-red-500/20 border-red-500/50',
    warning: 'bg-amber-500/20 border-amber-500/50',
  };

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] animate-slideDown">
      <div
        className={`flex items-center gap-3 px-6 py-4 rounded-2xl border backdrop-blur-xl shadow-2xl ${bgColors[alertMessage.type]}`}
      >
        {icons[alertMessage.type]}
        <p className="text-white font-medium max-w-md">{alertMessage.message}</p>
        <button
          onClick={clearAlert}
          className="ml-4 p-1 hover:bg-white/10 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>
    </div>
  );
}
