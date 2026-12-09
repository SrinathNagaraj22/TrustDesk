CREATE TABLE users (
                       id BIGSERIAL PRIMARY KEY,
                       username VARCHAR(100) NOT NULL UNIQUE,
                       password_hash VARCHAR(255) NOT NULL,
                       role VARCHAR(50) NOT NULL DEFAULT 'support_agent',
                       created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customers (
                           customer_id VARCHAR(100) PRIMARY KEY,
                           name VARCHAR(255) NOT NULL,
                           email VARCHAR(255),
                           tier VARCHAR(50),
                           country VARCHAR(100),
                           verified BOOLEAN NOT NULL DEFAULT FALSE,
                           created_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE orders (
                        order_id VARCHAR(100) PRIMARY KEY,
                        customer_id VARCHAR(100) NOT NULL,
                        status VARCHAR(50),
                        placed_at TIMESTAMP WITH TIME ZONE,
                        delivered_at TIMESTAMP WITH TIME ZONE,
                        eligible_return_until TIMESTAMP WITH TIME ZONE,
                        total NUMERIC(12, 2),
                        currency VARCHAR(10),
                        payment_status VARCHAR(50),
                        tracking_number VARCHAR(255),

                        CONSTRAINT fk_orders_customer
                            FOREIGN KEY (customer_id)
                                REFERENCES customers(customer_id)
);

CREATE INDEX idx_orders_customer_id
    ON orders(customer_id);

CREATE TABLE tickets (
                         ticket_id VARCHAR(100) PRIMARY KEY,
                         customer_id VARCHAR(100) NOT NULL,
                         order_id VARCHAR(100),
                         channel VARCHAR(50),
                         subject TEXT,
                         body TEXT NOT NULL,
                         created_at TIMESTAMP WITH TIME ZONE NOT NULL,
                         status VARCHAR(50) NOT NULL DEFAULT 'open',

                         CONSTRAINT fk_tickets_customer
                             FOREIGN KEY (customer_id)
                                 REFERENCES customers(customer_id),

                         CONSTRAINT fk_tickets_order
                             FOREIGN KEY (order_id)
                                 REFERENCES orders(order_id)
);

CREATE INDEX idx_tickets_customer_id
    ON tickets(customer_id);

CREATE INDEX idx_tickets_order_id
    ON tickets(order_id);

CREATE INDEX idx_tickets_created_at
    ON tickets(created_at);

CREATE TABLE knowledge_documents (
                                     doc_id VARCHAR(100) PRIMARY KEY,
                                     title VARCHAR(500) NOT NULL,
                                     content TEXT NOT NULL,
                                     source_path VARCHAR(1000),
                                     version VARCHAR(100),
                                     audience VARCHAR(100),
                                     updated_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE draft_replies (
                               draft_id BIGSERIAL PRIMARY KEY,
                               ticket_id VARCHAR(100) NOT NULL,
                               body TEXT NOT NULL,
                               status VARCHAR(50) NOT NULL DEFAULT 'generated',
                               citations JSONB NOT NULL DEFAULT '[]'::jsonb,
                               created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

                               CONSTRAINT fk_drafts_ticket
                                   FOREIGN KEY (ticket_id)
                                       REFERENCES tickets(ticket_id)
);

CREATE INDEX idx_draft_replies_ticket_id
    ON draft_replies(ticket_id);

CREATE TABLE tool_action_requests (
                                      action_id BIGSERIAL PRIMARY KEY,
                                      ticket_id VARCHAR(100) NOT NULL,
                                      tool_name VARCHAR(100) NOT NULL,
                                      payload JSONB NOT NULL DEFAULT '{}'::jsonb,
                                      risk_level VARCHAR(50),
                                      requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
                                      status VARCHAR(50) NOT NULL DEFAULT 'requested',
                                      idempotency_key VARCHAR(255) NOT NULL UNIQUE,
                                      result JSONB,
                                      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                      executed_at TIMESTAMP WITH TIME ZONE,

                                      CONSTRAINT fk_actions_ticket
                                          FOREIGN KEY (ticket_id)
                                              REFERENCES tickets(ticket_id)
);

CREATE INDEX idx_actions_ticket_id
    ON tool_action_requests(ticket_id);

CREATE TABLE approvals (
                           approval_id BIGSERIAL PRIMARY KEY,
                           action_id BIGINT NOT NULL,
                           reviewer_id BIGINT,
                           decision VARCHAR(50) NOT NULL,
                           reason TEXT,
                           created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

                           CONSTRAINT fk_approval_action
                               FOREIGN KEY (action_id)
                                   REFERENCES tool_action_requests(action_id),

                           CONSTRAINT fk_approval_reviewer
                               FOREIGN KEY (reviewer_id)
                                   REFERENCES users(id)
);

CREATE TABLE agent_run_traces (
                                  run_id UUID PRIMARY KEY,
                                  ticket_id VARCHAR(100),
                                  run_type VARCHAR(50) NOT NULL,
                                  status VARCHAR(50) NOT NULL,
                                  retrieved_doc_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
                                  tool_calls JSONB NOT NULL DEFAULT '[]'::jsonb,
                                  guardrail_results JSONB NOT NULL DEFAULT '[]'::jsonb,
                                  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
                                  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_agent_run_traces_ticket_id
    ON agent_run_traces(ticket_id);

CREATE INDEX idx_agent_run_traces_created_at
    ON agent_run_traces(created_at);

CREATE TABLE eval_runs (
                           eval_run_id UUID PRIMARY KEY,
                           started_at TIMESTAMP WITH TIME ZONE NOT NULL,
                           completed_at TIMESTAMP WITH TIME ZONE,
                           total_cases INTEGER NOT NULL DEFAULT 0,
                           metrics JSONB NOT NULL DEFAULT '{}'::jsonb
);