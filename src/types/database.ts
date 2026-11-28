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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account_adjustments: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          day_position: number
          id: string
          note: string | null
          occurred_on: string
          occurred_time: string | null
          workspace_id: string
        }
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          day_position?: number
          id?: string
          note?: string | null
          occurred_on: string
          occurred_time?: string | null
          workspace_id: string
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          day_position?: number
          id?: string
          note?: string | null
          occurred_on?: string
          occurred_time?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_adjustments_account_id_workspace_id_fkey"
            columns: ["account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          }
        ]
      }
      accounts: {
        Row: {
          archived_at: string | null
          color: string
          created_at: string
          icon: string
          id: string
          kind: Database["public"]["Enums"]["account_kind"]
          name: string
          opening_balance: number
          opening_balance_on: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived_at?: string | null
          color: string
          created_at?: string
          icon: string
          id?: string
          kind: Database["public"]["Enums"]["account_kind"]
          name: string
          opening_balance?: number
          opening_balance_on?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          color?: string
          created_at?: string
          icon?: string
          id?: string
          kind?: Database["public"]["Enums"]["account_kind"]
          name?: string
          opening_balance?: number
          opening_balance_on?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      budgets: {
        Row: {
          amount: number
          category_id: string
          created_at: string
          id: string
          month: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          amount: number
          category_id: string
          created_at?: string
          id?: string
          month: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          category_id?: string
          created_at?: string
          id?: string
          month?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budgets_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      business_profiles: {
        Row: {
          created_at: string
          sector: string
          tax_id: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          sector: string
          tax_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          sector?: string
          tax_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_profiles_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      categories: {
        Row: {
          archived_at: string | null
          color: string
          created_at: string
          icon: string
          id: string
          name: string
          position: number | null
          scope: Database["public"]["Enums"]["workspace_type"]
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          archived_at?: string | null
          color: string
          created_at?: string
          icon: string
          id?: string
          name: string
          position?: number | null
          scope?: Database["public"]["Enums"]["workspace_type"]
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          archived_at?: string | null
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          position?: number | null
          scope?: Database["public"]["Enums"]["workspace_type"]
          type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      debt_entries: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string
          day_position: number
          debt_id: string
          generated: boolean
          id: string
          import_id: string | null
          installments: number | null
          is_extra_payment: boolean
          kind: Database["public"]["Enums"]["debt_entry_kind"]
          note: string | null
          occurred_on: string
          occurred_time: string | null
          transaction_id: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string
          day_position?: number
          debt_id: string
          generated?: boolean
          id?: string
          import_id?: string | null
          installments?: number | null
          is_extra_payment?: boolean
          kind: Database["public"]["Enums"]["debt_entry_kind"]
          note?: string | null
          occurred_on: string
          occurred_time?: string | null
          transaction_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string
          day_position?: number
          debt_id?: string
          generated?: boolean
          id?: string
          import_id?: string | null
          installments?: number | null
          is_extra_payment?: boolean
          kind?: Database["public"]["Enums"]["debt_entry_kind"]
          note?: string | null
          occurred_on?: string
          occurred_time?: string | null
          transaction_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_entries_account_id_workspace_id_fkey"
            columns: ["account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "debt_entries_debt_id_workspace_id_fkey"
            columns: ["debt_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "debt_entries_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debt_entries_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          }
        ]
      }
      debt_entry_allocations: {
        Row: {
          amount: number
          created_at: string
          entry_id: string
          id: string
          period_on: string
          workspace_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          entry_id: string
          id?: string
          period_on: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          entry_id?: string
          id?: string
          period_on?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_entry_allocations_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "debt_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debt_entry_allocations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      debts: {
        Row: {
          account_id: string | null
          closed_at: string | null
          closing_day: number | null
          counterparty: string | null
          created_at: string
          credit_limit: number | null
          due_day: number | null
          expected_on: string | null
          fee_amount: number | null
          fee_charged_through: string | null
          fee_day: number | null
          id: string
          installment: number | null
          interest_rate: number | null
          kind: Database["public"]["Enums"]["debt_kind"]
          min_payment: number | null
          name: string
          opening_balance: number
          original_amount: number | null
          rate_type: Database["public"]["Enums"]["rate_type"] | null
          schedule: Database["public"]["Enums"]["receivable_schedule"] | null
          starts_on: string | null
          status: Database["public"]["Enums"]["debt_status"]
          term_months: number | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          closed_at?: string | null
          closing_day?: number | null
          counterparty?: string | null
          created_at?: string
          credit_limit?: number | null
          due_day?: number | null
          expected_on?: string | null
          fee_amount?: number | null
          fee_charged_through?: string | null
          fee_day?: number | null
          id?: string
          installment?: number | null
          interest_rate?: number | null
          kind: Database["public"]["Enums"]["debt_kind"]
          min_payment?: number | null
          name: string
          opening_balance: number
          original_amount?: number | null
          rate_type?: Database["public"]["Enums"]["rate_type"] | null
          schedule?: Database["public"]["Enums"]["receivable_schedule"] | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["debt_status"]
          term_months?: number | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          closed_at?: string | null
          closing_day?: number | null
          counterparty?: string | null
          created_at?: string
          credit_limit?: number | null
          due_day?: number | null
          expected_on?: string | null
          fee_amount?: number | null
          fee_charged_through?: string | null
          fee_day?: number | null
          id?: string
          installment?: number | null
          interest_rate?: number | null
          kind?: Database["public"]["Enums"]["debt_kind"]
          min_payment?: number | null
          name?: string
          opening_balance?: number
          original_amount?: number | null
          rate_type?: Database["public"]["Enums"]["rate_type"] | null
          schedule?: Database["public"]["Enums"]["receivable_schedule"] | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["debt_status"]
          term_months?: number | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debts_account_id_workspace_id_fkey"
            columns: ["account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "debts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      dismissed_recommendations: {
        Row: {
          created_at: string
          entity_key: string
          id: string
          month: string
          rule: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          entity_key: string
          id?: string
          month: string
          rule: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          entity_key?: string
          id?: string
          month?: string
          rule?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dismissed_recommendations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      goal_contributions: {
        Row: {
          account_id: string | null
          amount: number
          created_at: string
          day_position: number
          goal_id: string
          id: string
          import_id: string | null
          note: string | null
          occurred_on: string
          occurred_time: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          created_at?: string
          day_position?: number
          goal_id: string
          id?: string
          import_id?: string | null
          note?: string | null
          occurred_on: string
          occurred_time?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          created_at?: string
          day_position?: number
          goal_id?: string
          id?: string
          import_id?: string | null
          note?: string | null
          occurred_on?: string
          occurred_time?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_contributions_account_id_workspace_id_fkey"
            columns: ["account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "goal_contributions_goal_id_workspace_id_fkey"
            columns: ["goal_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "goal_contributions_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          }
        ]
      }
      imports: {
        Row: {
          created_at: string
          filename: string
          id: string
          sheets: string[]
          stats: Json
          status: Database["public"]["Enums"]["import_status"]
          target: Database["public"]["Enums"]["import_target"]
          undone_at: string | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          filename: string
          id?: string
          sheets?: string[]
          stats: Json
          status?: Database["public"]["Enums"]["import_status"]
          target?: Database["public"]["Enums"]["import_target"]
          undone_at?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          filename?: string
          id?: string
          sheets?: string[]
          stats?: Json
          status?: Database["public"]["Enums"]["import_status"]
          target?: Database["public"]["Enums"]["import_target"]
          undone_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imports_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      mcp_connections: {
        Row: {
          access: Database["public"]["Enums"]["mcp_access"]
          client_id: string
          client_name: string
          created_at: string
          last_used_at: string | null
          user_id: string
        }
        Insert: {
          access?: Database["public"]["Enums"]["mcp_access"]
          client_id: string
          client_name: string
          created_at?: string
          last_used_at?: string | null
          user_id: string
        }
        Update: {
          access?: Database["public"]["Enums"]["mcp_access"]
          client_id?: string
          client_name?: string
          created_at?: string
          last_used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      mcp_operation_rows: {
        Row: {
          after: Json | null
          before: Json | null
          operation_id: string
          position: number
          row_id: string
          table_name: string
        }
        Insert: {
          after?: Json | null
          before?: Json | null
          operation_id: string
          position: number
          row_id: string
          table_name: string
        }
        Update: {
          after?: Json | null
          before?: Json | null
          operation_id?: string
          position?: number
          row_id?: string
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_operation_rows_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "mcp_operations"
            referencedColumns: ["id"]
          }
        ]
      }
      mcp_operations: {
        Row: {
          client_id: string
          created_at: string
          id: string
          row_count: number
          status: Database["public"]["Enums"]["mcp_operation_status"]
          summary: string
          tool: string
          undone_at: string | null
          user_id: string
          workspace_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          row_count: number
          status?: Database["public"]["Enums"]["mcp_operation_status"]
          summary: string
          tool: string
          undone_at?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          row_count?: number
          status?: Database["public"]["Enums"]["mcp_operation_status"]
          summary?: string
          tool?: string
          undone_at?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_operations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          currency: string
          full_name: string
          hide_amounts: boolean
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          full_name: string
          hide_amounts?: boolean
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          currency?: string
          full_name?: string
          hide_amounts?: boolean
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          hits: number
          scope: string
          user_id: string
          window_start: string
        }
        Insert: {
          hits?: number
          scope: string
          user_id: string
          window_start: string
        }
        Update: {
          hits?: number
          scope?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      receivable_installment_history: {
        Row: {
          amount: number
          created_at: string
          debt_id: string
          id: string
          through_period: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          debt_id: string
          id?: string
          through_period: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          debt_id?: string
          id?: string
          through_period?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "receivable_installment_history_debt_id_workspace_id_fkey"
            columns: ["debt_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id", "workspace_id"]
          }
        ]
      }
      recurring_expenses: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string
          created_at: string
          day_of_month: number
          ends_on: string | null
          frequency: Database["public"]["Enums"]["recurring_frequency"]
          id: string
          import_id: string | null
          is_active: boolean
          month_of_year: number | null
          name: string
          starts_on: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category_id: string
          created_at?: string
          day_of_month: number
          ends_on?: string | null
          frequency: Database["public"]["Enums"]["recurring_frequency"]
          id?: string
          import_id?: string | null
          is_active?: boolean
          month_of_year?: number | null
          name: string
          starts_on: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string
          created_at?: string
          day_of_month?: number
          ends_on?: string | null
          frequency?: Database["public"]["Enums"]["recurring_frequency"]
          id?: string
          import_id?: string | null
          is_active?: boolean
          month_of_year?: number | null
          name?: string
          starts_on?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_expenses_account_id_workspace_id_fkey"
            columns: ["account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "recurring_expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_expenses_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_expenses_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      recurring_income_allocations: {
        Row: {
          amount: number
          created_at: string
          due_on: string
          id: string
          recurring_income_id: string
          transaction_id: string
          workspace_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          due_on: string
          id?: string
          recurring_income_id: string
          transaction_id: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_on?: string
          id?: string
          recurring_income_id?: string
          transaction_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_income_allocations_recurring_income_id_fkey"
            columns: ["recurring_income_id"]
            isOneToOne: false
            referencedRelation: "recurring_incomes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_income_allocations_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_income_allocations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      recurring_incomes: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string
          created_at: string
          day_of_month: number | null
          day_of_week: number | null
          ends_on: string | null
          frequency: Database["public"]["Enums"]["income_frequency"]
          id: string
          interval_days: number | null
          is_active: boolean
          month_of_year: number | null
          name: string
          second_day_of_month: number | null
          starts_on: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category_id: string
          created_at?: string
          day_of_month?: number | null
          day_of_week?: number | null
          ends_on?: string | null
          frequency: Database["public"]["Enums"]["income_frequency"]
          id?: string
          interval_days?: number | null
          is_active?: boolean
          month_of_year?: number | null
          name: string
          second_day_of_month?: number | null
          starts_on: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string
          created_at?: string
          day_of_month?: number | null
          day_of_week?: number | null
          ends_on?: string | null
          frequency?: Database["public"]["Enums"]["income_frequency"]
          id?: string
          interval_days?: number | null
          is_active?: boolean
          month_of_year?: number | null
          name?: string
          second_day_of_month?: number | null
          starts_on?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_incomes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_incomes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_incomes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      savings_goals: {
        Row: {
          color: string
          completed_at: string | null
          created_at: string
          icon: string
          id: string
          name: string
          status: Database["public"]["Enums"]["goal_status"]
          target_amount: number
          target_date: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          color: string
          completed_at?: string | null
          created_at?: string
          icon: string
          id?: string
          name: string
          status?: Database["public"]["Enums"]["goal_status"]
          target_amount: number
          target_date?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          color?: string
          completed_at?: string | null
          created_at?: string
          icon?: string
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["goal_status"]
          target_amount?: number
          target_date?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string
          counterparty: string | null
          created_at: string
          day_position: number
          description: string
          id: string
          import_id: string | null
          invoice_ref: string | null
          note: string | null
          occurred_on: string
          occurred_time: string | null
          recurring_due_on: string | null
          recurring_expense_id: string | null
          recurring_income_id: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string
          workspace_id: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category_id: string
          counterparty?: string | null
          created_at?: string
          day_position?: number
          description: string
          id?: string
          import_id?: string | null
          invoice_ref?: string | null
          note?: string | null
          occurred_on: string
          occurred_time?: string | null
          recurring_due_on?: string | null
          recurring_expense_id?: string | null
          recurring_income_id?: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string
          counterparty?: string | null
          created_at?: string
          day_position?: number
          description?: string
          id?: string
          import_id?: string | null
          invoice_ref?: string | null
          note?: string | null
          occurred_on?: string
          occurred_time?: string | null
          recurring_due_on?: string | null
          recurring_expense_id?: string | null
          recurring_income_id?: string | null
          type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_workspace_id_fkey"
            columns: ["account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_recurring_expense_id_fkey"
            columns: ["recurring_expense_id"]
            isOneToOne: false
            referencedRelation: "recurring_expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_recurring_income_id_fkey"
            columns: ["recurring_income_id"]
            isOneToOne: false
            referencedRelation: "recurring_incomes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      transfers: {
        Row: {
          amount: number
          created_at: string
          day_position: number
          from_account_id: string
          id: string
          note: string | null
          occurred_on: string
          occurred_time: string | null
          to_account_id: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          day_position?: number
          from_account_id: string
          id?: string
          note?: string | null
          occurred_on: string
          occurred_time?: string | null
          to_account_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          day_position?: number
          from_account_id?: string
          id?: string
          note?: string | null
          occurred_on?: string
          occurred_time?: string | null
          to_account_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfers_from_account_id_workspace_id_fkey"
            columns: ["from_account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "transfers_to_account_id_workspace_id_fkey"
            columns: ["to_account_id", "workspace_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id", "workspace_id"]
          },
          {
            foreignKeyName: "transfers_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          }
        ]
      }
      tutorial_progress: {
        Row: {
          completed_at: string
          section: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          section: string
          user_id: string
        }
        Update: {
          completed_at?: string
          section?: string
          user_id?: string
        }
        Relationships: []
      }
      workspaces: {
        Row: {
          created_at: string
          deletion_requested_at: string | null
          id: string
          name: string
          owner_id: string
          type: Database["public"]["Enums"]["workspace_type"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          deletion_requested_at?: string | null
          id?: string
          name: string
          owner_id: string
          type: Database["public"]["Enums"]["workspace_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          deletion_requested_at?: string | null
          id?: string
          name?: string
          owner_id?: string
          type?: Database["public"]["Enums"]["workspace_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      ledger_entries: {
        Row: {
          account_id: string | null
          amount: number | null
          category_id: string | null
          counterparty: string | null
          created_at: string | null
          day_position: number | null
          description: string | null
          id: string | null
          invoice_ref: string | null
          kind: string | null
          note: string | null
          occurred_on: string | null
          occurred_time: string | null
          to_account_id: string | null
          workspace_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      account_balance_at: {
        Args: { p_account_id: string; p_on: string }
        Returns: number
      }
      account_balances: {
        Args: { p_workspace_id: string }
        Returns: {
          archived_at: string
          balance: number
          color: string
          created_at: string
          icon: string
          id: string
          kind: Database["public"]["Enums"]["account_kind"]
          last_activity_on: string
          name: string
          opening_balance: number
          opening_balance_on: string
          scheduled_balance: number
          updated_at: string
          workspace_id: string
        }[]
      }
      account_balances_by_month: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          account_id: string
          closing: number
          inflow: number
          month: string
          opening: number
          outflow: number
        }[]
      }
      account_monthly_balances: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          balance: number
          month: string
        }[]
      }
      allocate_debt_entry: {
        Args: { p_entry_id: string; p_period_on?: string }
        Returns: {
          amount: number
          period_on: string
        }[]
      }
      allocate_income_receipt: {
        Args: { p_transaction_id: string }
        Returns: {
          amount: number
          due_on: string
        }[]
      }
      budget_progress: {
        Args: { p_month: string; p_workspace_id: string }
        Returns: {
          archived: boolean
          budget_amount: number
          budget_id: string
          category_id: string
          color: string
          committed: number
          icon: string
          name: string
          spent: number
        }[]
      }
      business_workspace_limit: { Args: never; Returns: number }
      cancel_account_deletion: { Args: never; Returns: undefined }
      cancel_workspace_deletion: {
        Args: { p_workspace_id: string }
        Returns: undefined
      }
      card_installment_start: {
        Args: {
          p_closing_day: number
          p_due_day: number
          p_occurred_on: string
        }
        Returns: string
      }
      category_totals: {
        Args: {
          p_from: string
          p_to: string
          p_type: Database["public"]["Enums"]["transaction_type"]
          p_workspace_id: string
        }
        Returns: {
          archived: boolean
          category_id: string
          color: string
          icon: string
          name: string
          total: number
          tx_count: number
        }[]
      }
      charge_card_fees: { Args: never; Returns: undefined }
      consume_rate_limit: {
        Args: { p_limit: number; p_scope: string; p_window_seconds: number }
        Returns: boolean
      }
      counterparty_totals: {
        Args: {
          p_from: string
          p_to: string
          p_type: Database["public"]["Enums"]["transaction_type"]
          p_workspace_id: string
        }
        Returns: {
          counterparty: string
          total: number
          tx_count: number
        }[]
      }
      create_business: {
        Args: { p_name: string; p_sector: string; p_tax_id: string }
        Returns: string
      }
      create_import: {
        Args: {
          p_filename: string
          p_rows: Json
          p_sheets: string[]
          p_stats: Json
          p_target: Database["public"]["Enums"]["import_target"]
          p_workspace_id: string
        }
        Returns: string
      }
      create_payment_transfer: {
        Args: {
          p_amount: number
          p_from: string
          p_occurred_on: string
          p_occurred_time?: string
          p_to: string
          p_workspace_id: string
        }
        Returns: undefined
      }
      debt_overview: {
        Args: { p_workspace_id: string }
        Returns: {
          account_id: string
          balance: number
          closed_at: string
          closing_day: number
          counterparty: string
          created_at: string
          credit_limit: number
          due_day: number
          entries_count: number
          expected_on: string
          fee_amount: number
          fee_charged_through: string
          fee_day: number
          id: string
          installment: number
          installments_due_current: number
          installments_due_previous: number
          interest_rate: number
          kind: Database["public"]["Enums"]["debt_kind"]
          last_payment_on: string
          min_payment: number
          name: string
          next_due_on: string
          opening_balance: number
          original_amount: number
          paid_current_cycle: number
          paid_previous_cycle: number
          paid_total: number
          prev_due_on: string
          rate_type: Database["public"]["Enums"]["rate_type"]
          schedule: Database["public"]["Enums"]["receivable_schedule"]
          starts_on: string
          status: Database["public"]["Enums"]["debt_status"]
          term_months: number
          updated_at: string
          workspace_id: string
        }[]
      }
      goal_progress: {
        Args: { p_workspace_id: string }
        Returns: {
          color: string
          completed_at: string
          contributions_count: number
          created_at: string
          icon: string
          id: string
          name: string
          saved: number
          status: Database["public"]["Enums"]["goal_status"]
          target_amount: number
          target_date: string
        }[]
      }
      has_password: { Args: never; Returns: boolean }
      import_debt_entries: {
        Args: {
          p_create_transactions: boolean
          p_filename: string
          p_rows: Json
          p_sheets: string[]
          p_stats: Json
          p_workspace_id: string
        }
        Returns: string
      }
      import_goal_contributions: {
        Args: {
          p_filename: string
          p_rows: Json
          p_sheets: string[]
          p_stats: Json
          p_workspace_id: string
        }
        Returns: string
      }
      import_recurring_expenses: {
        Args: {
          p_filename: string
          p_new_categories: Json
          p_rows: Json
          p_sheets: string[]
          p_stats: Json
          p_workspace_id: string
        }
        Returns: string
      }
      import_transactions: {
        Args: {
          p_filename: string
          p_new_accounts?: Json
          p_new_categories: Json
          p_rows: Json
          p_sheets: string[]
          p_stats: Json
          p_workspace_id: string
        }
        Returns: string
      }
      is_recurring_income_due_date: {
        Args: {
          p_date: string
          p_day_of_month: number
          p_day_of_week: number
          p_ends_on: string
          p_frequency: Database["public"]["Enums"]["income_frequency"]
          p_interval_days: number
          p_month_of_year: number
          p_second_day_of_month: number
          p_starts_on: string
        }
        Returns: boolean
      }
      is_workspace_owner: { Args: { p_workspace_id: string }; Returns: boolean }
      is_workspace_writable: {
        Args: { p_workspace_id: string }
        Returns: boolean
      }
      mcp_agent_allowed: { Args: { p_write: boolean }; Returns: boolean }
      mcp_agent_client_id: { Args: never; Returns: string }
      mcp_entity_label: { Args: { p_table: string }; Returns: string }
      mcp_operation_open_for_agent: {
        Args: { p_operation_id: string }
        Returns: boolean
      }
      mcp_row_references: {
        Args: { p_exclude?: string[]; p_id: string; p_table: string }
        Returns: {
          child_table: string
          total: number
        }[]
      }
      mcp_snapshot_columns: {
        Args: { p_snapshot: Json; p_table: string }
        Returns: string
      }
      monthly_totals: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          expense: number
          income: number
          month: string
          tx_count: number
        }[]
      }
      move_category: {
        Args: { p_id: string; p_target_id: string; p_workspace_id: string }
        Returns: undefined
      }
      move_debt_entry: {
        Args: { p_id: string; p_target_id: string }
        Returns: undefined
      }
      move_goal_contribution: {
        Args: { p_id: string; p_target_id: string }
        Returns: undefined
      }
      move_ledger_entry: {
        Args: {
          p_id: string
          p_kind: string
          p_target_id: string
          p_target_kind: string
          p_workspace_id: string
        }
        Returns: undefined
      }
      owned_workspace_ids: { Args: never; Returns: string[] }
      purge_deleted_accounts: { Args: never; Returns: number }
      purge_deleted_workspaces: { Args: never; Returns: number }
      purge_mcp_operations: { Args: never; Returns: number }
      purge_rate_limits: { Args: never; Returns: number }
      reallocate_debt_entry: {
        Args: { p_entry_id: string }
        Returns: {
          amount: number
          period_on: string
        }[]
      }
      receivable_installment_amount: {
        Args: { p_debt_id: string; p_period_on: string }
        Returns: number
      }
      record_card_advance: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_debt_id: string
          p_installments?: number
          p_note: string
          p_occurred_on: string
          p_occurred_time?: string
        }
        Returns: string
      }
      record_debt_payment: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_create_transaction: boolean
          p_debt_id: string
          p_description?: string
          p_is_extra_payment?: boolean
          p_note: string
          p_occurred_on: string
          p_occurred_time?: string
          p_transfer_amount?: number
          p_transfer_from?: string
        }
        Returns: string
      }
      record_goal_contribution: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_goal_id: string
          p_note: string
          p_occurred_on: string
          p_occurred_time?: string
          p_transfer_amount?: number
          p_transfer_from?: string
        }
        Returns: string
      }
      record_receivable_collection: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_create_transaction: boolean
          p_debt_id: string
          p_description?: string
          p_mode?: string
          p_note: string
          p_occurred_on: string
          p_period_on?: string
        }
        Returns: string
      }
      record_transaction: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_category_id: string
          p_counterparty?: string
          p_description: string
          p_invoice_ref?: string
          p_note?: string
          p_occurred_on: string
          p_occurred_time?: string
          p_recurring_due_on?: string
          p_recurring_expense_id?: string
          p_transfer_amount?: number
          p_transfer_from?: string
          p_type: Database["public"]["Enums"]["transaction_type"]
          p_workspace_id: string
        }
        Returns: string
      }
      recurring_income_dates: {
        Args: {
          p_day_of_month: number
          p_day_of_week: number
          p_ends_on: string
          p_frequency: Database["public"]["Enums"]["income_frequency"]
          p_from: string
          p_interval_days: number
          p_month_of_year: number
          p_second_day_of_month: number
          p_starts_on: string
          p_to: string
        }
        Returns: string[]
      }
      recurring_income_occurrences: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          account_id: string
          amount: number
          category_id: string
          due_on: string
          name: string
          received_amount: number
          recurring_income_id: string
        }[]
      }
      recurring_occurrences: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          amount: number
          category_id: string
          due_on: string
          name: string
          paid_amount: number
          recurring_expense_id: string
          transaction_id: string
        }[]
      }
      request_account_deletion: { Args: never; Returns: string }
      request_workspace_deletion: {
        Args: { p_workspace_id: string }
        Returns: string
      }
      score_balances: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          balance: number
          entity_id: string
          kind: string
          month: string
        }[]
      }
      score_monthly_inputs: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          budgeted_count: number
          closing_balance: number
          expense: number
          income: number
          month: string
          within_budget_count: number
        }[]
      }
      score_weekly_activity: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          tx_count: number
          week_start: string
        }[]
      }
      transaction_totals: {
        Args: {
          p_account_id?: string
          p_category_id?: string
          p_from?: string
          p_search?: string
          p_to?: string
          p_type?: Database["public"]["Enums"]["transaction_type"]
          p_without_account?: boolean
          p_workspace_id: string
        }
        Returns: {
          expense: number
          income: number
        }[]
      }
      transactions_for_duplicates: {
        Args: { p_from: string; p_to: string; p_workspace_id: string }
        Returns: {
          amount: number
          description: string
          occurred_on: string
          type: Database["public"]["Enums"]["transaction_type"]
        }[]
      }
      undo_import: { Args: { p_import_id: string }; Returns: number }
      undo_mcp_operation: {
        Args: { p_operation_id: string }
        Returns: undefined
      }
      update_card_advance: {
        Args: {
          p_account_id: string
          p_amount: number
          p_category_id: string
          p_description: string
          p_entry_id: string
          p_installments: number
          p_note: string
          p_occurred_on: string
          p_occurred_time: string
        }
        Returns: string
      }
      update_debt_entry: {
        Args: {
          p_account_id: string
          p_amount: number
          p_category_id: string
          p_create_transaction: boolean
          p_description: string
          p_entry_id: string
          p_installments: number
          p_is_extra_payment: boolean
          p_kind: string
          p_link_transaction_id: string
          p_note: string
          p_occurred_on: string
          p_occurred_time: string
        }
        Returns: string
      }
      workspace_balance: { Args: { p_workspace_id: string }; Returns: number }
      writable_workspace_ids: { Args: never; Returns: string[] }
    }
    Enums: {
      account_kind: "cash" | "bank" | "wallet" | "other"
      debt_entry_kind: "payment" | "adjustment" | "advance" | "fee"
      debt_kind: "credit_card" | "loan" | "receivable"
      debt_status: "active" | "paid" | "archived"
      goal_status: "active" | "completed" | "archived"
      import_status: "completed" | "undone"
      import_target:
        | "transactions"
        | "recurring_expenses"
        | "debt_entries"
        | "goal_contributions"
      income_frequency:
        | "monthly"
        | "biweekly"
        | "yearly"
        | "none"
        | "weekly"
        | "daily"
        | "every_n_days"
      mcp_access: "read" | "write"
      mcp_operation_status: "applied" | "undone" | "failed"
      rate_type: "ea" | "mv"
      receivable_schedule: "once" | "monthly"
      recurring_frequency: "monthly" | "yearly"
      transaction_type: "income" | "expense"
      workspace_type: "personal" | "business"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never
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
      account_kind: ["cash", "bank", "wallet", "other"],
      debt_entry_kind: ["payment", "adjustment", "advance", "fee"],
      debt_kind: ["credit_card", "loan", "receivable"],
      debt_status: ["active", "paid", "archived"],
      goal_status: ["active", "completed", "archived"],
      import_status: ["completed", "undone"],
      import_target: [
        "transactions",
        "recurring_expenses",
        "debt_entries",
        "goal_contributions"
      ],
      income_frequency: [
        "monthly",
        "biweekly",
        "yearly",
        "none",
        "weekly",
        "daily",
        "every_n_days"
      ],
      mcp_access: ["read", "write"],
      mcp_operation_status: ["applied", "undone", "failed"],
      rate_type: ["ea", "mv"],
      receivable_schedule: ["once", "monthly"],
      recurring_frequency: ["monthly", "yearly"],
      transaction_type: ["income", "expense"],
      workspace_type: ["personal", "business"]
    }
  }
} as const
