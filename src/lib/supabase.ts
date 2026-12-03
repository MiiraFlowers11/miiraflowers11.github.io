import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type Database = {
  public: {
    Tables: {
      stock_items: {
        Row: {
          id: string;
          name: string;
          type: 'flower' | 'supplement' | 'leaf';
          category: 'rose' | 'supplement' | 'leaf' | null;
          color: string | null;
          hex: string | null;
          icon: string | null;
          quantity: number;
          status: 'in-stock' | 'out-of-stock';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          type: 'flower' | 'supplement' | 'leaf';
          category?: 'rose' | 'supplement' | 'leaf' | null;
          color?: string | null;
          hex?: string | null;
          icon?: string | null;
          quantity?: number;
          status?: 'in-stock' | 'out-of-stock';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          type?: 'flower' | 'supplement' | 'leaf';
          category?: 'rose' | 'supplement' | 'leaf' | null;
          color?: string | null;
          hex?: string | null;
          icon?: string | null;
          quantity?: number;
          status?: 'in-stock' | 'out-of-stock';
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
};