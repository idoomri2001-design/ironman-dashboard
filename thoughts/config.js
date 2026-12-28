// The two values that connect the site to its private database (Supabase > Project Settings > API keys).
// The publishable key is meant to be public: what guards the texts is the login and the rules in setup.sql.
// Never put the secret / service_role key here.
window.CONFIG = { supabaseUrl: '', supabaseKey: '' };
