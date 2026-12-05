-- Reference PostgreSQL schema (the demo itself runs on data/db.json). Use it to migrate to a real database.
CREATE TABLE organizations(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'free', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE users(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id), name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT CHECK (role IN ('admin','employee','viewer')), created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE customers(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id), name TEXT, email TEXT, city TEXT, last_purchase TIMESTAMPTZ);
CREATE TABLE products(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id), name TEXT, category TEXT, price NUMERIC(10,2), rating NUMERIC(2,1), stock INT, return_rate NUMERIC(4,1));
CREATE TABLE payments(id TEXT PRIMARY KEY, org_id UUID REFERENCES organizations(id), customer TEXT, product TEXT, method TEXT, amount NUMERIC(10,2), status TEXT CHECK (status IN ('SUCCESS','FAILED')), reason TEXT, created_at TIMESTAMPTZ);
CREATE TABLE executions(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id), user_id UUID REFERENCES users(id), request_text TEXT, intent TEXT, status TEXT, advice TEXT, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE action_logs(id BIGSERIAL PRIMARY KEY, execution_id UUID REFERENCES executions(id), action TEXT, status TEXT, message TEXT, verified BOOLEAN, duration_ms INT, created_at TIMESTAMPTZ DEFAULT now());
CREATE INDEX ON payments(org_id, created_at); CREATE INDEX ON payments(org_id, status); CREATE INDEX ON executions(org_id, created_at DESC);
CREATE TABLE payment_methods(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id), type TEXT, label TEXT, expiry TEXT); -- never store full card numbers or CVV
CREATE TABLE invoices(id TEXT PRIMARY KEY, org_id UUID REFERENCES organizations(id), plan TEXT, amount NUMERIC(10,2), method TEXT, status TEXT, created_at TIMESTAMPTZ DEFAULT now());
