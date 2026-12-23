import type {
  EngineConfig,
  EngineInfo,
  ExperimentRecord,
  ExperimentSummary,
  ObservatoryEvent,
  SessionPayload,
} from './types';

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const body = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !body.ok || body.data === undefined) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body.data;
}

export const observatoryApi = {
  getInfo: () => apiRequest<EngineInfo>('/api/observatory/info'),

  getState: () => apiRequest<SessionPayload>('/api/observatory/state'),

  reset: (payload: { config?: Partial<EngineConfig>; initial_state?: { E?: number[]; B?: number[]; P?: number[] | number } }) =>
    apiRequest<SessionPayload>('/api/observatory/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitEvent: (event: Partial<ObservatoryEvent>, config?: EngineConfig) =>
    apiRequest<{ event: ObservatoryEvent; events: ObservatoryEvent[] }>('/api/observatory/event', {
      method: 'POST',
      body: JSON.stringify({ event, config }),
    }),

  step: (duration: number, config?: EngineConfig) =>
    apiRequest<SessionPayload & { delta_snapshots: SessionPayload['snapshots']; wall_time_sec: number }>(
      '/api/observatory/step',
      {
        method: 'POST',
        body: JSON.stringify({ duration, config }),
      }
    ),

  simulate: (payload: {
    title?: string;
    config: EngineConfig;
    initial_state?: { E?: number[]; B?: number[]; P?: number[] | number };
    events: Partial<ObservatoryEvent>[];
    duration: number;
    save?: boolean;
  }) =>
    apiRequest<ExperimentRecord>('/api/observatory/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveSession: (title?: string) =>
    apiRequest<ExperimentRecord>('/api/observatory/save-session', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  runFuzz: (payload: {
    scenario: string;
    seed: number;
    n_runs: number;
    duration: number;
    config?: Partial<EngineConfig>;
    save?: boolean;
  }) =>
    apiRequest<ExperimentRecord>('/api/observatory/fuzz', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listExperiments: () => apiRequest<ExperimentSummary[]>('/api/observatory/experiments'),

  getExperiment: (id: string) => apiRequest<ExperimentRecord>(`/api/observatory/experiments/${encodeURIComponent(id)}`),

  deleteExperiment: (id: string) =>
    apiRequest<{ deleted: string }>(`/api/observatory/experiments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
