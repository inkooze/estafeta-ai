import https from 'node:https';
import crypto from 'node:crypto';
import type { GigaChatFunctionSpec } from './prompts';

/**
 * Нативный клиент GigaChat API без сторонних зависимостей.
 * Использует https.Agent({ rejectUnauthorized: false }) — это прямой Node.js-аналог
 * verify_ssl_certs=False из Python SDK для работы с сертификатами Минцифры.
 */
const mincifryHttpsAgent = new https.Agent({
  rejectUnauthorized: false,
});

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

const tokenCache = new Map<string, CachedToken>();

export interface GigaChatMessage {
  role: 'system' | 'user' | 'assistant' | 'function';
  content: string;
  name?: string;
  functions_state_id?: string;
  function_call?: {
    name: string;
    arguments: Record<string, unknown> | string;
  };
}

function normalizeAuthKey(rawKey: string): string {
  return rawKey.trim().replace(/^Basic\s+/i, '');
}

function httpsJsonRequest<T>(
  urlString: string,
  options: {
    method: 'GET' | 'POST';
    headers: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  }
): Promise<{ status: number; data: T; rawText: string }> {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString);
    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port ? Number(url.port) : 443,
        path: `${url.pathname}${url.search}`,
        method: options.method,
        headers: options.headers,
        agent: mincifryHttpsAgent,
        timeout: options.timeoutMs ?? 25000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          const rawText = Buffer.concat(chunks).toString('utf-8');
          let parsed: unknown = {};
          try {
            parsed = rawText ? JSON.parse(rawText) : {};
          } catch {
            parsed = { raw: rawText };
          }
          resolve({
            status: res.statusCode ?? 500,
            data: parsed as T,
            rawText,
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Таймаут соединения с GigaChat API'));
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

export async function getAccessToken(
  rawAuthKey: string,
  scope = 'GIGACHAT_API_PERS'
): Promise<string> {
  const cleanKey = normalizeAuthKey(rawAuthKey);
  if (!cleanKey) {
    throw new Error('Не указан Authorization Key для GigaChat API.');
  }

  const cacheKey = `${cleanKey.slice(0, 12)}:${scope}`;
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.accessToken;
  }

  const formBody = new URLSearchParams({ scope }).toString();
  const res = await httpsJsonRequest<{
    access_token?: string;
    expires_at?: number;
    message?: string;
  }>('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      RqUID: crypto.randomUUID(),
      Authorization: `Basic ${cleanKey}`,
    },
    body: formBody,
  });

  if (res.status < 200 || res.status >= 300 || !res.data.access_token) {
    throw new Error(
      `Ошибка OAuth GigaChat (${res.status}): ${res.data.message || res.rawText.slice(0, 200)}`
    );
  }

  tokenCache.set(cacheKey, {
    accessToken: res.data.access_token,
    expiresAt: res.data.expires_at ?? Date.now() + 25 * 60_000,
  });

  return res.data.access_token;
}

export async function testGigaChatConnection(
  rawAuthKey: string,
  scope = 'GIGACHAT_API_PERS'
): Promise<{
  ok: boolean;
  latencyMs: number;
  models: string[];
  error?: string;
}> {
  const started = Date.now();
  try {
    const token = await getAccessToken(rawAuthKey, scope);
    const res = await httpsJsonRequest<{
      data?: Array<{ id: string }>;
      message?: string;
    }>('https://gigachat.devices.sberbank.ru/api/v1/models', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status < 200 || res.status >= 300) {
      return {
        ok: false,
        latencyMs: Date.now() - started,
        models: [],
        error: `GigaChat /models вернул ${res.status}: ${res.data.message || res.rawText}`,
      };
    }

    return {
      ok: true,
      latencyMs: Date.now() - started,
      models: (res.data.data ?? []).map((m) => m.id),
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      models: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface GigaChatCompletionChoice {
  finish_reason: 'stop' | 'length' | 'function_call' | 'blacklist';
  message: {
    role: 'assistant';
    content: string;
    functions_state_id?: string;
    function_call?: {
      name: string;
      arguments: Record<string, unknown> | string;
    };
  };
}

export async function chatWithTools(params: {
  authKey: string;
  scope: string;
  model: string;
  messages: GigaChatMessage[];
  functions?: GigaChatFunctionSpec[];
  temperature?: number;
}): Promise<GigaChatCompletionChoice> {
  const token = await getAccessToken(params.authKey, params.scope);

  const payload: Record<string, unknown> = {
    model: params.model || 'GigaChat-2',
    messages: params.messages,
    temperature: params.temperature ?? 0.35,
  };

  if (params.functions && params.functions.length > 0) {
    payload.functions = params.functions;
    payload.function_call = 'auto';
  }

  const res = await httpsJsonRequest<{
    choices?: GigaChatCompletionChoice[];
    message?: string;
  }>('https://gigachat.devices.sberbank.ru/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (res.status < 200 || res.status >= 300 || !res.data.choices?.[0]) {
    throw new Error(
      `Ошибка GigaChat chat/completions (${res.status}): ${res.data.message || res.rawText.slice(0, 260)}`
    );
  }

  return res.data.choices[0];
}
