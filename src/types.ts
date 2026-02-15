// Langfuse API types — derived from API docs + prototype responses

export type ObservationType = "GENERATION" | "SPAN" | "EVENT";
export type ObservationLevel = "DEBUG" | "DEFAULT" | "WARNING" | "ERROR";
export type ScoreSource = "API" | "ANNOTATION" | "EVAL";

export interface Trace {
  id: string;
  name: string | null;
  timestamp: string;
  metadata: Record<string, unknown> | null;
  release: string | null;
  version: string | null;
  userId: string | null;
  sessionId: string | null;
  input: unknown;
  output: unknown;
  tags: string[];
  public: boolean;
  latency: number | null; // seconds
  totalCost: number | null;
  observations: string[];
  scores: string[];
  htmlPath: string | null;
}

export interface Observation {
  id: string;
  traceId: string;
  type: ObservationType;
  name: string | null;
  startTime: string;
  endTime: string | null;
  completionStartTime: string | null;
  model: string | null;
  modelParameters: Record<string, unknown> | null;
  input: unknown;
  output: unknown;
  metadata: Record<string, unknown> | null;
  level: ObservationLevel;
  statusMessage: string | null;
  version: string | null;
  parentObservationId: string | null;
  usage: {
    input: number | null;
    output: number | null;
    total: number | null;
    unit: string | null;
  } | null;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  calculatedTotalCost: number | null;
  calculatedInputCost: number | null;
  calculatedOutputCost: number | null;
  latency: number | null; // seconds
  timeToFirstToken: number | null;
}

export interface Session {
  id: string;
  createdAt: string;
  projectId: string;
  traces: SessionTrace[];
}

export interface SessionTrace {
  id: string;
  timestamp: string;
  name: string | null;
  userId: string | null;
  input: unknown;
  output: unknown;
  metadata: Record<string, unknown> | null;
  tags: string[];
  public: boolean;
}

export interface Score {
  id: string;
  traceId: string;
  name: string;
  value: number;
  source: ScoreSource;
  observationId: string | null;
  timestamp: string;
  comment: string | null;
  dataType: string;
  stringValue: string | null;
}

export interface DailyMetrics {
  date: string;
  countTraces: number;
  countObservations: number;
  totalCost: number;
  usage: {
    inputUsage: number;
    outputUsage: number;
    totalUsage: number;
  }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface HealthResponse {
  status: string;
  version: string;
}

export interface CreateScoreRequest {
  traceId: string;
  name: string;
  value: number;
  observationId?: string;
  comment?: string;
}
