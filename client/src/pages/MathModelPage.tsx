import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppDatabase, MathParams } from '@shared/types';
import {
  DEFAULT_MATH_PARAMS,
  evaluateEvolutionStatus,
} from '@shared/mathModel';
import { SberVisual } from '@/components/Art3D';
import { Reveal } from '@/components/Motion';
import { EvolutionChart } from '@/components/EvolutionChart';

interface MathModelPageProps {
  db: AppDatabase;
}

const STATUS_TEXT: Record<string, { label: string; dot: string }> = {
  standard: { label: 'Эталон', dot: 'bg-[#21A038]' },
  profit_shield: { label: 'Щит профита', dot: 'bg-amber-500' },
  pilot: { label: 'Пилот', dot: 'bg-teal-500' },
  archived: { label: 'Архив', dot: 'bg-rose-500' },
  vetoed: { label: 'Снято вручную', dot: 'bg-slate-400' },
};

export const MathModelPage: React.FC<MathModelPageProps> = ({ db }) => {
  const [params, setParams] = useState<MathParams>(DEFAULT_MATH_PARAMS);

  return (
    <div className="space-y-8 pb-10">
      <Reveal>
        <section className="rounded-[28px] bg-[#EFF8F5] px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl text-center sm:text-left">
            <div className="text-xs font-semibold text-[#166534] uppercase tracking-wider">
              Математическая и логическая модель · п. 7.5
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#14171A] tracking-tight">
              Двухфакторный отбор и интервальное обучение
            </h1>
            <p className="text-sm text-[#5A6570] leading-relaxed">
              Формализованное обоснование эволюции базы знаний: байесовское
              сглаживание отзывов, интегральная пригодность практики и правило
              защиты прибыльных процедур.
            </p>
          </div>
          <div className="w-28 h-28 shrink-0">
            <SberVisual kind="document" />
          </div>
        </section>
      </Reveal>

      {/* Карточки формул */}
      <Reveal delay={40}>
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-[24px] bg-[#F6F8FA] p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#166534]">
              1. Индекс удобства (байесовское сглаживание)
            </div>
            <div className="rounded-xl bg-[#14171A] text-[#96E024] font-mono text-xs sm:text-sm p-3.5 overflow-x-auto">
              C_i = (n_i · rawAvg_i + k · prior) / (n_i + k)
            </div>
            <p className="text-xs text-[#5A6570] leading-relaxed">
              Оценка сотрудника объединяет рейтинг 1–5 (70%) и флаг удобства
              применения (30%). Параметры k={params.bayesianK}, prior=
              {params.bayesianPrior}% защищают свежие практики при малом числе
              проб.
            </p>
          </div>

          <div className="rounded-[24px] bg-[#F6F8FA] p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#166534]">
              2. Индекс эволюционной пригодности
            </div>
            <div className="rounded-xl bg-[#14171A] text-[#96E024] font-mono text-xs sm:text-sm p-3.5 overflow-x-auto">
              F_i = 100 · (α · C_i/100 + β · clip(P_i / {params.maxProfitNorm}, 0, 1))
            </div>
            <p className="text-xs text-[#5A6570] leading-relaxed">
              Интегральная ценность практики от 0 до 100, где α=
              {params.alpha.toFixed(2)} — вес удобства команды, β=
              {params.beta.toFixed(2)} — вес подтверждённого бизнес-профита P_i.
            </p>
          </div>

          <div className="rounded-[24px] bg-[#F6F8FA] p-5 space-y-2.5">
            <div className="text-xs font-semibold text-amber-800">
              3. Правило двойного фильтра и «Щит профита»
            </div>
            <div className="rounded-xl bg-[#14171A] text-amber-200 font-mono text-xs p-3.5 overflow-x-auto space-y-1">
              <div>V_i = -1 =&gt; Снято руководителем</div>
              <div>C_i &gt;= {params.convenienceThreshold}% AND P_i &gt;= {params.profitOkThreshold}% =&gt; Эталон</div>
              <div>C_i &lt; {params.convenienceThreshold}% AND P_i &gt;= {params.profitShieldThreshold}% =&gt; Щит профита</div>
              <div>Иначе (n_i &gt;= {params.minTrials}) =&gt; Отсеяно в архив</div>
            </div>
            <p className="text-xs text-[#5A6570] leading-relaxed">
              При доказанном профите от +{params.profitShieldThreshold}%
              система удерживает практику в обучении даже при низком удобстве.
            </p>
          </div>

          <div className="rounded-[24px] bg-[#F6F8FA] p-5 space-y-2.5">
            <div className="text-xs font-semibold text-teal-800">
              4. Интервальное повторение (Эббингауз)
            </div>
            <div className="rounded-xl bg-[#14171A] text-teal-200 font-mono text-xs sm:text-sm p-3.5 overflow-x-auto">
              I(score) = round(1 + 13 · (score / 100)^1.4) дней
            </div>
            <p className="text-xs text-[#5A6570] leading-relaxed">
              Слабые темы (30/100) назначаются на повтор через 3 дня, уверенно
              освоенные (95/100) — через 13 дней.
            </p>
          </div>
        </section>
      </Reveal>

      {/* Интерактивный симулятор порогов */}
      <Reveal delay={70}>
        <section className="rounded-[24px] border border-[#E5E9EE] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-lg text-[#14171A]">
                Симулятор порогов «Что если?»
              </h2>
              <p className="text-xs text-[#5A6570]">
                Изменение параметров сразу пересчитывает квадранты матрицы и
                статусы практик
              </p>
            </div>
            <button
              type="button"
              onClick={() => setParams(DEFAULT_MATH_PARAMS)}
              className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
            >
              Сбросить значения
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 bg-[#F6F8FA] rounded-2xl p-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-[#14171A] mb-1.5">
                <span>Порог удобства C_th</span>
                <span className="font-mono font-semibold text-[#166534]">
                  {params.convenienceThreshold}%
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={85}
                value={params.convenienceThreshold}
                onChange={(e) =>
                  setParams({
                    ...params,
                    convenienceThreshold: Number(e.target.value),
                  })
                }
                className="w-full accent-[#21A038]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-[#14171A] mb-1.5">
                <span>Порог «Щита профита» P_shield</span>
                <span className="font-mono font-semibold text-amber-700">
                  +{params.profitShieldThreshold}%
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                step={0.5}
                value={params.profitShieldThreshold}
                onChange={(e) =>
                  setParams({
                    ...params,
                    profitShieldThreshold: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-[#14171A] mb-1.5">
                <span>Вес профита (β / α)</span>
                <span className="font-mono font-semibold text-[#14171A]">
                  {params.beta.toFixed(2)} / {(1 - params.beta).toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={params.beta}
                onChange={(e) => {
                  const beta = Number(e.target.value);
                  setParams({
                    ...params,
                    beta,
                    alpha: Number((1 - beta).toFixed(2)),
                  });
                }}
                className="w-full accent-[#14171A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6">
              <EvolutionChart practices={db.practices} params={params} />
            </div>

            <div className="lg:col-span-6 overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E9EE] text-left text-[#5A6570]">
                    <th className="py-2 pr-2 font-medium">Практика</th>
                    <th className="py-2 px-2 font-medium">C_i</th>
                    <th className="py-2 px-2 font-medium">P_i</th>
                    <th className="py-2 px-2 font-medium">F_i</th>
                    <th className="py-2 pl-2 font-medium">Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {db.practices.map((p) => {
                    const res = evaluateEvolutionStatus(p, params);
                    const meta = STATUS_TEXT[res.status] ?? STATUS_TEXT.pilot;
                    return (
                      <tr key={p.id} className="border-b border-[#F0F2F5]">
                        <td className="py-2.5 pr-2 font-medium text-[#14171A] max-w-[180px] truncate">
                          {p.title}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[#5A6570]">
                          {p.ratings.length >= 3
                            ? res.rawConveniencePct
                            : res.bayesianConveniencePct}
                          %
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[#166534]">
                          +{p.profitPct}%
                        </td>
                        <td className="py-2.5 px-2 font-mono font-semibold text-[#14171A]">
                          {res.fitnessScore}
                        </td>
                        <td className="py-2.5 pl-2">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#14171A]">
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Логическая схема архитектуры */}
      <Reveal delay={90}>
        <section className="rounded-[24px] bg-[#F6F8FA] p-6 space-y-3">
          <h2 className="font-bold text-base text-[#14171A]">
            Логическая архитектура мультиагентной системы
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
            {[
              'Сотрудник / Руководитель',
              'Веб-интерфейс React',
              'Оркестратор агентов',
              'GigaChat API + Tool Calling',
              'Эволюционный фильтр + База',
            ].map((node, idx, arr) => (
              <React.Fragment key={node}>
                <div className="px-4 py-2.5 rounded-xl bg-white border border-[#E5E9EE] text-[#14171A]">
                  {node}
                </div>
                {idx < arr.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-[#88939E] hidden sm:block" />
                )}
              </React.Fragment>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
};
