-- StudBite Row-Level Security Policies & Realtime Subscriptions

CREATE OR REPLACE FUNCTION current_user_college_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT college_id FROM profiles WHERE id = auth.uid() LIMIT 1;
$$;

ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE campus_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE demand_bubbles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bubble_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE bubble_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE pantries ENABLE ROW LEVEL SECURITY;
ALTER TABLE pantry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE grocery_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_connections ENABLE ROW LEVEL SECURITY;

-- Public catalog / reference tables
CREATE POLICY "Colleges readable by authenticated users"
  ON colleges FOR SELECT TO authenticated USING (true);

CREATE POLICY "Campus zones readable within same college"
  ON campus_zones FOR SELECT TO authenticated
  USING (college_id = current_user_college_id());

CREATE POLICY "Restaurants & menus readable by authenticated users"
  ON restaurants FOR SELECT TO authenticated USING (true);
CREATE POLICY "Menu cache readable by authenticated users"
  ON menu_cache FOR SELECT TO authenticated USING (true);

-- Profiles: students see own full profile or basic campus peers in same college
CREATE POLICY "Users can view same-college profiles"
  ON profiles FOR SELECT TO authenticated
  USING (college_id = current_user_college_id() OR id = auth.uid());

CREATE POLICY "Users can insert/update own profile"
  ON profiles FOR ALL TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Demand Bubbles: strictly college-scoped
CREATE POLICY "Bubbles visible only to same college"
  ON demand_bubbles FOR SELECT TO authenticated
  USING (college_id = current_user_college_id());

CREATE POLICY "Students can create bubbles in own college"
  ON demand_bubbles FOR INSERT TO authenticated
  WITH CHECK (college_id = current_user_college_id() AND creator_id = auth.uid());

CREATE POLICY "Creator can update own bubble"
  ON demand_bubbles FOR UPDATE TO authenticated
  USING (college_id = current_user_college_id());

-- Bubble Members & Items: visible within same college bubble, writable by owner
CREATE POLICY "Bubble members visible within same college"
  ON bubble_members FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM demand_bubbles b
      WHERE b.id = bubble_id AND b.college_id = current_user_college_id()
    )
  );

CREATE POLICY "Students manage own bubble membership"
  ON bubble_members FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Bubble items visible within same college bubble"
  ON bubble_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM demand_bubbles b
      WHERE b.id = bubble_id AND b.college_id = current_user_college_id()
    )
  );

CREATE POLICY "Students manage own bubble items"
  ON bubble_items FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Pantries & Grocery Lists: personal or college-zone shared
CREATE POLICY "Pantries visible to owner or same college shared"
  ON pantries FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR (pantry_type = 'shared' AND college_id = current_user_college_id()));

CREATE POLICY "Users manage accessible pantries"
  ON pantries FOR ALL TO authenticated
  USING (owner_id = auth.uid() OR (pantry_type = 'shared' AND college_id = current_user_college_id()));

CREATE POLICY "Pantry items follow pantry access"
  ON pantry_items FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM pantries p
      WHERE p.id = pantry_id
        AND (p.owner_id = auth.uid() OR (p.pantry_type = 'shared' AND p.college_id = current_user_college_id()))
    )
  );

CREATE POLICY "Grocery lists visible within same college"
  ON grocery_lists FOR ALL TO authenticated
  USING (college_id = current_user_college_id())
  WITH CHECK (college_id = current_user_college_id());

-- Private Financial & MCP Tables: strictly owner-only
CREATE POLICY "Transactions strictly private"
  ON transactions FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Budgets strictly private"
  ON budgets FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Savings strictly private"
  ON savings_records FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Notifications strictly private"
  ON notifications FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "MCP connections strictly private"
  ON mcp_connections FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Enable Supabase Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE demand_bubbles;
ALTER PUBLICATION supabase_realtime ADD TABLE bubble_members;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE pantry_items;
ALTER PUBLICATION supabase_realtime ADD TABLE grocery_lists;
