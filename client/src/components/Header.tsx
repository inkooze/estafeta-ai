import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { AgentEngineMode, UserRole } from '@shared/types';
import { useScrollY } from './Motion';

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

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'trainings', label: 'Тренировки' },
  { id: 'interviews', label: 'Интервью' },
  { id: 'evolution', label: 'Эволюция' },
  { id: 'math', label: 'Матмодель' },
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
  const scrollY = useScrollY();
  const scrolled = scrollY > 14;

  const statusMeta = hasApiError
    ? { dot: 'bg-rose-500', label: 'Ошибка API' }
    : aiMode === 'gigachat'
      ? { dot: 'bg-[#21A038]', label: 'GigaChat Live' }
      : {
          dot: 'bg-amber-400',
          label: backendAvailable ? 'Демо-симулятор' : 'Облачное демо',
        };

  return (
    <div className="w-full">
      {/* Тихая верхняя строка контекста как на портале Сбера */}
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-3 pb-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5A6570]">
        <div className="flex items-center gap-4">
          <span className="font-medium text-[#14171A]">
            Корпоративное обучение
          </span>
          <span className="hidden sm:inline text-[#88939E]">
            Вузы и стажировки
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {/* Переключатель ролей */}
          <div className="inline-flex items-center rounded-full bg-[#F2F4F6] p-0.5 text-[12px] font-medium">
            <button
              type="button"
              onClick={() => onRoleChange('employee')}
              className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                userRole === 'employee'
                  ? 'bg-white text-[#14171A] shadow-2xs font-semibold'
                  : 'text-[#5A6570] hover:text-[#14171A]'
              }`}
            >
              Сотрудник
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('manager')}
              className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                userRole === 'manager'
                  ? 'bg-[#14171A] text-white shadow-2xs font-semibold'
                  : 'text-[#5A6570] hover:text-[#14171A]'
              }`}
            >
              Управляющий
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenInspector}
            className="hover:text-[#14171A] transition font-medium cursor-pointer"
          >
            Инспектор ({tracesCount})
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 hover:text-[#14171A] transition font-medium cursor-pointer"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
            <span>{statusMeta.label}</span>
          </button>
        </div>
      </div>

      {/* Парящая белая капсула навигации */}
      <header className="sticky top-3 z-30 px-4 sm:px-6">
        <div
          className={`max-w-[1140px] mx-auto sber-pill-nav rounded-[22px] px-2.5 sm:px-3 py-2 flex items-center justify-between gap-2 ${
            scrolled ? 'is-scrolled' : ''
          }`}
        >
          {/* Левый фирменный градиентный блок-знак */}
          <button
            type="button"
            onClick={() => onTabChange('trainings')}
            className="sber-brand-pill rounded-[15px] px-3.5 py-2 flex items-center gap-2 text-white font-bold text-[15px] tracking-tight shrink-0 cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" stroke="white" strokeWidth="2.1" strokeOpacity="0.95" />
              <path
                d="M8.5 12.2L11 14.7L16.2 9.2"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Эстафета</span>
          </button>

          {/* Сегментированный переключатель вкладок */}
          <nav
            aria-label="Основные разделы"
            className="hidden md:flex items-center gap-1 bg-[#F2F4F6] p-1 rounded-[16px]"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`px-4 py-1.5 rounded-[12px] text-[13.5px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#14171A] font-semibold shadow-xs'
                      : 'text-[#5A6570] hover:text-[#14171A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Правая градиентная CTA + настройки */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onTabChange(userRole === 'manager' ? 'evolution' : 'interviews')
              }
              className="sber-btn-primary px-4 py-2 rounded-[14px] text-[13px] font-semibold cursor-pointer"
            >
              {userRole === 'manager' ? 'Этап эволюции' : 'Пройти интервью'}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Настройки GigaChat"
              title="Настройки GigaChat и базы данных"
              className="w-9 h-9 rounded-full bg-[#F2F4F6] hover:bg-[#E7EBEF] text-[#14171A] inline-flex items-center justify-center transition cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Мобильные вкладки */}
        <div className="md:hidden mt-2 max-w-[1140px] mx-auto sber-pill-nav rounded-2xl p-1 flex items-center justify-between gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-medium text-center cursor-pointer ${
                  active
                    ? 'bg-[#14171A] text-white font-semibold'
                    : 'text-[#5A6570]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>
    </div>
  );
};
