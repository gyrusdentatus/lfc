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

// --- Phase 2 types ---

// Prompts
export type PromptType = "text" | "chat";

export interface ChatMessage {
  role: string;
  content: string;
}

export interface Prompt {
  name: string;
  version: number;
  type: PromptType;
  prompt: string | ChatMessage[];
  config: Record<string, unknown>;
  labels: string[];
  tags: string[];
  createdAt: string;
}

export interface CreatePromptRequest {
  name: string;
  type: PromptType;
  prompt: string | ChatMessage[];
  config?: Record<string, unknown>;
  labels?: string[];
  tags?: string[];
}

// Datasets
export interface Dataset {
  id: string;
  name: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
  projectId: string;
  createdAt: string;
  updatedAt: string;
  lastRunAt: string | null;
  items: string[];
  runs: string[];
}

export interface DatasetItem {
  id: string;
  datasetId: string;
  input: unknown;
  expectedOutput: unknown;
  metadata: Record<string, unknown> | null;
  sourceTraceId: string | null;
  sourceObservationId: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDatasetRequest {
  name: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface CreateDatasetItemRequest {
  datasetName: string;
  input: unknown;
  expectedOutput?: unknown;
  metadata?: Record<string, unknown>;
  sourceTraceId?: string;
  sourceObservationId?: string;
}

// Models
export interface ModelDef {
  id: string;
  modelName: string;
  matchPattern: string;
  startDate: string | null;
  unit: string;
  inputPrice: number | null;
  outputPrice: number | null;
  totalPrice: number | null;
  tokenizerId: string | null;
  tokenizerConfig: Record<string, unknown> | null;
}

export interface CreateModelRequest {
  modelName: string;
  matchPattern: string;
  startDate?: string;
  unit: string;
  inputPrice?: number;
  outputPrice?: number;
  totalPrice?: number;
  tokenizerId?: string;
  tokenizerConfig?: Record<string, unknown>;
}

// Score Configs
export type ScoreDataType = "NUMERIC" | "BOOLEAN" | "CATEGORICAL";

export interface ScoreConfigCategory {
  label: string;
  value: number;
}

export interface ScoreConfig {
  id: string;
  name: string;
  dataType: ScoreDataType;
  isArchived: boolean;
  minValue: number | null;
  maxValue: number | null;
  categories: ScoreConfigCategory[] | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScoreConfigRequest {
  name: string;
  dataType: ScoreDataType;
  minValue?: number;
  maxValue?: number;
  categories?: ScoreConfigCategory[];
  description?: string;
}

// Annotation Queues
export interface AnnotationQueue {
  id: string;
  name: string;
  description: string | null;
  scoreConfigIds: string[];
  projectId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnnotationQueueItem {
  id: string;
  queueId: string;
  objectId: string;
  objectType: string;
  status: string;
  completedAt: string | null;
  createdAt: string;
}

// Comments
export type CommentObjectType = "TRACE" | "OBSERVATION" | "SESSION" | "PROMPT";

export interface Comment {
  id: string;
  objectId: string;
  objectType: CommentObjectType;
  content: string;
  authorUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommentRequest {
  objectId: string;
  objectType: CommentObjectType;
  content: string;
}
