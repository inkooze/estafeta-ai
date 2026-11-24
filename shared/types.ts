/**
 * Общие типы данных приложения «Эстафета».
 * Используются одновременно на Node.js-бэкенде, в React-фронтенде и в математической модели.
 */

export type PracticeStatus =
  | 'standard' // Эталон — удобно и приносит доказанный профит
  | 'profit_shield' // Защищено профитом — неудобно, но даёт >= +5% бизнес-эффекта
  | 'pilot' // Пилот — накапливает реальные пробы и оценки сотрудников
  | 'archived' // Отсеяно в архив на этапе эволюции
  | 'vetoed'; // Снято вручную управляющим (право вето)

export type PracticeDomain = 'corporate' | 'academic';

export type UserRole = 'employee' | 'manager';

export type AgentEngineMode = 'gigachat' | 'simulator';

export type AgentRoleName =
  | 'Агент-Интервьюер'
  | 'Агент-Наставник'
  | 'Агент-Аналитик';

export interface PracticeCriterion {
  id: string;
  label: string;
  weight: number; // Вес критерия (сумма = 100)
  keywords: string[]; // Ключевые маркеры для прозрачного разбора и подсказок
}

export interface PracticeRating {
  id: string;
  employeeName: string;
  score: number; // 1..5
  convenient: boolean;
  comment: string;
  createdAt: string;
}

export interface Practice {
  id: string;
  title: string;
  department: string;
  domain: PracticeDomain;
  authorName: string;
  authorRole: string;
  stageAdded: number;
  status: PracticeStatus;
  context: string;
  scenarioPrompt: string;
  expertSolution: string;
  keyCriteria: PracticeCriterion[];
  ratings: PracticeRating[];
  profitPct: number; // Измеряемый бизнес/учебный эффект в %
  profitNote: string;
  managerVeto: -1 | 0 | 1; // -1: убрано вручную, 0: автофильтр, 1: закреплено руководителем
  managerVetoReason?: string;
  evolutionNote: string;
  createdAt: string;
}

export interface InterviewMessage {
  id: string;
  role: 'agent' | 'user';
  content: string;
  timestamp: string;
  toolCallsUsed?: string[];
}

export interface InterviewSession {
  id: string;
  employeeName: string;
  employeeRole: string;
  department: string;
  domain: PracticeDomain;
  assignedByManager: boolean;
  topic: string;
  status: 'assigned' | 'in_progress' | 'completed';
  messages: InterviewMessage[];
  generatedPracticeId?: string;
  functionsStateId?: string;
  createdAt: string;
}

export interface TrainingAttempt {
  id: string;
  practiceId: string;
  practiceTitle: string;
  traineeName: string;
  answer: string;
  score: number; // 0..100
  matchedCriteria: string[];
  missedCriteria: string[];
  feedback: string;
  actionTip: string;
  nextReviewDays: number;
  createdAt: string;
}

export interface EvolutionStage {
  stageNumber: number;
  dateLabel: string;
  summary: string;
  promotedIds: string[];
  protectedIds: string[];
  archivedIds: string[];
  agentInsight: string;
}

export interface AgentTraceEntry {
  id: string;
  timestamp: string;
  agentName: AgentRoleName;
  engine: AgentEngineMode;
  action: string;
  toolName: string;
  toolArgs: Record<string, unknown>;
  toolResult: Record<string, unknown>;
  reasoning: string;
  durationMs: number;
}

export interface EmployeeProfile {
  id: string;
  name: string;
  role: string;
  department: string;
  domain: PracticeDomain;
}

export interface MathParams {
  convenienceThreshold: number; // Порог удобства C_th (по умолчанию 60%)
  profitOkThreshold: number; // Порог достаточного профита P_ok (по умолчанию 3%)
  profitShieldThreshold: number; // Порог щита профита P_shield (по умолчанию 5%)
  minTrials: number; // Минимум проб для вывода из Пилота (по умолчанию 2)
  bayesianK: number; // Параметр байесовского сглаживания k (по умолчанию 2)
  bayesianPrior: number; // Априорное ожидание удобства (по умолчанию 60%)
  alpha: number; // Вес удобства в индексе пригодности F_i (по умолчанию 0.4)
  beta: number; // Вес профита в индексе пригодности F_i (по умолчанию 0.6)
  maxProfitNorm: number; // Верхняя граница нормирования профита (по умолчанию 20%)
}

export interface AppDatabase {
  currentStage: number;
  practices: Practice[];
  interviews: InterviewSession[];
  attempts: TrainingAttempt[];
  stages: EvolutionStage[];
  traces: AgentTraceEntry[];
  employees: EmployeeProfile[];
}

export interface GigaChatConfig {
  mode: AgentEngineMode;
  authKey: string;
  scope: 'GIGACHAT_API_PERS' | 'GIGACHAT_API_B2B' | 'GIGACHAT_API_CORP';
  model: string;
  backendUrl: string;
}

export interface EvolutionEvaluationResult {
  status: PracticeStatus;
  rawConveniencePct: number;
  bayesianConveniencePct: number;
  fitnessScore: number;
  reason: string;
}
