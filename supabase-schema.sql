-- WorkCalendar Database Schema
-- Run this in Supabase SQL Editor

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  department TEXT,
  role TEXT NOT NULL CHECK (role IN ('boss', 'employee')),
  avatar_initials TEXT,
  color_hex TEXT DEFAULT '#6366f1',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('vacation', 'sick', 'personal')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS work_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  hours NUMERIC(4,1) NOT NULL DEFAULT 8,
  leave_type TEXT CHECK (leave_type IN ('vacation', 'sick', 'personal')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, date)
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_work_hours_employee_date ON work_hours(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_work_hours_date ON work_hours(date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_hours ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user's employee record
CREATE OR REPLACE FUNCTION get_current_employee()
RETURNS employees AS $$
  SELECT * FROM employees WHERE email = auth.email() LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Helper function: is current user a boss?
CREATE OR REPLACE FUNCTION is_boss()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM employees WHERE email = auth.email() AND role = 'boss'
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ---- employees table ----
CREATE POLICY "Boss can view all employees"
  ON employees FOR SELECT
  USING (is_boss());

CREATE POLICY "Employee can view own record"
  ON employees FOR SELECT
  USING (email = auth.email());

CREATE POLICY "Boss can insert employees"
  ON employees FOR INSERT
  WITH CHECK (is_boss());

CREATE POLICY "Boss can update employees"
  ON employees FOR UPDATE
  USING (is_boss());

-- ---- leave_requests table ----
CREATE POLICY "Boss can view all leave requests"
  ON leave_requests FOR SELECT
  USING (is_boss());

CREATE POLICY "Employee can view own leave requests"
  ON leave_requests FOR SELECT
  USING (employee_id = (SELECT id FROM employees WHERE email = auth.email()));

CREATE POLICY "Employee can insert own leave requests"
  ON leave_requests FOR INSERT
  WITH CHECK (employee_id = (SELECT id FROM employees WHERE email = auth.email()));

CREATE POLICY "Boss can update leave requests"
  ON leave_requests FOR UPDATE
  USING (is_boss());

CREATE POLICY "Boss can insert leave requests"
  ON leave_requests FOR INSERT
  WITH CHECK (is_boss());

-- ---- work_hours table ----
CREATE POLICY "Boss can view all work hours"
  ON work_hours FOR SELECT
  USING (is_boss());

CREATE POLICY "Employee can view own work hours"
  ON work_hours FOR SELECT
  USING (employee_id = (SELECT id FROM employees WHERE email = auth.email()));

CREATE POLICY "Boss can insert work hours"
  ON work_hours FOR INSERT
  WITH CHECK (is_boss());

CREATE POLICY "Boss can update work hours"
  ON work_hours FOR UPDATE
  USING (is_boss());

CREATE POLICY "Boss can delete work hours"
  ON work_hours FOR DELETE
  USING (is_boss());

-- ============================================================
-- SEED NOTE
-- ============================================================
-- After running this schema, create a Supabase Auth user for:
--   Email: alex@workcalendar.dev
--   Password: (your choice)
-- Then POST to /api/seed to populate sample data.
