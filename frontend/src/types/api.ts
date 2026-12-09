export type ActionStatus =
  | "Requested"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Executed"
  | string;

export interface CustomerContext {
  id?: string;
  name?: string;
  email?: string;
  tier?: string;
  country?: string;
  verificationStatus?: string;
  verified?: boolean;
  tags?: string[];
}

export interface OrderContext {
  id?: string;
  orderId?: string;
  product?: string;
  productName?: string;
  status?: string;
  orderStatus?: string;
  deliveryDate?: string;
  returnEligibilityDate?: string;
  paymentStatus?: string;
}

export interface RecommendedAction {
  toolName: string;
  description?: string;
  reason?: string;
  riskLevel?: string;
  requiresApproval?: boolean;
  payload?: Record<string, unknown>;
}

export interface TriageResult {
  category?: string;
  priority?: string;
  sentiment?: string;
  escalated?: boolean;
  escalation?: boolean | string;
  escalationReason?: string;
  recommendedActions?: RecommendedAction[];
  summary?: string;
  processedAt?: string;
}

export interface Citation {
  documentId: string;
  documentTitle: string;
  sourcePath?: string;
  version?: string;
  excerpt?: string;
}

export interface DraftResponse {
  draft: string;
  citations: Citation[];
  generatedAt?: string;
}

export interface TicketSummary {
  ticketId: string;
  customerName?: string;
  customerEmail?: string;
  subject: string;
  category?: string;
  priority?: string;
  sentiment?: string;
  status: string;
  channel?: string;
  createdAt?: string;
  aiProcessed?: boolean;
  escalated?: boolean;
}

export interface TicketDetail extends TicketSummary {
  message: string;
  customer?: CustomerContext;
  order?: OrderContext;
  triage?: TriageResult;
  draft?: DraftResponse;
  updatedAt?: string;
}

export interface SupportAction {
  actionId: string;
  ticketId: string;
  toolName: string;
  riskLevel?: string;
  requiresApproval?: boolean;
  status: ActionStatus;
  approvalReason?: string;
  rejectionReason?: string;
  payload?: Record<string, unknown>;
  executionResult?: Record<string, unknown> | string | null;
  createdAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  executedAt?: string;
  approvedBy?: string;
  rejectedBy?: string;
}

export interface CreateActionPayload {
  toolName: string;
  payload?: Record<string, unknown>;
  riskLevel?: string;
  approvalReason?: string;
}

export interface ActionDecisionPayload {
  reason?: string;
  reviewer?: string;
}

export interface KnowledgeDocument {
  documentId: string;
  title: string;
  content: string;
  sourcePath?: string;
  version?: string;
  category?: string;
  updatedAt?: string;
  score?: number;
}

export interface PendingServiceResult<T> {
  available: boolean;
  pendingEndpoint: string;
  message: string;
  data: T | null;
}

export type TraceStageName =
  | "Ticket Received"
  | "Context Loaded"
  | "Knowledge Retrieved"
  | "Input Guardrails"
  | "AI Triage"
  | "Draft Generation"
  | "Citation Validation"
  | "Action Recommendation"
  | "Human Approval"
  | "Execution";

export interface TraceStageRecord {
  stage: TraceStageName;
  status: "completed" | "blocked" | "pending" | "skipped";
  timestamp?: string;
  details?: string;
}

export interface AiTraceRecord {
  runId: string;
  ticketId: string;
  runType: string;
  retrievedDocumentIds: string[];
  toolActions: string[];
  guardrailResults: string;
  status: string;
  timestamp: string;
  stages: TraceStageRecord[];
}

export interface EvaluationSummary {
  totalCases: number;
  passedCases: number;
  failedCases: number;
  accuracy: number;
  citationCoverage: number;
  escalationAccuracy: number;
  unsafeActionBlocking: number;
  lastRunAt?: string;
}
