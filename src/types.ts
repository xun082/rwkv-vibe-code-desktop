export const CONCURRENCY_OPTIONS = [2, 4, 6, 8, 10, 12, 14, 16] as const;
export const MIN_CONCURRENCY = CONCURRENCY_OPTIONS[0];
export const DEFAULT_CONCURRENCY = 8;
export const MAX_CONCURRENCY = CONCURRENCY_OPTIONS[CONCURRENCY_OPTIONS.length - 1];
export type Concurrency = typeof CONCURRENCY_OPTIONS[number];
export type ConcurrencyMode = Concurrency | 'auto';
export interface HardwareProfile {
  logicalCores: number | null;
  memoryBytes: number | null;
  recommendedConcurrency: Concurrency;
}
export type JobStatus = 'queued' | 'running' | 'done' | 'cancelled' | 'error';
export interface InferenceMetrics {
  outputTokens: number;
  promptTokens: number;
  generationMs: number;
  tps: number;
  elapsedMs: number;
  firstTokenMs: number | null;
  rateKind?: 'stream' | 'decode' | null;
}
export interface PageJob { id: string; prompt: string; title: string; createdAt: number; status: JobStatus; raw: string; html: string; error?: string; incomplete?: boolean; seconds?: number; stats?: InferenceMetrics; startedAt?: number; endedAt?: number; firstRenderMs?: number }
export interface EngineStatus {
  ready: boolean;
  concurrency: number;
  pending: number;
  localSupported: boolean;
  canPrepare: boolean;
  modelId: string | null;
  defaultModel: string;
  models: ModelOption[];
  runtimeInstalled: boolean;
  model: string;
  error: string | null;
  hardware: HardwareProfile;
}
export interface ModelOption {
  id: string;
  name: string;
  parameters: string;
  contextLength: number;
  bytes: number;
  installed: boolean;
}
export type ModelSetupStage = 'idle' | 'checking' | 'installing' | 'starting';
export interface ModelProgress {
  phase: 'checking' | 'downloading' | 'importing' | 'verifying' | 'ready' | 'paused' | 'error';
  downloadedBytes: number;
  totalBytes: number;
  speedBps: number;
  source: string;
  message: string;
}
export type PageGenerationEvent =
  | { type: 'queued' | 'started' | 'cancelled'; id: string }
  | { type: 'metrics'; id: string; stats: InferenceMetrics }
  | { type: 'delta'; id: string; text: string }
  | { type: 'done'; id: string; html: string; incomplete: boolean; seconds: number }
  | { type: 'error'; id: string; message: string };
export type GenerationEvent = PageGenerationEvent
  | { type: 'batchMetrics'; id: string; stats: InferenceMetrics };
