// The one connection to Supabase that the whole app shares.
//
// The address and key come from .env.local (see .env.example). Vite only
// hands variables starting with VITE_ to browser code. The key is the
// public anon key, which is safe in the browser: what it may do is limited
// by the Row Level Security rules in supabase/schema.sql.
//
// When the two values are missing, supabase is null, and the log in popup
// says that the cloud is not set up instead of failing with an error.

import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY

const supabase = url && key ? createClient(url, key) : null

export default supabase
