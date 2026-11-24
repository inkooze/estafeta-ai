import type {
  EvolutionEvaluationResult,
  MathParams,
  Practice,
  PracticeRating,
} from './types';

/**
 * Параметры математической модели по умолчанию.
 * Соответствуют требованиям пункта 7.5 Положения хакатона «ПрокачAI мышление».
 */
export const DEFAULT_MATH_PARAMS: MathParams = {
  convenienceThreshold: 60,
  profitOkThreshold: 3,
  profitShieldThreshold: 5,
  minTrials: 2,
  bayesianK: 2,
  bayesianPrior: 60,
  alpha: 0.4,
  beta: 0.6,
  maxProfitNorm: 20,
};

/**
 * Сырое среднее удобство по оценкам сотрудников:
 * объединяет балл (1..5 -> 0..100%) и флаг «удобно в реальной работе» (weight 70/30).
 */
export function computeRawConvenience(ratings: PracticeRating[]): number {
  if (ratings.length === 0) {
    return 0;
  }
  const sum = ratings.reduce((acc, item) => {
    const scorePct = ((Math.max(1, Math.min(5, item.score)) - 1) / 4) * 100;
    const convPct = item.convenient ? 100 : 0;
    return acc + (0.7 * scorePct + 0.3 * convPct);
  }, 0);
  return Math.round(sum / ratings.length);
}

/**
 * Байесовское сглаживание индекса удобства:
 * C_i = (n_i * rawAvg + k * prior) / (n_i + k)
 * Защищает свежие практики от резких перекосов при 1–2 оценках.
 */
export function computeBayesianConvenience(
  ratings: PracticeRating[],
  params: MathParams = DEFAULT_MATH_PARAMS
): number {
  const n = ratings.length;
  if (n === 0) {
    return params.bayesianPrior;
  }
  const raw = computeRawConvenience(ratings);
  const smoothed =
    (n * raw + params.bayesianK * params.bayesianPrior) /
    (n + params.bayesianK);
  return Math.round(smoothed);
}

/**
 * Индекс эволюционной пригодности практики F_i ∈ [0, 100]:
 * F_i = 100 * (alpha * (C_i / 100) + beta * clip(P_i / maxProfitNorm, 0, 1))
 */
export function computeFitnessScore(
  conveniencePct: number,
  profitPct: number,
  params: MathParams = DEFAULT_MATH_PARAMS
): number {
  const normConvenience = Math.max(0, Math.min(1, conveniencePct / 100));
  const normProfit = Math.max(
    0,
    Math.min(1, profitPct / Math.max(1, params.maxProfitNorm))
  );
  const totalWeight = Math.max(0.01, params.alpha + params.beta);
  const wAlpha = params.alpha / totalWeight;
  const wBeta = params.beta / totalWeight;
  return Math.round(100 * (wAlpha * normConvenience + wBeta * normProfit));
}

/**
 * Правило двойного эволюционного фильтра + «Щит профита» + Вето руководителя.
 */
export function evaluateEvolutionStatus(
  practice: Practice,
  params: MathParams = DEFAULT_MATH_PARAMS
): EvolutionEvaluationResult {
  const rawConveniencePct = computeRawConvenience(practice.ratings);
  const bayesianConveniencePct = computeBayesianConvenience(
    practice.ratings,
    params
  );
  const fitnessScore = computeFitnessScore(
    bayesianConveniencePct,
    practice.profitPct,
    params
  );
  const n = practice.ratings.length;
  const p = practice.profitPct;

  // 1. Приоритет управляющего: ручное вето или принудительное закрепление
  if (practice.managerVeto === -1) {
    return {
      status: 'vetoed',
      rawConveniencePct,
      bayesianConveniencePct,
      fitnessScore,
      reason: practice.managerVetoReason
        ? `Снято руководителем: ${practice.managerVetoReason}`
        : 'Снято вручную управляющим из-за исключительной ситуации.',
    };
  }

  if (practice.managerVeto === 1) {
    return {
      status: 'standard',
      rawConveniencePct,
      bayesianConveniencePct,
      fitnessScore,
      reason: practice.managerVetoReason
        ? `Закреплено руководителем: ${practice.managerVetoReason}`
        : 'Возвращено и закреплено в обучении решением управляющего.',
    };
  }

  // 2. Если практика только появилась и не набрала минимум реальных проб -> Пилот
  if (n < params.minTrials) {
    return {
      status: 'pilot',
      rawConveniencePct,
      bayesianConveniencePct,
      fitnessScore,
      reason: `Накопление полевых данных (${n} из ${params.minTrials} минимальных оценок применения).`,
    };
  }

  // Для эволюционного фильтра сравниваем реальное удобство (при >=3 оценках) или сглаженное
  const effectiveC = n >= 3 ? rawConveniencePct : bayesianConveniencePct;

  // 3. Эталон: удобно команде И приносит доказанный профит
  if (
    effectiveC >= params.convenienceThreshold &&
    p >= params.profitOkThreshold
  ) {
    return {
      status: 'standard',
      rawConveniencePct,
      bayesianConveniencePct,
      fitnessScore,
      reason: `Проверена на практике: удобна команде (${rawConveniencePct}%) и приносит измеримый эффект (+${p}%).`,
    };
  }

  // 4. Щит профита: сотрудникам неудобно/лень, но реальный профит >= порога защиты!
  if (
    effectiveC < params.convenienceThreshold &&
    p >= params.profitShieldThreshold
  ) {
    return {
      status: 'profit_shield',
      rawConveniencePct,
      bayesianConveniencePct,
      fitnessScore,
      reason: `Сотрудникам практика кажется неудобной (${rawConveniencePct}%), но система оставила её в обучении: доказанный профит +${p}% ≥ +${params.profitShieldThreshold}%. Убрать может только руководитель вручную.`,
    };
  }

  // 5. Иначе — отсев неэффективного / устаревшего ритуала в архив
  return {
    status: 'archived',
    rawConveniencePct,
    bayesianConveniencePct,
    fitnessScore,
    reason: `Автоматически отсеяна на этапе эволюции: низкое удобство (${rawConveniencePct}%) и слабый бизнес-эффект (+${p}%).`,
  };
}

/**
 * Интервальное повторение (модифицированная кривая забывания Эббингауза):
 * I(score) = round(1 + 13 * (score / 100)^1.4) дней
 * Слабая тема (30%) -> через 3 дня; провал (0%) -> завтра; 100% -> через 14 дней.
 */
export function computeSpacedRepetitionDays(score: number): number {
  const clamped = Math.max(0, Math.min(100, score));
  return Math.max(1, Math.round(1 + 13 * Math.pow(clamped / 100, 1.4)));
}
