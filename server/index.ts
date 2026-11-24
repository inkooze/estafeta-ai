import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { InterviewSession, PracticeDomain } from '../shared/types';
import { DEFAULT_MATH_PARAMS, evaluateEvolutionStatus } from '../shared/mathModel';
import { testGigaChatConnection } from './gigachat';
import { loadDb, resetDb, saveDb } from './storage';
import {
  runEvaluateAnswer,
  runEvolutionStage,
  runInterviewTurn,
  runSocraticHint,
  type RuntimeAiOptions,
} from './agent';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

function extractAiOptions(body: Record<string, unknown> = {}): RuntimeAiOptions {
  const ai = (body.ai as Record<string, unknown> | undefined) ?? {};
  const mode = ai.mode === 'gigachat' ? 'gigachat' : 'simulator';
  return {
    mode,
    authKey: typeof ai.authKey === 'string' ? ai.authKey : undefined,
    scope: typeof ai.scope === 'string' ? ai.scope : undefined,
    model: typeof ai.model === 'string' ? ai.model : undefined,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'estafeta-api',
    hasEnvKey: Boolean(process.env.GIGACHAT_AUTH_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/state', (_req, res) => {
  const db = loadDb();
  res.json(db);
});

app.post('/api/reset', (_req, res) => {
  const db = resetDb();
  res.json(db);
});

app.post('/api/gigachat/test', async (req, res) => {
  const authKey = String(req.body?.authKey || process.env.GIGACHAT_AUTH_KEY || '');
  const scope = String(req.body?.scope || process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS');
  const result = await testGigaChatConnection(authKey, scope);
  res.status(result.ok ? 200 : 400).json(result);
});

app.post('/api/interviews/assign', (req, res) => {
  const db = loadDb();
  const employeeName = String(req.body?.employeeName || 'Сотрудник команды').trim();
  const employeeRole = String(req.body?.employeeRole || 'Специалист').trim();
  const department = String(req.body?.department || 'Операционный отдел').trim();
  const domain: PracticeDomain = req.body?.domain === 'academic' ? 'academic' : 'corporate';
  const topic = String(req.body?.topic || 'Нестандартная рабочая ситуация').trim();
  const assignedByManager = Boolean(req.body?.assignedByManager);

  const session: InterviewSession = {
    id: `int-${Date.now().toString(36)}`,
    employeeName,
    employeeRole,
    department,
    domain,
    assignedByManager,
    topic,
    status: assignedByManager ? 'assigned' : 'in_progress',
    messages: [
      {
        id: `m-${Date.now().toString(36)}`,
        role: 'agent',
        content: assignedByManager
          ? `Привет, ${employeeName}! Управляющий назначил тебе блиц-интервью по теме «${topic}». Расскажи простыми словами: какая реальная проблема здесь возникает чаще всего и как ты её решаешь на практике?`
          : `Привет, ${employeeName}! Расскажи о своём рабочем приёме или лайфхаке по теме «${topic}» — какая ситуация случилась и что именно помогло решить её быстрее инструкции?`,
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
  };

  if (!db.employees.some((e) => e.name.toLowerCase() === employeeName.toLowerCase())) {
    db.employees.push({
      id: `emp-${Date.now().toString(36)}`,
      name: employeeName,
      role: employeeRole,
      department,
      domain,
    });
  }

  db.interviews.unshift(session);
  saveDb(db);
  res.json({ session, db });
});

app.post('/api/interviews/:id/message', async (req, res) => {
  try {
    const db = loadDb();
    const session = db.interviews.find((i) => i.id === req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Интервью не найдено' });
      return;
    }
    const content = String(req.body?.content || '').trim();
    if (!content) {
      res.status(400).json({ error: 'Пустое сообщение' });
      return;
    }

    const ai = extractAiOptions(req.body);
    const result = await runInterviewTurn(db, session, content, ai);
    saveDb(db);
    res.json({ ...result, db });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

app.post('/api/trainings/:id/hint', async (req, res) => {
  try {
    const db = loadDb();
    const practice = db.practices.find((p) => p.id === req.params.id);
    if (!practice) {
      res.status(404).json({ error: 'Практика не найдена' });
      return;
    }
    const draftAnswer = String(req.body?.draftAnswer || '');
    const ai = extractAiOptions(req.body);
    const result = await runSocraticHint(db, practice, draftAnswer, ai);
    saveDb(db);
    res.json({ ...result, db });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

app.post('/api/trainings/:id/evaluate', async (req, res) => {
  try {
    const db = loadDb();
    const practice = db.practices.find((p) => p.id === req.params.id);
    if (!practice) {
      res.status(404).json({ error: 'Практика не найдена' });
      return;
    }
    const traineeName = String(req.body?.traineeName || 'Сотрудник').trim();
    const answer = String(req.body?.answer || '').trim();
    if (!answer) {
      res.status(400).json({ error: 'Введите решение кейса перед проверкой' });
      return;
    }
    const ai = extractAiOptions(req.body);
    const result = await runEvaluateAnswer(db, practice, traineeName, answer, ai);
    saveDb(db);
    res.json({ ...result, db });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

app.post('/api/practices/:id/rate', (req, res) => {
  const db = loadDb();
  const practice = db.practices.find((p) => p.id === req.params.id);
  if (!practice) {
    res.status(404).json({ error: 'Практика не найдена' });
    return;
  }

  const score = Math.max(1, Math.min(5, Math.round(Number(req.body?.score || 5))));
  const convenient = Boolean(req.body?.convenient);
  const employeeName = String(req.body?.employeeName || 'Сотрудник').trim();
  const comment = String(req.body?.comment || '').trim();

  practice.ratings.push({
    id: `r-${Date.now().toString(36)}`,
    employeeName,
    score,
    convenient,
    comment,
    createdAt: new Date().toISOString(),
  });

  // Пересчитываем эволюционный статус при добавлении реальной полевой оценки
  const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
  practice.status = evalRes.status;
  practice.evolutionNote = evalRes.reason;

  saveDb(db);
  res.json({ practice, db });
});

app.patch('/api/practices/:id/profit', (req, res) => {
  const db = loadDb();
  const practice = db.practices.find((p) => p.id === req.params.id);
  if (!practice) {
    res.status(404).json({ error: 'Практика не найдена' });
    return;
  }
  const profitPct = Number(req.body?.profitPct);
  if (!Number.isFinite(profitPct)) {
    res.status(400).json({ error: 'Некорректное значение профита %' });
    return;
  }
  practice.profitPct = profitPct;
  if (typeof req.body?.profitNote === 'string' && req.body.profitNote.trim()) {
    practice.profitNote = req.body.profitNote.trim();
  } else {
    practice.profitNote = `${profitPct >= 0 ? '+' : ''}${profitPct}% зафиксированный эффект`;
  }

  const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
  practice.status = evalRes.status;
  practice.evolutionNote = evalRes.reason;

  saveDb(db);
  res.json({ practice, db });
});

app.patch('/api/practices/:id/veto', (req, res) => {
  const db = loadDb();
  const practice = db.practices.find((p) => p.id === req.params.id);
  if (!practice) {
    res.status(404).json({ error: 'Практика не найдена' });
    return;
  }
  const vetoRaw = Number(req.body?.veto);
  const veto: -1 | 0 | 1 = vetoRaw === -1 ? -1 : vetoRaw === 1 ? 1 : 0;
  practice.managerVeto = veto;
  practice.managerVetoReason =
    typeof req.body?.reason === 'string' ? req.body.reason.trim() : undefined;

  const evalRes = evaluateEvolutionStatus(practice, DEFAULT_MATH_PARAMS);
  practice.status = evalRes.status;
  practice.evolutionNote = evalRes.reason;

  saveDb(db);
  res.json({ practice, db });
});

app.post('/api/evolution/run', async (req, res) => {
  try {
    const db = loadDb();
    const ai = extractAiOptions(req.body);
    const result = await runEvolutionStage(db, ai);
    saveDb(db);
    res.json({ ...result, db });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// В production-режиме отдаём собранный React-фронтенд из dist/
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Estafeta AI server running on http://127.0.0.1:${PORT}`);
});
