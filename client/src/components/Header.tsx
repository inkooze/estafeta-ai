import React from 'react';
import {
  Activity,
  Briefcase,
  Calculator,
  Dna,
  GraduationCap,
  MessageSquare,
  User,
} from 'lucide-react';
import type { AgentEngineMode, UserRole } from '@shared/types';
import { EstafetaMark } from './Art3D';

export type AppTab = 'trainings' | 'interviews' | 'evolution' | 'math';

interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  userRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  aiMode: AgentEngineMode;
  hasApiError: boolean;
  backendAvailable: boolean;
  tracesCount: number;
  onOpenSettings: () => void;
  onOpenInspector: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
  { id: 'trainings', label: 'Тренировки', icon: <GraduationCap className="w-4 h-4" /> },
  { id: 'interviews', label: 'Интервью', icon: <MessageSquare className="w-4 h-4" /> },
  { id: 'evolution', label: 'Эволюция', icon: <Dna className="w-4 h-4" /> },
  { id: 'math', label: 'Матмодель', icon: <Calculator className="w-4 h-4" /> },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  userRole,
  onRoleChange,
  aiMode,
  hasApiError,
  backendAvailable,
  tracesCount,
  onOpenSettings,
  onOpenInspector,
}) => {
  const statusBadge = hasApiError
    ? {
        dot: 'bg-rose-500',
        bg: 'bg-rose-50 text-rose-800 border-rose-200',
        label: 'Ошибка API',
      }
    : aiMode === 'gigachat'
      ? {
          dot: 'bg-emerald-500',
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          label: 'GigaChat Live',
        }
      : {
          dot: 'bg-amber-400',
          bg: 'bg-amber-50/90 text-amber-900 border-amber-200',
          label: backendAvailable ? 'Демо-симулятор' : 'Демо · Облако',
        };

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Бренд */}
        <div className="flex items-center gap-3 shrink-0">
          <EstafetaMark className="w-9 h-9 shadow-sm" />
          <div className="leading-tight">
            <div className="font-extrabold text-lg tracking-tight text-slate-900">
              Эстафета
            </div>
            <div className="hidden sm:block text-[11px] font-medium text-emerald-700/80">
              Эволюция знаний · Сбер × РГРТУ
            </div>
          </div>
        </div>

        {/* Навигация (десктоп) */}
        <nav className="hidden md:flex items-center gap-1 bg-emerald-950/[0.04] p-1 rounded-2xl border border-emerald-900/5">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-white/70'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Правый блок контролов */}
        <div className="flex items-center gap-2">
          {/* Переключатель ролей */}
          <div className="flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200/80 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onRoleChange('employee')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                userRole === 'employee'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Режим сотрудника / стажёра"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Сотрудник</span>
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('manager')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                userRole === 'manager'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Режим управляющего / преподавателя"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Управляющий</span>
            </button>
          </div>

          {/* Кнопка Инспектора агента */}
          <button
            type="button"
            onClick={onOpenInspector}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-900 text-xs font-semibold transition cursor-pointer"
            title="Открыть инспектор вызовов ИИ-агента (Tool Calling)"
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Инспектор</span>
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
              {tracesCount}
            </span>
          </button>

          {/* Честный бейдж статуса API / Настройки */}
          <button
            type="button"
            onClick={onOpenSettings}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition hover:brightness-95 cursor-pointer ${statusBadge.bg}`}
            title="Настройки GigaChat API и базы знаний"
          >
            <span className={`w-2 h-2 rounded-full ${statusBadge.dot}`} />
            <span>{statusBadge.label}</span>
          </button>
        </div>
      </div>

      {/* Мобильная навигация */}
      <div className="md:hidden border-t border-emerald-900/5 px-2 py-1.5 flex items-center justify-around bg-white/70">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-emerald-50'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
