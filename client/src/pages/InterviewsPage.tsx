import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Send,
  UserPlus,
  Wrench,
} from 'lucide-react';
import type {
  AppDatabase,
  PracticeDomain,
  UserRole,
} from '@shared/types';
import { SberVisual } from '@/components/Art3D';
import { Reveal } from '@/components/Motion';
import { VoiceButton } from '@/components/VoiceButton';

interface InterviewsPageProps {
  db: AppDatabase;
  userRole: UserRole;
  prefillTopic?: string;
  onClearPrefill?: () => void;
  onAssignInterview: (payload: {
    employeeName: string;
    employeeRole: string;
    department: string;
    domain: PracticeDomain;
    topic: string;
    assignedByManager: boolean;
  }) => Promise<string>;
  onSendMessage: (
    interviewId: string,
    content: string
  ) => Promise<{ createdPracticeId?: string }>;
  onGoToTrainings: () => void;
}

export const InterviewsPage: React.FC<InterviewsPageProps> = ({
  db,
  userRole,
  prefillTopic,
  onClearPrefill,
  onAssignInterview,
  onSendMessage,
  onGoToTrainings,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    db.interviews[0]?.id ?? ''
  );
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  const [selectedEmpId, setSelectedEmpId] = useState<string>(
    db.employees[0]?.id ?? 'custom'
  );
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState('Ведущий специалист');
  const [department, setDepartment] = useState('Отдел логистики');
  const [domain, setDomain] = useState<PracticeDomain>('corporate');
  const [topic, setTopic] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (prefillTopic) {
      setTopic(prefillTopic);
      onClearPrefill?.();
    }
  }, [prefillTopic, onClearPrefill]);

  const selectedInterview = useMemo(
    () =>
      db.interviews.find((i) => i.id === selectedId) ?? db.interviews[0] ?? null,
    [db.interviews, selectedId]
  );

  const handleEmpSelect = (empId: string) => {
    setSelectedEmpId(empId);
    const emp = db.employees.find((e) => e.id === empId);
    if (emp) {
      setDepartment(emp.department);
      setDomain(emp.domain);
    }
  };

  const handleCreateInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    const emp = db.employees.find((x) => x.id === selectedEmpId);
    const employeeName =
      selectedEmpId === 'custom'
        ? customName.trim() || 'Новый эксперт'
        : emp?.name || 'Сотрудник';
    const employeeRole =
      selectedEmpId === 'custom'
        ? customRole.trim() || 'Специалист'
        : emp?.role || 'Специалист';

    setCreating(true);
    try {
      const newId = await onAssignInterview({
        employeeName,
        employeeRole,
        department: department.trim() || 'Операционный отдел',
        domain,
        topic: topic.trim(),
        assignedByManager: userRole === 'manager',
      });
      setSelectedId(newId);
      setTopic('');
      setCustomName('');
    } finally {
      setCreating(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInterview || !messageText.trim() || sending) return;
    const text = messageText.trim();
    setMessageText('');
    setSending(true);
    try {
      await onSendMessage(selectedInterview.id, text);
    } catch (err) {
      setMessageText(text);
      throw err;
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Светлая обложка в стиле Сбера */}
      <Reveal>
        <section className="rounded-[28px] bg-[#EFF8F5] px-6 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl text-center sm:text-left">
            <div className="text-xs font-semibold text-[#166534] uppercase tracking-wider">
              Агент-Интервьюер
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#14171A] tracking-tight">
              Захват практического опыта
            </h1>
            <p className="text-sm text-[#5A6570] leading-relaxed">
              Не нужно ждать увольнения специалиста: управляющий назначает
              короткое интервью любому сотруднику или куратору, а агент проверяет
              дубли в базе и за 2–3 вопроса собирает готовый кейс-тренажёр.
            </p>
          </div>

          <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0">
            <SberVisual kind="interview" />
          </div>
        </section>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Левая колонка */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleCreateInterview}
            className="rounded-[24px] border border-[#E5E9EE] bg-white p-5 space-y-3.5"
          >
            <div className="font-semibold text-base text-[#14171A]">
              {userRole === 'manager'
                ? 'Назначить интервью сотруднику'
                : 'Рассказать о своём рабочем приёме'}
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-[#5A6570] mb-1">
                  Эксперт
                </label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => handleEmpSelect(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs font-medium text-[#14171A] focus:outline-none focus:border-[#21A038]"
                >
                  {db.employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} — {emp.role} ({emp.department})
                    </option>
                  ))}
                  <option value="custom">Новый сотрудник или преподаватель</option>
                </select>
              </div>

              {selectedEmpId === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Имя и фамилия"
                    required
                    className="px-3 py-2 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs focus:outline-none focus:border-[#21A038]"
                  />
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Должность"
                    className="px-3 py-2 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs focus:outline-none focus:border-[#21A038]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Отдел или кафедра"
                  className="px-3 py-2 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs focus:outline-none focus:border-[#21A038]"
                />
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as PracticeDomain)}
                  className="px-3 py-2 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs focus:outline-none focus:border-[#21A038]"
                >
                  <option value="corporate">Бизнес и операции</option>
                  <option value="academic">Вуз и стажировки</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A6570] mb-1">
                  Тема или нестандартная ситуация
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Например: Возврат без чека при сбое терминала"
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-xs focus:outline-none focus:border-[#21A038]"
                />
              </div>

              <button
                type="submit"
                disabled={creating || !topic.trim()}
                className="sber-btn-primary w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {creating
                  ? 'Создаю...'
                  : userRole === 'manager'
                    ? 'Назначить интервью'
                    : 'Начать интервью'}
              </button>
            </div>
          </form>

          {/* Очередь интервью */}
          <div className="rounded-[24px] bg-[#F6F8FA] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[#5A6570] px-1">
              Очередь интервью ({db.interviews.length})
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {db.interviews.map((item) => {
                const active = selectedInterview?.id === item.id;
                const statusColor =
                  item.status === 'completed'
                    ? 'bg-[#21A038]'
                    : item.assignedByManager
                      ? 'bg-amber-500'
                      : 'bg-teal-500';
                const statusLabel =
                  item.status === 'completed'
                    ? 'Кейс собран'
                    : item.assignedByManager
                      ? 'Назначено'
                      : 'В работе';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left rounded-2xl p-3.5 transition cursor-pointer ${
                      active
                        ? 'bg-white shadow-sm border border-[#14171A]/15'
                        : 'bg-white/75 border border-transparent hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-[#14171A]">
                        {item.employeeName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5A6570]">
                        <span className={`w-1.5 h-1.5 rounded-full ${statusColor}`} />
                        {statusLabel}
                      </span>
                    </div>
                    <div className="text-xs text-[#14171A] line-clamp-2 font-medium">
                      {item.topic}
                    </div>
                    <div className="text-[11px] text-[#88939E] mt-1">
                      {item.department}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Правая колонка: Чат в чистом светлом стиле GigaChat */}
        <div className="lg:col-span-7">
          {selectedInterview ? (
            <div className="rounded-[28px] border border-[#E5E9EE] bg-white flex flex-col h-[620px] overflow-hidden shadow-[0_14px_34px_-18px_rgba(20,23,26,0.1)]">
              <div className="px-6 py-4 border-b border-[#E5E9EE] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#166534]">
                    {selectedInterview.employeeName} · {selectedInterview.department}
                  </div>
                  <h2 className="font-semibold text-base text-[#14171A] truncate">
                    {selectedInterview.topic}
                  </h2>
                </div>

                {selectedInterview.generatedPracticeId && (
                  <button
                    type="button"
                    onClick={onGoToTrainings}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#191C1F] hover:bg-[#2E343A] text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <span>К тренировке</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAFBFB]">
                {selectedInterview.messages.map((msg) => {
                  const isAgent = msg.role === 'agent';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isAgent ? 'items-start' : 'items-end'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isAgent
                            ? 'bg-white border border-[#E5E9EE] text-[#14171A] rounded-tl-sm'
                            : 'bg-[#191C1F] text-white rounded-tr-sm'
                        }`}
                      >
                        {msg.content}
                      </div>

                      {isAgent &&
                        msg.toolCallsUsed &&
                        msg.toolCallsUsed.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {msg.toolCallsUsed.map((tool) => (
                              <span
                                key={tool}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF8F5] text-[10px] font-mono text-[#166534]"
                              >
                                <Wrench className="w-2.5 h-2.5" />
                                {tool}()
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })}

                {selectedInterview.status === 'completed' && (
                  <div className="rounded-2xl bg-[#EFF8F5] p-4 text-xs text-[#166534] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#21A038] shrink-0" />
                      <span>
                        Интервью завершено. Новый кейс добавлен в каталог
                        тренировок на Этапе {db.currentStage}.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onGoToTrainings}
                      className="px-3.5 py-1.5 rounded-xl bg-[#191C1F] text-white font-semibold shrink-0 cursor-pointer"
                    >
                      Открыть
                    </button>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-[#E5E9EE] bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  disabled={sending || selectedInterview.status === 'completed'}
                  placeholder={
                    selectedInterview.status === 'completed'
                      ? 'Интервью завершено — кейс уже создан'
                      : 'Опишите ситуацию или конкретные шаги решения...'
                  }
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E5E9EE] text-sm focus:outline-none focus:border-[#21A038] disabled:opacity-60"
                />

                <VoiceButton
                  disabled={sending || selectedInterview.status === 'completed'}
                  onTranscript={(text) =>
                    setMessageText((prev) => (prev ? `${prev} ${text}` : text))
                  }
                />

                <button
                  type="submit"
                  disabled={
                    sending ||
                    !messageText.trim() ||
                    selectedInterview.status === 'completed'
                  }
                  className="sber-btn-primary px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {sending ? 'Думаю...' : 'Отправить'}
                  </span>
                </button>
              </form>
            </div>
          ) : (
            <div className="rounded-[24px] bg-[#F6F8FA] p-10 text-center text-[#5A6570] text-sm">
              Выберите или назначьте интервью слева.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
