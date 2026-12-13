-- Helper for scheduled expiry of stale demand bubbles + default shared pantry seed

CREATE OR REPLACE FUNCTION expire_stale_bubbles()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE demand_bubbles
  SET status = 'expired'
  WHERE status IN ('open', 'threshold_met')
    AND expires_at < NOW();

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

-- Seed default shared pantry for Hostel Zone A if none exists
INSERT INTO pantries (id, college_id, campus_zone_id, name, pantry_type)
VALUES (
  '33333333-3333-3333-3333-333333333301',
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222201',
  'Hostel Zone A Shared Pantry',
  'shared'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO pantry_items (pantry_id, item_name, category, quantity, unit, low_stock_threshold, estimated_unit_cost, shared_with_count)
SELECT '33333333-3333-3333-3333-333333333301', 'Toned Milk (500ml)', 'Dairy', 0.5, 'L', 1, 28, 3
WHERE NOT EXISTS (
  SELECT 1 FROM pantry_items WHERE pantry_id = '33333333-3333-3333-3333-333333333301'
);
