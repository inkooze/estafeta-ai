import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  Sparkles,
  UserPlus,
  Wrench,
} from 'lucide-react';
import type {
  AppDatabase,
  PracticeDomain,
  UserRole,
} from '@shared/types';
import { InterviewOrb3D } from '@/components/Art3D';
import { VoiceButton } from '@/components/VoiceButton';

interface InterviewsPageProps {
  db: AppDatabase;
  userRole: UserRole;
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
  onAssignInterview,
  onSendMessage,
  onGoToTrainings,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    db.interviews[0]?.id ?? ''
  );
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);

  // Форма создания / назначения интервью
  const [selectedEmpId, setSelectedEmpId] = useState<string>(
    db.employees[0]?.id ?? 'custom'
  );
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState('Ведущий специалист');
  const [department, setDepartment] = useState('Отдел логистики');
  const [domain, setDomain] = useState<PracticeDomain>('corporate');
  const [topic, setTopic] = useState('');
  const [creating, setCreating] = useState(false);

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
    <div className="space-y-6">
      {/* Шапка раздела с 3D-сферой агента */}
      <section className="glass-card rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
        <InterviewOrb3D className="w-24 h-24 sm:w-28 sm:h-28" />
        <div className="flex-1 space-y-1.5 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
            <Sparkles className="w-3 h-3" />
            Агент-Интервьюер · Захват опыта любого сотрудника
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Мои интервью и назначение опросов
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Не ждём увольнения: управляющий может назначить блиц-интервью любому
            сотруднику или куратору кафедры. Агент проверяет дубли в базе,
            задаёт 1–2 точных вопроса (можно голосом) и публикует кейс-тренировку.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Левая колонка: Назначение + очередь интервью */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleCreateInterview}
            className="glass-card rounded-3xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              {userRole === 'manager' ? (
                <>
                  <Briefcase className="w-4 h-4 text-emerald-600" />
                  Назначить интервью сотруднику (Управляющий)
                </>
              ) : (
                <>
                  <MessageSquarePlus className="w-4 h-4 text-emerald-600" />
                  Поделиться своей практикой
                </>
              )}
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Кого опрашиваем
                </label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => handleEmpSelect(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  {db.employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} — {emp.role} ({emp.department})
                    </option>
                  ))}
                  <option value="custom">+ Указать нового сотрудника / преподавателя</option>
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
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Должность"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Отдел или кафедра"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as PracticeDomain)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value="corporate">Бизнес / Операции</option>
                  <option value="academic">Вуз / Стажировки</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Тема или сложный рабочий случай
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Например: Возврат без чека при сбое терминала"
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <button
                type="submit"
                disabled={creating || !topic.trim()}
                className="sber-gradient-btn w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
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

          {/* Список интервью */}
          <div className="glass-card rounded-3xl p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Очередь интервью ({db.interviews.length})
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {db.interviews.map((item) => {
                const active = selectedInterview?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left rounded-2xl p-3.5 border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-50 border-emerald-400 shadow-xs'
                        : 'bg-white/80 border-slate-200 hover:border-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-900">
                        {item.employeeName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.assignedByManager
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {item.status === 'completed'
                          ? 'Кейс собран'
                          : item.assignedByManager
                            ? 'Назначено'
                            : 'В процессе'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 line-clamp-2 font-medium">
                      {item.topic}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {item.department}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Правая колонка: Чат с Агентом-Интервьюером */}
        <div className="lg:col-span-7">
          {selectedInterview ? (
            <div className="glass-card rounded-3xl flex flex-col h-[620px] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200/80 bg-white/70 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-emerald-700 font-bold">
                    {selectedInterview.employeeName} · {selectedInterview.department}
                  </div>
                  <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                    {selectedInterview.topic}
                  </h2>
                </div>

                {selectedInterview.generatedPracticeId && (
                  <button
                    type="button"
                    onClick={onGoToTrainings}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <span>К тренировке</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Лента сообщений */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-slate-50/40">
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
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                          isAgent
                            ? 'bg-white border border-emerald-900/10 text-slate-800 rounded-tl-sm'
                            : 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white rounded-tr-sm'
                        }`}
                      >
                        {msg.content}
                      </div>

                      {isAgent && msg.toolCallsUsed && msg.toolCallsUsed.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {msg.toolCallsUsed.map((tool) => (
                            <span
                              key={tool}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-mono text-emerald-800"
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
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Интервью завершено! Кейс автоматически опубликован во вкладке{' '}
                        <strong>«Тренировки»</strong> на Этап {db.currentStage}.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onGoToTrainings}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold shrink-0 cursor-pointer"
                    >
                      Открыть
                    </button>
                  </div>
                )}
              </div>

              {/* Поле ввода с микрофоном */}
              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200/80 bg-white/85 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  disabled={sending || selectedInterview.status === 'completed'}
                  placeholder={
                    selectedInterview.status === 'completed'
                      ? 'Интервью завершено — кейс уже создан'
                      : 'Опиши реальную ситуацию или точные шаги решения...'
                  }
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:bg-slate-50"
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
                  className="sber-gradient-btn px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {sending ? 'Агент...' : 'Отправить'}
                  </span>
                </button>
              </form>
            </div>
          ) : (
            <div className="glass-card rounded-3xl p-10 text-center text-slate-500 text-sm">
              Выберите или назначьте интервью слева.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
