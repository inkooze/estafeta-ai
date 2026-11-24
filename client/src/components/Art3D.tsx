import React from 'react';

/**
 * Авторский знак «Эстафеты» — изумрудно-бирюзовый 3D-кристалл со стрелкой передачи опыта.
 * Оригинальная графика без использования чужих логотипов и товарных знаков.
 */
export const EstafetaMark: React.FC<{ className?: string }> = ({
  className = 'w-9 h-9',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="estafetaBox" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#047857" />
        <stop offset="52%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#14B8A6" />
      </linearGradient>
      <radialGradient id="estafetaShine" cx="0.28" cy="0.22" r="0.65">
        <stop offset="0%" stopColor="#D1FAE5" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="18" fill="url(#estafetaBox)" />
    <rect x="4" y="4" width="56" height="56" rx="18" fill="url(#estafetaShine)" />
    <rect
      x="5.5"
      y="5.5"
      width="53"
      height="53"
      rx="16.5"
      stroke="#A7F3D0"
      strokeOpacity="0.45"
      strokeWidth="1.5"
    />
    <path
      d="M21 43L43 21M43 21H27M43 21V37"
      stroke="#FFFFFF"
      strokeWidth="5.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="21" cy="22" r="3.5" fill="#BEF264" />
  </svg>
);

/**
 * 3D-сцена для Hero-блока: стеклянная изумрудная сфера знаний,
 * орбитальное кольцо и левитирующие 3D-карточки метрик.
 */
export const HeroRelay3D: React.FC = () => (
  <div className="relative w-full max-w-[360px] h-[250px] mx-auto select-none">
    <svg
      viewBox="0 0 360 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full drop-shadow-[0_24px_38px_rgba(4,24,17,0.55)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="heroCore" cx="0.34" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#D9F99D" />
          <stop offset="32%" stopColor="#34D399" />
          <stop offset="72%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064E3B" />
        </radialGradient>
        <radialGradient id="heroAura" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.42" />
          <stop offset="65%" stopColor="#10B981" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#064E3B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="glassRing" x1="40" y1="70" x2="310" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#BEF264" stopOpacity="0.75" />
        </linearGradient>
        <radialGradient id="miniOrbTeal" cx="0.32" cy="0.28" r="0.72">
          <stop offset="0%" stopColor="#CCFBF1" />
          <stop offset="45%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0F766E" />
        </radialGradient>
        <radialGradient id="miniOrbLime" cx="0.32" cy="0.28" r="0.72">
          <stop offset="0%" stopColor="#F7FEE7" />
          <stop offset="50%" stopColor="#BEF264" />
          <stop offset="100%" stopColor="#4D7C0F" />
        </radialGradient>
      </defs>

      {/* Мягкое фоновое свечение */}
      <circle cx="180" cy="126" r="112" fill="url(#heroAura)" />

      {/* Задняя дуга стеклянного орбитального кольца */}
      <path
        d="M52 150C40 110 95 66 176 58C257 50 315 80 310 120"
        stroke="url(#glassRing)"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* Главная 3D-сфера */}
      <g className="animate-float-3d" style={{ transformOrigin: '180px 126px' }}>
        <circle cx="180" cy="126" r="64" fill="url(#heroCore)" />
        {/* Блик студийного света */}
        <ellipse
          cx="155"
          cy="95"
          rx="26"
          ry="14"
          transform="rotate(-24 155 95)"
          fill="#FFFFFF"
          opacity="0.42"
        />
        <circle cx="144" cy="89" r="5" fill="#FFFFFF" opacity="0.72" />
        {/* Контровый свет снизу */}
        <path
          d="M132 167C154 186 205 186 226 160"
          stroke="#A7F3D0"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Символ эстафеты внутри кристалла */}
        <path
          d="M161 142L198 106M198 106H172M198 106V132"
          stroke="#FFFFFF"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />
      </g>

      {/* Передняя дуга орбиты */}
      <path
        d="M310 120C305 162 246 196 168 192C90 188 58 166 52 150"
        stroke="url(#glassRing)"
        strokeWidth="11"
        strokeLinecap="round"
        opacity="0.88"
      />

      {/* Малые орбитальные 3D-сферы */}
      <g className="animate-float-slow">
        <circle cx="72" cy="144" r="16" fill="url(#miniOrbLime)" />
        <circle cx="67" cy="138" r="5" fill="#FFFFFF" opacity="0.65" />

        <circle cx="288" cy="96" r="19" fill="url(#miniOrbTeal)" />
        <circle cx="282" cy="89" r="6" fill="#FFFFFF" opacity="0.6" />

        <circle cx="256" cy="186" r="10" fill="url(#miniOrbLime)" />
        <circle cx="110" cy="68" r="8" fill="url(#miniOrbTeal)" />
      </g>
    </svg>

    {/* Парящие стеклянные 3D-бейджи поверх сцены */}
    <div className="animate-float-slow absolute top-3 left-1 rounded-2xl bg-white/12 backdrop-blur-md border border-emerald-200/30 px-3 py-1.5 text-white shadow-lg">
      <div className="text-[10px] uppercase tracking-wider text-emerald-200/90 font-semibold">
        Эволюция базы
      </div>
      <div className="text-xs font-bold text-lime-200">+14% профит смены</div>
    </div>

    <div
      className="animate-float-3d absolute bottom-3 right-0 rounded-2xl bg-white/12 backdrop-blur-md border border-teal-200/30 px-3 py-1.5 text-white shadow-lg"
      style={{ animationDelay: '1.2s' }}
    >
      <div className="text-[10px] uppercase tracking-wider text-teal-100/90 font-semibold">
        GigaChat Tool Calling
      </div>
      <div className="text-xs font-bold text-white">3 ИИ-агента · 8 Tools</div>
    </div>
  </div>
);

/**
 * 3D-сфера Агента-Интервьюера со звуковыми волнами и кристаллом микрофона.
 */
export const InterviewOrb3D: React.FC<{ className?: string }> = ({
  className = 'w-28 h-28',
}) => (
  <svg
    viewBox="0 0 140 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} shrink-0`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="intOrbGrad" cx="0.33" cy="0.28" r="0.7">
        <stop offset="0%" stopColor="#CCFBF1" />
        <stop offset="38%" stopColor="#10B981" />
        <stop offset="85%" stopColor="#047857" />
        <stop offset="100%" stopColor="#064E3B" />
      </radialGradient>
      <linearGradient id="intRing" x1="16" y1="20" x2="124" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#0D9488" stopOpacity="0.25" />
      </linearGradient>
    </defs>

    <circle cx="70" cy="70" r="60" stroke="url(#intRing)" strokeWidth="2.5" strokeDasharray="6 6" />
    <circle cx="70" cy="70" r="48" stroke="#10B981" strokeOpacity="0.3" strokeWidth="6" />

    <g className="animate-float-3d" style={{ transformOrigin: '70px 70px' }}>
      <circle cx="70" cy="70" r="35" fill="url(#intOrbGrad)" />
      <ellipse
        cx="57"
        cy="54"
        rx="13"
        ry="7"
        transform="rotate(-24 57 54)"
        fill="#FFFFFF"
        opacity="0.45"
      />
      {/* Иконка звуковой волны / микрофона внутри сферы */}
      <rect x="65" y="55" width="10" height="19" rx="5" fill="#FFFFFF" />
      <path
        d="M57 69C57 76.2 62.8 82 70 82C77.2 82 83 76.2 83 69M70 82V88M63 88H77"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </g>

    <circle cx="112" cy="34" r="7" fill="#A7F3D0" />
    <circle cx="28" cy="102" r="5" fill="#5EEAD4" />
  </svg>
);

/**
 * 3D-иллюстрация спирали эволюции + кристального Щита профита.
 */
export const EvolutionHelix3D: React.FC<{ className?: string }> = ({
  className = 'w-32 h-28',
}) => (
  <svg
    viewBox="0 0 160 130"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} shrink-0`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="evoGreen" cx="0.32" cy="0.28" r="0.72">
        <stop offset="0%" stopColor="#D1FAE5" />
        <stop offset="45%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#065F46" />
      </radialGradient>
      <radialGradient id="evoAmber" cx="0.32" cy="0.28" r="0.72">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </radialGradient>
      <linearGradient id="shieldGlass" x1="86" y1="26" x2="142" y2="98" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
        <stop offset="50%" stopColor="#FBBF24" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#D97706" stopOpacity="0.88" />
      </linearGradient>
    </defs>

    {/* Восходящая спираль витков */}
    <path
      d="M24 104C45 92 34 62 56 50C78 38 66 18 90 16"
      stroke="#10B981"
      strokeOpacity="0.45"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <path
      d="M52 108C30 92 64 70 42 52C20 34 52 18 76 18"
      stroke="#14B8A6"
      strokeOpacity="0.38"
      strokeWidth="3.5"
      strokeLinecap="round"
    />

    <g className="animate-float-slow">
      <circle cx="30" cy="100" r="11" fill="url(#evoGreen)" />
      <circle cx="52" cy="75" r="13" fill="url(#evoGreen)" />
      <circle cx="42" cy="44" r="10" fill="url(#evoAmber)" />
      <circle cx="72" cy="24" r="15" fill="url(#evoGreen)" />
      <circle cx="67" cy="19" r="4.5" fill="#FFFFFF" opacity="0.65" />
    </g>

    {/* 3D-щит профита */}
    <g className="animate-float-3d" style={{ transformOrigin: '115px 68px' }}>
      <path
        d="M115 32L142 43V66C142 84.5 130.5 99.8 115 106C99.5 99.8 88 84.5 88 66V43L115 32Z"
        fill="url(#shieldGlass)"
        stroke="#FFFBEB"
        strokeWidth="2"
      />
      <path
        d="M106 67L113 74L126 59"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);
