// Public server address + public (anon) key. Both are meant to be in the app (every phone gets them),
// so we keep a built-in copy. That way an update can never ship without them, even when
// `eas update --environment preview` ignores the laptop's .env file.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://jbenotupawglvkufjkni.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpiZW5vdHVwYXdnbHZrdWZqa25pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg5MjcwMjksImV4cCI6MjEwNDUwMzAyOX0.RhA3wh_lUyeITD88gGuNWNl7wblhGNtMKZR2RbXTMWQ';
