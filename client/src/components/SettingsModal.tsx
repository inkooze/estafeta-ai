import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { AppDatabase, GigaChatConfig } from '@shared/types';
import { exportDatabaseJson, testGigaChat } from '@/api/client';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  config: GigaChatConfig;
  onSaveConfig: (next: GigaChatConfig) => void;
  backendAvailable: boolean;
  hasEnvKey: boolean;
  db: AppDatabase;
  onResetDemo: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  config,
  onSaveConfig,
  backendAvailable,
  hasEnvKey,
  db,
  onResetDemo,
}) => {
  const [draft, setDraft] = useState<GigaChatConfig>(config);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [resetting, setResetting] = useState(false);

  if (!open) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testGigaChat(draft);
      if (res.ok) {
        setTestResult({
          ok: true,
          message: `Подключено за ${res.latencyMs} мс! Модели: ${res.models.slice(0, 4).join(', ')}`,
        });
      } else {
        setTestResult({
          ok: false,
          message: res.error || 'Не удалось подключиться к GigaChat API.',
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Бэкенд недоступен для проверки GigaChat.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSaveConfig(draft);
    onClose();
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetDemo();
      onClose();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-emerald-900/10 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-lime-300" />
            <div>
              <h2 className="font-bold text-base">Подключение GigaChat и данные</h2>
              <p className="text-xs text-emerald-100/80">
                Прозрачное переключение между живым API и симулятором
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Статус среды */}
          <div
            className={`rounded-2xl p-3.5 border text-xs flex items-start gap-2.5 ${
              backendAvailable
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <Server className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              {backendAvailable ? (
                <>
                  <strong>Node.js-бэкенд подключён.</strong>{' '}
                  {hasEnvKey
                    ? 'В .env уже найден GIGACHAT_AUTH_KEY.'
                    : 'Можно ввести Authorization Key ниже и сразу работать с живым GigaChat (verify_ssl_certs=False / rejectUnauthorized=false уже встроено).'}
                </>
              ) : (
                <>
                  <strong>Работает автономный облачный режим (Firebase Hosting).</strong>{' '}
                  Браузер не может напрямую вызывать API Сбера из-за CORS и сертификатов Минцифры. Для живого GigaChat на защите запустите локально{' '}
                  <code className="bg-amber-100 px-1 rounded">npm run dev</code> или укажите адрес своего Node.js-сервера ниже.
                </>
              )}
            </div>
          </div>

          {/* Выбор режима работы ИИ */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Движок ИИ-агентов
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, mode: 'simulator' })}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  draft.mode === 'simulator'
                    ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-400/30'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold text-sm text-slate-900">
                  🟡 Демо-симулятор
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Работает всегда без ключей и интернета, с тем же Tool Calling.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDraft({ ...draft, mode: 'gigachat' })}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  draft.mode === 'gigachat'
                    ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold text-sm text-slate-900 flex items-center gap-1">
                  🟢 GigaChat Live <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Реальные вызовы LLM Сбера. Без тихих подмен при ошибке сети.
                </div>
              </button>
            </div>
          </div>

          {/* Поля ключа */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Authorization Key (Base64 из GigaChat Studio)
              </label>
              <input
                type="password"
                value={draft.authKey}
                onChange={(e) => setDraft({ ...draft, authKey: e.target.value })}
                placeholder={
                  hasEnvKey
                    ? 'Используется ключ из .env (можно переопределить здесь)'
                    : 'Вставьте Base64 ключ без слова Basic...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scope
                </label>
                <select
                  value={draft.scope}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      scope: e.target.value as GigaChatConfig['scope'],
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value="GIGACHAT_API_PERS">GIGACHAT_API_PERS (Физлица / Студенты)</option>
                  <option value="GIGACHAT_API_B2B">GIGACHAT_API_B2B</option>
                  <option value="GIGACHAT_API_CORP">GIGACHAT_API_CORP</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Модель
                </label>
                <select
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value="GigaChat-2">GigaChat-2</option>
                  <option value="GigaChat-2-Pro">GigaChat-2-Pro</option>
                  <option value="GigaChat-2-Max">GigaChat-2-Max</option>
                  <option value="GigaChat">GigaChat (Lite)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                URL Node.js-бэкенда (опционально)
              </label>
              <input
                type="text"
                value={draft.backendUrl}
                onChange={(e) => setDraft({ ...draft, backendUrl: e.target.value })}
                placeholder="Пусто для локального прокси, либо https://ваш-сервер"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {backendAvailable && (
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {testing ? 'Проверяю OAuth и модели...' : 'Проверить подключение к GigaChat'}
              </button>
            )}

            {testResult && (
              <div
                className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                  testResult.ok
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Управление базой */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportDatabaseJson(db)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Скачать JSON базы
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                Сбросить к демо
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="sber-gradient-btn px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
