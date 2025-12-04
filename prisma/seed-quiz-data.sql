-- Seed data for Personality Quiz
-- Run this SQL directly in your Neon PostgreSQL database

-- ============================================
-- 1. SEED PERSONAS (8 personas)
-- ============================================

INSERT INTO "Persona" (id, name, archetype, description, traits, "createdAt", "updatedAt")
VALUES
  (
    gen_random_uuid(),
    'The Explorer',
    'explorer',
    'You thrive on adventure and discovery. New destinations, outdoor activities, and off-the-beaten-path experiences fuel your wanderlust. You''re always ready for the next challenge and love pushing your boundaries.',
    '["Adventurous", "Nature-loving", "Curious", "Active", "Independent"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Relaxer',
    'relaxer',
    'Travel is your escape from the daily grind. You prefer slow-paced trips with plenty of downtime, beautiful scenery, and opportunities to unwind. Quality over quantity is your motto.',
    '["Calm", "Reflective", "Comfort-seeking", "Nature-appreciating", "Mindful"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Culture Seeker',
    'culture_seeker',
    'Museums, historical sites, local traditions, and authentic cultural experiences are what make travel meaningful for you. You love learning about different ways of life and connecting with local communities.',
    '["Curious", "Intellectual", "Open-minded", "Respectful", "Story-seeking"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Foodie',
    'foodie',
    'Food is the heart of your travel experience. You plan trips around restaurants, food markets, cooking classes, and local specialties. Every meal is an adventure, and you''re always hunting for the next great dish.',
    '["Culinary-curious", "Adventurous", "Social", "Detail-oriented", "Passionate"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Budget Traveler',
    'budget_traveler',
    'You''re a master at maximizing experiences while minimizing costs. You find creative ways to travel more for less, prioritize value, and love the challenge of budget-friendly adventures.',
    '["Resourceful", "Practical", "Flexible", "Value-conscious", "Strategic"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Night Owl',
    'night_owl',
    'The city comes alive for you after dark. Nightlife, late-night dining, evening entertainment, and vibrant night scenes are where you feel most energized. You''re all about experiencing destinations when the sun goes down.',
    '["Social", "Energetic", "Urban-loving", "Spontaneous", "Entertainment-seeking"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Shopaholic',
    'shopaholic',
    'Shopping and discovering unique local products, crafts, and souvenirs is a highlight of your travels. You love exploring markets, boutiques, and finding that perfect item that tells a story.',
    '["Detail-oriented", "Aesthetic-appreciating", "Collector", "Style-conscious", "Local-supporting"]'::jsonb,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'The Balanced Traveler',
    'balanced',
    'You enjoy a bit of everything - adventure, culture, relaxation, food, and shopping. You adapt your travel style to each destination and appreciate diverse experiences. Versatility is your strength.',
    '["Flexible", "Open-minded", "Well-rounded", "Adaptable", "Curious"]'::jsonb,
    NOW(),
    NOW()
  );

-- ============================================
-- 2. SEED QUIZ QUESTIONS (18 questions)
-- ============================================

INSERT INTO "QuizQuestion" (id, "questionText", "questionType", category, "orderIndex", options, weight, "createdAt", "updatedAt")
VALUES
  -- Adventurer Questions
  (
    gen_random_uuid(),
    'When planning a trip, what excites you most?',
    'multiple_choice',
    'adventurer',
    1,
    '["Exploring remote, off-the-beaten-path destinations", "Trying extreme sports or adventure activities", "Visiting popular tourist attractions", "Relaxing at a comfortable resort"]'::jsonb,
    1.5,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'How do you feel about trying new activities you''ve never done before?',
    'scale',
    'adventurer',
    2,
    NULL,
    1.0,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'Would you go on a multi-day hiking or camping trip?',
    'yes_no',
    'adventurer',
    3,
    NULL,
    1.2,
    NOW(),
    NOW()
  ),

  -- Foodie Questions
  (
    gen_random_uuid(),
    'How important is trying local cuisine when you travel?',
    'scale',
    'foodie',
    4,
    NULL,
    1.5,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'What''s your ideal food experience while traveling?',
    'multiple_choice',
    'foodie',
    5,
    '["Street food and local markets", "Fine dining and Michelin-starred restaurants", "Cooking classes and food tours", "I''m not particularly food-focused"]'::jsonb,
    1.3,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'Do you plan your trips around food destinations?',
    'yes_no',
    'foodie',
    6,
    NULL,
    1.0,
    NOW(),
    NOW()
  ),

  -- Culture Questions
  (
    gen_random_uuid(),
    'How much time do you typically spend in museums and historical sites?',
    'scale',
    'culture',
    7,
    NULL,
    1.4,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'What cultural experiences interest you most?',
    'multiple_choice',
    'culture',
    8,
    '["Museums, galleries, and historical monuments", "Local festivals and traditional ceremonies", "Learning about local customs and traditions", "I prefer other types of experiences"]'::jsonb,
    1.2,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'Do you enjoy learning about the history and culture of places you visit?',
    'yes_no',
    'culture',
    9,
    NULL,
    1.0,
    NOW(),
    NOW()
  ),

  -- Night Owl Questions
  (
    gen_random_uuid(),
    'How important is nightlife and evening entertainment to your travel experience?',
    'scale',
    'nightOwl',
    10,
    NULL,
    1.3,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'What time do you typically prefer to have dinner while traveling?',
    'multiple_choice',
    'nightOwl',
    11,
    '["Late evening (8 PM or later)", "Early evening (6-7 PM)", "Anytime, I''m flexible", "I prefer early dinners"]'::jsonb,
    1.0,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'Do you enjoy exploring cities at night?',
    'yes_no',
    'nightOwl',
    12,
    NULL,
    1.1,
    NOW(),
    NOW()
  ),

  -- Nature Questions
  (
    gen_random_uuid(),
    'How much do you enjoy spending time in nature (parks, beaches, mountains)?',
    'scale',
    'nature',
    13,
    NULL,
    1.4,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'What type of natural setting appeals to you most?',
    'multiple_choice',
    'nature',
    14,
    '["Mountains and hiking trails", "Beaches and coastal areas", "Forests and national parks", "I prefer urban environments"]'::jsonb,
    1.2,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'Would you choose a nature-focused trip over a city break?',
    'yes_no',
    'nature',
    15,
    NULL,
    1.0,
    NOW(),
    NOW()
  ),

  -- Shopaholic Questions
  (
    gen_random_uuid(),
    'How much time do you spend shopping for souvenirs and local products?',
    'scale',
    'shopaholic',
    16,
    NULL,
    1.3,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'What do you enjoy shopping for most while traveling?',
    'multiple_choice',
    'shopaholic',
    17,
    '["Unique local crafts and artisanal products", "Fashion and designer items", "Local food products and spices", "I don''t shop much while traveling"]'::jsonb,
    1.1,
    NOW(),
    NOW()
  ),

  -- Budget Questions
  (
    gen_random_uuid(),
    'How important is staying within a budget when traveling?',
    'scale',
    'budget',
    18,
    NULL,
    1.5,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'What''s your approach to travel spending?',
    'multiple_choice',
    'budget',
    19,
    '["I''m very budget-conscious and look for deals", "I spend moderately and look for value", "I''m willing to splurge on experiences", "Budget isn''t a major concern"]'::jsonb,
    1.4,
    NOW(),
    NOW()
  ),

  -- Trip Pace Questions
  (
    gen_random_uuid(),
    'What''s your ideal trip pace?',
    'multiple_choice',
    'tripPace',
    20,
    '["Slow and relaxed - plenty of downtime", "Balanced - mix of activities and rest", "Packed - maximize every moment"]'::jsonb,
    2.0,
    NOW(),
    NOW()
  ),
  (
    gen_random_uuid(),
    'How many activities do you prefer per day?',
    'scale',
    'tripPace',
    21,
    NULL,
    1.5,
    NOW(),
    NOW()
  );

-- Note: Scale questions use 1-5 scale (1 = Not at all, 5 = Extremely)
-- Yes/No questions: "yes" or "no"
-- Multiple choice: Use the exact option text from the options array

