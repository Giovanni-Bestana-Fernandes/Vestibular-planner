export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      aula_exercicios: {
        Row: {
          alternativas: Json
          aula_id: string
          correta: string
          created_at: string
          enunciado: string
          explicacao: string | null
          id: string
          ordem: number
        }
        Insert: {
          alternativas: Json
          aula_id: string
          correta: string
          created_at?: string
          enunciado: string
          explicacao?: string | null
          id?: string
          ordem?: number
        }
        Update: {
          alternativas?: Json
          aula_id?: string
          correta?: string
          created_at?: string
          enunciado?: string
          explicacao?: string | null
          id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "aula_exercicios_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "aulas"
            referencedColumns: ["id"]
          },
        ]
      }
      aulas: {
        Row: {
          conteudo_md: string
          created_at: string
          descricao: string | null
          id: string
          materia: string
          ordem: number
          publicada: boolean
          subtopico: string | null
          titulo: string
          topico: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          conteudo_md?: string
          created_at?: string
          descricao?: string | null
          id?: string
          materia: string
          ordem?: number
          publicada?: boolean
          subtopico?: string | null
          titulo: string
          topico: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          conteudo_md?: string
          created_at?: string
          descricao?: string | null
          id?: string
          materia?: string
          ordem?: number
          publicada?: boolean
          subtopico?: string | null
          titulo?: string
          topico?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      diagnostic_answers: {
        Row: {
          attempt_id: string
          correta: boolean | null
          created_at: string
          escolhida: string | null
          id: string
          question_id: string
        }
        Insert: {
          attempt_id: string
          correta?: boolean | null
          created_at?: string
          escolhida?: string | null
          id?: string
          question_id: string
        }
        Update: {
          attempt_id?: string
          correta?: boolean | null
          created_at?: string
          escolhida?: string | null
          id?: string
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diagnostic_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "diagnostic_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostic_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "diagnostic_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnostic_attempts: {
        Row: {
          created_at: string
          finished_at: string | null
          id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          finished_at?: string | null
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          finished_at?: string | null
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      diagnostic_questions: {
        Row: {
          alternativas: Json
          attempt_id: string
          correta: string
          created_at: string
          enunciado: string
          explicacao: string | null
          id: string
          materia: string
          ordem: number
        }
        Insert: {
          alternativas: Json
          attempt_id: string
          correta: string
          created_at?: string
          enunciado: string
          explicacao?: string | null
          id?: string
          materia: string
          ordem?: number
        }
        Update: {
          alternativas?: Json
          attempt_id?: string
          correta?: string
          created_at?: string
          enunciado?: string
          explicacao?: string | null
          id?: string
          materia?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "diagnostic_questions_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "diagnostic_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      exercicio_respostas: {
        Row: {
          correta: boolean
          escolhida: string
          exercicio_id: string
          id: string
          respondida_em: string
          user_id: string
        }
        Insert: {
          correta: boolean
          escolhida: string
          exercicio_id: string
          id?: string
          respondida_em?: string
          user_id: string
        }
        Update: {
          correta?: boolean
          escolhida?: string
          exercicio_id?: string
          id?: string
          respondida_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercicio_respostas_exercicio_id_fkey"
            columns: ["exercicio_id"]
            isOneToOne: false
            referencedRelation: "aula_exercicios"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nome: string | null
        }
        Insert: {
          created_at?: string
          id: string
          nome?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string | null
        }
        Relationships: []
      }
      progresso_aulas: {
        Row: {
          aula_id: string
          concluida_em: string | null
          created_at: string
          id: string
          status: string
          tempo_segundos: number
          updated_at: string
          user_id: string
        }
        Insert: {
          aula_id: string
          concluida_em?: string | null
          created_at?: string
          id?: string
          status?: string
          tempo_segundos?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          aula_id?: string
          concluida_em?: string | null
          created_at?: string
          id?: string
          status?: string
          tempo_segundos?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "progresso_aulas_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "aulas"
            referencedColumns: ["id"]
          },
        ]
      }
      study_plans: {
        Row: {
          created_at: string
          id: string
          payload: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          payload: Json
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json
          user_id?: string
        }
        Relationships: []
      }
      study_streaks: {
        Row: {
          current_streak: number
          last_active_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subject_levels: {
        Row: {
          materia: string
          nivel: number
          updated_at: string
          user_id: string
        }
        Insert: {
          materia: string
          nivel: number
          updated_at?: string
          user_id: string
        }
        Update: {
          materia?: string
          nivel?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      topicos_curriculo: {
        Row: {
          created_at: string
          id: string
          materia: string
          peso: number
          subtopico: string | null
          topico: string
          vestibular: string
        }
        Insert: {
          created_at?: string
          id?: string
          materia: string
          peso?: number
          subtopico?: string | null
          topico: string
          vestibular: string
        }
        Update: {
          created_at?: string
          id?: string
          materia?: string
          peso?: number
          subtopico?: string | null
          topico?: string
          vestibular?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          curso_alvo: string | null
          data_prova: string | null
          horas_semana: number
          materias_foco: string[]
          updated_at: string
          user_id: string
          vestibulares: string[]
        }
        Insert: {
          curso_alvo?: string | null
          data_prova?: string | null
          horas_semana?: number
          materias_foco?: string[]
          updated_at?: string
          user_id: string
          vestibulares?: string[]
        }
        Update: {
          curso_alvo?: string | null
          data_prova?: string | null
          horas_semana?: number
          materias_foco?: string[]
          updated_at?: string
          user_id?: string
          vestibulares?: string[]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      register_study_activity: {
        Args: never
        Returns: {
          current_streak: number
          last_active_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "study_streaks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
