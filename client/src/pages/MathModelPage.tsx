import React, { useState } from 'react';
import { ArrowRight, Calculator, Cpu, Layers, Sliders } from 'lucide-react';
import type { AppDatabase, MathParams } from '@shared/types';
import {
  DEFAULT_MATH_PARAMS,
  evaluateEvolutionStatus,
} from '@shared/mathModel';
import { EvolutionChart } from '@/components/EvolutionChart';

interface MathModelPageProps {
  db: AppDatabase;
}

export const MathModelPage: React.FC<MathModelPageProps> = ({ db }) => {
  const [params, setParams] = useState<MathParams>(DEFAULT_MATH_PARAMS);

  return (
    <div className="space-y-6">
      {/* Заголовок (п. 7.5 Положения) */}
      <section className="glass-dark rounded-[28px] p-6 text-white space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-lime-200 text-xs font-bold">
          <Calculator className="w-3.5 h-3.5" />
          Математическая и логическая модель (пункт 7.5 Положения)
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          Двухфакторная эволюционная модель отбора знаний
        </h1>
        <p className="text-sm text-emerald-100/85 max-w-3xl">
          Наглядное математическое обоснование того, почему «Эстафета» не просто
          чат-бот, а формализованная система оптимизации базы знаний компании и
          персонализированного обучения.
        </p>
      </section>

      {/* Карточки формул */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            1. Индекс удобства (с байесовским сглаживанием)
          </div>
          <div className="rounded-xl bg-slate-900 text-lime-200 font-mono text-xs sm:text-sm p-3 overflow-x-auto">
            C_i = (n_i · rawAvg_i + k · prior) / (n_i + k)
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Каждая оценка сотрудника объединяет балл 1–5 (вес 70%) и отметку
            «удобно применять» (вес 30%). При малом числе отзывов (n_i &lt; 3)
            априор k={params.bayesianK}, prior={params.bayesianPrior}% защищает
            свежие практики от случайного отсева.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            2. Функция эволюционной пригодности
          </div>
          <div className="rounded-xl bg-slate-900 text-lime-200 font-mono text-xs sm:text-sm p-3 overflow-x-auto">
            F_i = 100 · (α · C_i/100 + β · clip(P_i / {params.maxProfitNorm}, 0, 1))
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Взвешенная интегральная ценность практики от 0 до 100, где α=
            {params.alpha.toFixed(2)} отвечает за удобство команды, а β=
            {params.beta.toFixed(2)} — за измеримый бизнес-профит P_i (%).
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
            3. Правило двойного фильтра + «Щит профита»
          </div>
          <div className="rounded-xl bg-slate-900 text-amber-200 font-mono text-xs p-3 overflow-x-auto space-y-1">
            <div>V_i = -1 ⇒ Снято вручную (Вето руководителя)</div>
            <div>C_i ≥ {params.convenienceThreshold}% ∧ P_i ≥ {params.profitOkThreshold}% ⇒ Эталон</div>
            <div>C_i &lt; {params.convenienceThreshold}% ∧ P_i ≥ {params.profitShieldThreshold}% ⇒ 🛡️ Щит профита</div>
            <div>Иначе (при n_i ≥ {params.minTrials}) ⇒ Отсеяно в архив</div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Даже если сотрудникам лень выполнять процедуру, подтверждённый профит
            ≥ +{params.profitShieldThreshold}% автоматически защищает её от
            вымирания.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
            4. Интервальное повторение обучаемых
          </div>
          <div className="rounded-xl bg-slate-900 text-teal-200 font-mono text-xs sm:text-sm p-3 overflow-x-auto">
            I(score) = round(1 + 13 · (score / 100)^1.4) дней
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Адаптация кривой забывания Эббингауза: при слабом разборе (30/100)
            тренажёр вернёт кейс через 3 дня, при уверенном освоении (95/100) —
            через 13 дней.
          </p>
        </div>
      </section>

      {/* Интерактивный симулятор "Что если?" */}
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="font-extrabold text-base text-slate-900">
                Интерактивный симулятор порогов «Что если?»
              </h2>
              <p className="text-xs text-slate-500">
                Двигайте ползунки — матрица и таблица пересчитают статусы всех практик в реальном времени
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setParams(DEFAULT_MATH_PARAMS)}
            className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            Сбросить параметры
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-emerald-50/60 rounded-2xl p-4 border border-emerald-100">
          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Порог удобства C_th</span>
              <span className="font-mono text-emerald-700">
                {params.convenienceThreshold}%
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={85}
              value={params.convenienceThreshold}
              onChange={(e) =>
                setParams({ ...params, convenienceThreshold: Number(e.target.value) })
              }
              className="w-full accent-emerald-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Порог «Щита профита» P_shield</span>
              <span className="font-mono text-amber-700">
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
                setParams({ ...params, profitShieldThreshold: Number(e.target.value) })
              }
              className="w-full accent-amber-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Вес профита β (α = 1 - β)</span>
              <span className="font-mono text-teal-700">
                β={params.beta.toFixed(2)} / α={(1 - params.beta).toFixed(2)}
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
                setParams({ ...params, beta, alpha: Number((1 - beta).toFixed(2)) });
              }}
              className="w-full accent-teal-600"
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
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-2">Практика</th>
                  <th className="py-2 px-2">C_i</th>
                  <th className="py-2 px-2">P_i</th>
                  <th className="py-2 px-2">F_i</th>
                  <th className="py-2 pl-2">Решение фильтра</th>
                </tr>
              </thead>
              <tbody>
                {db.practices.map((p) => {
                  const res = evaluateEvolutionStatus(p, params);
                  return (
                    <tr key={p.id} className="border-b border-slate-100">
                      <td className="py-2 pr-2 font-semibold text-slate-800 max-w-[180px] truncate">
                        {p.title}
                      </td>
                      <td className="py-2 px-2 font-mono">
                        {p.ratings.length >= 3
                          ? res.rawConveniencePct
                          : res.bayesianConveniencePct}
                        %
                      </td>
                      <td className="py-2 px-2 font-mono text-emerald-700">
                        +{p.profitPct}%
                      </td>
                      <td className="py-2 px-2 font-mono font-bold">
                        {res.fitnessScore}
                      </td>
                      <td className="py-2 pl-2 font-semibold">
                        {res.status === 'standard' && '⭐ Эталон'}
                        {res.status === 'profit_shield' && '🛡️ Щит профита'}
                        {res.status === 'pilot' && '🧪 Пилот'}
                        {res.status === 'archived' && '🗑️ Архив'}
                        {res.status === 'vetoed' && '⛔ Вето'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Логическая архитектура для слайда защиты */}
      <section className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center gap-2 font-extrabold text-base text-slate-900">
          <Layers className="w-5 h-5 text-emerald-600" />
          Логическая модель мультиагентной архитектуры
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-xs font-semibold">
          {[
            '👤 Сотрудник / Руководитель',
            '💻 React 3D-Интерфейс',
            '⚙️ Оркестратор агентов',
            '🧠 GigaChat API + Tool Calling',
            '🧮 Математический фильтр + База JSON',
          ].map((node, idx, arr) => (
            <React.Fragment key={node}>
              <div className="px-3.5 py-2.5 rounded-xl bg-white border border-emerald-200 shadow-2xs flex items-center gap-1.5 text-slate-800">
                {idx === 3 && <Cpu className="w-3.5 h-3.5 text-emerald-600" />}
                <span>{node}</span>
              </div>
              {idx < arr.length - 1 && (
                <ArrowRight className="w-4 h-4 text-emerald-600 hidden sm:block" />
              )}
            </React.Fragment>
          ))}
        </div>
      </section>
    </div>
  );
};
