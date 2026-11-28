import type { Distraction } from "@/lib/domain/metrics";
import type { Session } from "@/lib/domain/session";

export interface FocusSettings {
  user_id: string;
  focus_minutes: number;
  break_minutes: number;
  sound_enabled: boolean;
  auto_start_break: boolean;
  timezone: string;
  updated_at: string;
}

/** Los tipos de Supabase exigen objetos anónimos, no interfaces, en `Row`. */
type Row<T> = { [K in keyof T]: T[K] };

export type Database = {
  public: {
    Tables: {
      focus_settings: {
        Row: Row<FocusSettings>;
        Insert: Row<Partial<FocusSettings> & { user_id: string }>;
        Update: Row<Partial<FocusSettings>>;
        Relationships: [];
      };
      focus_sessions: {
        Row: Row<Session>;
        Insert: Row<
          Partial<Session> & {
            user_id: string;
            kind: Session["kind"];
            planned_seconds: number;
          }
        >;
        Update: Row<Partial<Session>>;
        Relationships: [];
      };
      focus_distractions: {
        Row: Row<Distraction>;
        Insert: Row<
          Partial<Distraction> & {
            user_id: string;
            session_id: string;
            label: string;
          }
        >;
        Update: Row<Partial<Distraction>>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      focus_settle_expired: { Args: { p_now?: string }; Returns: Session[] };
      focus_start_session: {
        Args: { p_kind: string; p_planned_seconds: number; p_now?: string };
        Returns: Session | null;
      };
      focus_pause_session: { Args: { p_now?: string }; Returns: Session | null };
      focus_resume_session: { Args: { p_now?: string }; Returns: Session | null };
      focus_stop_session: { Args: { p_now?: string }; Returns: Session | null };
      focus_complete_session: { Args: { p_now?: string }; Returns: Session | null };
      focus_log_distraction: {
        Args: { p_label: string; p_now?: string };
        Returns: Distraction | null;
      };
      focus_save_settings: {
        Args: {
          p_focus_minutes: number;
          p_break_minutes: number;
          p_sound_enabled: boolean;
          p_auto_start_break: boolean;
          p_timezone: string;
        };
        Returns: FocusSettings | null;
      };
      focus_delete_history: { Args: Record<string, never>; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
