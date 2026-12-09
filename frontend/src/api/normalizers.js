/**
 * Helpers to normalize real backend responses without inventing or fabricating missing fields.
 */

export function unwrapList(
  payload,
  keys = ['items', 'tickets', 'actions', 'results', 'documents', 'data']
) {
  if (Array.isArray(payload)) return payload;

  if (payload && typeof payload === 'object') {
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key];
    }
  }

  return [];
}

export function unwrapObject(
  payload,
  keys = ['ticket', 'action', 'data', 'result']
) {
  if (!payload || typeof payload !== 'object') return payload;

  for (const key of keys) {
    if (
      payload[key] &&
      typeof payload[key] === 'object' &&
      !Array.isArray(payload[key])
    ) {
      return payload[key];
    }
  }

  return payload;
}

export function normalizeTicket(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const customerObj =
    raw.customer && typeof raw.customer === 'object'
      ? raw.customer
      : {};

  const orderObj =
    raw.order && typeof raw.order === 'object'
      ? raw.order
      : {};

  const triageObj =
    raw.triage && typeof raw.triage === 'object'
      ? raw.triage
      : raw.aiTriage && typeof raw.aiTriage === 'object'
        ? raw.aiTriage
        : null;

  const id = raw.ticketId ?? raw.ticket_id ?? raw.id ?? '';

  const customerTagsRaw =
    customerObj.tags ??
    customerObj.customerTags ??
    raw.customerTags ??
    raw.customer_tags ??
    [];

  const customerTags = Array.isArray(customerTagsRaw)
    ? customerTagsRaw
    : typeof customerTagsRaw === 'string' && customerTagsRaw.trim()
      ? customerTagsRaw.split(',').map((tag) => tag.trim())
      : [];

  const orderItems = Array.isArray(orderObj.items)
    ? orderObj.items
    : [];

  const productNames = orderItems
    .map((item) => {
      if (!item || typeof item !== 'object') return null;

      const name =
        item.name ??
        item.productName ??
        item.product_name ??
        item.sku;

      if (!name) return null;

      const quantity = item.quantity ?? 1;

      return `${name} (x${quantity})`;
    })
    .filter(Boolean);

  const product =
    productNames.length > 0
      ? productNames.join(', ')
      : orderObj.product ??
        orderObj.productName ??
        orderObj.product_name ??
        orderObj.item ??
        raw.product ??
        '—';

  return {
    raw,

    id: String(id),

    subject: raw.subject ?? raw.title ?? 'Untitled Ticket',

    message:
      raw.message ??
      raw.body ??
      raw.description ??
      raw.customerMessage ??
      raw.customer_message ??
      '',

    channel: raw.channel ?? raw.source ?? '—',

    status: raw.status ?? 'Open',

    category:
      raw.category ??
      triageObj?.category ??
      '—',

    priority:
      raw.priority ??
      triageObj?.priority ??
      '—',

    sentiment:
      raw.sentiment ??
      triageObj?.sentiment ??
      '—',

    escalated: Boolean(
      raw.escalated ??
      raw.isEscalated ??
      raw.is_escalated ??
      triageObj?.escalated ??
      triageObj?.escalationRequired ??
      triageObj?.escalation_required
    ),

    escalationReason:
      raw.escalationReason ??
      raw.escalation_reason ??
      triageObj?.escalationReason ??
      triageObj?.escalation_reason ??
      null,

    aiProcessed: Boolean(
      raw.aiProcessed ??
      raw.ai_processed ??
      triageObj ??
      (raw.category && raw.sentiment)
    ),

    createdAt:
      raw.createdAt ??
      raw.created_at ??
      raw.timestamp ??
      null,

    updatedAt:
      raw.updatedAt ??
      raw.updated_at ??
      null,

    triage: triageObj
      ? normalizeTriage(triageObj)
      : raw.recommendedActions || raw.recommended_actions
        ? normalizeTriage(raw)
        : null,

    customer: {
      id:
        customerObj.id ??
        customerObj.customerId ??
        customerObj.customer_id ??
        raw.customerId ??
        raw.customer_id ??
        null,

      name:
        customerObj.name ??
        customerObj.fullName ??
        customerObj.full_name ??
        raw.customerName ??
        raw.customer_name ??
        '—',

      email:
        customerObj.email ??
        raw.customerEmail ??
        raw.customer_email ??
        '—',

      tier:
        customerObj.tier ??
        customerObj.plan ??
        raw.customerTier ??
        raw.customer_tier ??
        '—',

      country:
        customerObj.country ??
        raw.country ??
        '—',

      verified:
        customerObj.verified ??
        customerObj.verificationStatus ??
        customerObj.verification_status ??
        raw.verificationStatus ??
        raw.verification_status ??
        null,

      tags: customerTags,
    },

    order: {
      id:
        orderObj.orderId ??
        orderObj.order_id ??
        orderObj.id ??
        raw.orderId ??
        raw.order_id ??
        '—',

      product,

      status:
        orderObj.status ??
        orderObj.orderStatus ??
        orderObj.order_status ??
        raw.orderStatus ??
        raw.order_status ??
        '—',

      deliveryDate:
        orderObj.deliveredAt ??
        orderObj.delivered_at ??
        orderObj.deliveryDate ??
        orderObj.delivery_date ??
        raw.deliveryDate ??
        raw.delivery_date ??
        null,

      returnEligibilityDate:
        orderObj.eligibleReturnUntil ??
        orderObj.eligible_return_until ??
        orderObj.returnEligibilityDate ??
        orderObj.return_eligibility_date ??
        raw.returnEligibilityDate ??
        raw.return_eligibility_date ??
        null,

      paymentStatus:
        orderObj.paymentStatus ??
        orderObj.payment_status ??
        raw.paymentStatus ??
        raw.payment_status ??
        '—',

      trackingNumber:
        orderObj.trackingNumber ??
        orderObj.tracking_number ??
        null,

      placedAt:
        orderObj.placedAt ??
        orderObj.placed_at ??
        null,

      total:
        orderObj.total ??
        null,

      currency:
        orderObj.currency ??
        null,
    },
  };
}

export function normalizeTriage(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const data = unwrapObject(raw, ['triage', 'result', 'data']);

  const recommended =
    data.recommendedActions ??
    data.recommended_actions ??
    data.actions ??
    [];

  return {
    raw: data,

    category: data.category ?? '—',

    priority: data.priority ?? '—',

    sentiment: data.sentiment ?? '—',

    escalated: Boolean(
      data.escalated ??
      data.escalation ??
      data.escalationRequired ??
      data.escalation_required
    ),

    escalationReason:
      data.escalationReason ??
      data.escalation_reason ??
      null,

    summary:
      data.summary ??
      data.reasoning ??
      data.rationale ??
      null,

    recommendedActions: Array.isArray(recommended)
      ? recommended.map((item) => {
          if (typeof item === 'string') {
            return {
              toolName: item,
              reason: '',
              riskLevel: '',
              payload: {},
            };
          }

          return {
            toolName:
              item.toolName ??
              item.tool_name ??
              item.tool ??
              item.name ??
              'Action',

            reason:
              item.reason ??
              item.approvalReason ??
              item.description ??
              '',

            riskLevel:
              item.riskLevel ??
              item.risk_level ??
              item.risk ??
              '',

            payload:
              item.payload ??
              item.arguments ??
              item.params ??
              {},
          };
        })
      : [],

    trace: data.trace ?? data.run ?? null,

    runId:
      data.runId ??
      data.run_id ??
      data.traceId ??
      null,

    retrievedDocumentIds:
      data.retrievedDocumentIds ??
      data.retrieved_document_ids ??
      [],

    guardrailResults:
      data.guardrailResults ??
      data.guardrail_results ??
      null,
  };
}

export function normalizeDraft(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const data = unwrapObject(raw, ['draft', 'result', 'data']);

  const citationsRaw =
    data.citations ??
    data.sources ??
    data.references ??
    [];

  return {
    raw: data,

    text:
      data.draft ??
      data.response ??
      data.content ??
      data.message ??
      data.reply ??
      '',

    citations: Array.isArray(citationsRaw)
      ? citationsRaw.map((citation) => ({
          documentId: String(
            citation.documentId ??
            citation.document_id ??
            citation.docId ??
            citation.id ??
            ''
          ),

          title:
            citation.title ??
            citation.documentTitle ??
            citation.document_title ??
            citation.name ??
            'Policy Document',

          excerpt:
            citation.excerpt ??
            citation.snippet ??
            citation.content ??
            '',

          sourcePath:
            citation.sourcePath ??
            citation.source_path ??
            citation.path ??
            '',

          version: citation.version ?? null,
        }))
      : [],

    runId:
      data.runId ??
      data.run_id ??
      data.traceId ??
      null,

    guardrailResults:
      data.guardrailResults ??
      data.guardrail_results ??
      null,
  };
}

export function normalizeKnowledgeDoc(raw) {
  if (!raw || typeof raw !== 'object') return null;

  return {
    raw,

    id: String(
      raw.documentId ??
      raw.document_id ??
      raw.docId ??
      raw.id ??
      ''
    ),

    title:
      raw.title ??
      raw.documentTitle ??
      raw.document_title ??
      raw.name ??
      'Untitled Document',

    content:
      raw.content ??
      raw.text ??
      raw.body ??
      raw.excerpt ??
      raw.snippet ??
      '',

    sourcePath:
      raw.sourcePath ??
      raw.source_path ??
      raw.path ??
      raw.source ??
      '',

    version: raw.version ?? null,

    score:
      raw.score ??
      raw.similarity ??
      null,
  };
}

export function normalizeAction(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  // Only unwrap actual action wrappers.
  // Never unwrap "result": it represents the execution result of an action.
  const data =
    raw.action && typeof raw.action === 'object'
      ? raw.action
      : raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
        ? raw.data
        : raw;

  const id = data.actionId ?? data.action_id ?? data.id ?? '';
  const ticketId = data.ticketId ?? data.ticket_id ?? '';

  return {
    raw: data,
    id: String(id),
    ticketId: String(ticketId),
    toolName:
      data.toolName ?? data.tool_name ?? data.tool ?? data.name ?? 'Unknown Tool',
    riskLevel: data.riskLevel ?? data.risk_level ?? data.risk ?? 'Medium',
    requiresApproval:
      data.requiresHumanApproval ??
      data.requiresApproval ??
      data.requires_approval ??
      data.approvalRequired ??
      true,
    status: String(data.status ?? 'Requested'),
    approvalReason:
      data.approvalReason ??
      data.approval_reason ??
      data.reason ??
      data.justification ??
      '',
    payload:
      data.payload ??
      data.parameters ??
      data.arguments ??
      data.input ??
      {},
    executionResult:
      data.executionResult ??
      data.execution_result ??
      data.result ??
      data.output ??
      null,
    createdAt:
      data.createdAt ?? data.created_at ?? data.requestedAt ?? null,
    approvedAt: data.approvedAt ?? data.approved_at ?? null,
    rejectedAt: data.rejectedAt ?? data.rejected_at ?? null,
    executedAt: data.executedAt ?? data.executed_at ?? null,
    reviewedBy: data.reviewedBy ?? data.reviewed_by ?? data.approver ?? null,
    rejectionReason:
      data.rejectionReason ?? data.rejection_reason ?? null,
  };
}

export function normalizeActionStatus(status) {
  const s = String(status || '').toLowerCase();

  if (s === 'approved') return 'Approved';

  if (s === 'rejected' || s === 'denied' || s === 'blocked') {
    return 'Rejected';
  }

  if (s === 'executed' || s === 'completed' || s === 'done') {
    return 'Executed';
  }

  if (s === 'pending' || s === 'pending_approval') {
    return 'Pending';
  }

  if (s === 'requested') return 'Requested';

  return status || 'Pending';
}

export function isActionPendingApproval(status) {
  const normalized = normalizeActionStatus(status);

  return normalized === 'Pending' || normalized === 'Requested';
}

export function canExecuteAction(status) {
  return normalizeActionStatus(status) === 'Approved';
}