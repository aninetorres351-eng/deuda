import { LayoutDashboard, Plus, Users } from 'lucide-react';
import type { ActiveTab, EntityDebt, PersonalDebt } from '../types';
import { ENTITY_COLOR_PRESETS } from '../utils/finance';

interface TabBarProps {
  activeTab: ActiveTab;
  entities: EntityDebt[];
  personalDebts: PersonalDebt[];
  onSelectTab: (tab: ActiveTab) => void;
  onNewEntity: () => void;
}

export function TabBar({
  activeTab,
  entities,
  personalDebts,
  onSelectTab,
  onNewEntity,
}: TabBarProps) {
  const personalPendingCount = personalDebts.filter((d) => d.status === 'pending').length;

  return (
    <nav
      aria-label="Navegación de vistas"
      className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-0"
    >
      {/* Fixed first tab: Dashboard / Balance */}
      <button
        type="button"
        onClick={() => onSelectTab({ type: 'dashboard' })}
        aria-current={activeTab.type === 'dashboard' ? 'page' : undefined}
        className={`group relative inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-inset ${
          activeTab.type === 'dashboard'
            ? 'border-[#1E3A8A] text-[#0F172A] font-semibold'
            : 'border-transparent text-[#475569] hover:border-slate-300 hover:text-[#0F172A]'
        }`}
      >
        <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Dashboard / Balance</span>
      </button>

      {/* Dynamic entity tabs */}
      {entities.map((entity) => {
        const isActive =
          activeTab.type === 'entity' && activeTab.entityId === entity.id;
        const pendingCount = entity.installments.filter(
          (i) => i.status === 'pending'
        ).length;
        const preset = ENTITY_COLOR_PRESETS[entity.color] || ENTITY_COLOR_PRESETS.blue;

        return (
          <button
            key={entity.id}
            type="button"
            onClick={() => onSelectTab({ type: 'entity', entityId: entity.id })}
            aria-current={isActive ? 'page' : undefined}
            className={`relative inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-inset ${
              isActive
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: preset.swatch }}
              aria-hidden="true"
            />
            <span>{entity.name}</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                isActive ? 'text-slate-700 font-semibold' : 'text-slate-400'
              }`}
              title={`${pendingCount} ${pendingCount === 1 ? 'cuota pendiente' : 'cuotas pendientes'}`}
            >
              {pendingCount}
            </span>
          </button>
        );
      })}

      {/* Personal debt tab */}
      <button
        type="button"
        onClick={() => onSelectTab({ type: 'personal' })}
        aria-current={activeTab.type === 'personal' ? 'page' : undefined}
        className={`relative inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-inset ${
          activeTab.type === 'personal'
            ? 'border-emerald-700 text-emerald-800'
            : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
        }`}
      >
        <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Deuda Personal</span>
        <span
          className={`font-mono text-[11px] tabular-nums ${
            activeTab.type === 'personal' ? 'text-emerald-700 font-semibold' : 'text-slate-400'
          }`}
          title={`${personalPendingCount} pendientes`}
        >
          {personalPendingCount}
        </span>
      </button>

      {/* + Nueva Entidad button at end of tab bar */}
      <button
        type="button"
        onClick={onNewEntity}
        className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
      >
        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Nueva Entidad</span>
      </button>
    </nav>
  );
}
