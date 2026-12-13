-- StudBite (CampusBite) Initial Database Schema
-- Enables UUID generation and defines all 15+ core modules tables.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Colleges
CREATE TABLE IF NOT EXISTS colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Campus Zones (hostels, blocks, pickup points)
CREATE TABLE IF NOT EXISTS campus_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  zone_type TEXT NOT NULL CHECK (zone_type IN ('hostel', 'academic', 'gate', 'common')),
  pickup_note TEXT,
  adjacent_zone_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Student Profiles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY,
  college_id UUID NOT NULL REFERENCES colleges(id),
  campus_zone_id UUID REFERENCES campus_zones(id),
  full_name TEXT NOT NULL,
  college_email TEXT NOT NULL UNIQUE,
  email_verified BOOLEAN DEFAULT FALSE,
  dietary_preferences TEXT[] DEFAULT '{}',
  taste_tags TEXT[] DEFAULT '{}',
  default_hunger_level TEXT DEFAULT 'medium' CHECK (default_hunger_level IN ('low', 'medium', 'high')),
  role TEXT DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Restaurants
CREATE TABLE IF NOT EXISTS restaurants (
  id TEXT PRIMARY KEY,
  external_swiggy_id TEXT,
  name TEXT NOT NULL,
  cuisine_tags TEXT[] DEFAULT '{}',
  rating NUMERIC(2,1) DEFAULT 4.2,
  avg_delivery_fee NUMERIC(10,2) DEFAULT 35,
  platform_fee NUMERIC(10,2) DEFAULT 6,
  packaging_fee NUMERIC(10,2) DEFAULT 10,
  min_order_for_free_delivery NUMERIC(10,2) DEFAULT 399,
  supports_group_pooling BOOLEAN DEFAULT TRUE,
  eta_minutes INTEGER DEFAULT 30,
  image_url TEXT,
  data_source TEXT DEFAULT 'simulated_prototype' CHECK (data_source IN ('live_mcp', 'simulated_prototype')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Menu Cache
CREATE TABLE IF NOT EXISTS menu_cache (
  id TEXT PRIMARY KEY,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  meal_period TEXT NOT NULL CHECK (meal_period IN ('breakfast', 'lunch', 'snacks', 'dinner', 'late_night')),
  dietary_type TEXT NOT NULL CHECK (dietary_type IN ('veg', 'non_veg', 'vegan', 'jain', 'egg')),
  base_price NUMERIC(10,2) NOT NULL,
  portion_size_label TEXT DEFAULT 'Regular',
  portion_score INTEGER DEFAULT 70 CHECK (portion_score BETWEEN 0 AND 100),
  rating NUMERIC(2,1) DEFAULT 4.2,
  tags TEXT[] DEFAULT '{}',
  eligible_discount NUMERIC(10,2) DEFAULT 0,
  image_url TEXT,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '12 hours'),
  data_source TEXT DEFAULT 'simulated_prototype' CHECK (data_source IN ('live_mcp', 'simulated_prototype'))
);

-- 6. Demand Bubbles
CREATE TABLE IF NOT EXISTS demand_bubbles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  creator_id UUID REFERENCES profiles(id),
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id),
  campus_zone_id UUID REFERENCES campus_zones(id),
  meal_period TEXT NOT NULL CHECK (meal_period IN ('breakfast', 'lunch', 'snacks', 'dinner', 'late_night')),
  title TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'threshold_met', 'ordering', 'completed', 'expired')),
  is_anonymous_signal BOOLEAN DEFAULT FALSE,
  min_threshold INTEGER DEFAULT 2,
  target_members INTEGER DEFAULT 4,
  current_members INTEGER DEFAULT 1,
  total_food_value NUMERIC(10,2) DEFAULT 0,
  estimated_per_person_fee_drop NUMERIC(10,2) DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Bubble Members
CREATE TABLE IF NOT EXISTS bubble_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bubble_id UUID NOT NULL REFERENCES demand_bubbles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  display_alias TEXT,
  individual_budget NUMERIC(10,2),
  selected_items JSONB DEFAULT '[]',
  status TEXT DEFAULT 'interested' CHECK (status IN ('interested', 'committed', 'ordered_independently', 'left')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (bubble_id, user_id)
);

-- 8. Bubble Items (normalized per-student items for querying & totals)
CREATE TABLE IF NOT EXISTS bubble_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bubble_id UUID NOT NULL REFERENCES demand_bubbles(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES bubble_members(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  menu_item_id TEXT REFERENCES menu_cache(id),
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Pantries (Personal & Shared Hostel/Roommate Pantries)
CREATE TABLE IF NOT EXISTS pantries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  campus_zone_id UUID REFERENCES campus_zones(id),
  name TEXT NOT NULL,
  pantry_type TEXT NOT NULL CHECK (pantry_type IN ('personal', 'shared')),
  owner_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Pantry Items
CREATE TABLE IF NOT EXISTS pantry_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pantry_id UUID NOT NULL REFERENCES pantries(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  category TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'unit',
  low_stock_threshold NUMERIC(10,2) DEFAULT 1,
  estimated_unit_cost NUMERIC(10,2) DEFAULT 40,
  shared_with_count INTEGER DEFAULT 1,
  last_updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Shared Grocery Lists (Instamart Demand Coordination)
CREATE TABLE IF NOT EXISTS grocery_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pantry_id UUID REFERENCES pantries(id) ON DELETE CASCADE,
  college_id UUID NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  campus_zone_id UUID REFERENCES campus_zones(id),
  requested_by UUID REFERENCES profiles(id),
  requester_name TEXT NOT NULL,
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  estimated_price NUMERIC(10,2) NOT NULL,
  swiggy_product_id TEXT,
  coordinated_window_end TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'coordinated', 'ordered_independently')),
  data_source TEXT DEFAULT 'simulated_prototype' CHECK (data_source IN ('live_mcp', 'simulated_prototype')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Transactions (MoneyMap Ledger — Strictly Private per Student)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  college_id UUID NOT NULL REFERENCES colleges(id),
  order_type TEXT NOT NULL CHECK (order_type IN ('food', 'grocery')),
  order_mode TEXT NOT NULL CHECK (order_mode IN ('individual', 'group')),
  restaurant_or_store TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  fee_amount NUMERIC(10,2) DEFAULT 0,
  bubble_id UUID REFERENCES demand_bubbles(id),
  notes TEXT,
  data_source TEXT DEFAULT 'manual' CHECK (data_source IN ('manual', 'campusbite', 'swiggy_mcp')),
  occurred_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Budgets
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  daily_limit NUMERIC(10,2) DEFAULT 220,
  weekly_limit NUMERIC(10,2) DEFAULT 1400,
  monthly_limit NUMERIC(10,2) DEFAULT 5500,
  alert_threshold_pct INTEGER DEFAULT 80,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('bubble_match', 'threshold_met', 'pantry_low', 'budget_alert', 'pantry_coordination')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_url TEXT,
  metadata JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Savings Records (Verified vs Estimated Separated)
CREATE TABLE IF NOT EXISTS savings_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bubble_id UUID REFERENCES demand_bubbles(id),
  transaction_id UUID REFERENCES transactions(id),
  savings_type TEXT NOT NULL CHECK (savings_type IN ('verified', 'estimated')),
  amount NUMERIC(10,2) NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Swiggy MCP OAuth Connections (Server-managed)
CREATE TABLE IF NOT EXISTS mcp_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('swiggy_food', 'swiggy_instamart', 'swiggy_dineout')),
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  expires_at TIMESTAMPTZ,
  status TEXT DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'expired')),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_bubbles_college_status ON demand_bubbles(college_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_transactions_user_occurred ON transactions(user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
