import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldAlert,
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
          message: `Подключено за ${res.latencyMs} мс. Доступны: ${res.models.slice(0, 4).join(', ')}`,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14171A]/35 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-[28px] bg-white shadow-2xl border border-[#E5E9EE] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E5E9EE] flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg text-[#14171A]">
              Подключение GigaChat и данные
            </h2>
            <p className="text-xs text-[#5A6570] mt-0.5">
              Быстрая смена ключа API или переключение режима работы
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2F4F6] hover:bg-[#E5E9EE] flex items-center justify-center text-[#14171A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="rounded-2xl p-4 bg-[#EFF8F5] text-xs text-[#1B4332] leading-relaxed">
            {backendAvailable ? (
              <>
                <strong>Локальный Node.js-сервер активен.</strong>{' '}
                {hasEnvKey
                  ? 'Ключ уже загружен из .env, либо можно указать другой ключ ниже.'
                  : 'Вставьте Authorization Key (Base64) ниже для живых запросов в GigaChat.'}
              </>
            ) : (
              <>
                <strong>Автономный облачный режим.</strong> Для прямых вызовов
                GigaChat с сертификатами Минцифры запустите проект локально (
                <code className="bg-white/70 px-1.5 py-0.5 rounded">npm run dev</code>
                ) или укажите адрес своего Node.js-сервера.
              </>
            )}
          </div>

          {/* Выбор движка */}
          <div>
            <label className="block text-xs font-semibold text-[#5A6570] mb-2">
              Движок агентов
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, mode: 'simulator' })}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  draft.mode === 'simulator'
                    ? 'border-[#14171A] bg-[#F6F8FA]'
                    : 'border-[#E5E9EE] hover:bg-[#F8FAFB]'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#14171A]">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  Демо-симулятор
                </div>
                <div className="text-xs text-[#5A6570] mt-1">
                  Работает автономно без ключей, с полным Tool Calling.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDraft({ ...draft, mode: 'gigachat' })}
                className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                  draft.mode === 'gigachat'
                    ? 'border-[#21A038] bg-[#EFF8F5]'
                    : 'border-[#E5E9EE] hover:bg-[#F8FAFB]'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-[#14171A]">
                  <span className="w-2 h-2 rounded-full bg-[#21A038]" />
                  GigaChat Live
                </div>
                <div className="text-xs text-[#5A6570] mt-1">
                  Прямые запросы к API Сбера без скрытых подмен.
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#5A6570] mb-1">
                Authorization Key (Base64 из GigaChat Studio)
              </label>
              <input
                type="password"
                value={draft.authKey}
                onChange={(e) => setDraft({ ...draft, authKey: e.target.value })}
                placeholder={
                  hasEnvKey
                    ? 'Активен ключ из .env (можно переопределить)'
                    : 'Вставьте Base64 ключ...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-sm font-mono focus:outline-none focus:border-[#21A038]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5A6570] mb-1">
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
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-sm focus:outline-none focus:border-[#21A038]"
                >
                  <option value="GIGACHAT_API_PERS">GIGACHAT_API_PERS</option>
                  <option value="GIGACHAT_API_B2B">GIGACHAT_API_B2B</option>
                  <option value="GIGACHAT_API_CORP">GIGACHAT_API_CORP</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A6570] mb-1">
                  Модель
                </label>
                <select
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-sm focus:outline-none focus:border-[#21A038]"
                >
                  <option value="GigaChat-2">GigaChat-2</option>
                  <option value="GigaChat-2-Pro">GigaChat-2-Pro</option>
                  <option value="GigaChat-2-Max">GigaChat-2-Max</option>
                  <option value="GigaChat">GigaChat</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A6570] mb-1">
                URL Node.js-бэкенда (опционально)
              </label>
              <input
                type="text"
                value={draft.backendUrl}
                onChange={(e) => setDraft({ ...draft, backendUrl: e.target.value })}
                placeholder="Пусто для локального прокси"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs font-mono focus:outline-none focus:border-[#21A038]"
              />
            </div>

            {backendAvailable && (
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="px-4 py-2 rounded-xl bg-[#EFF8F5] hover:bg-[#E0F2EB] text-[#146C43] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {testing ? 'Проверяю...' : 'Проверить подключение'}
              </button>
            )}

            {testResult && (
              <div
                className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
                  testResult.ok
                    ? 'bg-[#EFF8F5] text-[#146C43]'
                    : 'bg-rose-50 text-rose-900'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E5E9EE] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportDatabaseJson(db)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E9EE] text-xs font-medium text-[#14171A] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Экспорт JSON
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                Сбросить демо
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="sber-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
