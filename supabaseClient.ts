
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kpxxteygezxbcckexsdu.supabase.co';
const supabaseKey = 'sb_publishable_5wB8sLXBHuyEMvmkCh6CTQ_4yhAqs4_';

export const supabase = createClient(supabaseUrl, supabaseKey);

/* 
  SQL TO EXECUTE IN SUPABASE SQL EDITOR:
  
  CREATE TABLE leaderboard (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    player_name TEXT NOT NULL,
    attempts INTEGER NOT NULL,
    time_taken_seconds FLOAT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Add an index for performance on leaderboard retrieval
  CREATE INDEX idx_leaderboard_score ON leaderboard (attempts ASC, time_taken_seconds ASC);

  -- Optional: Enable RLS (Row Level Security)
  ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;
  
  -- Allow anyone to read
  CREATE POLICY "Public Read Access" ON leaderboard FOR SELECT USING (true);
  
  -- Allow anyone to insert
  CREATE POLICY "Public Insert Access" ON leaderboard FOR INSERT WITH CHECK (true);
*/
