import React from 'react';
import { Wrench, X } from 'lucide-react';
import type { AgentTraceEntry } from '@shared/types';

interface AgentInspectorProps {
  open: boolean;
  onClose: () => void;
  traces: AgentTraceEntry[];
}

export const AgentInspector: React.FC<AgentInspectorProps> = ({
  open,
  onClose,
  traces,
}) => {
  if (!open) return null;

  const sorted = [...traces].reverse();

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#14171A]/30 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-[#E5E9EE] flex flex-col">
        <div className="px-6 py-5 border-b border-[#E5E9EE] flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg text-[#14171A]">
              Инспектор вызовов агента
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Журнал Tool Calling и решений над базой знаний
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2F4F6] hover:bg-[#E5E9EE] flex items-center justify-center text-[#14171A] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 bg-[#EFF8F5] border-b border-[#DCEEE7] text-xs text-[#1B4332] leading-relaxed">
          Каждый шаг фиксирует самостоятельный вызов функции (Tool Calling)
          агентом без жёстко зашитых скриптов.
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {sorted.length === 0 ? (
            <div className="text-center py-12 text-[#88939E] text-sm">
              Вызовов пока нет. Проведите интервью или разбор кейса.
            </div>
          ) : (
            sorted.map((tr) => (
              <div
                key={tr.id}
                className="rounded-2xl border border-[#E5E9EE] bg-[#F8FAFB] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF8F5] text-[#146C43] text-xs font-semibold">
                      {tr.agentName}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5A6570]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          tr.engine === 'gigachat' ? 'bg-[#21A038]' : 'bg-amber-400'
                        }`}
                      />
                      {tr.engine === 'gigachat' ? 'GigaChat Live' : 'Симулятор'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#88939E]">
                    {tr.durationMs} мс ·{' '}
                    {new Date(tr.timestamp).toLocaleTimeString('ru-RU')}
                  </span>
                </div>

                <div className="text-sm font-semibold text-[#14171A]">
                  {tr.action}
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#146C43] bg-white px-2.5 py-1 rounded-xl border border-[#DCEEE7]">
                  <Wrench className="w-3 h-3 shrink-0" />
                  <span>{tr.toolName}()</span>
                </div>

                <p className="text-xs text-[#5A6570] leading-relaxed">
                  {tr.reasoning}
                </p>

                <details className="text-xs">
                  <summary className="cursor-pointer font-medium text-[#5A6570] hover:text-[#14171A] select-none">
                    Аргументы и результат JSON
                  </summary>
                  <pre className="mt-2 p-3 rounded-xl bg-[#14171A] text-[#96E024] text-[11px] overflow-x-auto">
                    {JSON.stringify({ args: tr.toolArgs, result: tr.toolResult }, null, 2)}
                  </pre>
                </details>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
