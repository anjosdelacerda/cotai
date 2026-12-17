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
    PostgrestVersion: "17.2"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      adicionais: {
        Row: {
          id: string
          nome: string
          preco_centavos: number
        }
        ComputedFields: never
        Insert: {
          id: string
          nome: string
          preco_centavos: number
        }
        Update: {
          id?: string
          nome?: string
          preco_centavos?: number
        }
        Relationships: []
      }
      adicional_conflitos: {
        Row: {
          adicional_id: string
          conflita_com_id: string
        }
        ComputedFields: never
        Insert: {
          adicional_id: string
          conflita_com_id: string
        }
        Update: {
          adicional_id?: string
          conflita_com_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "adicional_conflitos_adicional_id_fkey"
            columns: ["adicional_id"]
            isOneToOne: false
            referencedRelation: "adicionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adicional_conflitos_conflita_com_id_fkey"
            columns: ["conflita_com_id"]
            isOneToOne: false
            referencedRelation: "adicionais"
            referencedColumns: ["id"]
          },
        ]
      }
      base_regionais: {
        Row: {
          base_id: string
          regional_id: string
        }
        ComputedFields: never
        Insert: {
          base_id: string
          regional_id: string
        }
        Update: {
          base_id?: string
          regional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "base_regionais_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "bases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "base_regionais_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      bases: {
        Row: {
          id: string
          nome: string
          publico: string
        }
        ComputedFields: never
        Insert: {
          id: string
          nome: string
          publico?: string
        }
        Update: {
          id?: string
          nome?: string
          publico?: string
        }
        Relationships: []
      }
      categorias: {
        Row: {
          desempate: number
          id: string
          nome: string
          tipo_veiculo: Database["public"]["Enums"]["tipo_veiculo"]
        }
        ComputedFields: never
        Insert: {
          desempate: number
          id: string
          nome: string
          tipo_veiculo: Database["public"]["Enums"]["tipo_veiculo"]
        }
        Update: {
          desempate?: number
          id?: string
          nome?: string
          tipo_veiculo?: Database["public"]["Enums"]["tipo_veiculo"]
        }
        Relationships: []
      }
      clientes: {
        Row: {
          cadastrado_por: string
          celular: string
          criado_em: string
          email: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          cadastrado_por: string
          celular: string
          criado_em?: string
          email?: string | null
          id?: string
          nome: string
        }
        Update: {
          cadastrado_por?: string
          celular?: string
          criado_em?: string
          email?: string | null
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_cadastrado_por_fkey"
            columns: ["cadastrado_por"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacoes: {
        Row: {
          codigo_publico: string
          criada_em: string
          criada_por: string
          data_cotacao: string
          id: string
          motivo: string | null
          negociacao_id: string
          numero: number
          plano_escolhido: string | null
          retrato: NonNullable<Json>
          status: Database["public"]["Enums"]["status_cotacao"]
          valida_ate: string | null
        }
        ComputedFields: never
        Insert: {
          codigo_publico?: string
          criada_em?: string
          criada_por: string
          data_cotacao: string
          id?: string
          motivo?: string | null
          negociacao_id: string
          numero?: never
          plano_escolhido?: string | null
          retrato: NonNullable<Json>
          status: Database["public"]["Enums"]["status_cotacao"]
          valida_ate?: string | null
        }
        Update: {
          codigo_publico?: string
          criada_em?: string
          criada_por?: string
          data_cotacao?: string
          id?: string
          motivo?: string | null
          negociacao_id?: string
          numero?: never
          plano_escolhido?: string | null
          retrato?: NonNullable<Json>
          status?: Database["public"]["Enums"]["status_cotacao"]
          valida_ate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_criada_por_fkey"
            columns: ["criada_por"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_negociacao_id_fkey"
            columns: ["negociacao_id"]
            isOneToOne: false
            referencedRelation: "negociacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      faixa_mensalidades: {
        Row: {
          faixa_id: number
          mensalidade_centavos: number
          plano_id: string
        }
        ComputedFields: never
        Insert: {
          faixa_id: number
          mensalidade_centavos: number
          plano_id: string
        }
        Update: {
          faixa_id?: number
          mensalidade_centavos?: number
          plano_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faixa_mensalidades_faixa_id_fkey"
            columns: ["faixa_id"]
            isOneToOne: false
            referencedRelation: "faixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faixa_mensalidades_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      faixas: {
        Row: {
          adesao_centavos: number | null
          categoria_id: string
          cobra_rastreador: boolean
          fipe_ate_centavos: number
          fipe_de_centavos: number
          id: number
          participacao_bps: number | null
          participacao_centavos: number | null
          participacao_tipo: Database["public"]["Enums"]["tipo_participacao"]
          tabela_id: string
        }
        ComputedFields: never
        Insert: {
          adesao_centavos?: number | null
          categoria_id: string
          cobra_rastreador?: boolean
          fipe_ate_centavos: number
          fipe_de_centavos: number
          id?: never
          participacao_bps?: number | null
          participacao_centavos?: number | null
          participacao_tipo: Database["public"]["Enums"]["tipo_participacao"]
          tabela_id: string
        }
        Update: {
          adesao_centavos?: number | null
          categoria_id?: string
          cobra_rastreador?: boolean
          fipe_ate_centavos?: number
          fipe_de_centavos?: number
          id?: never
          participacao_bps?: number | null
          participacao_centavos?: number | null
          participacao_tipo?: Database["public"]["Enums"]["tipo_participacao"]
          tabela_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faixas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faixas_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_de_preco"
            referencedColumns: ["id"]
          },
        ]
      }
      lista_marcas: {
        Row: {
          ano_minimo: number | null
          categoria_id: string
          id: number
          lista_id: string
          marca: string
          marca_normalizada: string
        }
        ComputedFields: never
        Insert: {
          ano_minimo?: number | null
          categoria_id: string
          id?: never
          lista_id: string
          marca: string
          marca_normalizada: string
        }
        Update: {
          ano_minimo?: number | null
          categoria_id?: string
          id?: never
          lista_id?: string
          marca?: string
          marca_normalizada?: string
        }
        Relationships: [
          {
            foreignKeyName: "lista_marcas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lista_marcas_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "listas_de_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      lista_modelos: {
        Row: {
          id: number
          lista_marca_id: number
          nome: string
          nome_normalizado: string
          tipo: Database["public"]["Enums"]["tipo_busca_modelo"]
        }
        ComputedFields: never
        Insert: {
          id?: never
          lista_marca_id: number
          nome: string
          nome_normalizado: string
          tipo: Database["public"]["Enums"]["tipo_busca_modelo"]
        }
        Update: {
          id?: never
          lista_marca_id?: number
          nome?: string
          nome_normalizado?: string
          tipo?: Database["public"]["Enums"]["tipo_busca_modelo"]
        }
        Relationships: [
          {
            foreignKeyName: "lista_modelos_lista_marca_id_fkey"
            columns: ["lista_marca_id"]
            isOneToOne: false
            referencedRelation: "lista_marcas"
            referencedColumns: ["id"]
          },
        ]
      }
      listas_de_veiculos: {
        Row: {
          id: string
        }
        ComputedFields: never
        Insert: {
          id: string
        }
        Update: {
          id?: string
        }
        Relationships: []
      }
      negociacoes: {
        Row: {
          ano_modelo: number | null
          base_id: string
          cliente_id: string
          criada_em: string
          etapa: Database["public"]["Enums"]["etapa_funil"]
          etapa_mudou_em: string
          id: string
          marca: string
          modelo: string
          placa: string | null
          proposta_enviada_em: string | null
          tipo: Database["public"]["Enums"]["tipo_veiculo"]
          uf: string | null
          valor_fipe_centavos: number
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          ano_modelo?: number | null
          base_id: string
          cliente_id: string
          criada_em?: string
          etapa?: Database["public"]["Enums"]["etapa_funil"]
          etapa_mudou_em?: string
          id?: string
          marca: string
          modelo: string
          placa?: string | null
          proposta_enviada_em?: string | null
          tipo: Database["public"]["Enums"]["tipo_veiculo"]
          uf?: string | null
          valor_fipe_centavos: number
          vendedor_id: string
        }
        Update: {
          ano_modelo?: number | null
          base_id?: string
          cliente_id?: string
          criada_em?: string
          etapa?: Database["public"]["Enums"]["etapa_funil"]
          etapa_mudou_em?: string
          id?: string
          marca?: string
          modelo?: string
          placa?: string | null
          proposta_enviada_em?: string | null
          tipo?: Database["public"]["Enums"]["tipo_veiculo"]
          uf?: string | null
          valor_fipe_centavos?: number
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "negociacoes_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "bases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negociacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negociacoes_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          ativo: boolean
          base_id: string
          criado_em: string
          id: string
          nome: string
          papel: Database["public"]["Enums"]["papel_usuario"]
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          base_id: string
          criado_em?: string
          id: string
          nome: string
          papel?: Database["public"]["Enums"]["papel_usuario"]
          whatsapp: string
        }
        Update: {
          ativo?: boolean
          base_id?: string
          criado_em?: string
          id?: string
          nome?: string
          papel?: Database["public"]["Enums"]["papel_usuario"]
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfis_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "bases"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_adicionais: {
        Row: {
          adicional_id: string
          ordem: number
          plano_id: string
          preco_centavos: number
          regional_id: string
        }
        ComputedFields: never
        Insert: {
          adicional_id: string
          ordem: number
          plano_id: string
          preco_centavos: number
          regional_id: string
        }
        Update: {
          adicional_id?: string
          ordem?: number
          plano_id?: string
          preco_centavos?: number
          regional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_adicionais_adicional_id_fkey"
            columns: ["adicional_id"]
            isOneToOne: false
            referencedRelation: "adicionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_adicionais_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_adicionais_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_regionais: {
        Row: {
          plano_id: string
          regional_id: string
        }
        ComputedFields: never
        Insert: {
          plano_id: string
          regional_id: string
        }
        Update: {
          plano_id?: string
          regional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_regionais_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_regionais_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      plano_servicos: {
        Row: {
          detalhe: string | null
          ordem: number
          plano_id: string
          regional_id: string
          servico_id: string
        }
        ComputedFields: never
        Insert: {
          detalhe?: string | null
          ordem: number
          plano_id: string
          regional_id: string
          servico_id: string
        }
        Update: {
          detalhe?: string | null
          ordem?: number
          plano_id?: string
          regional_id?: string
          servico_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_servicos_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_servicos_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plano_servicos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "servicos"
            referencedColumns: ["id"]
          },
        ]
      }
      planos: {
        Row: {
          descricao: string | null
          id: string
          nome: string
          ordem: number
          tipo_veiculo: Database["public"]["Enums"]["tipo_veiculo"]
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id: string
          nome: string
          ordem: number
          tipo_veiculo: Database["public"]["Enums"]["tipo_veiculo"]
        }
        Update: {
          descricao?: string | null
          id?: string
          nome?: string
          ordem?: number
          tipo_veiculo?: Database["public"]["Enums"]["tipo_veiculo"]
        }
        Relationships: []
      }
      regionais: {
        Row: {
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          id: string
          nome: string
        }
        Update: {
          id?: string
          nome?: string
        }
        Relationships: []
      }
      regional_ufs: {
        Row: {
          regional_id: string
          uf: string
        }
        ComputedFields: never
        Insert: {
          regional_id: string
          uf: string
        }
        Update: {
          regional_id?: string
          uf?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_ufs_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos: {
        Row: {
          descricao: string | null
          id: string
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id: string
          nome: string
          tipo: string
        }
        Update: {
          descricao?: string | null
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      tabelas_de_preco: {
        Row: {
          adesao_padrao_centavos: number
          id: string
          lista_de_veiculos_id: string
          nome: string
          regional_id: string
          vigente_ate: string | null
          vigente_de: string
        }
        ComputedFields: never
        Insert: {
          adesao_padrao_centavos: number
          id: string
          lista_de_veiculos_id: string
          nome: string
          regional_id: string
          vigente_ate?: string | null
          vigente_de: string
        }
        Update: {
          adesao_padrao_centavos?: number
          id?: string
          lista_de_veiculos_id?: string
          nome?: string
          regional_id?: string
          vigente_ate?: string | null
          vigente_de?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabelas_de_preco_lista_de_veiculos_id_fkey"
            columns: ["lista_de_veiculos_id"]
            isOneToOne: false
            referencedRelation: "listas_de_veiculos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabelas_de_preco_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      etapa_funil:
        | "novo_lead"
        | "cotacao"
        | "em_negociacao"
        | "venda"
        | "perdida"
      papel_usuario: "vendedor" | "admin"
      status_cotacao: "ok" | "fora_da_tabela"
      tipo_busca_modelo: "versao" | "familia"
      tipo_participacao: "fixa" | "percentual"
      tipo_veiculo: "carro" | "moto" | "caminhao"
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
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      etapa_funil: [
        "novo_lead",
        "cotacao",
        "em_negociacao",
        "venda",
        "perdida",
      ],
      papel_usuario: ["vendedor", "admin"],
      status_cotacao: ["ok", "fora_da_tabela"],
      tipo_busca_modelo: ["versao", "familia"],
      tipo_participacao: ["fixa", "percentual"],
      tipo_veiculo: ["carro", "moto", "caminhao"],
    },
  },
} as const
