import React from 'react';
import { Cpu, Terminal, Wrench, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-emerald-900/10 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-emerald-950 to-emerald-800 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Terminal className="w-5 h-5 text-lime-300" />
            </div>
            <div>
              <h2 className="font-bold text-base">Инспектор мультиагента</h2>
              <p className="text-xs text-emerald-100/80">
                Живой журнал Tool Calling и решений системы
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-emerald-50/70 border-b border-emerald-100 text-xs text-emerald-900 leading-relaxed">
          <strong>Ответ на главный вопрос жюри («А почему это агент?»):</strong>{' '}
          каждый шаг здесь показывает, как ИИ-агент сам решает, какой инструмент
          вызвать над базой знаний (поиск дублей, публикация кейса, проверка по
          критериям, аудит этапа).
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sorted.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              Пока нет вызовов инструментов. Проведите интервью или проверьте кейс!
            </div>
          ) : (
            sorted.map((tr) => (
              <div
                key={tr.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <Cpu className="w-3 h-3" />
                      {tr.agentName}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                        tr.engine === 'gigachat'
                          ? 'bg-teal-600 text-white'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {tr.engine === 'gigachat' ? 'GigaChat Live' : 'Симулятор'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {tr.durationMs} мс ·{' '}
                    {new Date(tr.timestamp).toLocaleTimeString('ru-RU')}
                  </span>
                </div>

                <div className="text-sm font-semibold text-slate-900">
                  {tr.action}
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-700 bg-white px-2.5 py-1.5 rounded-xl border border-emerald-100">
                  <Wrench className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr.toolName}()</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {tr.reasoning}
                </p>

                <details className="text-xs">
                  <summary className="cursor-pointer font-semibold text-slate-500 hover:text-emerald-700 select-none">
                    Показать JSON аргументов и результата
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    <pre className="p-2.5 rounded-xl bg-slate-900 text-emerald-300 text-[11px] overflow-x-auto">
                      {JSON.stringify({ args: tr.toolArgs, result: tr.toolResult }, null, 2)}
                    </pre>
                  </div>
                </details>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
