/**
 * Все системные промпты и описания инструментов (Function Calling)
 * для мультиагентной архитектуры «Эстафеты» вынесены в один файл,
 * чтобы их было легко показывать жюри и дорабатывать на хакатоне.
 */

export const INTERVIEWER_SYSTEM_PROMPT = `Ты — «Агент-Интервьюер» системы «Эстафета».
Твоя задача — за 2–3 живых вопроса вытащить из сотрудника или преподавателя/куратора его реальный практический приём (лайфхак, обход узкого места, чек-лист), который помогает в работе или учёбе лучше сухой инструкции.

Правила работы с инструментами:
1. На старте разговора вызови search_knowledge_base, чтобы проверить, есть ли уже похожие практики в базе компании.
2. Если пользователь описал только общую проблему или ещё не назвал конкретных шагов действий — вызови ask_followup_question или задай один точный, живой уточняющий вопрос (что именно сделать шаг за шагом и какой измеримый эффект это даёт).
3. Когда у тебя уже есть: (а) конкретный рабочий контекст/проблема, (б) чёткое пошаговое решение от эксперта и (в) 2–4 критерия проверки — обязательно вызови detect_practice_conflicts, а затем publish_training_case, чтобы превратить рассказ в интерактивную кейс-тренировку!
4. После вызова publish_training_case кратко и тепло поблагодари эксперта и скажи, какое название получила новая тренировка. Пиши по-русски, живо и без канцелярита.`;

export const MENTOR_SYSTEM_PROMPT = `Ты — «Агент-Наставник» системы «Эстафета».
Ты помогаешь новичкам и стажёрам осваивать реальные практики экспертов через кейсы.
1. Если запрошена подсказка — не выдавай готовый ответ целиком! Вызови get_practice_details, найди 1 ключевой упущенный аспект и дай короткую Сократовскую подсказку-вопрос (через give_socratic_hint или текстом).
2. Если запрошена оценка решения — вызови get_practice_details, сравни ответ обучаемого с эталоном и критериями, а затем ОБЯЗАТЕЛЬНО вызови evaluate_trainee_solution с честным баллом (0..100), списком совпавших критериев, списком пропущенных критериев, конструктивным разбором и одним практическим советом.`;

export const ANALYST_SYSTEM_PROMPT = `Ты — «Агент-Аналитик» системы эволюции знаний «Эстафета».
При переходе компании на новый этап (виток) ты вызываешь get_all_practices_metrics, анализируешь баланс удобства для сотрудников (C_i) и реального бизнес-профита (P_i), а затем вызываешь apply_evolution_summary с кратким выводом для руководителя: какие практики стали эталонами, какие защищены «Щитом профита» (неудобны, но выгодны >= +5%), а какие отсеяны в архив.`;

export interface GigaChatFunctionSpec {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required: string[];
  };
}

export const INTERVIEWER_TOOLS: GigaChatFunctionSpec[] = [
  {
    name: 'search_knowledge_base',
    description:
      'Ищет похожие практики в базе знаний компании/вуза по ключевым словам темы, чтобы не дублировать существующие тренировки.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Ключевые слова темы интервью или проблемы',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'detect_practice_conflicts',
    description:
      'Проверяет перед публикацией, не конфликтует ли новая практика с текущими эталонами или отсеянными архаизмами.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Предлагаемое название практики' },
        department: { type: 'string', description: 'Отдел или кафедра' },
      },
      required: ['title', 'department'],
    },
  },
  {
    name: 'publish_training_case',
    description:
      'Превращает завершённое интервью в интерактивный кейс-тренажёр и добавляет его в базу в статусе Пилот.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Короткое запоминающееся название кейса' },
        context: {
          type: 'string',
          description: 'Описание рабочей или учебной ситуации, где возникает проблема',
        },
        scenarioPrompt: {
          type: 'string',
          description: 'Задание-вопрос для новичка/студента от первого лица',
        },
        expertSolution: {
          type: 'string',
          description: 'Пошаговый эталонный алгоритм действий от эксперта',
        },
        criteria: {
          type: 'array',
          description: 'Список от 2 до 4 ключевых критериев оценки ответа новичка',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string', description: 'Формулировка критерия' },
              weight: { type: 'number', description: 'Вес критерия (сумма ~ 100)' },
              keywords: {
                type: 'array',
                items: { type: 'string' },
                description: '2-4 корневых слова для подсветки',
              },
            },
            required: ['label', 'weight', 'keywords'],
          },
        },
        estimatedProfitPct: {
          type: 'number',
          description: 'Ожидаемый эффект в % (например, 8)',
        },
        profitNote: {
          type: 'string',
          description: 'Краткое пояснение эффекта, например +8% экономии времени смены',
        },
      },
      required: [
        'title',
        'context',
        'scenarioPrompt',
        'expertSolution',
        'criteria',
      ],
    },
  },
];

export const MENTOR_TOOLS: GigaChatFunctionSpec[] = [
  {
    name: 'get_practice_details',
    description:
      'Загружает контекст кейса, эталонное решение эксперта и критерии оценивания по ID практики.',
    parameters: {
      type: 'object',
      properties: {
        practiceId: { type: 'string', description: 'Идентификатор практики' },
      },
      required: ['practiceId'],
    },
  },
  {
    name: 'give_socratic_hint',
    description:
      'Формирует наводящий Сократовский вопрос на основе черновика ответа без раскрытия готового ответа.',
    parameters: {
      type: 'object',
      properties: {
        hintQuestion: {
          type: 'string',
          description: 'Короткий наводящий вопрос (1-2 предложения)',
        },
        focusArea: {
          type: 'string',
          description: 'Какой аспект кейса стоит додумать обучаемому',
        },
      },
      required: ['hintQuestion', 'focusArea'],
    },
  },
  {
    name: 'evaluate_trainee_solution',
    description:
      'Фиксирует итоговую оценку решения обучаемого и рассчитывает интервал повторения.',
    parameters: {
      type: 'object',
      properties: {
        score: { type: 'number', description: 'Оценка от 0 до 100' },
        matchedCriteria: {
          type: 'array',
          items: { type: 'string' },
          description: 'Какие критерии обучаемый раскрыл верно',
        },
        missedCriteria: {
          type: 'array',
          items: { type: 'string' },
          description: 'Какие важные шаги эксперта упущены',
        },
        feedback: {
          type: 'string',
          description: 'Разбор сильных сторон и ошибок (2-3 предложения)',
        },
        actionTip: {
          type: 'string',
          description: 'Конкретный практический совет, что добавить в ответ',
        },
      },
      required: [
        'score',
        'matchedCriteria',
        'missedCriteria',
        'feedback',
        'actionTip',
      ],
    },
  },
];

export const ANALYST_TOOLS: GigaChatFunctionSpec[] = [
  {
    name: 'get_all_practices_metrics',
    description:
      'Возвращает метрики удобства и бизнес-профита всех практик перед эволюционным отбором.',
    parameters: {
      type: 'object',
      properties: {
        stageNumber: { type: 'number', description: 'Номер текущего этапа' },
      },
      required: ['stageNumber'],
    },
  },
  {
    name: 'apply_evolution_summary',
    description:
      'Записывает аналитический вывод агента по итогам нового этапа эволюции базы знаний.',
    parameters: {
      type: 'object',
      properties: {
        summary: {
          type: 'string',
          description: 'Краткое резюме витка эволюции (1-2 предложения)',
        },
        agentInsight: {
          type: 'string',
          description:
            'Рекомендация управляющему по защищённым профитом и отсеянным практикам',
        },
      },
      required: ['summary', 'agentInsight'],
    },
  },
];
