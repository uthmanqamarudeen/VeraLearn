import { isSupabaseConfigured, supabase } from './supabase';

export interface SseEventPayload {
  token?: string;
  done?: boolean;
  error?: string;
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return 'http://localhost:8000';
}

export async function getAuthHeaders(
  extraHeaders: Record<string, string> = {}
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...extraHeaders };
  if (!isSupabaseConfigured) {
    return headers;
  }
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Proceed unauthenticated; backend enforces auth strictly.
  }
  return headers;
}

/**
 * Incrementally parses Server-Sent Events (SSE) JSON frames across arbitrary TCP chunk boundaries.
 */
export function parseSseChunk(buffer: string): {
  events: SseEventPayload[];
  remainder: string;
} {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const remainder = blocks.pop() ?? '';
  const events: SseEventPayload[] = [];

  for (const block of blocks) {
    const dataLines = block
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart());

    if (dataLines.length === 0) continue;
    const rawData = dataLines.join('\n').trim();
    if (!rawData) continue;

    if (rawData === '[DONE]') {
      events.push({ done: true });
      continue;
    }

    try {
      const parsed = JSON.parse(rawData) as SseEventPayload;
      if (parsed && typeof parsed === 'object') {
        events.push(parsed);
      }
    } catch {
      events.push({ token: rawData });
    }
  }

  return { events, remainder };
}
