CREATE TABLE cities (
  id text PRIMARY KEY,
  code text NOT NULL,
  name text NOT NULL
);

CREATE TABLE variants (
  id text PRIMARY KEY,
  sku text NOT NULL UNIQUE,
  brand text NOT NULL,
  line text NOT NULL,
  name text NOT NULL,
  flavor text,
  category text NOT NULL,
  nicotine_mg_per_pouch integer,
  nicotine_mg_per_g integer,
  pouches_per_can integer,
  net_weight_g integer,
  format text,
  active boolean NOT NULL,
  preview boolean NOT NULL
);

CREATE TABLE offers (
  variant_id text NOT NULL REFERENCES variants (id),
  city_id text NOT NULL REFERENCES cities (id),
  price_cents integer NOT NULL,
  on_hand integer NOT NULL,
  reserved integer NOT NULL,
  PRIMARY KEY (variant_id, city_id),
  CONSTRAINT offers_on_hand_nonnegative CHECK (on_hand >= 0),
  CONSTRAINT offers_reserved_nonnegative CHECK (reserved >= 0),
  CONSTRAINT offers_reserved_le_on_hand CHECK (reserved <= on_hand),
  CONSTRAINT offers_price_nonnegative CHECK (price_cents >= 0)
);

CREATE TABLE users (
  id uuid PRIMARY KEY,
  telegram_id text NOT NULL UNIQUE,
  username text,
  first_name text,
  last_name text,
  language_code text,
  role text NOT NULL,
  created_at timestamptz NOT NULL,
  CONSTRAINT users_role_known CHECK (role IN ('customer', 'courier', 'city_manager', 'admin', 'superadmin'))
);

CREATE TABLE sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users (id),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE SEQUENCE order_number_seq START WITH 1001;

CREATE TABLE orders (
  id uuid PRIMARY KEY,
  number integer NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users (id),
  city_id text NOT NULL REFERENCES cities (id),
  status text NOT NULL,
  fulfillment text NOT NULL,
  total_cents integer NOT NULL,
  idempotency_key text NOT NULL,
  request_hash text NOT NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CONSTRAINT orders_status_known CHECK (
    status IN ('CREATED', 'CONFIRMED', 'READY', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'FAILED')
  ),
  CONSTRAINT orders_fulfillment_known CHECK (fulfillment IN ('pickup')),
  CONSTRAINT orders_total_nonnegative CHECK (total_cents >= 0),
  CONSTRAINT orders_user_idempotency UNIQUE (user_id, idempotency_key)
);

CREATE INDEX orders_user_created ON orders (user_id, created_at DESC);

CREATE TABLE order_lines (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders (id),
  variant_id text NOT NULL,
  product_name text NOT NULL,
  qty integer NOT NULL,
  unit_cents integer NOT NULL,
  line_cents integer NOT NULL,
  CONSTRAINT order_lines_qty_positive CHECK (qty > 0),
  CONSTRAINT order_lines_money_nonnegative CHECK (unit_cents >= 0 AND line_cents >= 0)
);

CREATE TABLE order_events (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders (id),
  from_status text,
  to_status text NOT NULL,
  actor_id uuid,
  created_at timestamptz NOT NULL
);

CREATE TABLE stock_events (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders (id),
  variant_id text NOT NULL,
  city_id text NOT NULL,
  kind text NOT NULL,
  qty integer NOT NULL,
  created_at timestamptz NOT NULL,
  CONSTRAINT stock_events_kind CHECK (kind IN ('reserve', 'release', 'consume')),
  CONSTRAINT stock_events_qty_positive CHECK (qty > 0)
);
