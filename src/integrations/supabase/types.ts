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
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json
          workspace_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      deployments: {
        Row: {
          created_at: string
          deployed_by: string
          environment: Database["public"]["Enums"]["environment"]
          id: string
          notes: string | null
          prompt_id: string
          prompt_version_id: string
          status: Database["public"]["Enums"]["deployment_status"]
          workspace_id: string
        }
        Insert: {
          created_at?: string
          deployed_by: string
          environment: Database["public"]["Enums"]["environment"]
          id?: string
          notes?: string | null
          prompt_id: string
          prompt_version_id: string
          status?: Database["public"]["Enums"]["deployment_status"]
          workspace_id: string
        }
        Update: {
          created_at?: string
          deployed_by?: string
          environment?: Database["public"]["Enums"]["environment"]
          id?: string
          notes?: string | null
          prompt_id?: string
          prompt_version_id?: string
          status?: Database["public"]["Enums"]["deployment_status"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deployments_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deployments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_results: {
        Row: {
          actual_output: string | null
          created_at: string
          error_message: string | null
          evaluation_id: string
          expected_output: string | null
          id: string
          input: string
          metric_accuracy: number | null
          metric_clarity: number | null
          metric_completeness: number | null
          metric_consistency: number | null
          metric_relevance: number | null
          metric_safety: number | null
          reasoning: string | null
          score: number | null
          test_case_id: string | null
          workspace_id: string
        }
        Insert: {
          actual_output?: string | null
          created_at?: string
          error_message?: string | null
          evaluation_id: string
          expected_output?: string | null
          id?: string
          input: string
          metric_accuracy?: number | null
          metric_clarity?: number | null
          metric_completeness?: number | null
          metric_consistency?: number | null
          metric_relevance?: number | null
          metric_safety?: number | null
          reasoning?: string | null
          score?: number | null
          test_case_id?: string | null
          workspace_id: string
        }
        Update: {
          actual_output?: string | null
          created_at?: string
          error_message?: string | null
          evaluation_id?: string
          expected_output?: string | null
          id?: string
          input?: string
          metric_accuracy?: number | null
          metric_clarity?: number | null
          metric_completeness?: number | null
          metric_consistency?: number | null
          metric_relevance?: number | null
          metric_safety?: number | null
          reasoning?: string | null
          score?: number | null
          test_case_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_results_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_results_test_case_id_fkey"
            columns: ["test_case_id"]
            isOneToOne: false
            referencedRelation: "test_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluation_results_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string
          error_message: string | null
          id: string
          metric_accuracy: number | null
          metric_clarity: number | null
          metric_completeness: number | null
          metric_consistency: number | null
          metric_relevance: number | null
          metric_safety: number | null
          model: string
          overall_score: number | null
          passed_cases: number
          prompt_id: string
          prompt_version_id: string
          status: Database["public"]["Enums"]["evaluation_status"]
          total_cases: number
          workspace_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by: string
          error_message?: string | null
          id?: string
          metric_accuracy?: number | null
          metric_clarity?: number | null
          metric_completeness?: number | null
          metric_consistency?: number | null
          metric_relevance?: number | null
          metric_safety?: number | null
          model: string
          overall_score?: number | null
          passed_cases?: number
          prompt_id: string
          prompt_version_id: string
          status?: Database["public"]["Enums"]["evaluation_status"]
          total_cases?: number
          workspace_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string
          error_message?: string | null
          id?: string
          metric_accuracy?: number | null
          metric_clarity?: number | null
          metric_completeness?: number | null
          metric_consistency?: number | null
          metric_relevance?: number | null
          metric_safety?: number | null
          model?: string
          overall_score?: number | null
          passed_cases?: number
          prompt_id?: string
          prompt_version_id?: string
          status?: Database["public"]["Enums"]["evaluation_status"]
          total_cases?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          type: string | null
          user_id: string
          workspace_id: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          type?: string | null
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          type?: string | null
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          archived: boolean
          created_at: string
          description: string | null
          environment: Database["public"]["Enums"]["environment"]
          id: string
          name: string
          owner_id: string
          tags: string[]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived?: boolean
          created_at?: string
          description?: string | null
          environment?: Database["public"]["Enums"]["environment"]
          id?: string
          name: string
          owner_id: string
          tags?: string[]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          description?: string | null
          environment?: Database["public"]["Enums"]["environment"]
          id?: string
          name?: string
          owner_id?: string
          tags?: string[]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      prompt_versions: {
        Row: {
          avg_score: number | null
          content: string
          created_at: string
          created_by: string
          id: string
          notes: string | null
          prompt_id: string
          status: Database["public"]["Enums"]["prompt_status"]
          variables: string[]
          version_number: number
          workspace_id: string
        }
        Insert: {
          avg_score?: number | null
          content: string
          created_at?: string
          created_by: string
          id?: string
          notes?: string | null
          prompt_id: string
          status?: Database["public"]["Enums"]["prompt_status"]
          variables?: string[]
          version_number: number
          workspace_id: string
        }
        Update: {
          avg_score?: number | null
          content?: string
          created_at?: string
          created_by?: string
          id?: string
          notes?: string | null
          prompt_id?: string
          status?: Database["public"]["Enums"]["prompt_status"]
          variables?: string[]
          version_number?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_versions_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      prompts: {
        Row: {
          category: string | null
          created_at: string
          created_by: string
          current_version_id: string | null
          deployed_version_id: string | null
          description: string | null
          id: string
          model: string
          name: string
          project_id: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by: string
          current_version_id?: string | null
          deployed_version_id?: string | null
          description?: string | null
          id?: string
          model?: string
          name: string
          project_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string
          current_version_id?: string | null
          deployed_version_id?: string | null
          description?: string | null
          id?: string
          model?: string
          name?: string
          project_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      rollback_history: {
        Row: {
          created_at: string
          environment: Database["public"]["Enums"]["environment"]
          from_version_id: string | null
          id: string
          performed_by: string
          prompt_id: string
          reason: string | null
          to_version_id: string | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          environment: Database["public"]["Enums"]["environment"]
          from_version_id?: string | null
          id?: string
          performed_by: string
          prompt_id: string
          reason?: string | null
          to_version_id?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          environment?: Database["public"]["Enums"]["environment"]
          from_version_id?: string | null
          id?: string
          performed_by?: string
          prompt_id?: string
          reason?: string | null
          to_version_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rollback_history_from_version_id_fkey"
            columns: ["from_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rollback_history_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rollback_history_to_version_id_fkey"
            columns: ["to_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rollback_history_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      test_cases: {
        Row: {
          created_at: string
          created_by: string
          expected_output: string
          id: string
          input: string
          name: string | null
          priority: string
          prompt_id: string
          tags: string[]
          variables: Json
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          expected_output: string
          id?: string
          input: string
          name?: string | null
          priority?: string
          prompt_id: string
          tags?: string[]
          variables?: Json
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expected_output?: string
          id?: string
          input?: string
          name?: string | null
          priority?: string
          prompt_id?: string
          tags?: string[]
          variables?: Json
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_cases_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_cases_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          invited_email: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_email?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_email?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_name: string | null
          owner_id: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_name?: string | null
          owner_id: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_name?: string | null
          owner_id?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ensure_user_bootstrap: { Args: never; Returns: string }
      has_workspace_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user: string
          _workspace: string
        }
        Returns: boolean
      }
      is_workspace_member: {
        Args: { _user: string; _workspace: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "owner" | "admin" | "developer" | "viewer"
      deployment_status: "pending" | "active" | "rolled_back" | "failed"
      environment: "development" | "staging" | "production"
      evaluation_status: "pending" | "running" | "completed" | "failed"
      prompt_status: "draft" | "testing" | "approved" | "deployed" | "archived"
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
    Enums: {
      app_role: ["owner", "admin", "developer", "viewer"],
      deployment_status: ["pending", "active", "rolled_back", "failed"],
      environment: ["development", "staging", "production"],
      evaluation_status: ["pending", "running", "completed", "failed"],
      prompt_status: ["draft", "testing", "approved", "deployed", "archived"],
    },
  },
} as const
