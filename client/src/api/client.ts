import type {
  AgentTraceEntry,
  AppDatabase,
  EvolutionStage,
  GigaChatConfig,
  InterviewSession,
  Practice,
  PracticeDomain,
  TrainingAttempt,
} from '@shared/types';
import {
  loadBrowserDb,
  resetBrowserDb,
  saveBrowserDb,
  simAssignInterview,
  simEvaluateAnswer,
  simGetHint,
  simRatePractice,
  simRunEvolution,
  simSendInterviewMessage,
  simSetVeto,
  simUpdateProfit,
} from './browserAgent';

const CONFIG_STORAGE_KEY = 'estafeta_gigachat_config_v1';

export function hasSavedConfig(): boolean {
  try {
    return Boolean(localStorage.getItem(CONFIG_STORAGE_KEY));
  } catch {
    return false;
  }
}

export const DEFAULT_GIGACHAT_CONFIG: GigaChatConfig = {
  mode: 'simulator',
  authKey: '',
  scope: 'GIGACHAT_API_PERS',
  model: 'GigaChat-2',
  backendUrl: '',
};

export function loadConfig(): GigaChatConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_GIGACHAT_CONFIG, ...(JSON.parse(raw) as Partial<GigaChatConfig>) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_GIGACHAT_CONFIG;
}

export function saveConfig(config: GigaChatConfig): void {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

function resolveBaseUrl(config: GigaChatConfig): string {
  const custom = config.backendUrl.trim().replace(/\/+$/, '');
  return custom;
}

async function apiJson<T>(
  config: GigaChatConfig,
  path: string,
  options?: RequestInit
): Promise<T> {
  const base = resolveBaseUrl(config);
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Ошибка сервера (${res.status})`
    );
  }
  return data as T;
}

export async function checkBackendHealth(config: GigaChatConfig): Promise<{
  available: boolean;
  hasEnvKey: boolean;
}> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1800);
  try {
    const base = resolveBaseUrl(config);
    const res = await fetch(`${base}/api/health`, { signal: controller.signal });
    if (!res.ok) return { available: false, hasEnvKey: false };
    const data = (await res.json()) as { ok?: boolean; hasEnvKey?: boolean };
    return { available: Boolean(data.ok), hasEnvKey: Boolean(data.hasEnvKey) };
  } catch {
    return { available: false, hasEnvKey: false };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchInitialState(
  config: GigaChatConfig,
  backendAvailable: boolean
): Promise<AppDatabase> {
  if (backendAvailable) {
    return apiJson<AppDatabase>(config, '/api/state');
  }
  return loadBrowserDb();
}

export async function resetAllData(
  config: GigaChatConfig,
  backendAvailable: boolean
): Promise<AppDatabase> {
  if (backendAvailable) {
    return apiJson<AppDatabase>(config, '/api/reset', { method: 'POST' });
  }
  return resetBrowserDb();
}

export async function testGigaChat(config: GigaChatConfig): Promise<{
  ok: boolean;
  latencyMs: number;
  models: string[];
  error?: string;
}> {
  const base = resolveBaseUrl(config);
  const res = await fetch(`${base}/api/gigachat/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ authKey: config.authKey, scope: config.scope }),
  });
  return (await res.json()) as {
    ok: boolean;
    latencyMs: number;
    models: string[];
    error?: string;
  };
}

export async function assignInterview(
  config: GigaChatConfig,
  backendAvailable: boolean,
  payload: {
    employeeName: string;
    employeeRole: string;
    department: string;
    domain: PracticeDomain;
    topic: string;
    assignedByManager: boolean;
  }
): Promise<{ session: InterviewSession; db: AppDatabase }> {
  if (backendAvailable) {
    return apiJson(config, '/api/interviews/assign', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  return simAssignInterview(payload);
}

export async function sendInterviewMessage(
  config: GigaChatConfig,
  backendAvailable: boolean,
  interviewId: string,
  content: string
): Promise<{
  session: InterviewSession;
  createdPractice?: Practice;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
}> {
  if (!backendAvailable) {
    if (config.mode === 'gigachat') {
      throw new Error(
        'Статический облачный хостинг не имеет Node.js-сервера для обхода CORS/сертификатов GigaChat. Запустите локально (`npm run dev`), укажите Backend URL в настройках или переключитесь на Демо-симулятор.'
      );
    }
    return simSendInterviewMessage(interviewId, content);
  }

  return apiJson(config, `/api/interviews/${encodeURIComponent(interviewId)}/message`, {
    method: 'POST',
    body: JSON.stringify({ content, ai: config }),
  });
}

export async function requestSocraticHint(
  config: GigaChatConfig,
  backendAvailable: boolean,
  practiceId: string,
  draftAnswer: string
): Promise<{
  hint: string;
  focusArea: string;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
}> {
  if (!backendAvailable) {
    if (config.mode === 'gigachat') {
      throw new Error(
        'Для живых запросов в GigaChat Live нужен подключённый Node.js-бэкенд. Переключите режим на Демо-симулятор или укажите Backend URL.'
      );
    }
    return simGetHint(practiceId, draftAnswer);
  }

  return apiJson(config, `/api/trainings/${encodeURIComponent(practiceId)}/hint`, {
    method: 'POST',
    body: JSON.stringify({ draftAnswer, ai: config }),
  });
}

export async function evaluateTrainingAnswer(
  config: GigaChatConfig,
  backendAvailable: boolean,
  practiceId: string,
  traineeName: string,
  answer: string
): Promise<{
  attempt: TrainingAttempt;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
}> {
  if (!backendAvailable) {
    if (config.mode === 'gigachat') {
      throw new Error(
        'Для живых запросов в GigaChat Live нужен подключённый Node.js-бэкенд. Переключите режим на Демо-симулятор или укажите Backend URL.'
      );
    }
    return simEvaluateAnswer(practiceId, traineeName, answer);
  }

  return apiJson(config, `/api/trainings/${encodeURIComponent(practiceId)}/evaluate`, {
    method: 'POST',
    body: JSON.stringify({ traineeName, answer, ai: config }),
  });
}

export async function ratePractice(
  config: GigaChatConfig,
  backendAvailable: boolean,
  payload: {
    practiceId: string;
    employeeName: string;
    score: number;
    convenient: boolean;
    comment: string;
  }
): Promise<{ practice: Practice; db: AppDatabase }> {
  if (backendAvailable) {
    return apiJson(config, `/api/practices/${encodeURIComponent(payload.practiceId)}/rate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  return simRatePractice(payload);
}

export async function updatePracticeProfit(
  config: GigaChatConfig,
  backendAvailable: boolean,
  practiceId: string,
  profitPct: number,
  profitNote?: string
): Promise<{ practice: Practice; db: AppDatabase }> {
  if (backendAvailable) {
    return apiJson(config, `/api/practices/${encodeURIComponent(practiceId)}/profit`, {
      method: 'PATCH',
      body: JSON.stringify({ profitPct, profitNote }),
    });
  }
  return simUpdateProfit(practiceId, profitPct, profitNote);
}

export async function setPracticeVeto(
  config: GigaChatConfig,
  backendAvailable: boolean,
  practiceId: string,
  veto: -1 | 0 | 1,
  reason?: string
): Promise<{ practice: Practice; db: AppDatabase }> {
  if (backendAvailable) {
    return apiJson(config, `/api/practices/${encodeURIComponent(practiceId)}/veto`, {
      method: 'PATCH',
      body: JSON.stringify({ veto, reason }),
    });
  }
  return simSetVeto(practiceId, veto, reason);
}

export async function runEvolutionCycle(
  config: GigaChatConfig,
  backendAvailable: boolean
): Promise<{
  stage: EvolutionStage;
  newTraces: AgentTraceEntry[];
  db: AppDatabase;
}> {
  if (!backendAvailable) {
    if (config.mode === 'gigachat') {
      throw new Error(
        'Режим GigaChat Live требует подключения к Node.js-бэкенду. Переключитесь на Демо-симулятор в настройках.'
      );
    }
    return simRunEvolution();
  }

  return apiJson(config, '/api/evolution/run', {
    method: 'POST',
    body: JSON.stringify({ ai: config }),
  });
}

export function exportDatabaseJson(db: AppDatabase): void {
  saveBrowserDb(db);
  const blob = new Blob([JSON.stringify(db, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `estafeta-stage-${db.currentStage}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
