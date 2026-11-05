CREATE TABLE city_fulfillment (
  city_id text PRIMARY KEY REFERENCES cities (id),
  method text NOT NULL,
  place text,
  hours text,
  CONSTRAINT city_fulfillment_method CHECK (method = 'pickup')
);

CREATE TABLE staff_cities (
  user_id uuid NOT NULL REFERENCES users (id),
  city_id text NOT NULL REFERENCES cities (id),
  PRIMARY KEY (user_id, city_id)
);

CREATE TABLE notification_outbox (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders (id),
  telegram_id text NOT NULL,
  locale text,
  status text NOT NULL,
  payload jsonb NOT NULL,
  attempts integer NOT NULL,
  last_error text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  sent_at timestamptz,
  CONSTRAINT notification_outbox_status CHECK (status IN ('pending', 'sending', 'sent', 'failed')),
  CONSTRAINT notification_outbox_attempts CHECK (attempts >= 0)
);

CREATE INDEX notification_outbox_pending ON notification_outbox (created_at) WHERE status = 'pending';

CREATE TABLE audit_log (
  id uuid PRIMARY KEY,
  actor_id uuid REFERENCES users (id),
  action text NOT NULL,
  city_id text,
  entity text NOT NULL,
  entity_id text NOT NULL,
  detail text,
  created_at timestamptz NOT NULL
);

CREATE INDEX audit_log_created ON audit_log (created_at DESC);
