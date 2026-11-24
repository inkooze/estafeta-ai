import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Lightbulb,
  Send,
  ShieldCheck,
  Sparkles,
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
import { HeroRelay3D } from '@/components/Art3D';

interface TrainingsPageProps {
  db: AppDatabase;
  onStartInterviewTab: () => void;
  onRequestHint: (practiceId: string, draft: string) => Promise<{ hint: string; focusArea: string }>;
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

const STATUS_BADGE: Record<
  Practice['status'],
  { label: string; className: string }
> = {
  standard: {
    label: 'Эталон',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  profit_shield: {
    label: 'Защищено профитом',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  pilot: {
    label: 'Пилот · проверка боем',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  archived: {
    label: 'Архив',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  vetoed: {
    label: 'Снято руководителем',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const TrainingsPage: React.FC<TrainingsPageProps> = ({
  db,
  onStartInterviewTab,
  onRequestHint,
  onEvaluateAnswer,
  onRatePractice,
}) => {
  const [filter, setFilter] = useState<'all' | 'corporate' | 'academic' | 'shield'>('all');
  const [activePractice, setActivePractice] = useState<Practice | null>(null);
  const [traineeName, setTraineeName] = useState('Стажёр Анна');
  const [answer, setAnswer] = useState('');
  const [hintBox, setHintBox] = useState<{ hint: string; focusArea: string } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [evalLoading, setEvalLoading] = useState(false);
  const [latestAttempt, setLatestAttempt] = useState<TrainingAttempt | null>(null);
  const [showExpert, setShowExpert] = useState(false);

  // Оценка удобства практики после реальной работы
  const [rateScore, setRateScore] = useState(5);
  const [rateConvenient, setRateConvenient] = useState(true);
  const [rateComment, setRateComment] = useState('');
  const [rateSaving, setRateSaving] = useState(false);
  const [rateSavedOk, setRateSavedOk] = useState(false);

  // В обучении показываем только активные практики (отсеянные/вето скрыты от новичков!)
  const activePractices = useMemo(() => {
    return db.practices
      .filter((p) => p.status !== 'archived' && p.status !== 'vetoed')
      .filter((p) => {
        if (filter === 'corporate') return p.domain === 'corporate';
        if (filter === 'academic') return p.domain === 'academic';
        if (filter === 'shield') return p.status === 'profit_shield';
        return true;
      });
  }, [db.practices, filter]);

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

  return (
    <div className="space-y-7">
      {/* Изумрудный 3D Hero */}
      <section className="glass-dark rounded-[28px] p-6 sm:p-8 text-white overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-emerald-300/25 text-xs font-bold tracking-wider uppercase text-lime-200">
              <Sparkles className="w-3.5 h-3.5" />
              Передача опыта · Этап {db.currentStage}
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.12]">
              Из живого опыта — в{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-lime-200 via-emerald-300 to-teal-200">
                практику и тренажёры
              </span>
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/85 max-w-2xl leading-relaxed">
              Опытный сотрудник или преподаватель за 3 вопроса рассказывает, как
              реально решать сложный кейс. ИИ-агент превращает рассказ в тренировку,
              а система сама отсеивает неудобные и неэффективные практики на каждом
              витке эволюции.
            </p>

            {/* 3 шага в стиле Сбер-карточек */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {[
                '1. Эксперт делится приёмом',
                '2. Агент собирает кейс-тренажёр',
                '3. Новичок решает + даёт оценку',
              ].map((step, i) => (
                <div
                  key={step}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold border ${
                    i === 2
                      ? 'bg-lime-300 text-emerald-950 border-lime-200'
                      : 'bg-white/10 text-emerald-50 border-white/15'
                  }`}
                >
                  {step}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const sample = db.practices.find((p) => p.id === 'prac-boxes-15') ?? activePractices[0];
                  if (sample) openTrainer(sample);
                }}
                className="px-5 py-3 rounded-2xl bg-lime-300 hover:bg-lime-200 text-emerald-950 font-bold text-sm transition shadow-lg shadow-lime-400/20 flex items-center gap-2 cursor-pointer"
              >
                <span>Пройти пример</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onStartInterviewTab}
                className="px-5 py-3 rounded-2xl bg-white text-emerald-950 hover:bg-emerald-50 font-bold text-sm transition cursor-pointer"
              >
                Начать интервью
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroRelay3D />
          </div>
        </div>

        {/* Инсайт СберУниверситета для защиты */}
        <div className="mt-6 pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-100/80">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-lime-300 shrink-0" />
            <span>
              По исследованиям корпоративного обучения (СберУниверситет): в работу
              переносится лишь <strong>~10%</strong> теории курсов, а измерить влияние
              обучения на бизнес могут только <strong>42%</strong> компаний.{' '}
              <strong>«Эстафета» решает обе проблемы.</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Фильтры и заголовок */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Активные тренировки ({activePractices.length})
            </h2>
            <p className="text-xs text-slate-500">
              Архивные и снятые практические ритуалы автоматически убраны из обучения новичков
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-white/80 p-1 rounded-2xl border border-emerald-900/10">
            {[
              { id: 'all', label: 'Все активные' },
              { id: 'corporate', label: 'Бизнес и операции' },
              { id: 'academic', label: 'Вуз и стажировки' },
              { id: 'shield', label: '🛡️ Защищено профитом' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  filter === tab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-emerald-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Сетка карточек тренировок */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activePractices.map((practice) => {
            const badge = STATUS_BADGE[practice.status];
            const conv = computeRawConvenience(practice.ratings);

            return (
              <article
                key={practice.id}
                className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-emerald-400/50 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      {practice.domain === 'academic' ? '🎓 Вуз / Стажировка' : '🏢 Корпоративный кейс'}{' '}
                      · {practice.department}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {practice.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {practice.context}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>
                      Автор: <strong className="text-slate-700">{practice.authorName}</strong>
                    </span>
                    <span>·</span>
                    <span className="font-semibold text-emerald-700">
                      Профит +{practice.profitPct}%
                    </span>
                    {practice.ratings.length > 0 && (
                      <>
                        <span>·</span>
                        <span>Удобство {conv}%</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openTrainer(practice)}
                    className="px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-600 hover:text-white text-emerald-900 font-bold text-xs transition cursor-pointer"
                  >
                    Открыть тренировку
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* История попыток */}
      <section className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <h2 className="font-extrabold text-base text-slate-900">
              История попыток и интервальное повторение
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Всего попыток: {db.attempts.length}
          </span>
        </div>

        {db.attempts.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            Пока нет попыток — откройте любой кейс выше и получите разбор ИИ-наставника.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {db.attempts.slice(0, 6).map((att) => (
              <div
                key={att.id}
                className="rounded-2xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {att.practiceTitle}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-extrabold ${
                      att.score >= 80
                        ? 'bg-emerald-100 text-emerald-800'
                        : att.score >= 50
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {att.score}/100
                  </span>
                </div>
                <div className="text-xs text-slate-600 line-clamp-2">{att.feedback}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>{att.traineeName}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CalendarClock className="w-3.5 h-3.5" />
                    Повтор через {att.nextReviewDays} дн.
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Модалка интерактивного тренажёра */}
      {activePractice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-emerald-900/10 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-950 to-emerald-800 text-white flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-lime-300">
                  {activePractice.department} · Этап {activePractice.stageAdded}
                </div>
                <h3 className="text-lg font-extrabold mt-0.5">
                  {activePractice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePractice(null)}
                className="p-1.5 rounded-xl hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Контекст и задача */}
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Реальная ситуация от эксперта ({activePractice.authorName})
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activePractice.context}
                </p>
                <div className="pt-2 border-t border-emerald-200/70 text-sm font-bold text-emerald-950">
                  Задача: {activePractice.scenarioPrompt}
                </div>
              </div>

              {/* Форма ответа */}
              <form onSubmit={handleEvaluate} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Кто проходит тренировку
                    </label>
                    <input
                      type="text"
                      value={traineeName}
                      onChange={(e) => setTraineeName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end justify-end">
                    <button
                      type="button"
                      onClick={handleHint}
                      disabled={hintLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {hintLoading ? 'Думаю...' : 'Сократовская подсказка (без спойлера)'}
                    </button>
                  </div>
                </div>

                {hintBox && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-600" />
                      Наводящий вопрос Агента-Наставника ({hintBox.focusArea}):
                    </div>
                    <p className="text-sm">{hintBox.hint}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Твой план действий
                  </label>
                  <textarea
                    rows={4}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Опиши по шагам, что сделаешь в первые минуты, как проверишь риск и кому передашь результат..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExpert((v) => !v)}
                    className="text-xs font-semibold text-slate-500 hover:text-emerald-700 underline cursor-pointer"
                  >
                    {showExpert ? 'Скрыть эталон эксперта' : 'Посмотреть эталон эксперта'}
                  </button>

                  <button
                    type="submit"
                    disabled={evalLoading || !answer.trim()}
                    className="sber-gradient-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    {evalLoading ? 'Проверяю...' : 'Отправить на ИИ-разбор'}
                  </button>
                </div>
              </form>

              {showExpert && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 space-y-1.5">
                  <div className="font-bold text-slate-900">Эталонное решение эксперта:</div>
                  <p className="leading-relaxed">{activePractice.expertSolution}</p>
                </div>
              )}

              {/* Результат ИИ-разбора */}
              {latestAttempt && (
                <div className="rounded-2xl border border-emerald-200 bg-white shadow-xs p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" />
                      ИИ-разбор ответа
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">
                        Повтор через {latestAttempt.nextReviewDays} дн.
                      </span>
                      <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-extrabold text-sm">
                        {latestAttempt.score}/100
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700">{latestAttempt.feedback}</p>

                  {latestAttempt.matchedCriteria.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-emerald-700">Зачтено:</div>
                      {latestAttempt.matchedCriteria.map((c) => (
                        <div
                          key={c}
                          className="flex items-center gap-1.5 text-xs text-slate-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {latestAttempt.missedCriteria.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-rose-700">Стоит усилить:</div>
                      {latestAttempt.missedCriteria.map((c) => (
                        <div
                          key={c}
                          className="flex items-center gap-1.5 text-xs text-slate-700"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                    <strong>Совет:</strong> {latestAttempt.actionTip}
                  </div>
                </div>
              )}

              {/* Оценка практики после применения в реальной работе */}
              <form
                onSubmit={handleRate}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">
                      Оцени удобство практики в реальной работе
                    </h4>
                    <p className="text-xs text-slate-500">
                      Эти оценки участвуют в двойном эволюционном фильтре на следующем этапе
                    </p>
                  </div>
                  {rateSavedOk && (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                      Оценка учтена!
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
                        className="p-1 cursor-pointer"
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

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rateConvenient}
                      onChange={(e) => setRateConvenient(e.target.checked)}
                      className="rounded accent-emerald-600 w-4 h-4"
                    />
                    Удобно применять вживую (без лишней бюрократии)
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rateComment}
                    onChange={(e) => setRateComment(e.target.value)}
                    placeholder="Короткий отзыв с рабочего места (необязательно)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <button
                    type="submit"
                    disabled={rateSaving}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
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
