import React, { useState } from 'react';
import type { MathParams, Practice } from '@shared/types';
import {
  DEFAULT_MATH_PARAMS,
  evaluateEvolutionStatus,
} from '@shared/mathModel';

interface EvolutionChartProps {
  practices: Practice[];
  params?: MathParams;
  onSelectPractice?: (practice: Practice) => void;
}

const STATUS_DOT: Record<string, { fill: string; stroke: string; label: string }> = {
  standard: { fill: '#059669', stroke: '#A7F3D0', label: 'Эталон' },
  profit_shield: { fill: '#D97706', stroke: '#FDE68A', label: 'Щит профита' },
  pilot: { fill: '#0284C7', stroke: '#BAE6FD', label: 'Пилот' },
  archived: { fill: '#E11D48', stroke: '#FECDD3', label: 'Архив' },
  vetoed: { fill: '#64748B', stroke: '#CBD5E1', label: 'Вето' },
};

export const EvolutionChart: React.FC<EvolutionChartProps> = ({
  practices,
  params = DEFAULT_MATH_PARAMS,
  onSelectPractice,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 560;
  const height = 280;
  const padL = 48;
  const padR = 22;
  const padT = 22;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxProfit = 20;

  const toX = (c: number) => padL + (Math.max(0, Math.min(100, c)) / 100) * plotW;
  const toY = (p: number) =>
    padT + plotH - (Math.max(0, Math.min(maxProfit, p)) / maxProfit) * plotH;

  const thX = toX(params.convenienceThreshold);
  const thY = toY(params.profitShieldThreshold);

  const evaluated = practices.map((p) => ({
    practice: p,
    evalRes: evaluateEvolutionStatus(p, params),
  }));

  const hovered = evaluated.find((item) => item.practice.id === hoveredId);

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto rounded-2xl border border-emerald-900/10 bg-white/90"
      >
        {/* 4 квадранта матрицы отбора */}
        {/* Левый верх: Щит профита */}
        <rect
          x={padL}
          y={padT}
          width={thX - padL}
          height={thY - padT}
          fill="#FEF3C7"
          fillOpacity="0.48"
        />
        {/* Правый верх: Эталон */}
        <rect
          x={thX}
          y={padT}
          width={padL + plotW - thX}
          height={thY - padT}
          fill="#D1FAE5"
          fillOpacity="0.52"
        />
        {/* Левый низ: Зона отсева */}
        <rect
          x={padL}
          y={thY}
          width={thX - padL}
          height={padT + plotH - thY}
          fill="#FFE4E6"
          fillOpacity="0.45"
        />
        {/* Правый низ: Низкий профит */}
        <rect
          x={thX}
          y={thY}
          width={padL + plotW - thX}
          height={padT + plotH - thY}
          fill="#F1F5F9"
          fillOpacity="0.6"
        />

        {/* Подписи квадрантов */}
        <text x={padL + 8} y={padT + 16} className="fill-amber-800 text-[10px] font-bold">
          🛡️ ЩИТ ПРОФИТА (неудобно, но выгодно)
        </text>
        <text x={thX + 8} y={padT + 16} className="fill-emerald-800 text-[10px] font-bold">
          ⭐ ЭТАЛОН (удобно + профит)
        </text>
        <text x={padL + 8} y={padT + plotH - 8} className="fill-rose-700 text-[10px] font-bold">
          🗑️ ОТСЕВ В АРХИВ
        </text>
        <text x={thX + 8} y={padT + plotH - 8} className="fill-slate-500 text-[10px] font-semibold">
          Пилот / слабый эффект
        </text>

        {/* Пороговые линии */}
        <line
          x1={thX}
          y1={padT}
          x2={thX}
          y2={padT + plotH}
          stroke="#059669"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
        <line
          x1={padL}
          y1={thY}
          x2={padL + plotW}
          y2={thY}
          stroke="#D97706"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />

        {/* Оси */}
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#94A3B8" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#94A3B8" />

        {/* Деления X */}
        {[0, 30, 60, 100].map((val) => (
          <text
            key={val}
            x={toX(val)}
            y={padT + plotH + 15}
            textAnchor="middle"
            className="fill-slate-500 text-[10px]"
          >
            {val}%
          </text>
        ))}
        <text
          x={padL + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-600 text-[10px] font-semibold"
        >
          Удобство для сотрудников C (%)
        </text>

        {/* Деления Y */}
        {[0, 5, 10, 15, 20].map((val) => (
          <text
            key={val}
            x={padL - 8}
            y={toY(val) + 3}
            textAnchor="end"
            className="fill-slate-500 text-[10px]"
          >
            +{val}%
          </text>
        ))}

        {/* Точки практик */}
        {evaluated.map(({ practice, evalRes }) => {
          const xVal =
            practice.ratings.length >= 3
              ? evalRes.rawConveniencePct
              : evalRes.bayesianConveniencePct;
          const cx = toX(xVal);
          const cy = toY(practice.profitPct);
          const style = STATUS_DOT[evalRes.status] ?? STATUS_DOT.pilot;
          const isHovered = hoveredId === practice.id;

          return (
            <g
              key={practice.id}
              onMouseEnter={() => setHoveredId(practice.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectPractice?.(practice)}
              className="cursor-pointer"
            >
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 12 : 9}
                fill={style.stroke}
                fillOpacity="0.8"
              />
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 7 : 5.5}
                fill={style.fill}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="mt-2 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs flex items-center justify-between gap-3">
          <div>
            <span className="font-bold">{hovered.practice.title}</span>{' '}
            <span className="text-slate-300">({hovered.practice.department})</span>
          </div>
          <div className="font-mono shrink-0 text-emerald-300">
            C={hovered.practice.ratings.length >= 3 ? hovered.evalRes.rawConveniencePct : hovered.evalRes.bayesianConveniencePct}% · P=+{hovered.practice.profitPct}% · F={hovered.evalRes.fitnessScore}
          </div>
        </div>
      )}
    </div>
  );
};
