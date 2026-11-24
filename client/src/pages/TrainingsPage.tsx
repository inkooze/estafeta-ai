import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  Search,
  Send,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AppDatabase,
  Practice,
  TrainingAttempt,
} from '@shared/types';
import { computeRawConvenience } from '@shared/mathModel';
import { SberVisual } from '@/components/Art3D';
import {
  AnimatedStat,
  InteractiveBentoCard,
  Reveal,
  useScrollY,
} from '@/components/Motion';

interface TrainingsPageProps {
  db: AppDatabase;
  onStartInterviewWithTopic: (topic?: string) => void;
  onGoToEvolution: () => void;
  onGoToMath: () => void;
  onRequestHint: (
    practiceId: string,
    draft: string
  ) => Promise<{ hint: string; focusArea: string }>;
  onEvaluateAnswer: (
    practiceId: string,
    traineeName: string,
    answer: string
  ) => Promise<TrainingAttempt>;
  onRatePractice: (payload: {
    practiceId: string;
    employeeName: string;
    score: number;
    convenient: boolean;
    comment: string;
  }) => Promise<void>;
}

const STATUS_STYLE: Record<
  Practice['status'],
  { label: string; dot: string; text: string }
> = {
  standard: {
    label: 'Эталон',
    dot: 'bg-[#21A038]',
    text: 'text-[#166534]',
  },
  profit_shield: {
    label: 'Защищено профитом',
    dot: 'bg-amber-500',
    text: 'text-amber-800',
  },
  pilot: {
    label: 'Пилот',
    dot: 'bg-teal-500',
    text: 'text-teal-800',
  },
  archived: {
    label: 'Архив',
    dot: 'bg-rose-500',
    text: 'text-rose-800',
  },
  vetoed: {
    label: 'Снято руководителем',
    dot: 'bg-slate-400',
    text: 'text-slate-600',
  },
};

export const TrainingsPage: React.FC<TrainingsPageProps> = ({
  db,
  onStartInterviewWithTopic,
  onGoToEvolution,
  onGoToMath,
  onRequestHint,
  onEvaluateAnswer,
  onRatePractice,
}) => {
  const scrollY = useScrollY();
  const [heroMode, setHeroMode] = useState<'search' | 'capture'>('search');
  const [heroQuery, setHeroQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'corporate' | 'academic' | 'shield'>('all');

  const [activePractice, setActivePractice] = useState<Practice | null>(null);
  const [traineeName, setTraineeName] = useState('Стажёр Анна');
  const [answer, setAnswer] = useState('');
  const [hintBox, setHintBox] = useState<{ hint: string; focusArea: string } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [evalLoading, setEvalLoading] = useState(false);
  const [latestAttempt, setLatestAttempt] = useState<TrainingAttempt | null>(null);
  const [showExpert, setShowExpert] = useState(false);

  const [rateScore, setRateScore] = useState(5);
  const [rateConvenient, setRateConvenient] = useState(true);
  const [rateComment, setRateComment] = useState('');
  const [rateSaving, setRateSaving] = useState(false);
  const [rateSavedOk, setRateSavedOk] = useState(false);

  const activePractices = useMemo(() => {
    const q = heroMode === 'search' ? heroQuery.trim().toLowerCase() : '';
    return db.practices
      .filter((p) => p.status !== 'archived' && p.status !== 'vetoed')
      .filter((p) => {
        if (filter === 'corporate') return p.domain === 'corporate';
        if (filter === 'academic') return p.domain === 'academic';
        if (filter === 'shield') return p.status === 'profit_shield';
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return `${p.title} ${p.department} ${p.context}`.toLowerCase().includes(q);
      });
  }, [db.practices, filter, heroMode, heroQuery]);

  const avgProfit = useMemo(() => {
    const active = db.practices.filter(
      (p) => p.status !== 'archived' && p.status !== 'vetoed'
    );
    if (active.length === 0) return 0;
    return active.reduce((sum, p) => sum + p.profitPct, 0) / active.length;
  }, [db.practices]);

  const openTrainer = (practice: Practice) => {
    setActivePractice(practice);
    setAnswer('');
    setHintBox(null);
    setLatestAttempt(null);
    setShowExpert(false);
    setRateScore(5);
    setRateConvenient(true);
    setRateComment('');
    setRateSavedOk(false);
  };

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroMode === 'capture') {
      onStartInterviewWithTopic(heroQuery.trim() || undefined);
      return;
    }
    const first = activePractices[0];
    if (first && heroQuery.trim()) {
      openTrainer(first);
    } else {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleHint = async () => {
    if (!activePractice) return;
    setHintLoading(true);
    try {
      const res = await onRequestHint(activePractice.id, answer);
      setHintBox(res);
    } finally {
      setHintLoading(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePractice || !answer.trim()) return;
    setEvalLoading(true);
    try {
      const attempt = await onEvaluateAnswer(
        activePractice.id,
        traineeName.trim() || 'Сотрудник',
        answer.trim()
      );
      setLatestAttempt(attempt);
    } finally {
      setEvalLoading(false);
    }
  };

  const handleRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePractice) return;
    setRateSaving(true);
    try {
      await onRatePractice({
        practiceId: activePractice.id,
        employeeName: traineeName.trim() || 'Сотрудник',
        score: rateScore,
        convenient: rateConvenient,
        comment: rateComment,
      });
      setRateSavedOk(true);
      setRateComment('');
    } finally {
      setRateSaving(false);
    }
  };

  const parallaxOffset = Math.min(24, scrollY * 0.08);

  return (
    <div className="space-y-16 pb-10">
      {/* 1. Светлый воздушный Hero в стиле «Спроси у ГигаЧат» */}
      <section className="relative overflow-hidden rounded-[36px] bg-gradient-to-b from-[#E5F2EE] via-[#EEF7F4] to-[#F7FAF9] px-6 py-14 sm:py-20">
        {/* Лёгкое фоновое свечение с деликатным scroll-параллаксом */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full opacity-60 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(150,224,36,0.22) 0%, rgba(27,179,178,0.18) 55%, transparent 75%)',
            transform: `translate3d(-50%, ${parallaxOffset}px, 0)`,
          }}
        />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#14171A] leading-[1.12]">
            Живой опыт команды —
            <br />в практические тренажёры
          </h1>

          <p className="text-sm sm:text-base text-[#5A6570] max-w-xl mx-auto leading-relaxed">
            ИИ-агент интервьюирует любого сотрудника за три вопроса, превращает
            рабочий приём в интерактивный кейс и отсеивает устаревшие практики на
            каждом этапе.
          </p>

          {/* Сегментированный переключатель как на скрине Сбера */}
          <div className="inline-flex items-center p-1 rounded-full bg-white/80 border border-black/5 shadow-2xs">
            <button
              type="button"
              onClick={() => setHeroMode('search')}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                heroMode === 'search'
                  ? 'sber-btn-primary text-white shadow-xs'
                  : 'text-[#5A6570] hover:text-[#14171A]'
              }`}
            >
              Найти тренировку
            </button>
            <button
              type="button"
              onClick={() => setHeroMode('capture')}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                heroMode === 'capture'
                  ? 'sber-btn-primary text-white shadow-xs'
                  : 'text-[#5A6570] hover:text-[#14171A]'
              }`}
            >
              Записать свой кейс
            </button>
          </div>

          {/* Белая строка ввода со свечением сзади */}
          <form
            onSubmit={handleHeroSubmit}
            className="sber-glow-bar max-w-2xl mx-auto"
          >
            <div className="relative z-10 flex items-center bg-white rounded-2xl p-1.5 shadow-[0_14px_34px_rgba(20,23,26,0.08)] border border-black/5">
              <Search className="w-4 h-4 text-[#88939E] ml-3 mr-2 shrink-0" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder={
                  heroMode === 'search'
                    ? 'Поиск по темам: коробки, сверка актов, онбординг стажёров...'
                    : 'Опишите рабочую тему для блиц-интервью с ИИ-агентом...'
                }
                className="flex-1 bg-transparent py-2.5 px-1 text-sm text-[#14171A] placeholder:text-[#88939E] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Выполнить"
                className="sber-btn-primary w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </form>

          {/* Быстрые чипы */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {[
              { label: 'Куда пропали 15 коробок?', id: 'prac-boxes-15' },
              { label: 'Двойная сверка актов', id: 'prac-double-acts' },
              { label: 'Передача стендов стажёрам', id: 'prac-lab-onboarding' },
              { label: 'Сократовский код-ревью', id: 'prac-socratic-review' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  const found = db.practices.find((p) => p.id === chip.id);
                  if (found) openTrainer(found);
                }}
                className="px-4 py-2 rounded-full bg-white/85 hover:bg-white text-[#14171A] text-xs font-medium border border-black/5 shadow-2xs transition cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Секция Bento в стиле «СберБанк сегодня / О Сбере» */}
      <Reveal>
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A]">
            Эстафета — живая база знаний
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <InteractiveBentoCard
              title="Практические тренажёры"
              description="Реальные кейсы с Сократовскими подсказками, разбором ошибок и расчётом срока повторения."
              visual={<SberVisual kind="practice" />}
              onClick={() => {
                const sample =
                  db.practices.find((p) => p.id === 'prac-boxes-15') ??
                  activePractices[0];
                if (sample) openTrainer(sample);
              }}
            />

            <InteractiveBentoCard
              title="Блиц-интервью с ИИ"
              description="Управляющий назначает опрос любому сотруднику, а агент сам проверяет дубли и собирает задачу."
              visual={<SberVisual kind="interview" />}
              onClick={() => onStartInterviewWithTopic()}
            />

            <InteractiveBentoCard
              title="Эволюция и Щит профита"
              description="Устаревшие ритуалы отсеиваются, а прибыльные практики (+5% и выше) защищаются от лени."
              visual={<SberVisual kind="evolution" />}
              onClick={onGoToEvolution}
            />
          </div>
        </section>
      </Reveal>

      {/* 3. Лента ключевых цифр как «Ключевые финансовые показатели» */}
      <Reveal delay={60}>
        <section className="rounded-[28px] bg-[#F6F8FA] px-6 sm:px-10 py-10">
          <div className="text-center space-y-1 mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-[#14171A]">
              Ключевые показатели системы · Этап {db.currentStage}
            </h2>
            <p className="text-xs text-[#5A6570]">
              По данным СберУниверситета лишь 10% теории курсов переносится в
              работу и только 42% компаний измеряют бизнес-эффект обучения
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14171A]">
                <AnimatedStat value={avgProfit} decimals={1} prefix="+" suffix="%" />
              </div>
              <div className="text-xs text-[#5A6570] mt-1.5">
                Средний бизнес-профит активных практик
              </div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14171A]">
                <AnimatedStat value={activePractices.length} />
              </div>
              <div className="text-xs text-[#5A6570] mt-1.5">
                Проверенных кейсов в обучении
              </div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14171A]">
                <AnimatedStat
                  value={
                    db.practices.filter((p) => p.status === 'profit_shield').length
                  }
                />
              </div>
              <div className="text-xs text-[#5A6570] mt-1.5">
                Практик под «Щитом профита»
              </div>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14171A]">
                <AnimatedStat value={42} suffix="%" />
              </div>
              <div className="text-xs text-[#5A6570] mt-1.5">
                Компаний измеряют ROI обучения (СберУниверситет)
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* 4. Каталог тренировок в стиле «Сервисы и продукты Сбера» */}
      <Reveal delay={90}>
        <section id="catalog-section" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A]">
              Кейсы для тренировки
            </h2>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Все активные' },
                { id: 'corporate', label: 'Для бизнеса' },
                { id: 'academic', label: 'Для вузов и стажёров' },
                { id: 'shield', label: 'Щит профита' },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as typeof filter)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#191C1F] text-white'
                        : 'bg-[#F2F4F7] text-[#14171A] hover:bg-[#E7EBEF]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activePractices.map((practice) => {
              const st = STATUS_STYLE[practice.status];
              const conv = computeRawConvenience(practice.ratings);
              return (
                <article
                  key={practice.id}
                  onClick={() => openTrainer(practice)}
                  className="group rounded-[24px] border border-[#E7ECF0] bg-white p-5 flex flex-col justify-between gap-4 hover:shadow-[0_16px_34px_-14px_rgba(20,23,26,0.12)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
                >
                  <div className="space-y-3.5">
                    {/* Чистая верхняя плашка-превью как в каталоге Сбера */}
                    <div className="rounded-2xl bg-[#F4F6F9] px-4 py-3.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#5A6570] truncate">
                        {practice.department}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${st.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </div>

                    <h3 className="text-[17px] font-semibold text-[#14171A] leading-snug group-hover:text-[#1F8B4D] transition-colors">
                      {practice.title}
                    </h3>

                    <p className="text-[13.5px] text-[#5A6570] line-clamp-2 leading-relaxed">
                      {practice.context}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F0F2F5] flex items-center justify-between text-xs text-[#5A6570]">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-[#14171A]">
                        +{practice.profitPct}% профит
                      </span>
                      {practice.ratings.length > 0 && (
                        <span>· {conv}% удобство</span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 font-semibold text-[#14171A] group-hover:translate-x-0.5 transition-transform">
                      Пройти
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* 5. История попыток (лаконичный список без перегрузки) */}
      {db.attempts.length > 0 && (
        <Reveal delay={110}>
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#14171A]">
                Последние разборы
              </h2>
              <span className="text-xs text-[#5A6570]">
                Всего попыток: {db.attempts.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {db.attempts.slice(0, 4).map((att) => (
                <div
                  key={att.id}
                  className="rounded-2xl bg-[#F6F8FA] p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-semibold text-sm text-[#14171A] truncate">
                      {att.practiceTitle}
                    </div>
                    <p className="text-xs text-[#5A6570] line-clamp-2">
                      {att.feedback}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-[#88939E] pt-1">
                      <span>{att.traineeName}</span>
                      <span className="inline-flex items-center gap-1 text-[#166534] font-medium">
                        <CalendarClock className="w-3 h-3" />
                        Повтор через {att.nextReviewDays} дн.
                      </span>
                    </div>
                  </div>

                  <div className="px-3 py-1.5 rounded-xl bg-white text-sm font-bold text-[#14171A] shadow-2xs shrink-0">
                    {att.score}/100
                  </div>
                </div>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* 6. Тёмно-изумрудный баннер внизу (по композиции «Работа для тех, кто хочет большего») */}
      <Reveal delay={120}>
        <section className="sber-dark-banner p-7 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative">
          <div className="space-y-2.5 max-w-xl">
            <div className="text-xs font-medium text-emerald-200/80 uppercase tracking-wider">
              Математическая модель · п. 7.5
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Прозрачная формула отбора знаний и интервального повторения
            </h2>
            <p className="text-sm text-emerald-100/80 leading-relaxed">
              Посмотрите интерактивную матрицу «Удобство × Профит», байесовское
              сглаживание и симулятор порогов для жюри.
            </p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={onGoToMath}
              className="px-6 py-3.5 rounded-2xl bg-white text-[#14171A] hover:bg-emerald-50 font-semibold text-sm transition cursor-pointer"
            >
              Открыть матмодель
            </button>
          </div>
        </section>
      </Reveal>

      {/* Модалка интерактивного тренажёра */}
      {activePractice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14171A]/35 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-[28px] bg-white shadow-2xl border border-[#E5E9EE] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-[#E5E9EE] flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#5A6570]">
                  {activePractice.department} · Этап {activePractice.stageAdded}
                </div>
                <h3 className="text-xl font-bold text-[#14171A] mt-0.5">
                  {activePractice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePractice(null)}
                className="w-9 h-9 rounded-full bg-[#F2F4F6] hover:bg-[#E5E9EE] flex items-center justify-center text-[#14171A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="rounded-2xl bg-[#EFF8F5] p-4 space-y-2">
                <div className="text-xs font-semibold text-[#166534]">
                  Ситуация от эксперта ({activePractice.authorName})
                </div>
                <p className="text-sm text-[#14171A] leading-relaxed">
                  {activePractice.context}
                </p>
                <div className="pt-2 border-t border-[#D7EDE2] text-sm font-semibold text-[#14171A]">
                  {activePractice.scenarioPrompt}
                </div>
              </div>

              <form onSubmit={handleEvaluate} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-medium text-[#5A6570] mb-1">
                      Обучаемый
                    </label>
                    <input
                      type="text"
                      value={traineeName}
                      onChange={(e) => setTraineeName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-sm focus:outline-none focus:border-[#21A038]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end justify-end">
                    <button
                      type="button"
                      onClick={handleHint}
                      disabled={hintLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FEF7E8] hover:bg-[#FDECC8] text-[#9A5B04] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {hintLoading ? 'Формулирую...' : 'Сократовская подсказка'}
                    </button>
                  </div>
                </div>

                {hintBox && (
                  <div className="rounded-2xl bg-[#FEF7E8] p-3.5 text-xs text-[#78350F] space-y-1">
                    <div className="font-semibold">
                      Наводящий вопрос ({hintBox.focusArea}):
                    </div>
                    <p className="text-sm">{hintBox.hint}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#5A6570] mb-1">
                    Ваш план действий
                  </label>
                  <textarea
                    rows={4}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Опишите по шагам: что проверить в первую очередь, как снизить риск и кому передать результат..."
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F6F8FA] border border-[#E5E9EE] text-sm focus:outline-none focus:border-[#21A038]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExpert((v) => !v)}
                    className="text-xs font-medium text-[#5A6570] hover:text-[#14171A] underline cursor-pointer"
                  >
                    {showExpert ? 'Скрыть эталон' : 'Посмотреть эталон эксперта'}
                  </button>

                  <button
                    type="submit"
                    disabled={evalLoading || !answer.trim()}
                    className="sber-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    {evalLoading ? 'Проверяю...' : 'Отправить на разбор'}
                  </button>
                </div>
              </form>

              {showExpert && (
                <div className="rounded-2xl bg-[#F6F8FA] p-4 text-xs text-[#14171A] space-y-1.5">
                  <div className="font-semibold">Эталонное решение:</div>
                  <p className="leading-relaxed text-[#5A6570]">
                    {activePractice.expertSolution}
                  </p>
                </div>
              )}

              {latestAttempt && (
                <div className="rounded-2xl border border-[#DCEEE7] bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-base text-[#14171A]">
                      Результат разбора
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-[#5A6570]">
                        Повтор через {latestAttempt.nextReviewDays} дн.
                      </span>
                      <span className="px-3 py-1 rounded-xl bg-[#21A038] text-white font-bold text-sm">
                        {latestAttempt.score}/100
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-[#14171A]">{latestAttempt.feedback}</p>

                  {latestAttempt.matchedCriteria.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#166534]">
                        Зачтено:
                      </div>
                      {latestAttempt.matchedCriteria.map((c) => (
                        <div
                          key={c}
                          className="flex items-center gap-1.5 text-xs text-[#14171A]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#21A038] shrink-0" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {latestAttempt.missedCriteria.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-rose-700">
                        Стоит добавить:
                      </div>
                      {latestAttempt.missedCriteria.map((c) => (
                        <div
                          key={c}
                          className="flex items-center gap-1.5 text-xs text-[#14171A]"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="rounded-xl bg-[#EFF8F5] px-3 py-2 text-xs text-[#166534]">
                    <strong>Рекомендация:</strong> {latestAttempt.actionTip}
                  </div>
                </div>
              )}

              {/* Оценка удобства в работе */}
              <form
                onSubmit={handleRate}
                className="rounded-2xl bg-[#F6F8FA] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-sm text-[#14171A]">
                      Оцените удобство практики в работе
                    </h4>
                    <p className="text-xs text-[#5A6570]">
                      Оценка влияет на эволюционный фильтр на следующем этапе
                    </p>
                  </div>
                  {rateSavedOk && (
                    <span className="px-2.5 py-1 rounded-full bg-[#EFF8F5] text-[#166534] text-xs font-semibold">
                      Учтено
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRateScore(num)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            num <= rateScore
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#14171A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rateConvenient}
                      onChange={(e) => setRateConvenient(e.target.checked)}
                      className="rounded accent-[#21A038] w-4 h-4"
                    />
                    Удобно применять вживую
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rateComment}
                    onChange={(e) => setRateComment(e.target.value)}
                    placeholder="Короткий отзыв (необязательно)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E5E9EE] text-xs focus:outline-none focus:border-[#21A038]"
                  />
                  <button
                    type="submit"
                    disabled={rateSaving}
                    className="px-4 py-2 rounded-xl bg-[#191C1F] hover:bg-[#2E343A] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                  >
                    {rateSaving ? '...' : 'Оценить'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
