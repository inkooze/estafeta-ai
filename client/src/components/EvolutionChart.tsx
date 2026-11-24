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

const STATUS_DOT: Record<string, { fill: string; ring: string; label: string }> = {
  standard: { fill: '#21A038', ring: '#C2EED0', label: 'Эталон' },
  profit_shield: { fill: '#D97706', ring: '#FDE6B6', label: 'Щит профита' },
  pilot: { fill: '#0D9488', ring: '#BCECE7', label: 'Пилот' },
  archived: { fill: '#DC2626', ring: '#FACDCD', label: 'Архив' },
  vetoed: { fill: '#64748B', ring: '#DCE2E8', label: 'Снято вручную' },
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
  const padT = 20;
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
        className="w-full h-auto rounded-2xl border border-[#E5E9EE] bg-white"
      >
        {/* Чистые пастельные зоны матрицы без эмодзи */}
        <rect
          x={padL}
          y={padT}
          width={thX - padL}
          height={thY - padT}
          fill="#FEF7E8"
        />
        <rect
          x={thX}
          y={padT}
          width={padL + plotW - thX}
          height={thY - padT}
          fill="#EAF8F0"
        />
        <rect
          x={padL}
          y={thY}
          width={thX - padL}
          height={padT + plotH - thY}
          fill="#FDF0F0"
        />
        <rect
          x={thX}
          y={thY}
          width={padL + plotW - thX}
          height={padT + plotH - thY}
          fill="#F6F8FA"
        />

        {/* Подписи квадрантов */}
        <text x={padL + 10} y={padT + 18} className="fill-[#9A5B04] text-[10px] font-semibold">
          Щит профита (профит выше порога)
        </text>
        <text x={thX + 10} y={padT + 18} className="fill-[#166534] text-[10px] font-semibold">
          Эталон (удобно и выгодно)
        </text>
        <text x={padL + 10} y={padT + plotH - 9} className="fill-[#991B1B] text-[10px] font-semibold">
          Зона отсева в архив
        </text>
        <text x={thX + 10} y={padT + plotH - 9} className="fill-[#64748B] text-[10px] font-medium">
          Пилот / низкий профит
        </text>

        {/* Пороговые линии */}
        <line
          x1={thX}
          y1={padT}
          x2={thX}
          y2={padT + plotH}
          stroke="#21A038"
          strokeDasharray="4 4"
          strokeWidth="1.25"
        />
        <line
          x1={padL}
          y1={thY}
          x2={padL + plotW}
          y2={thY}
          stroke="#D97706"
          strokeDasharray="4 4"
          strokeWidth="1.25"
        />

        {/* Оси */}
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#CBD5E1" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#CBD5E1" />

        {[0, 30, 60, 100].map((val) => (
          <text
            key={val}
            x={toX(val)}
            y={padT + plotH + 15}
            textAnchor="middle"
            className="fill-[#64748B] text-[10px]"
          >
            {val}%
          </text>
        ))}
        <text
          x={padL + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-[#475569] text-[10px] font-medium"
        >
          Удобство для сотрудников C (%)
        </text>

        {[0, 5, 10, 15, 20].map((val) => (
          <text
            key={val}
            x={padL - 8}
            y={toY(val) + 3}
            textAnchor="end"
            className="fill-[#64748B] text-[10px]"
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
                fill={style.ring}
                style={{ transition: 'r 0.2s ease' }}
              />
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 6.5 : 5}
                fill={style.fill}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="mt-2.5 rounded-2xl bg-[#14171A] text-white px-4 py-2.5 text-xs flex items-center justify-between gap-3">
          <div className="truncate">
            <span className="font-semibold">{hovered.practice.title}</span>{' '}
            <span className="text-slate-400">· {hovered.practice.department}</span>
          </div>
          <div className="font-mono shrink-0 text-[#8AE64B]">
            C={hovered.practice.ratings.length >= 3 ? hovered.evalRes.rawConveniencePct : hovered.evalRes.bayesianConveniencePct}% · P=+{hovered.practice.profitPct}% · F={hovered.evalRes.fitnessScore}
          </div>
        </div>
      )}
    </div>
  );
};
