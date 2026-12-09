import { createClient } from "@supabase/supabase-js";

type Database = {
  public: {
    Tables: {
      quizquestions: {
        Row: {
          id: number;
          question: string;
          category: string;
          difficulty: string;
          options: string[];
          answerIndex: number;
          created_at: string;
        };
        Insert: {
          id?: number;
          question: string;
          category: string;
          difficulty: string;
          options: string[];
          answerIndex: number;
          created_at?: string;
        };
        Update: {
          id?: number;
          question?: string;
          category?: string;
          difficulty?: string;
          options?: string[];
          answerIndex?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      // Players: one row per customer, matched by their MSISDN
      quizusers: {
        Row: {
          id: number;
          msisdn: number; // numeric column in Supabase
          name: string;
          points: number;
          streak: number;
          created_at: string;
          last_date_played: string | null; // "YYYY-MM-DD" (Malaysia date) of their last completed quiz; null = never
          is_Dev: boolean; // true if this is a developer account (for testing)
        };
        Insert: {
          id?: number;
          msisdn: number;
          name: string;
          points?: number; // defaults to 0 in Supabase
          streak?: number; // defaults to 0 in Supabase
          created_at?: string;
          last_date_played?: string | null; // null (never played) by default
          is_Dev?: boolean; // false by default
        };
        Update: {
          id?: number;
          msisdn?: number;
          name?: string;
          points?: number;
          streak?: number;
          created_at?: string;
          last_date_played?: string | null;
          is_Dev?: boolean;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let client: ReturnType<typeof createClient<Database>> | undefined;

export function getSupabaseClient() {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.",
    );
  }

  client = createClient<Database>(url, publishableKey);
  return client;
}
