import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Supabaseクライアントの初期化
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// データベース型定義
export interface Database {
  public: {
    Tables: {
      recordings: {
        Row: {
          id: string;
          user_id: string;
          created_at: string;
          duration: number;
          average_pitch: number | null;
          average_f1: number | null;
          average_f2: number | null;
          goal_id: string | null;
          audio_url: string;
        };
        Insert: Omit<Database['public']['Tables']['recordings']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['recordings']['Insert']>;
      };
      progress: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          session_count: number;
          average_pitch: number;
          average_f1: number;
          average_f2: number;
          total_duration: number;
        };
        Insert: Omit<Database['public']['Tables']['progress']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['progress']['Insert']>;
      };
      user_profiles: {
        Row: {
          id: string;
          user_id: string;
          display_name: string | null;
          avatar_url: string | null;
          current_goal_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['user_profiles']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['user_profiles']['Insert']>;
      };
    };
  };
}

// 型付きSupabaseクライアント
export const typedSupabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
