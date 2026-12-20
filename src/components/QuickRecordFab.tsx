import { Mic, Plus } from 'lucide-react';

interface QuickRecordFabProps {
  onClick: () => void;
}

export function QuickRecordFab({ onClick }: QuickRecordFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Grabar o registrar nuevo movimiento"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[#34D399]/40 bg-[#0F172A] py-3 pl-3.5 pr-4 text-sm font-semibold text-white shadow-xl shadow-slate-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 cursor-pointer"
    >
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-[#0F172A]"
        aria-hidden="true"
      >
        <Mic className="h-4 w-4" />
      </span>
      <span className="whitespace-nowrap">Grabar / Nuevo Movimiento</span>
      <Plus className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
    </button>
  );
}
