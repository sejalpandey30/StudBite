-- StudBite Seed Data (Illustrative Prototype Data)

INSERT INTO colleges (id, name, short_name, domain, city) VALUES
  ('11111111-1111-1111-1111-111111111111', 'National Institute of Technology Campus', 'NIT Campus', 'nitcampus.edu.in', 'Bengaluru')
ON CONFLICT (domain) DO NOTHING;

INSERT INTO campus_zones (id, college_id, name, zone_type, pickup_note, adjacent_zone_ids) VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111111', 'Hostel Zone A (Block 1–3)', 'hostel', 'Main Porch Guard Desk', ARRAY['22222222-2222-2222-2222-222222222202']::UUID[]),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111111', 'Hostel Zone B (Block 4–6)', 'hostel', 'Night Canteen Gate', ARRAY['22222222-2222-2222-2222-222222222201']::UUID[]),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111111', 'Girls Hostel North', 'hostel', 'North Gate Security', ARRAY['22222222-2222-2222-2222-222222222204']::UUID[]),
  ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111111', 'Central Academic Library', 'academic', 'East Courtyard Steps', ARRAY['22222222-2222-2222-2222-222222222201']::UUID[])
ON CONFLICT DO NOTHING;

INSERT INTO restaurants (id, name, cuisine_tags, rating, avg_delivery_fee, platform_fee, packaging_fee, min_order_for_free_delivery, supports_group_pooling, eta_minutes, image_url, data_source) VALUES
  ('rest-spice-courtyard', 'Spice Courtyard Kitchen', ARRAY['north_indian', 'thali', 'biryani', 'comfort'], 4.5, 29, 6, 10, 399, true, 26, '/images/dish-veg-thali.jpg', 'simulated_prototype'),
  ('rest-biryani-atelier', 'Deccan Biryani House', ARRAY['biryani', 'hyderabadi', 'spicy', 'rice_bowl'], 4.6, 35, 6, 12, 449, true, 28, '/images/dish-veg-biryani.svg', 'simulated_prototype'),
  ('rest-bowl-lab', 'GreenBowl & Protein Co.', ARRAY['healthy', 'high_protein', 'rice_bowl', 'paneer'], 4.4, 24, 6, 8, 299, true, 22, '/images/dish-paneer-bowl.jpg', 'simulated_prototype'),
  ('rest-dosa-express', 'Udupi Tiffin & Dosa', ARRAY['south_indian', 'budget', 'light', 'veg'], 4.3, 20, 5, 8, 249, true, 19, '/images/dish-masala-dosa.svg', 'simulated_prototype')
ON CONFLICT (id) DO NOTHING;

INSERT INTO menu_cache (id, restaurant_id, item_name, description, category, meal_period, dietary_type, base_price, portion_size_label, portion_score, rating, tags, eligible_discount, image_url, data_source) VALUES
  ('menu-veg-thali', 'rest-spice-courtyard', 'Student Veg Deluxe Thali', 'Dal tadka, paneer sabzi, 3 rotis, jeera rice, raita & gulab jamun', 'Thali', 'dinner', 'veg', 112, 'Large (620g)', 92, 4.6, ARRAY['north_indian', 'filling', 'thali', 'value'], 10, '/images/dish-veg-thali.jpg', 'simulated_prototype'),
  ('menu-paneer-bowl', 'rest-bowl-lab', 'Smoky Paneer Rice Bowl', 'Charred paneer, herbed brown rice, makhani drizzle & roasted veggies', 'Bowls', 'dinner', 'veg', 118, 'Generous (480g)', 82, 4.5, ARRAY['paneer', 'high_protein', 'rice_bowl'], 8, '/images/dish-paneer-bowl.jpg', 'simulated_prototype'),
  ('menu-veg-biryani', 'rest-biryani-atelier', 'Subz Dum Biryani Mini Combo', 'Fragrant basmati dum biryani with mirchi ka salan & cooling raita', 'Biryani', 'dinner', 'veg', 124, 'Medium-Large (520g)', 85, 4.5, ARRAY['biryani', 'spicy', 'rice_bowl'], 12, '/images/dish-veg-biryani.svg', 'simulated_prototype'),
  ('menu-chicken-biryani', 'rest-biryani-atelier', 'Hyderabadi Chicken Dum Biryani', 'Classic bone-in chicken dum biryani with double masala & raita', 'Biryani', 'dinner', 'non_veg', 168, 'Large (600g)', 91, 4.7, ARRAY['biryani', 'spicy', 'high_protein'], 15, '/images/dish-chicken-biryani.svg', 'simulated_prototype'),
  ('menu-masala-dosa', 'rest-dosa-express', 'Ghee Roast Masala Dosa Combo', 'Crisp ghee dosa, 2 idlis, sambar & 3 chutneys', 'South Indian', 'dinner', 'veg', 98, 'Medium (400g)', 74, 4.4, ARRAY['south_indian', 'budget', 'light'], 5, '/images/dish-masala-dosa.svg', 'simulated_prototype'),
  ('menu-paneer-thali-lunch', 'rest-spice-courtyard', 'Hostel Special Kadai Paneer Meal', 'Kadai paneer, 2 parathas & pulao', 'Combos', 'lunch', 'veg', 139, 'Large (550g)', 86, 4.5, ARRAY['north_indian', 'paneer', 'filling'], 10, '/images/dish-kadai-paneer.jpg', 'simulated_prototype')
ON CONFLICT (id) DO NOTHING;
