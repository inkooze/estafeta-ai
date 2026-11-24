import React, { useMemo, useState } from 'react';
import { ArchiveRestore, Ban, Play } from 'lucide-react';
import type {
  AppDatabase,
  EvolutionStage,
  Practice,
  UserRole,
} from '@shared/types';
import {
  computeRawConvenience,
  DEFAULT_MATH_PARAMS,
  evaluateEvolutionStatus,
} from '@shared/mathModel';
import { SberVisual } from '@/components/Art3D';
import { AnimatedStat, Reveal } from '@/components/Motion';
import { EvolutionChart } from '@/components/EvolutionChart';

interface EvolutionPageProps {
  db: AppDatabase;
  userRole: UserRole;
  onRunEvolution: () => Promise<EvolutionStage>;
  onUpdateProfit: (practiceId: string, profitPct: number) => Promise<void>;
  onSetVeto: (
    practiceId: string,
    veto: -1 | 0 | 1,
    reason?: string
  ) => Promise<void>;
}

const STATUS_META: Record<
  Practice['status'],
  { label: string; dot: string; text: string; bar: string }
> = {
  standard: {
    label: 'Эталон',
    dot: 'bg-[#21A038]',
    text: 'text-[#166534]',
    bar: 'bg-[#1D7A46]',
  },
  profit_shield: {
    label: 'Защищено профитом',
    dot: 'bg-amber-500',
    text: 'text-amber-800',
    bar: 'bg-amber-500',
  },
  pilot: {
    label: 'Пилот',
    dot: 'bg-teal-500',
    text: 'text-teal-800',
    bar: 'bg-teal-600',
  },
  archived: {
    label: 'Отсеяно в архив',
    dot: 'bg-rose-500',
    text: 'text-rose-800',
    bar: 'bg-rose-400',
  },
  vetoed: {
    label: 'Убрано вручную',
    dot: 'bg-slate-400',
    text: 'text-slate-600',
    bar: 'bg-slate-400',
  },
};

export const EvolutionPage: React.FC<EvolutionPageProps> = ({
  db,
  userRole,
  onRunEvolution,
  onUpdateProfit,
  onSetVeto,
}) => {
  const [runningEvo, setRunningEvo] = useState(false);
  const [lastStageReport, setLastStageReport] = useState<EvolutionStage | null>(
    null
  );
  const [profitDrafts, setProfitDrafts] = useState<Record<string, string>>({});
  const [vetoDrafts, setVetoDrafts] = useState<Record<string, string>>({});

  const stats = useMemo(() => {
    const standards = db.practices.filter((p) => p.status === 'standard').length;
    const shielded = db.practices.filter((p) => p.status === 'profit_shield').length;
    const archived = db.practices.filter(
      (p) => p.status === 'archived' || p.status === 'vetoed'
    ).length;
    const active = db.practices.filter(
      (p) => p.status !== 'archived' && p.status !== 'vetoed'
    );
    const avgProfit =
      active.length > 0
        ? active.reduce((sum, p) => sum + p.profitPct, 0) / active.length
        : 0;
    return { standards, shielded, archived, avgProfit };
  }, [db.practices]);

  const handleEvolutionClick = async () => {
    setRunningEvo(true);
    try {
      const stage = await onRunEvolution();
      setLastStageReport(stage);
    } finally {
      setRunningEvo(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Светлая обложка с 3D-иллюстрацией эволюции */}
      <Reveal>
        <section className="rounded-[28px] bg-[#EFF8F5] px-6 sm:px-8 py-6 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-28 h-28 shrink-0">
              <SberVisual kind="evolution" />
            </div>
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="text-xs font-semibold text-[#166534] uppercase tracking-wider">
                Этап {db.currentStage} · Модель эволюции
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#14171A] tracking-tight">
                Естественный отбор практик
              </h1>
              <p className="text-sm text-[#5A6570] max-w-2xl leading-relaxed">
                Двойной фильтр сравнивает удобство по оценкам сотрудников и
                доказанный бизнес-профит в %. Практики с эффектом от +5%
                удерживаются системой, даже если команде лень их выполнять —
                снять их может только руководитель.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEvolutionClick}
            disabled={runningEvo}
            className="sber-btn-primary px-6 py-3.5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            {runningEvo
              ? 'Пересчитываю...'
              : `Запустить этап ${db.currentStage + 1}`}
          </button>
        </section>
      </Reveal>

      {lastStageReport && (
        <section className="sber-dark-banner p-6 text-white space-y-1.5">
          <div className="text-xs font-semibold text-emerald-200">
            {lastStageReport.dateLabel} завершён
          </div>
          <p className="text-base font-semibold">{lastStageReport.summary}</p>
          <p className="text-xs text-emerald-100/85">
            Вывод Агента-Аналитика: {lastStageReport.agentInsight}
          </p>
        </section>
      )}

      {/* Чистая лента показателей без лишних рамок */}
      <Reveal delay={40}>
        <section className="rounded-[24px] bg-[#F6F8FA] px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-3xl font-bold text-[#14171A]">
              <AnimatedStat value={stats.standards} />
            </div>
            <div className="text-xs text-[#5A6570] mt-1">Эталоны базы</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-amber-700">
              <AnimatedStat value={stats.shielded} />
            </div>
            <div className="text-xs text-[#5A6570] mt-1">
              Под «Щитом профита»
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-[#14171A]">
              <AnimatedStat value={stats.archived} />
            </div>
            <div className="text-xs text-[#5A6570] mt-1">Отсеяно в архив</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-[#166534]">
              <AnimatedStat
                value={stats.avgProfit}
                decimals={1}
                prefix="+"
                suffix="%"
              />
            </div>
            <div className="text-xs text-[#5A6570] mt-1">
              Средний профит активных
            </div>
          </div>
        </section>
      </Reveal>

      {/* Матрица позиционирования */}
      <Reveal delay={70}>
        <section className="rounded-[24px] border border-[#E5E9EE] bg-white p-6 space-y-4">
          <div>
            <h2 className="font-bold text-lg text-[#14171A]">
              Матрица отбора: Удобство × Профит
            </h2>
            <p className="text-xs text-[#5A6570]">
              Наведите курсор на точку для просмотра индекса пригодности F и
              статуса
            </p>
          </div>
          <EvolutionChart practices={db.practices} />
        </section>
      </Reveal>

      {/* Карточки практик */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-xl text-[#14171A]">
            Все практики в системе ({db.practices.length})
          </h2>
          {userRole === 'employee' && (
            <span className="text-xs text-[#5A6570] bg-[#F2F4F6] px-3.5 py-1.5 rounded-full">
              Для изменения % профита и вето выберите роль «Управляющий» в шапке
            </span>
          )}
        </div>

        <div className="space-y-4">
          {db.practices.map((practice) => {
            const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
            const meta = STATUS_META[practice.status];
            const conv = computeRawConvenience(practice.ratings);
            const draftProfit =
              profitDrafts[practice.id] ?? String(practice.profitPct);
            const draftReason = vetoDrafts[practice.id] ?? '';

            return (
              <div
                key={practice.id}
                className="rounded-[24px] border border-[#E5E9EE] bg-white p-6 space-y-4 hover:shadow-[0_12px_28px_-16px_rgba(20,23,26,0.12)] transition-shadow"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[#14171A]">
                      {practice.title}
                    </h3>
                    <div className="text-xs text-[#5A6570] mt-0.5">
                      Добавлена на этапе {practice.stageAdded} ·{' '}
                      {practice.authorName} · {practice.department}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-[#5A6570] bg-[#F6F8FA] px-2.5 py-1 rounded-lg">
                      F={evalRes.fitnessScore}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6F8FA] text-xs font-semibold ${meta.text}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </div>
                </div>

                {/* Две оси */}
                <div className="rounded-2xl bg-[#F6F8FA] p-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <div className="text-xs text-[#5A6570]">
                      Удобство по оценкам сотрудников
                    </div>
                    <div className="text-xl font-bold text-[#14171A]">
                      {practice.ratings.length > 0 ? `${conv}%` : 'Нет оценок'}{' '}
                      <span className="text-sm font-normal text-[#5A6570]">
                        ({practice.ratings.length} оц.)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E5E9EE] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${meta.bar}`}
                        style={{
                          width: `${practice.ratings.length > 0 ? Math.max(6, conv) : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs text-[#5A6570]">
                      Реальный бизнес-профит
                    </div>
                    <div className="text-xl font-bold text-[#166534]">
                      {practice.profitPct >= 0 ? '+' : ''}
                      {practice.profitPct}%
                    </div>
                    <div className="text-xs text-[#5A6570]">{practice.profitNote}</div>
                  </div>
                </div>

                <p className="text-sm text-[#5A6570]">
                  {practice.evolutionNote || evalRes.reason}
                </p>

                {userRole === 'manager' && (
                  <div className="pt-3 border-t border-[#F0F2F5] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-medium text-[#5A6570]">
                        Профит (%):
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={draftProfit}
                        onChange={(e) =>
                          setProfitDrafts((prev) => ({
                            ...prev,
                            [practice.id]: e.target.value,
                          }))
                        }
                        className="w-20 px-2.5 py-1.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProfit(practice.id, Number(draftProfit || 0))
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-[#191C1F] hover:bg-[#2E343A] text-white text-xs font-semibold cursor-pointer"
                      >
                        Обновить
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {practice.status === 'archived' ||
                      practice.status === 'vetoed' ? (
                        <button
                          type="button"
                          onClick={() =>
                            onSetVeto(
                              practice.id,
                              1,
                              'Возвращено управляющим для дальнейшей работы'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EFF8F5] hover:bg-[#DCEEE7] text-xs font-semibold text-[#166534] transition cursor-pointer"
                        >
                          <ArchiveRestore className="w-3.5 h-3.5" />
                          Вернуть в обучение
                        </button>
                      ) : (
                        <>
                          <input
                            type="text"
                            value={draftReason}
                            onChange={(e) =>
                              setVetoDrafts((prev) => ({
                                ...prev,
                                [practice.id]: e.target.value,
                              }))
                            }
                            placeholder="Причина снятия (необязательно)"
                            className="px-3 py-1.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs w-48"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onSetVeto(
                                practice.id,
                                -1,
                                draftReason || 'Исключительная ситуация по решению руководителя'
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Убрать вручную
                          </button>
                        </>
                      )}

                      {practice.managerVeto !== 0 && (
                        <button
                          type="button"
                          onClick={() => onSetVeto(practice.id, 0)}
                          className="px-3 py-1.5 text-xs font-medium text-[#5A6570] hover:text-[#14171A] underline cursor-pointer"
                        >
                          Сбросить решение
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Хронология этапов */}
      <section className="rounded-[24px] bg-[#F6F8FA] p-6 space-y-3">
        <h2 className="font-bold text-base text-[#14171A]">
          Хронология этапов эволюции
        </h2>
        <div className="space-y-2.5">
          {db.stages.map((st) => (
            <div
              key={st.stageNumber}
              className="rounded-2xl bg-white p-4 space-y-1 border border-[#E5E9EE]"
            >
              <div className="font-semibold text-sm text-[#14171A]">
                {st.dateLabel}
              </div>
              <p className="text-xs text-[#5A6570]">{st.summary}</p>
              <p className="text-xs text-[#166534] font-medium">
                Аналитика: {st.agentInsight}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
