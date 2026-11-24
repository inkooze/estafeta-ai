import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type {
  AppDatabase,
  GigaChatConfig,
  UserRole,
} from '@shared/types';
import { createSeedDatabase } from '@shared/seedData';
import {
  assignInterview,
  checkBackendHealth,
  DEFAULT_GIGACHAT_CONFIG,
  evaluateTrainingAnswer,
  fetchInitialState,
  hasSavedConfig,
  loadConfig,
  ratePractice,
  requestSocraticHint,
  resetAllData,
  runEvolutionCycle,
  saveConfig,
  sendInterviewMessage,
  setPracticeVeto,
  updatePracticeProfit,
} from '@/api/client';
import { Header, type AppTab } from '@/components/Header';
import { AgentInspector } from '@/components/AgentInspector';
import { SettingsModal } from '@/components/SettingsModal';
import { TrainingsPage } from '@/pages/TrainingsPage';
import { InterviewsPage } from '@/pages/InterviewsPage';
import { EvolutionPage } from '@/pages/EvolutionPage';
import { MathModelPage } from '@/pages/MathModelPage';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('trainings');
  const [userRole, setUserRole] = useState<UserRole>('employee');
  const [config, setConfig] = useState<GigaChatConfig>(() => loadConfig());
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [hasEnvKey, setHasEnvKey] = useState(false);
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const [loading, setLoading] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const health = await checkBackendHealth(config);
      if (!active) return;
      setBackendAvailable(health.available);
      setHasEnvKey(health.hasEnvKey);
      let effectiveConfig = config;
      if (health.available && health.hasEnvKey && !hasSavedConfig()) {
        effectiveConfig = { ...config, mode: 'gigachat' };
        setConfig(effectiveConfig);
      }
      const initial = await fetchInitialState(effectiveConfig, health.available);
      if (!active) return;
      setDb(initial);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [config.backendUrl]);

  const handleSaveConfig = async (next: GigaChatConfig) => {
    setConfig(next);
    saveConfig(next);
    setApiError(null);
    const health = await checkBackendHealth(next);
    setBackendAvailable(health.available);
    setHasEnvKey(health.hasEnvKey);
    const refreshed = await fetchInitialState(next, health.available);
    setDb(refreshed);
    showToast(
      next.mode === 'gigachat'
        ? 'Включён режим GigaChat Live'
        : 'Включён режим Демо-симулятор'
    );
  };

  const withErrorBoundary = async <T,>(fn: () => Promise<T>): Promise<T> => {
    setApiError(null);
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setApiError(msg);
      throw err;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-emerald-900 font-bold text-sm">
        Загружаю эволюционную базу знаний «Эстафета»...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        userRole={userRole}
        onRoleChange={(role) => {
          setUserRole(role);
          showToast(
            role === 'manager'
              ? 'Режим Управляющего: открыто назначение интервью, профит и вето'
              : 'Режим Сотрудника: обучение, интервью и оценка удобства'
          );
        }}
        aiMode={config.mode}
        hasApiError={Boolean(apiError)}
        backendAvailable={backendAvailable}
        tracesCount={db.traces.length}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenInspector={() => setInspectorOpen(true)}
      />

      {/* Честный баннер ошибки GigaChat API (без тихого переключения в демо) */}
      {apiError && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4">
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong>Ошибка GigaChat Live (тихой подмены не было):</strong>{' '}
                {apiError}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 font-bold hover:bg-rose-100 cursor-pointer"
              >
                Настройки ключа
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSaveConfig({
                    ...DEFAULT_GIGACHAT_CONFIG,
                    ...config,
                    mode: 'simulator',
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
              >
                Переключить в симулятор
              </button>
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="p-1 text-rose-500 hover:text-rose-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'trainings' && (
          <TrainingsPage
            db={db}
            onStartInterviewTab={() => setActiveTab('interviews')}
            onRequestHint={(practiceId, draft) =>
              withErrorBoundary(() =>
                requestSocraticHint(config, backendAvailable, practiceId, draft).then(
                  (res) => {
                    setDb(res.db);
                    return { hint: res.hint, focusArea: res.focusArea };
                  }
                )
              )
            }
            onEvaluateAnswer={(practiceId, traineeName, answer) =>
              withErrorBoundary(() =>
                evaluateTrainingAnswer(
                  config,
                  backendAvailable,
                  practiceId,
                  traineeName,
                  answer
                ).then((res) => {
                  setDb(res.db);
                  return res.attempt;
                })
              )
            }
            onRatePractice={(payload) =>
              withErrorBoundary(() =>
                ratePractice(config, backendAvailable, payload).then((res) => {
                  setDb(res.db);
                  showToast('Спасибо! Ваша оценка учтена в модели эволюции.');
                })
              )
            }
          />
        )}

        {activeTab === 'interviews' && (
          <InterviewsPage
            db={db}
            userRole={userRole}
            onAssignInterview={(payload) =>
              withErrorBoundary(() =>
                assignInterview(config, backendAvailable, payload).then((res) => {
                  setDb(res.db);
                  showToast(
                    payload.assignedByManager
                      ? `Интервью назначено для ${payload.employeeName}`
                      : 'Новое интервью начато!'
                  );
                  return res.session.id;
                })
              )
            }
            onSendMessage={(interviewId, content) =>
              withErrorBoundary(() =>
                sendInterviewMessage(
                  config,
                  backendAvailable,
                  interviewId,
                  content
                ).then((res) => {
                  setDb(res.db);
                  if (res.createdPractice) {
                    showToast(
                      `Собран новый кейс: «${res.createdPractice.title}»!`
                    );
                  }
                  return { createdPracticeId: res.createdPractice?.id };
                })
              )
            }
            onGoToTrainings={() => setActiveTab('trainings')}
          />
        )}

        {activeTab === 'evolution' && (
          <EvolutionPage
            db={db}
            userRole={userRole}
            onRunEvolution={() =>
              withErrorBoundary(() =>
                runEvolutionCycle(config, backendAvailable).then((res) => {
                  setDb(res.db);
                  showToast(`Этап ${res.stage.stageNumber} завершён!`);
                  return res.stage;
                })
              )
            }
            onUpdateProfit={(practiceId, profitPct) =>
              withErrorBoundary(() =>
                updatePracticeProfit(
                  config,
                  backendAvailable,
                  practiceId,
                  profitPct
                ).then((res) => {
                  setDb(res.db);
                  showToast('Бизнес-профит обновлён и статус пересчитан.');
                })
              )
            }
            onSetVeto={(practiceId, veto, reason) =>
              withErrorBoundary(() =>
                setPracticeVeto(
                  config,
                  backendAvailable,
                  practiceId,
                  veto,
                  reason
                ).then((res) => {
                  setDb(res.db);
                  showToast('Решение управляющего применено к базе знаний.');
                })
              )
            }
          />
        )}

        {activeTab === 'math' && <MathModelPage db={db} />}
      </main>

      <footer className="border-t border-emerald-900/10 bg-white/60 py-4 px-6 text-center text-xs text-slate-500">
        «Эстафета» — прототип для хакатона Сбера «ПрокачAI мышление» (28 ноября 2026) ·
        Мультиагент GigaChat Tool Calling + двойной эволюционный фильтр знаний
      </footer>

      <AgentInspector
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        traces={db.traces}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={config}
        onSaveConfig={handleSaveConfig}
        backendAvailable={backendAvailable}
        hasEnvKey={hasEnvKey}
        db={db}
        onResetDemo={async () => {
          const fresh = await resetAllData(config, backendAvailable);
          setDb(fresh);
          showToast('База знаний сброшена к исходным демо-данным.');
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-slate-900 text-white px-4 py-3 text-xs font-semibold shadow-xl border border-emerald-400/30">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
