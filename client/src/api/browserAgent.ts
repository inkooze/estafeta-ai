import type {
  AgentTraceEntry,
  AppDatabase,
  EvolutionStage,
  InterviewSession,
  Practice,
  PracticeDomain,
  TrainingAttempt,
} from '@shared/types';
import {
  computeSpacedRepetitionDays,
  DEFAULT_MATH_PARAMS,
  evaluateEvolutionStatus,
} from '@shared/mathModel';
import { createSeedDatabase } from '@shared/seedData';

const DB_STORAGE_KEY = 'estafeta_db_v1';

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function loadBrowserDb(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as AppDatabase;
    }
  } catch {
    // ignore corrupted storage
  }
  const seed = createSeedDatabase();
  saveBrowserDb(seed);
  return seed;
}

export function saveBrowserDb(db: AppDatabase): void {
  if (db.traces.length > 60) {
    db.traces = db.traces.slice(-60);
  }
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota issues
  }
}

export function resetBrowserDb(): AppDatabase {
  const seed = createSeedDatabase();
  saveBrowserDb(seed);
  return seed;
}

function pushTrace(
  db: AppDatabase,
  entry: Omit<AgentTraceEntry, 'id' | 'timestamp'>
): AgentTraceEntry {
  const full: AgentTraceEntry = {
    id: uid('tr'),
    timestamp: nowIso(),
    ...entry,
  };
  db.traces.push(full);
  return full;
}

export function simAssignInterview(params: {
  employeeName: string;
  employeeRole: string;
  department: string;
  domain: PracticeDomain;
  topic: string;
  assignedByManager: boolean;
}): { session: InterviewSession; db: AppDatabase } {
  const db = loadBrowserDb();
  const session: InterviewSession = {
    id: uid('int'),
    employeeName: params.employeeName.trim() || 'Сотрудник',
    employeeRole: params.employeeRole.trim() || 'Специалист',
    department: params.department.trim() || 'Отдел операций',
    domain: params.domain,
    assignedByManager: params.assignedByManager,
    topic: params.topic.trim() || 'Нестандартная ситуация на смене',
    status: params.assignedByManager ? 'assigned' : 'in_progress',
    messages: [
      {
        id: uid('m'),
        role: 'agent',
        content: params.assignedByManager
          ? `Привет, ${params.employeeName}! Управляющий назначил тебе блиц-интервью по теме «${params.topic}». Расскажи своими словами: какая реальная трудность здесь возникает и как ты действуешь на практике?`
          : `Привет, ${params.employeeName}! Расскажи про твой рабочий приём по теме «${params.topic}» — что именно срабатывает лучше формальной инструкции?`,
        timestamp: nowIso(),
      },
    ],
    createdAt: nowIso(),
  };

  if (
    !db.employees.some(
      (e) => e.name.toLowerCase() === session.employeeName.toLowerCase()
    )
  ) {
    db.employees.push({
      id: uid('emp'),
      name: session.employeeName,
      role: session.employeeRole,
      department: session.department,
      domain: session.domain,
    });
  }

  db.interviews.unshift(session);
  saveBrowserDb(db);
  return { session, db };
}

export function simSendInterviewMessage(
  interviewId: string,
  content: string
): {
  session: InterviewSession;
  createdPractice?: Practice;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
} {
  const db = loadBrowserDb();
  const session = db.interviews.find((i) => i.id === interviewId);
  if (!session) {
    throw new Error('Интервью не найдено');
  }

  const newTraces: AgentTraceEntry[] = [];
  session.status = 'in_progress';
  session.messages.push({
    id: uid('m'),
    role: 'user',
    content: content.trim(),
    timestamp: nowIso(),
  });

  const userTurns = session.messages.filter((m) => m.role === 'user').length;
  const terms = `${session.topic} ${content}`
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const matches = db.practices
    .filter((p) =>
      terms.some((t) => `${p.title} ${p.department}`.toLowerCase().includes(t))
    )
    .slice(0, 3);

  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Интервьюер',
      engine: 'simulator',
      action: 'Поиск похожих практик в базе знаний',
      toolName: 'search_knowledge_base',
      toolArgs: { query: session.topic },
      toolResult: {
        found: matches.length,
        matches: matches.map((m) => m.title),
      },
      reasoning: `Проверено пересечение с ${db.practices.length} практиками.`,
      durationMs: 14,
    })
  );

  if (userTurns === 1 && content.trim().length < 220) {
    const similarNote =
      matches.length > 0
        ? `В базе уже есть похожая тема («${matches[0].title}»), поэтому хочется зафиксировать именно твою деталь. `
        : '';
    session.messages.push({
      id: uid('m'),
      role: 'agent',
      content: `${similarNote}Принято! А назови, пожалуйста, 2–3 точных шага: что именно сделать в первые минуты и как новичку проверить, что всё прошло без риска?`,
      timestamp: nowIso(),
      toolCallsUsed: ['search_knowledge_base'],
    });
    saveBrowserDb(db);
    return { session, newTraces, db };
  }

  const conflictOverlap = db.practices.find(
    (p) =>
      p.department.toLowerCase() === session.department.toLowerCase() &&
      p.status === 'archived'
  );
  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Интервьюер',
      engine: 'simulator',
      action: 'Проверка конфликтов и дублей перед публикацией',
      toolName: 'detect_practice_conflicts',
      toolArgs: { title: session.topic, department: session.department },
      toolResult: {
        duplicateRisk: false,
        archivedOverlap: conflictOverlap?.title ?? null,
      },
      reasoning: 'Конфликтов с текущими эталонами не обнаружено.',
      durationMs: 16,
    })
  );

  const answers = session.messages
    .filter((m) => m.role === 'user')
    .map((m) => m.content.trim());
  const firstProblem = answers[0] || session.topic;
  const solutionSteps = answers[answers.length - 1] || firstProblem;

  const fragments = solutionSteps
    .split(/[.!?\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12)
    .slice(0, 3);

  const keyCriteria =
    fragments.length >= 2
      ? fragments.map((frag, idx) => ({
          id: `c${idx + 1}`,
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
            id: 'c1',
            label: 'Локализовать проблему по фактическим признакам без остановки работы',
            weight: 50,
            keywords: solutionSteps
              .toLowerCase()
              .split(/\s+/)
              .filter((w) => w.length >= 4)
              .slice(0, 4),
          },
          {
            id: 'c2',
            label: 'Зафиксировать результат в системе и передать сигнал по контуру',
            weight: 50,
            keywords: ['фикс', 'систем', 'переда', 'провер', 'акт'],
          },
        ];

  const practice: Practice = {
    id: uid('prac'),
    title:
      session.topic.length > 54
        ? `${session.topic.slice(0, 51)}...`
        : session.topic,
    department: session.department,
    domain: session.domain,
    authorName: session.employeeName,
    authorRole: session.employeeRole,
    stageAdded: db.currentStage,
    status: 'pilot',
    context: `Реальный случай от ${session.employeeName} (${session.department}): ${firstProblem}`,
    scenarioPrompt: `Представь, что ты в отделе «${session.department}». Возникла ситуация: ${firstProblem} Как поступишь шаг за шагом?`,
    expertSolution: answers.join(' '),
    keyCriteria,
    ratings: [],
    profitPct: 9,
    profitNote: '+9% прогнозируемая экономия времени и снижение ошибок',
    managerVeto: 0,
    evolutionNote: `Собрано Агентом-Интервьюером на Этапе ${db.currentStage}. Набирает первые практические пробы.`,
    createdAt: nowIso(),
  };

  db.practices.unshift(practice);
  session.status = 'completed';
  session.generatedPracticeId = practice.id;

  newTraces.push(
    pushTrace(db, {
      agentName: 'Агент-Интервьюер',
      engine: 'simulator',
      action: 'Сборка и публикация кейс-тренировки в статусе Пилот',
      toolName: 'publish_training_case',
      toolArgs: {
        title: practice.title,
        criteriaCount: practice.keyCriteria.length,
      },
      toolResult: {
        ok: true,
        practiceId: practice.id,
        stage: db.currentStage,
      },
      reasoning: `Из интервью сформирована тренировка с ${practice.keyCriteria.length} критериями оценки.`,
      durationMs: 21,
    })
  );

  session.messages.push({
    id: uid('m'),
    role: 'agent',
    content: `Готово! Я превратил твой опыт в интерактивную тренировку «${practice.title}» (${practice.keyCriteria.length} критерия оценки) и добавил её на Этап ${db.currentStage} в статусе «Пилот».`,
    timestamp: nowIso(),
    toolCallsUsed: ['detect_practice_conflicts', 'publish_training_case'],
  });

  saveBrowserDb(db);
  return { session, createdPractice: practice, newTraces, db };
}

export function simGetHint(
  practiceId: string,
  draftAnswer: string
): {
  hint: string;
  focusArea: string;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
} {
  const db = loadBrowserDb();
  const practice = db.practices.find((p) => p.id === practiceId);
  if (!practice) throw new Error('Практика не найдена');

  const lower = draftAnswer.toLowerCase();
  const missing =
    practice.keyCriteria.find(
      (c) => !c.keywords.some((kw) => lower.includes(kw.toLowerCase()))
    ) ?? practice.keyCriteria[0];

  const hint = `Подумай в сторону шага «${missing.label}»: что произойдёт со сменой или ответственностью, если этот шаг упустить?`;
  const trace = pushTrace(db, {
    agentName: 'Агент-Наставник',
    engine: 'simulator',
    action: 'Сократовская подсказка без раскрытия ответа',
    toolName: 'give_socratic_hint',
    toolArgs: { practiceId, hasDraft: draftAnswer.length > 0 },
    toolResult: { focusArea: missing.label, hint },
    reasoning: 'Выявлен упущенный критерий и задан наводящий вопрос.',
    durationMs: 12,
  });

  saveBrowserDb(db);
  return { hint, focusArea: missing.label, newTraces: [trace], db };
}

export function simEvaluateAnswer(
  practiceId: string,
  traineeName: string,
  answer: string
): { attempt: TrainingAttempt; newTraces: AgentTraceEntry[]; db: AppDatabase } {
  const db = loadBrowserDb();
  const practice = db.practices.find((p) => p.id === practiceId);
  if (!practice) throw new Error('Практика не найдена');

  const lower = answer.toLowerCase();
  const matchedCriteria: string[] = [];
  const missedCriteria: string[] = [];
  let weighted = 0;

  for (const c of practice.keyCriteria) {
    if (c.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      matchedCriteria.push(c.label);
      weighted += c.weight;
    } else {
      missedCriteria.push(c.label);
    }
  }

  const bonus = answer.trim().length > 100 ? 10 : answer.trim().length > 40 ? 5 : 0;
  const score = Math.min(100, Math.max(15, Math.round(weighted + bonus)));
  const nextReviewDays = computeSpacedRepetitionDays(score);

  const attempt: TrainingAttempt = {
    id: uid('att'),
    practiceId: practice.id,
    practiceTitle: practice.title,
    traineeName: traineeName.trim() || 'Сотрудник',
    answer,
    score,
    matchedCriteria,
    missedCriteria,
    feedback:
      score >= 80
        ? `Сильное решение (${score}/100): охвачено ${matchedCriteria.length} из ${practice.keyCriteria.length} критериев эксперта.`
        : score >= 50
          ? `Хорошая база (${score}/100), но упущены важные защитные шаги (${missedCriteria.length}).`
          : `Пока недостаточно детализации (${score}/100). Рекомендуется изучить эталон и вернуться к повторению через ${nextReviewDays} дн.`,
    actionTip:
      missedCriteria.length > 0
        ? `Добавь в решение: «${missedCriteria[0]}».`
        : 'Практика освоена уверенно — оцени её удобство для работы!',
    nextReviewDays,
    createdAt: nowIso(),
  };

  db.attempts.unshift(attempt);
  const trace = pushTrace(db, {
    agentName: 'Агент-Наставник',
    engine: 'simulator',
    action: 'Критериальная проверка ответа + интервальное повторение',
    toolName: 'evaluate_trainee_solution',
    toolArgs: { practiceId, traineeName },
    toolResult: { score, nextReviewDays },
    reasoning: `Рассчитан балл ${score}/100 и интервал повторения I = ${nextReviewDays} дн.`,
    durationMs: 17,
  });

  saveBrowserDb(db);
  return { attempt, newTraces: [trace], db };
}

export function simRatePractice(params: {
  practiceId: string;
  employeeName: string;
  score: number;
  convenient: boolean;
  comment: string;
}): { practice: Practice; db: AppDatabase } {
  const db = loadBrowserDb();
  const practice = db.practices.find((p) => p.id === params.practiceId);
  if (!practice) throw new Error('Практика не найдена');

  practice.ratings.push({
    id: uid('r'),
    employeeName: params.employeeName.trim() || 'Сотрудник',
    score: Math.max(1, Math.min(5, Math.round(params.score))),
    convenient: params.convenient,
    comment: params.comment.trim(),
    createdAt: nowIso(),
  });

  const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
  practice.status = evalRes.status;
  practice.evolutionNote = evalRes.reason;

  saveBrowserDb(db);
  return { practice, db };
}

export function simUpdateProfit(
  practiceId: string,
  profitPct: number,
  profitNote?: string
): { practice: Practice; db: AppDatabase } {
  const db = loadBrowserDb();
  const practice = db.practices.find((p) => p.id === practiceId);
  if (!practice) throw new Error('Практика не найдена');

  practice.profitPct = profitPct;
  practice.profitNote =
    profitNote?.trim() || `${profitPct >= 0 ? '+' : ''}${profitPct}% зафиксированный эффект`;

  const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
  practice.status = evalRes.status;
  practice.evolutionNote = evalRes.reason;

  saveBrowserDb(db);
  return { practice, db };
}

export function simSetVeto(
  practiceId: string,
  veto: -1 | 0 | 1,
  reason?: string
): { practice: Practice; db: AppDatabase } {
  const db = loadBrowserDb();
  const practice = db.practices.find((p) => p.id === practiceId);
  if (!practice) throw new Error('Практика не найдена');

  practice.managerVeto = veto;
  practice.managerVetoReason = reason?.trim() || undefined;

  const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
  practice.status = evalRes.status;
  practice.evolutionNote = evalRes.reason;

  saveBrowserDb(db);
  return { practice, db };
}

export function simRunEvolution(): {
  stage: EvolutionStage;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
} {
  const db = loadBrowserDb();
  const nextStageNum = db.currentStage + 1;
  const promotedIds: string[] = [];
  const protectedIds: string[] = [];
  const archivedIds: string[] = [];

  for (const p of db.practices) {
    const evalRes = evaluateEvolutionStatus(p, DEFAULT_MATH_PARAMS);
    p.status = evalRes.status;
    p.evolutionNote = evalRes.reason;
    if (evalRes.status === 'standard') promotedIds.push(p.id);
    if (evalRes.status === 'profit_shield') protectedIds.push(p.id);
    if (evalRes.status === 'archived') archivedIds.push(p.id);
  }

  const agentInsight = `Система удержала ${protectedIds.length} неудобных, но прибыльных практик (Щит профита ≥ +5%) и изолировала ${archivedIds.length} слабых практик.`;
  const stage: EvolutionStage = {
    stageNumber: nextStageNum,
    dateLabel: `Этап ${nextStageNum} · ${new Date().toLocaleDateString('ru-RU')}`,
    summary: `Этап ${nextStageNum}: эталонов ${promotedIds.length}, под «Щитом профита» ${protectedIds.length}, в архиве ${archivedIds.length}.`,
    promotedIds,
    protectedIds,
    archivedIds,
    agentInsight,
  };

  db.currentStage = nextStageNum;
  db.stages.unshift(stage);

  const trace = pushTrace(db, {
    agentName: 'Агент-Аналитик',
    engine: 'simulator',
    action: `Запуск нового витка эволюции (Этап ${nextStageNum})`,
    toolName: 'apply_evolution_summary',
    toolArgs: { stageNumber: nextStageNum, count: db.practices.length },
    toolResult: {
      promoted: promotedIds.length,
      protected: protectedIds.length,
      archived: archivedIds.length,
    },
    reasoning: agentInsight,
    durationMs: 18,
  });

  saveBrowserDb(db);
  return { stage, newTraces: [trace], db };
}
