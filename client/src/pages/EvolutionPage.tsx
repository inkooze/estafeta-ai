import React, { useMemo, useState } from 'react';
import {
  ArchiveRestore,
  Ban,
  Dna,
  Play,
  Shield,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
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
import { EvolutionHelix3D } from '@/components/Art3D';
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
  { label: string; pill: string; bar: string }
> = {
  standard: {
    label: 'Эталон',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    bar: 'bg-emerald-700',
  },
  profit_shield: {
    label: 'Защищено профитом',
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-600',
  },
  pilot: {
    label: 'Пилот · проверка',
    pill: 'bg-sky-50 text-sky-800 border-sky-200',
    bar: 'bg-sky-600',
  },
  archived: {
    label: 'Отсеяно в архив',
    pill: 'bg-rose-50 text-rose-800 border-rose-200',
    bar: 'bg-rose-400',
  },
  vetoed: {
    label: 'Убрано вручную',
    pill: 'bg-slate-100 text-slate-700 border-slate-300',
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
    const pilots = db.practices.filter((p) => p.status === 'pilot').length;
    const archived = db.practices.filter(
      (p) => p.status === 'archived' || p.status === 'vetoed'
    ).length;
    const active = db.practices.filter(
      (p) => p.status !== 'archived' && p.status !== 'vetoed'
    );
    const avgProfit =
      active.length > 0
        ? (
            active.reduce((sum, p) => sum + p.profitPct, 0) / active.length
          ).toFixed(1)
        : '0';
    return { standards, shielded, pilots, archived, avgProfit };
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
    <div className="space-y-6">
      {/* Верхний баннер Эволюции */}
      <section className="glass-card rounded-[28px] p-5 sm:p-6 flex flex-col lg:flex-row items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <EvolutionHelix3D />
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-bold">
              <Dna className="w-3.5 h-3.5 text-emerald-700" />
              Живая модель эволюции компании · Сейчас Этап {db.currentStage}
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Естественный отбор и «Щит профита»
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              На каждом новом этапе жизни компании система фильтрует базу знаний
              по двум осям: реальное удобство по оценкам сотрудников и
              доказанный бизнес-профит в %. Неудобные, но прибыльные (≥ +5%)
              практики защищаются автоматически — снять их может только
              управляющий вручную.
            </p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-1.5">
          <button
            type="button"
            onClick={handleEvolutionClick}
            disabled={runningEvo}
            className="sber-gradient-btn px-5 py-3 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            {runningEvo
              ? 'Запускаю этап...'
              : `Запустить новый этап (Этап ${db.currentStage} → ${db.currentStage + 1})`}
          </button>
          <span className="text-[11px] text-slate-500 text-center sm:text-right">
            Вызывает Агента-Аналитика и пересчитывает статусы
          </span>
        </div>
      </section>

      {/* Отчёт после запуска нового этапа */}
      {lastStageReport && (
        <section className="rounded-3xl bg-gradient-to-r from-emerald-950 to-teal-900 text-white p-5 shadow-lg space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm text-lime-300">
            <Sparkles className="w-4 h-4" />
            {lastStageReport.dateLabel} завершён!
          </div>
          <p className="text-sm font-semibold">{lastStageReport.summary}</p>
          <p className="text-xs text-emerald-100/85">
            Вывод Агента-Аналитика: {lastStageReport.agentInsight}
          </p>
        </section>
      )}

      {/* KPI-плитки */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">Эталоны базы</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">
            {stats.standards}
          </div>
          <div className="text-[11px] text-slate-400">Удобно ≥ 60% и профит ≥ 3%</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">
            Защищено профитом
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1 flex items-center gap-1.5">
            <Shield className="w-5 h-5" />
            {stats.shielded}
          </div>
          <div className="text-[11px] text-slate-400">Неудобно, но профит ≥ +5%</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">
            Отсеяно / В пилоте
          </div>
          <div className="text-2xl font-extrabold text-slate-800 mt-1">
            {stats.archived} / {stats.pilots}
          </div>
          <div className="text-[11px] text-slate-400">Архив не мешает новичкам</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">
            Средний профит активных
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 flex items-center gap-1">
            <TrendingUp className="w-5 h-5" />+{stats.avgProfit}%
          </div>
          <div className="text-[11px] text-slate-400">Растёт с каждым витком</div>
        </div>
      </section>

      {/* Компактная 2D-матрица позиционирования */}
      <section className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-base text-slate-900">
              Матрица эволюции: Удобство × Профит
            </h2>
            <p className="text-xs text-slate-500">
              Наведите на любую точку, чтобы увидеть индекс удобства C, профит P и пригодность F
            </p>
          </div>
        </div>
        <EvolutionChart practices={db.practices} />
      </section>

      {/* Карточки практик (вдохновлено дизайном на референс-скрине пользователя) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-extrabold text-lg text-slate-900">
            Все практики в эволюционном отборе ({db.practices.length})
          </h2>
          {userRole === 'employee' && (
            <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-xl font-semibold">
              Переключите роль на «Управляющий» в шапке, чтобы менять профит % или наложить вето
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
                className="glass-card rounded-3xl p-5 space-y-4"
              >
                {/* Заголовок и бейдж статуса */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                      {practice.title}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Добавлена на этапе {practice.stageAdded} ·{' '}
                      {practice.authorName} · {practice.department}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-mono font-bold">
                      F={evalRes.fitnessScore}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-bold ${meta.pill}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>

                {/* Панель 2 осей */}
                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 font-medium">
                      Удобство по оценкам сотрудников
                    </div>
                    <div className="text-xl font-extrabold text-slate-900">
                      {practice.ratings.length > 0 ? `${conv}%` : 'Нет оценок'}{' '}
                      <span className="text-sm font-semibold text-slate-500">
                        ({practice.ratings.length} оц.)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${meta.bar}`}
                        style={{
                          width: `${practice.ratings.length > 0 ? Math.max(6, conv) : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 font-medium">
                      Реальный бизнес-профит
                    </div>
                    <div className="text-xl font-extrabold text-emerald-700">
                      {practice.profitPct >= 0 ? '+' : ''}
                      {practice.profitPct}%
                    </div>
                    <div className="text-xs text-slate-600">{practice.profitNote}</div>
                  </div>
                </div>

                {/* Пояснение системы */}
                <p className="text-xs sm:text-sm text-slate-700">
                  {practice.evolutionNote || evalRes.reason}
                </p>

                {/* Контролы управляющего */}
                {userRole === 'manager' && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-slate-600">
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
                        className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-mono bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProfit(practice.id, Number(draftProfit || 0))
                        }
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-xs font-bold text-slate-800 cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-xs font-bold text-emerald-900 transition cursor-pointer"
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
                            placeholder="Причина вето (необязательно)"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white w-48"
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
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-xs font-bold text-rose-800 transition cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Убрать вручную (руководитель)
                          </button>
                        </>
                      )}

                      {practice.managerVeto !== 0 && (
                        <button
                          type="button"
                          onClick={() => onSetVeto(practice.id, 0)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                        >
                          Сбросить вето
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

      {/* История этапов */}
      <section className="glass-card rounded-3xl p-5 space-y-3">
        <h2 className="font-extrabold text-base text-slate-900">
          Хронология этапов эволюции
        </h2>
        <div className="space-y-2.5">
          {db.stages.map((st) => (
            <div
              key={st.stageNumber}
              className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 space-y-1"
            >
              <div className="font-bold text-sm text-emerald-900">
                {st.dateLabel}
              </div>
              <p className="text-xs text-slate-700">{st.summary}</p>
              <p className="text-xs text-emerald-700 font-medium">
                Аналитика агента: {st.agentInsight}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
