import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dncbxzlwsreyulxifvhr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRuY2J4emx3c3JleXVseGlmdmhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxMzM5MDYsImV4cCI6MjA5MjcwOTkwNn0.wjo1Cm_CPzklg25fM6pgLfG0qAt4yJ4gV9kGO7W3TfM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
