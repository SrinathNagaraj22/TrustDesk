ALTER TABLE orders
ALTER COLUMN placed_at TYPE DATE
USING placed_at::DATE;

ALTER TABLE orders
ALTER COLUMN delivered_at TYPE DATE
USING delivered_at::DATE;

ALTER TABLE orders
ALTER COLUMN eligible_return_until TYPE DATE
USING eligible_return_until::DATE;