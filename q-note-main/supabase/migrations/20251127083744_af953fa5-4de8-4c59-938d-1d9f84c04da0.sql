-- Set REPLICA IDENTITY FULL on surah_notes table to ensure complete row data
-- is sent with UPDATE and DELETE events for real-time subscriptions
ALTER TABLE surah_notes REPLICA IDENTITY FULL;