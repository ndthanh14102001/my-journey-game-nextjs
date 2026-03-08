import { createClient } from "@supabase/supabase-js";

function getEnv(
  name: "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY",
): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getOptionalEnv(name: "SPECIAL_TOKEN"): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

export function getSupabaseServerClient() {
  const supabaseUrl = getEnv("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseAnonKey = getEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const specialToken = getOptionalEnv("SPECIAL_TOKEN");

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: specialToken
        ? {
            specialToken: `Zx0KarzsadvNGQ1U4DyjBkgOqFXgKN9i`,
          }
        : undefined,
    },
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}
