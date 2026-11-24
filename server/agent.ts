import crypto from 'node:crypto';
import type {
  AgentEngineMode,
  AgentRoleName,
  AgentTraceEntry,
  AppDatabase,
  EvolutionStage,
  InterviewSession,
  Practice,
  TrainingAttempt,
} from '../shared/types';
import {
  computeRawConvenience,
  computeSpacedRepetitionDays,
  DEFAULT_MATH_PARAMS,
  evaluateEvolutionStatus,
} from '../shared/mathModel';
import { chatWithTools, type GigaChatMessage } from './gigachat';
import {
  ANALYST_SYSTEM_PROMPT,
  ANALYST_TOOLS,
  INTERVIEWER_SYSTEM_PROMPT,
  INTERVIEWER_TOOLS,
  MENTOR_SYSTEM_PROMPT,
  MENTOR_TOOLS,
} from './prompts';

export interface RuntimeAiOptions {
  mode: AgentEngineMode;
  authKey?: string;
  scope?: string;
  model?: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function parseToolArgs(raw: Record<string, unknown> | string | undefined): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return { raw };
    }
  }
  return raw;
}

function pushTrace(
  db: AppDatabase,
  entry: Omit<AgentTraceEntry, 'id' | 'timestamp'>
): AgentTraceEntry {
  const full: AgentTraceEntry = {
    id: makeId('tr'),
    timestamp: nowIso(),
    ...entry,
  };
  db.traces.push(full);
  return full;
}

/**
 * Реальные локальные инструменты (Tools), которые ИИ-агент вызывает над базой знаний.
 */
function toolSearchKnowledgeBase(db: AppDatabase, query: string) {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const matches = db.practices
    .filter((p) => {
      const hay = `${p.title} ${p.department} ${p.context}`.toLowerCase();
      return terms.some((t) => hay.includes(t));
    })
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      title: p.title,
      department: p.department,
      status: p.status,
      profitPct: p.profitPct,
    }));
  return { found: matches.length, matches };
}

function toolDetectConflicts(db: AppDatabase, title: string, department: string) {
  const normTitle = title.toLowerCase();
  const similar = db.practices.filter(
    (p) =>
      p.department.toLowerCase() === department.toLowerCase() ||
      p.title.toLowerCase().includes(normTitle.slice(0, 12))
  );
  const archivedWarning = similar.find((p) => p.status === 'archived');
  return {
    duplicateRisk: similar.some((p) => p.title.toLowerCase() === normTitle),
    relatedCount: similar.length,
    archivedOverlap: archivedWarning ? archivedWarning.title : null,
  };
}

function toolPublishTrainingCase(
  db: AppDatabase,
  session: InterviewSession,
  args: Record<string, unknown>
): Practice {
  const rawCriteria = Array.isArray(args.criteria) ? args.criteria : [];
  const keyCriteria =
    rawCriteria.length > 0
      ? rawCriteria.slice(0, 4).map((c, idx) => {
          const obj = c as Record<string, unknown>;
          return {
            id: `c${idx + 1}`,
            label: String(obj.label ?? `Ключевой шаг ${idx + 1}`),
            weight: Number(obj.weight ?? Math.round(100 / rawCriteria.length)),
            keywords: Array.isArray(obj.keywords)
              ? obj.keywords.map(String)
              : String(obj.label ?? '')
                  .toLowerCase()
                  .split(/\s+/)
                  .filter((w) => w.length >= 4)
                  .slice(0, 3),
          };
        })
      : [
          {
            id: 'c1',
            label: 'Быстрая диагностика первопричины без полной остановки процесса',
            weight: 50,
            keywords: ['диагност', 'причин', 'провер', 'останов'],
          },
          {
            id: 'c2',
            label: 'Безопасный обход узкого места и фиксация для команды',
            weight: 50,
            keywords: ['фикс', 'обход', 'команд', 'акт', 'журнал'],
          },
        ];

  const profitPct = Number(args.estimatedProfitPct ?? 8);
  const practice: Practice = {
    id: makeId('prac'),
    title: String(args.title ?? session.topic).slice(0, 90),
    department: session.department,
    domain: session.domain,
    authorName: session.employeeName,
    authorRole: session.employeeRole,
    stageAdded: db.currentStage,
    status: 'pilot',
    context: String(
      args.context ??
        `Практическая ситуация из отдела «${session.department}» по теме: ${session.topic}.`
    ),
    scenarioPrompt: String(
      args.scenarioPrompt ??
        `Ты столкнулся с ситуацией: «${session.topic}». Как поступишь в первую очередь, чтобы сохранить результат и время?`
    ),
    expertSolution: String(
      args.expertSolution ??
        session.messages
          .filter((m) => m.role === 'user')
          .map((m) => m.content)
          .join(' ')
    ),
    keyCriteria,
    ratings: [],
    profitPct: Number.isFinite(profitPct) ? profitPct : 8,
    profitNote: String(
      args.profitNote ?? `+${Number.isFinite(profitPct) ? profitPct : 8}% расчётный эффект`
    ),
    managerVeto: 0,
    evolutionNote: `Собрано Агентом-Интервьюером на Этапе ${db.currentStage}. Набирает первые практические пробы.`,
    createdAt: nowIso(),
  };

  db.practices.unshift(practice);
  session.status = 'completed';
  session.generatedPracticeId = practice.id;
  return practice;
}

/**
 * Ход в интервью с Агентом-Интервьюером (GigaChat Tool Calling ИЛИ Демо-симулятор).
 */
export async function runInterviewTurn(
  db: AppDatabase,
  session: InterviewSession,
  userMessage: string,
  ai: RuntimeAiOptions
): Promise<{
  session: InterviewSession;
  createdPractice?: Practice;
  newTraces: AgentTraceEntry[];
}> {
  const newTraces: AgentTraceEntry[] = [];
  session.status = 'in_progress';
  session.messages.push({
    id: makeId('msg'),
    role: 'user',
    content: userMessage,
    timestamp: nowIso(),
  });

  const userTurnsCount = session.messages.filter((m) => m.role === 'user').length;
  let createdPractice: Practice | undefined;

  if (ai.mode === 'gigachat') {
    const authKey = ai.authKey || process.env.GIGACHAT_AUTH_KEY || '';
    if (!authKey) {
      throw new Error(
        'Выбран режим GigaChat Live, но Authorization Key не указан. Откройте настройки (кнопка режима в шапке) и вставьте ключ или переключитесь на Демо-симулятор.'
      );
    }

    const messages: GigaChatMessage[] = [
      {
        role: 'system',
        content: `${INTERVIEWER_SYSTEM_PROMPT}\nСобеседник: ${session.employeeName} (${session.employeeRole}, ${session.department}). Тема: ${session.topic}. Текущий шаг ответа эксперта: ${userTurnsCount}.`,
      },
      ...session.messages.map((m) => ({
        role: m.role === 'agent' ? ('assistant' as const) : ('user' as const),
        content: m.content,
      })),
    ];

    const usedTools: string[] = [];

    for (let iter = 0; iter < 4; iter++) {
      const started = Date.now();
      const choice = await chatWithTools({
        authKey,
        scope: ai.scope || process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
        model: ai.model || process.env.GIGACHAT_MODEL || 'GigaChat-2',
        messages,
        functions: INTERVIEWER_TOOLS,
      });

      const msg = choice.message;

      if (choice.finish_reason === 'function_call' && msg.function_call) {
        const fnName = msg.function_call.name;
        const fnArgs = parseToolArgs(msg.function_call.arguments);
        usedTools.push(fnName);

        let result: Record<string, unknown> = {};
        if (fnName === 'search_knowledge_base') {
          result = toolSearchKnowledgeBase(db, String(fnArgs.query ?? session.topic));
        } else if (fnName === 'detect_practice_conflicts') {
          result = toolDetectConflicts(
            db,
            String(fnArgs.title ?? session.topic),
            String(fnArgs.department ?? session.department)
          );
        } else if (fnName === 'publish_training_case') {
          createdPractice = toolPublishTrainingCase(db, session, fnArgs);
          result = {
            ok: true,
            practiceId: createdPractice.id,
            title: createdPractice.title,
            stage: db.currentStage,
          };
        }

        const trace = pushTrace(db, {
          agentName: 'Агент-Интервьюер',
          engine: 'gigachat',
          action: `Tool Call: ${fnName}`,
          toolName: fnName,
          toolArgs: fnArgs,
          toolResult: result,
          reasoning: `GigaChat самостоятельно вызвал инструмент ${fnName} на итерации ${iter + 1}.`,
          durationMs: Date.now() - started,
        });
        newTraces.push(trace);

        messages.push({
          role: 'assistant',
          content: msg.content || '',
          functions_state_id: msg.functions_state_id,
          function_call: msg.function_call,
        });
        messages.push({
          role: 'function',
          name: fnName,
          content: JSON.stringify(result),
        });
        continue;
      }

      // Финальный текстовый ответ от GigaChat
      session.messages.push({
        id: makeId('msg'),
        role: 'agent',
        content: msg.content,
        timestamp: nowIso(),
        toolCallsUsed: usedTools.length > 0 ? usedTools : undefined,
      });
      break;
    }

    return { session, createdPractice, newTraces };
  }

  // --- Режим честного локального Демо-симулятора с тем же Tool Calling ---
  const t0 = Date.now();
  const searchRes = toolSearchKnowledgeBase(db, `${session.topic} ${userMessage}`);
  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Интервьюер',
      engine: 'simulator',
      action: 'Поиск похожих кейсов перед вопросом',
      toolName: 'search_knowledge_base',
      toolArgs: { query: session.topic },
      toolResult: searchRes,
      reasoning: `Проверено пересечение с ${db.practices.length} практиками в базе знаний.`,
      durationMs: Math.max(12, Date.now() - t0),
    })
  );

  // Если эксперт дал первый ответ (и он короче или без явного финального шага), задаём глубокий уточняющий вопрос
  if (userTurnsCount === 1 && userMessage.trim().length < 220) {
    const similarNote =
      searchRes.found > 0
        ? `Вижу в базе близкую тему («${searchRes.matches[0].title}»), поэтому хочу зафиксировать именно твой уникальный приём. `
        : '';
    const reply = `${similarNote}Отлично, картина понятна! А назови, пожалуйста, конкретные 2–3 шага, что именно нужно сделать на месте и по какому признаку стажёр поймёт, что сработало правильно? (Можно голосом 🎙️)`;

    session.messages.push({
      id: makeId('msg'),
      role: 'agent',
      content: reply,
      timestamp: nowIso(),
      toolCallsUsed: ['search_knowledge_base'],
    });
    return { session, newTraces };
  }

  // На 2-м ответе (или если сразу дан развёрнутый кейс) проверяем конфликты и публикуем тренировку
  const conflictRes = toolDetectConflicts(db, session.topic, session.department);
  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Интервьюер',
      engine: 'simulator',
      action: 'Проверка конфликтов и дублей перед публикацией',
      toolName: 'detect_practice_conflicts',
      toolArgs: { title: session.topic, department: session.department },
      toolResult: conflictRes,
      reasoning: conflictRes.archivedOverlap
        ? `Обнаружено пересечение с архивной практикой «${conflictRes.archivedOverlap}» — учтено.`
        : 'Критических конфликтов с действующими стандартами не найдено.',
      durationMs: 18,
    })
  );

  const allUserAnswers = session.messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content.trim());
  const firstProblem = allUserAnswers[0] || session.topic;
  const solutionSteps = allUserAnswers[allUserAnswers.length - 1] || firstProblem;

  // Извлекаем осмысленные критерии из реального ответа сотрудника
  const fragments = solutionSteps
    .split(/[.!?\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12)
    .slice(0, 3);

  const criteria =
    fragments.length >= 2
      ? fragments.map((frag, idx) => ({
          label: frag.charAt(0).toUpperCase() + frag.slice(1),
          weight: Math.round(100 / fragments.length),
          keywords: frag
            .toLowerCase()
            .replace(/[^а-яёa-z0-9\s-]/gi, ' ')
            .split(/\s+/)
            .filter((w) => w.length >= 4)
            .slice(0, 4),
        }))
      : [
          {
            label: 'Локализовать сбой по фактическим признакам без остановки смены',
            weight: 50,
            keywords: solutionSteps
              .toLowerCase()
              .split(/\s+/)
              .filter((w) => w.length >= 4)
              .slice(0, 4),
          },
          {
            label: 'Зафиксировать действие в системе и передать сигнал руководителю',
            weight: 50,
            keywords: ['фикс', 'систем', 'переда', 'журнал', 'провер'],
          },
        ];

  const shortTitle =
    session.topic.length > 54 ? `${session.topic.slice(0, 51)}...` : session.topic;

  createdPractice = toolPublishTrainingCase(db, session, {
    title: shortTitle,
    context: `Реальный случай от ${session.employeeName} (${session.department}): ${firstProblem}`,
    scenarioPrompt: `Представь, что ты на смене в «${session.department}». Возникла ситуация: ${firstProblem} Опиши свой пошаговый план действий.`,
    expertSolution: allUserAnswers.join(' '),
    criteria,
    estimatedProfitPct: 9,
    profitNote: '+9% прогнозируемая экономия времени и снижение ошибок',
  });

  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Интервьюер',
      engine: 'simulator',
      action: 'Сборка и публикация кейс-тренировки в статусе Пилот',
      toolName: 'publish_training_case',
      toolArgs: {
        title: createdPractice.title,
        criteriaCount: createdPractice.keyCriteria.length,
      },
      toolResult: {
        ok: true,
        practiceId: createdPractice.id,
        stage: db.currentStage,
      },
      reasoning: `Из ${allUserAnswers.length} реплик эксперта выделено ${createdPractice.keyCriteria.length} критерия проверки; кейс передан на полевую апробацию.`,
      durationMs: 24,
    })
  );

  session.messages.push({
    id: makeId('msg'),
    role: 'agent',
    content: `Супер, я собрал твой опыт в готовую интерактивную тренировку «${createdPractice.title}» (${createdPractice.keyCriteria.length} критерия оценки) и поместил её на Этап ${db.currentStage} в статусе «Пилот». Теперь новички смогут отработать кейс на тренажёре и оценить удобство!`,
    timestamp: nowIso(),
    toolCallsUsed: ['detect_practice_conflicts', 'publish_training_case'],
  });

  return { session, createdPractice, newTraces };
}

/**
 * Сократовская подсказка от Агента-Наставника без раскрытия ответа.
 */
export async function runSocraticHint(
  db: AppDatabase,
  practice: Practice,
  draftAnswer: string,
  ai: RuntimeAiOptions
): Promise<{ hint: string; focusArea: string; newTraces: AgentTraceEntry[] }> {
  const newTraces: AgentTraceEntry[] = [];

  if (ai.mode === 'gigachat') {
    const authKey = ai.authKey || process.env.GIGACHAT_AUTH_KEY || '';
    if (!authKey) {
      throw new Error('Для подсказки в режиме GigaChat Live нужен Authorization Key.');
    }

    const messages: GigaChatMessage[] = [
      { role: 'system', content: MENTOR_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Дай Сократовскую подсказку по практике id="${practice.id}". Черновик ответа обучаемого: "${draftAnswer || '(пока пусто)'}". Не выдавай готовый ответ!`,
      },
    ];

    let hint = '';
    let focusArea = 'Логика действий';

    for (let iter = 0; iter < 4; iter++) {
      const started = Date.now();
      const choice = await chatWithTools({
        authKey,
        scope: ai.scope || process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
        model: ai.model || process.env.GIGACHAT_MODEL || 'GigaChat-2',
        messages,
        functions: MENTOR_TOOLS,
      });

      const msg = choice.message;
      if (choice.finish_reason === 'function_call' && msg.function_call) {
        const fnName = msg.function_call.name;
        const fnArgs = parseToolArgs(msg.function_call.arguments);
        let result: Record<string, unknown> = { ok: true };

        if (fnName === 'get_practice_details') {
          result = {
            title: practice.title,
            context: practice.context,
            criteria: practice.keyCriteria.map((c) => c.label),
          };
        } else if (fnName === 'give_socratic_hint') {
          hint = String(fnArgs.hintQuestion ?? '');
          focusArea = String(fnArgs.focusArea ?? focusArea);
          result = { delivered: true, hint, focusArea };
        }

        newTraces.push(
          pushTrace(db, {
            agentName: 'Агент-Наставник',
            engine: 'gigachat',
            action: `Tool Call: ${fnName}`,
            toolName: fnName,
            toolArgs: fnArgs,
            toolResult: result,
            reasoning: 'Сократовское сопровождение обучаемого без выдачи готового решения.',
            durationMs: Date.now() - started,
          })
        );

        messages.push({
          role: 'assistant',
          content: msg.content || '',
          functions_state_id: msg.functions_state_id,
          function_call: msg.function_call,
        });
        messages.push({
          role: 'function',
          name: fnName,
          content: JSON.stringify(result),
        });
        if (hint) break;
        continue;
      }

      if (!hint) hint = msg.content;
      break;
    }

    return {
      hint: hint || 'С какого первого шага нужно зафиксировать факт до любых изменений?',
      focusArea,
      newTraces,
    };
  }

  // Демо-симулятор Сократовской подсказки
  const lower = draftAnswer.toLowerCase();
  const missing =
    practice.keyCriteria.find(
      (c) => !c.keywords.some((kw) => lower.includes(kw.toLowerCase()))
    ) ?? practice.keyCriteria[0];

  const hint = `Подумай в сторону шага «${missing.label}»: что произойдёт с процессом или ответственностью, если этот шаг пропустить прямо сейчас?`;
  const focusArea = missing.label;

  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Наставник',
      engine: 'simulator',
      action: 'Сократовская подсказка по упущенному критерию',
      toolName: 'give_socratic_hint',
      toolArgs: { practiceId: practice.id, hasDraft: draftAnswer.length > 0 },
      toolResult: { focusArea, hint },
      reasoning: 'Выявлен первый критерий, не затронутый в черновике обучаемого; сформулирован наводящий вопрос.',
      durationMs: 14,
    })
  );

  return { hint, focusArea, newTraces };
}

/**
 * Разбор ответа новичка Агентом-Наставником + интервал повторения.
 */
export async function runEvaluateAnswer(
  db: AppDatabase,
  practice: Practice,
  traineeName: string,
  answer: string,
  ai: RuntimeAiOptions
): Promise<{ attempt: TrainingAttempt; newTraces: AgentTraceEntry[] }> {
  const newTraces: AgentTraceEntry[] = [];

  if (ai.mode === 'gigachat') {
    const authKey = ai.authKey || process.env.GIGACHAT_AUTH_KEY || '';
    if (!authKey) {
      throw new Error('Выбран режим GigaChat Live, но Authorization Key не задан.');
    }

    const messages: GigaChatMessage[] = [
      { role: 'system', content: MENTOR_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Оцени решение обучаемого "${traineeName}" по практике id="${practice.id}".\nОтвет обучаемого: "${answer}".\nСначала получи детали через get_practice_details, затем обязательно вызови evaluate_trainee_solution.`,
      },
    ];

    let evaluated: Record<string, unknown> | null = null;

    for (let iter = 0; iter < 4; iter++) {
      const started = Date.now();
      const choice = await chatWithTools({
        authKey,
        scope: ai.scope || process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
        model: ai.model || process.env.GIGACHAT_MODEL || 'GigaChat-2',
        messages,
        functions: MENTOR_TOOLS,
      });

      const msg = choice.message;
      if (choice.finish_reason === 'function_call' && msg.function_call) {
        const fnName = msg.function_call.name;
        const fnArgs = parseToolArgs(msg.function_call.arguments);
        let result: Record<string, unknown> = { ok: true };

        if (fnName === 'get_practice_details') {
          result = {
            title: practice.title,
            context: practice.context,
            expertSolution: practice.expertSolution,
            criteria: practice.keyCriteria,
          };
        } else if (fnName === 'evaluate_trainee_solution') {
          evaluated = fnArgs;
          result = { recorded: true };
        }

        newTraces.push(
          pushTrace(db, {
            agentName: 'Агент-Наставник',
            engine: 'gigachat',
            action: `Tool Call: ${fnName}`,
            toolName: fnName,
            toolArgs: fnArgs,
            toolResult: result,
            reasoning: 'Проверка ответа стажёра по эталонным критериям эксперта.',
            durationMs: Date.now() - started,
          })
        );

        messages.push({
          role: 'assistant',
          content: msg.content || '',
          functions_state_id: msg.functions_state_id,
          function_call: msg.function_call,
        });
        messages.push({
          role: 'function',
          name: fnName,
          content: JSON.stringify(result),
        });
        if (evaluated) break;
        continue;
      }
      break;
    }

    if (!evaluated) {
      throw new Error('GigaChat не вернул структурированную оценку через evaluate_trainee_solution.');
    }

    const score = Math.max(0, Math.min(100, Math.round(Number(evaluated.score ?? 70))));
    const attempt: TrainingAttempt = {
      id: makeId('att'),
      practiceId: practice.id,
      practiceTitle: practice.title,
      traineeName,
      answer,
      score,
      matchedCriteria: Array.isArray(evaluated.matchedCriteria)
        ? evaluated.matchedCriteria.map(String)
        : [],
      missedCriteria: Array.isArray(evaluated.missedCriteria)
        ? evaluated.missedCriteria.map(String)
        : [],
      feedback: String(evaluated.feedback ?? 'Решение проверено GigaChat.'),
      actionTip: String(evaluated.actionTip ?? 'Сверьтесь с эталонным алгоритмом эксперта.'),
      nextReviewDays: computeSpacedRepetitionDays(score),
      createdAt: nowIso(),
    };
    db.attempts.unshift(attempt);
    return { attempt, newTraces };
  }

  // Демо-симулятор критериальной оценки
  const lower = answer.toLowerCase();
  const matchedCriteria: string[] = [];
  const missedCriteria: string[] = [];
  let weightedScore = 0;

  for (const criterion of practice.keyCriteria) {
    const hit = criterion.keywords.some((kw) => lower.includes(kw.toLowerCase()));
    if (hit) {
      matchedCriteria.push(criterion.label);
      weightedScore += criterion.weight;
    } else {
      missedCriteria.push(criterion.label);
    }
  }

  // Небольшой бонус за развёрнутость осмысленного ответа
  const lengthBonus = answer.trim().length > 100 ? 10 : answer.trim().length > 40 ? 5 : 0;
  const score = Math.min(100, Math.max(15, Math.round(weightedScore + lengthBonus)));
  const nextReviewDays = computeSpacedRepetitionDays(score);

  const feedback =
    score >= 80
      ? `Сильный разбор (${score}/100): охвачено ${matchedCriteria.length} из ${practice.keyCriteria.length} ключевых шагов эксперта. Алгоритм безопасен для реальной смены.`
      : score >= 50
        ? `Базовый ход мыслей верный (${score}/100), но упущены важные защитные шаги (${missedCriteria.length}). На практике это может привести к потере времени или штрафу.`
        : `Пока поверхностно (${score}/100): ответ не закрывает критические риски кейса. Рекомендуется изучить эталон и пройти повторную тренировку через ${nextReviewDays} дн.`;

  const actionTip =
    missedCriteria.length > 0
      ? `Добавь в свой алгоритм: «${missedCriteria[0]}».`
      : 'Попробуй усложнить условие и проверь практику на реальной задаче, затем оставь оценку удобства.';

  const attempt: TrainingAttempt = {
    id: makeId('att'),
    practiceId: practice.id,
    practiceTitle: practice.title,
    traineeName,
    answer,
    score,
    matchedCriteria,
    missedCriteria,
    feedback,
    actionTip,
    nextReviewDays,
    createdAt: nowIso(),
  };
  db.attempts.unshift(attempt);

  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Наставник',
      engine: 'simulator',
      action: 'Критериальная проверка ответа + интервальное повторение',
      toolName: 'evaluate_trainee_solution',
      toolArgs: { practiceId: practice.id, traineeName },
      toolResult: {
        score,
        matchedCount: matchedCriteria.length,
        missedCount: missedCriteria.length,
        nextReviewDays,
      },
      reasoning: `Рассчитан взвешенный балл по ${practice.keyCriteria.length} критериям и интервал повторения I(${score}) = ${nextReviewDays} дн.`,
      durationMs: 19,
    })
  );

  return { attempt, newTraces };
}

/**
 * Эволюционный отбор — пересчёт всех практик и переход на следующий виток жизни компании.
 */
export async function runEvolutionStage(
  db: AppDatabase,
  ai: RuntimeAiOptions
): Promise<{ stage: EvolutionStage; newTraces: AgentTraceEntry[] }> {
  const newTraces: AgentTraceEntry[] = [];
  const nextStageNum = db.currentStage + 1;

  const promotedIds: string[] = [];
  const protectedIds: string[] = [];
  const archivedIds: string[] = [];

  for (const practice of db.practices) {
    const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
    practice.status = evalRes.status;
    practice.evolutionNote = evalRes.reason;

    if (evalRes.status === 'standard') promotedIds.push(practice.id);
    if (evalRes.status === 'profit_shield') protectedIds.push(practice.id);
    if (evalRes.status === 'archived') archivedIds.push(practice.id);
  }

  let summary = `Этап ${nextStageNum}: пересчитано ${db.practices.length} практик — эталонов ${promotedIds.length}, под «Щитом профита» ${protectedIds.length}, отсеяно в архив ${archivedIds.length}.`;
  let agentInsight = `Система автоматически удержала ${protectedIds.length} неудобных, но прибыльных практик (профит ≥ +5%) и изолировала ${archivedIds.length} неэффективных ритуалов.`;

  if (ai.mode === 'gigachat' && (ai.authKey || process.env.GIGACHAT_AUTH_KEY)) {
    const authKey = ai.authKey || process.env.GIGACHAT_AUTH_KEY || '';
    const metricsPayload = db.practices.map((p) => ({
      title: p.title,
      status: p.status,
      conveniencePct: computeRawConvenience(p.ratings),
      ratingsCount: p.ratings.length,
      profitPct: p.profitPct,
    }));

    const messages: GigaChatMessage[] = [
      { role: 'system', content: ANALYST_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Запущен этап эволюции №${nextStageNum}. Метрики практик: ${JSON.stringify(metricsPayload)}. Вызови apply_evolution_summary с кратким выводом и инсайтом для управляющего.`,
      },
    ];

    const started = Date.now();
    const choice = await chatWithTools({
      authKey,
      scope: ai.scope || process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS',
      model: ai.model || process.env.GIGACHAT_MODEL || 'GigaChat-2',
      messages,
      functions: ANALYST_TOOLS,
    });

    if (choice.finish_reason === 'function_call' && choice.message.function_call) {
      const fnArgs = parseToolArgs(choice.message.function_call.arguments);
      if (fnArgs.summary) summary = String(fnArgs.summary);
      if (fnArgs.agentInsight) agentInsight = String(fnArgs.agentInsight);

      newTraces.push(
        pushTrace(db, {
          agentName: 'Агент-Аналитик',
          engine: 'gigachat',
          action: 'Эволюционный аудит базы знаний (GigaChat)',
          toolName: choice.message.function_call.name,
          toolArgs: fnArgs,
          toolResult: {
            stageNumber: nextStageNum,
            promoted: promotedIds.length,
            protected: protectedIds.length,
            archived: archivedIds.length,
          },
          reasoning: 'GigaChat проанализировал баланс удобства сотрудников и бизнес-профита.',
          durationMs: Date.now() - started,
        })
      );
    }
  } else {
    newTraces.push(
      pushTrace(db, {
        agentName: 'Агент-Аналитик',
        engine: 'simulator',
        action: `Применение двойного фильтра (Этап ${nextStageNum})`,
        toolName: 'apply_evolution_summary',
        toolArgs: { stageNumber: nextStageNum, practicesCount: db.practices.length },
        toolResult: {
          promoted: promotedIds.length,
          protected: protectedIds.length,
          archived: archivedIds.length,
        },
        reasoning: agentInsight,
        durationMs: 22,
      })
    );
  }

  db.currentStage = nextStageNum;
  const stage: EvolutionStage = {
    stageNumber: nextStageNum,
    dateLabel: `Этап ${nextStageNum} · ${new Date().toLocaleDateString('ru-RU')}`,
    summary,
    promotedIds,
    protectedIds,
    archivedIds,
    agentInsight,
  };
  db.stages.unshift(stage);

  return { stage, newTraces };
}
