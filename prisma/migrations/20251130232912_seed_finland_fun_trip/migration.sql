-- Seed Finland Fun trip data with comprehensive itinerary
DO $$
DECLARE
  v_trip_id UUID;
  v_user_id UUID := 'fb9a5183-5a32-4b6a-abb6-05a130a4441f';
  v_day1_id UUID;
  v_day2_id UUID;
  v_day3_id UUID;
  v_day4_id UUID;
  v_day5_id UUID;
  v_day6_id UUID;
  v_day7_id UUID;
  v_activity1_id INT;
  v_activity2_id INT;
  v_activity3_id INT;
  v_activity4_id INT;
  v_activity5_id INT;
  v_activity6_id INT;
  v_activity7_id INT;
  v_activity8_id INT;
  v_budget1_id INT;
  v_budget2_id INT;
  v_budget3_id INT;
  v_budget4_id INT;
BEGIN
  -- Generate UUIDs
  v_trip_id := gen_random_uuid();
  v_day1_id := gen_random_uuid();
  v_day2_id := gen_random_uuid();
  v_day3_id := gen_random_uuid();
  v_day4_id := gen_random_uuid();
  v_day5_id := gen_random_uuid();
  v_day6_id := gen_random_uuid();
  v_day7_id := gen_random_uuid();

  -- Insert Trip
  INSERT INTO "Trip" (
    "id",
    "tripName",
    "startDate",
    "endDate",
    "budgetTotal",
    "currency",
    "createdAt",
    "createdBy"
  )
  VALUES (
    v_trip_id,
    'Finland Fun',
    '2025-12-15T00:00:00.000Z'::timestamp,
    '2025-12-22T00:00:00.000Z'::timestamp,
    3000,
    'SGD',
    NOW(),
    v_user_id
  );

  -- Insert Destinations
  INSERT INTO "TripDestination" ("country", "city", "orderIndex", "tripId")
  VALUES
    ('Finland', 'Helsinki', 1, v_trip_id),
    ('Finland', 'Rovaniemi', 2, v_trip_id);

  -- Insert Itinerary Days
  INSERT INTO "ItineraryDay" ("id", "date", "notes", "tripId")
  VALUES
    (v_day1_id, '2025-12-15T00:00:00.000Z'::timestamp, 'Arrival in Helsinki', v_trip_id),
    (v_day2_id, '2025-12-16T00:00:00.000Z'::timestamp, 'Explore Helsinki city center', v_trip_id),
    (v_day3_id, '2025-12-17T00:00:00.000Z'::timestamp, 'Helsinki museums and culture', v_trip_id),
    (v_day4_id, '2025-12-18T00:00:00.000Z'::timestamp, 'Travel to Rovaniemi', v_trip_id),
    (v_day5_id, '2025-12-19T00:00:00.000Z'::timestamp, 'Santa Claus Village and Arctic activities', v_trip_id),
    (v_day6_id, '2025-12-20T00:00:00.000Z'::timestamp, 'Northern Lights tour', v_trip_id),
    (v_day7_id, '2025-12-21T00:00:00.000Z'::timestamp, 'Return to Helsinki and departure', v_trip_id);

  -- Insert Activities (or get existing ones)
  INSERT INTO "Activity" ("name", "type", "city", "country", "priceEstimate", "indoor", "rating", "description")
  VALUES
    ('Helsinki Cathedral', 'culture', 'Helsinki', 'Finland', 0, false, 4.5, 'Iconic neoclassical cathedral in Senate Square'),
    ('Market Square Food Tour', 'food', 'Helsinki', 'Finland', 35, false, 4.7, 'Experience Finnish cuisine at the famous market'),
    ('Suomenlinna Sea Fortress', 'culture', 'Helsinki', 'Finland', 10, false, 4.6, 'UNESCO World Heritage sea fortress'),
    ('Design District Shopping', 'shopping', 'Helsinki', 'Finland', 50, true, 4.3, 'Explore Finnish design and local boutiques'),
    ('Santa Claus Village', 'event', 'Rovaniemi', 'Finland', 40, true, 4.8, 'Meet Santa Claus and cross the Arctic Circle'),
    ('Husky Safari', 'nature', 'Rovaniemi', 'Finland', 150, false, 4.9, 'Experience Arctic nature with husky sledding'),
    ('Northern Lights Tour', 'nature', 'Rovaniemi', 'Finland', 120, false, 4.7, 'Chase the Aurora Borealis in Lapland'),
    ('Arktikum Museum', 'culture', 'Rovaniemi', 'Finland', 15, true, 4.4, 'Learn about Arctic culture and nature')
  ON CONFLICT DO NOTHING;

  -- Get activity IDs
  SELECT "id" INTO v_activity1_id FROM "Activity" WHERE "name" = 'Helsinki Cathedral' AND "city" = 'Helsinki' LIMIT 1;
  SELECT "id" INTO v_activity2_id FROM "Activity" WHERE "name" = 'Market Square Food Tour' AND "city" = 'Helsinki' LIMIT 1;
  SELECT "id" INTO v_activity3_id FROM "Activity" WHERE "name" = 'Suomenlinna Sea Fortress' AND "city" = 'Helsinki' LIMIT 1;
  SELECT "id" INTO v_activity4_id FROM "Activity" WHERE "name" = 'Design District Shopping' AND "city" = 'Helsinki' LIMIT 1;
  SELECT "id" INTO v_activity5_id FROM "Activity" WHERE "name" = 'Santa Claus Village' AND "city" = 'Rovaniemi' LIMIT 1;
  SELECT "id" INTO v_activity6_id FROM "Activity" WHERE "name" = 'Husky Safari' AND "city" = 'Rovaniemi' LIMIT 1;
  SELECT "id" INTO v_activity7_id FROM "Activity" WHERE "name" = 'Northern Lights Tour' AND "city" = 'Rovaniemi' LIMIT 1;
  SELECT "id" INTO v_activity8_id FROM "Activity" WHERE "name" = 'Arktikum Museum' AND "city" = 'Rovaniemi' LIMIT 1;

  -- Insert Itinerary Activities
  INSERT INTO "ItineraryActivity" ("activityId", "dayId", "startTime", "endTime", "cost", "customNotes")
  VALUES
    -- Day 2: Helsinki exploration
    (v_activity1_id, v_day2_id, '2025-12-16T10:00:00.000Z'::timestamp, '2025-12-16T11:30:00.000Z'::timestamp, 0, 'Free entry, arrive early'),
    (v_activity2_id, v_day2_id, '2025-12-16T12:00:00.000Z'::timestamp, '2025-12-16T14:00:00.000Z'::timestamp, 35, 'Try salmon soup and cinnamon buns'),
    -- Day 3: Culture day
    (v_activity3_id, v_day3_id, '2025-12-17T10:00:00.000Z'::timestamp, '2025-12-17T15:00:00.000Z'::timestamp, 10, 'Take ferry from Market Square'),
    (v_activity4_id, v_day3_id, '2025-12-17T16:00:00.000Z'::timestamp, '2025-12-17T18:00:00.000Z'::timestamp, 50, 'Visit Marimekko and Iittala stores'),
    -- Day 5: Santa and Arctic
    (v_activity5_id, v_day5_id, '2025-12-19T10:00:00.000Z'::timestamp, '2025-12-19T14:00:00.000Z'::timestamp, 40, 'Mail postcards from Santa''s Post Office'),
    (v_activity6_id, v_day5_id, '2025-12-19T15:00:00.000Z'::timestamp, '2025-12-19T18:00:00.000Z'::timestamp, 150, 'Wear warm clothes provided'),
    -- Day 6: Northern Lights
    (v_activity7_id, v_day6_id, '2025-12-20T20:00:00.000Z'::timestamp, '2025-12-20T23:30:00.000Z'::timestamp, 120, 'Best time for Aurora viewing'),
    (v_activity8_id, v_day6_id, '2025-12-20T10:00:00.000Z'::timestamp, '2025-12-20T12:00:00.000Z'::timestamp, 15, 'Great introduction to Lapland');

  -- Insert Budget Categories
  INSERT INTO "BudgetCategory" ("categoryName", "allocatedAmount", "tripId")
  VALUES
    ('food', 600, v_trip_id),
    ('activities', 800, v_trip_id),
    ('transport', 400, v_trip_id),
    ('stay', 1200, v_trip_id);

  -- Get budget category IDs
  SELECT "id" INTO v_budget1_id FROM "BudgetCategory" WHERE "categoryName" = 'food' AND "tripId" = v_trip_id LIMIT 1;
  SELECT "id" INTO v_budget2_id FROM "BudgetCategory" WHERE "categoryName" = 'activities' AND "tripId" = v_trip_id LIMIT 1;
  SELECT "id" INTO v_budget3_id FROM "BudgetCategory" WHERE "categoryName" = 'transport' AND "tripId" = v_trip_id LIMIT 1;
  SELECT "id" INTO v_budget4_id FROM "BudgetCategory" WHERE "categoryName" = 'stay' AND "tripId" = v_trip_id LIMIT 1;

  -- Insert Sample Expenses
  INSERT INTO "Expense" ("categoryId", "tripId", "description", "amount", "date")
  VALUES
    (v_budget2_id, v_trip_id, 'Santa Claus Village entry', 40, '2025-12-19T12:00:00.000Z'::timestamp),
    (v_budget2_id, v_trip_id, 'Husky Safari booking', 150, '2025-12-19T15:00:00.000Z'::timestamp),
    (v_budget2_id, v_trip_id, 'Northern Lights tour', 120, '2025-12-20T20:00:00.000Z'::timestamp),
    (v_budget1_id, v_trip_id, 'Market Square lunch', 35, '2025-12-16T13:00:00.000Z'::timestamp),
    (v_budget4_id, v_trip_id, 'Hotel Helsinki (3 nights)', 450, '2025-12-15T00:00:00.000Z'::timestamp),
    (v_budget4_id, v_trip_id, 'Hotel Rovaniemi (3 nights)', 380, '2025-12-18T00:00:00.000Z'::timestamp);

  -- Insert Weather Data for destinations
  INSERT INTO "AnalyticsEvent" ("eventType", "eventData", "tripId", "userId", "createdAt")
  VALUES
    ('weather', 
     '{"city":"Helsinki","country":"Finland","temperature":2,"feelsLike":-1,"condition":"Overcast","humidity":85,"windSpeed":15,"icon":"☁️","forecast":[{"date":"2025-12-15","tempMax":3,"tempMin":0,"condition":"Cloudy"},{"date":"2025-12-16","tempMax":2,"tempMin":-1,"condition":"Light Snow"},{"date":"2025-12-17","tempMax":1,"tempMin":-2,"condition":"Partly Cloudy"}]}'::jsonb,
     v_trip_id, v_user_id, NOW()),
    ('weather', 
     '{"city":"Rovaniemi","country":"Finland","temperature":-8,"feelsLike":-15,"condition":"Clear Sky","humidity":90,"windSpeed":8,"icon":"❄️","forecast":[{"date":"2025-12-18","tempMax":-5,"tempMin":-12,"condition":"Clear"},{"date":"2025-12-19","tempMax":-7,"tempMin":-14,"condition":"Mostly Clear"},{"date":"2025-12-20","tempMax":-6,"tempMin":-13,"condition":"Clear - Good for Northern Lights"}]}'::jsonb,
     v_trip_id, v_user_id, NOW());

  RAISE NOTICE 'Finland Fun trip fully populated with ID: %', v_trip_id;
END $$;
