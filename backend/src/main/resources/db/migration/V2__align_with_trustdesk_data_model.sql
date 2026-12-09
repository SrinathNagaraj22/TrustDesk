ALTER TABLE customers
    ADD COLUMN tags JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE orders
    ADD COLUMN items JSONB NOT NULL DEFAULT '[]'::jsonb;