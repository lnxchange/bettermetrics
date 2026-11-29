export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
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
          operationName?: string
          query?: string
          variables?: Json
          extensions?: Json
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
      chats: {
        Row: {
          id: string
          payload: Json | null
          user_id: string | null
        }
        Insert: {
          id: string
          payload?: Json | null
          user_id?: string | null
        }
        Update: {
          id?: string
          payload?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'chats_user_id_fkey'
            columns: ['user_id']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      document_embeddings: {
        Row: {
          id: string
          document_id: string
          document_type: string
          chunk_text: string
          embedding: number[] | null
          chunk_index: number
          metadata: Json | null
          created_at: string | null
        }
        Insert: {
          id?: string
          document_id: string
          document_type: string
          chunk_text: string
          embedding?: number[] | null
          chunk_index: number
          metadata?: Json | null
          created_at?: string | null
        }
        Update: {
          id?: string
          document_id?: string
          document_type?: string
          chunk_text?: string
          embedding?: number[] | null
          chunk_index?: number
          metadata?: Json | null
          created_at?: string | null
        }
        Relationships: []
      }
      glossary_entries: {
        Row: {
          slug: string
          term: string
          letter: string
          definition: string
          explanation: string
          derivation: string | null
          epistemic_status: string | null
          cross_references: string[]
          notes: string | null
          source_sha: string
          position: number
          updated_at: string
        }
        Insert: {
          slug: string
          term: string
          letter: string
          definition: string
          explanation?: string
          derivation?: string | null
          epistemic_status?: string | null
          cross_references?: string[]
          notes?: string | null
          source_sha: string
          position: number
          updated_at?: string
        }
        Update: {
          slug?: string
          term?: string
          letter?: string
          definition?: string
          explanation?: string
          derivation?: string | null
          epistemic_status?: string | null
          cross_references?: string[]
          notes?: string | null
          source_sha?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      treatise_chapters: {
        Row: {
          slug: string
          title: string
          label: string
          part: string
          markdown: string
          headings: Json
          source_sha: string
          source_date: string | null
          position: number
          updated_at: string
        }
        Insert: {
          slug: string
          title: string
          label: string
          part: string
          markdown: string
          headings?: Json
          source_sha: string
          source_date?: string | null
          position: number
          updated_at?: string
        }
        Update: {
          slug?: string
          title?: string
          label?: string
          part?: string
          markdown?: string
          headings?: Json
          source_sha?: string
          source_date?: string | null
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      treatise_section_moves: {
        Row: {
          id: number
          from_section: string
          from_slug: string
          to_section: string | null
          to_slug: string
          published_at: string
        }
        Insert: {
          id?: number
          from_section: string
          from_slug: string
          to_section?: string | null
          to_slug: string
          published_at?: string
        }
        Update: {
          id?: number
          from_section?: string
          from_slug?: string
          to_section?: string | null
          to_slug?: string
          published_at?: string
        }
        Relationships: []
      }
      treatise_sections: {
        Row: {
          id: string
          doc_slug: string
          doc_label: string
          doc_title: string
          kind: string
          section: string | null
          heading: string
          level: number
          path: string[]
          anchor: string
          position: number
          body: string
          content_sha: string
          terms: string[]
          defines: string[]
          cites: string[]
          edition: string
        }
        Insert: {
          id: string
          doc_slug: string
          doc_label: string
          doc_title: string
          kind: string
          section?: string | null
          heading: string
          level: number
          path?: string[]
          anchor: string
          position: number
          body: string
          content_sha: string
          terms?: string[]
          defines?: string[]
          cites?: string[]
          edition: string
        }
        Update: {
          id?: string
          doc_slug?: string
          doc_label?: string
          doc_title?: string
          kind?: string
          section?: string | null
          heading?: string
          level?: number
          path?: string[]
          anchor?: string
          position?: number
          body?: string
          content_sha?: string
          terms?: string[]
          defines?: string[]
          cites?: string[]
          edition?: string
        }
        Relationships: []
      }
      treatise_section_chunks: {
        Row: {
          section_id: string
          chunk_index: number
          chunk_text: string
          content_sha: string
          embedding: string
        }
        Insert: {
          section_id: string
          chunk_index: number
          chunk_text: string
          content_sha: string
          embedding: string
        }
        Update: {
          section_id?: string
          chunk_index?: number
          chunk_text?: string
          content_sha?: string
          embedding?: string
        }
        Relationships: [
          {
            foreignKeyName: 'treatise_section_chunks_section_id_fkey'
            columns: ['section_id']
            referencedRelation: 'treatise_sections'
            referencedColumns: ['id']
          }
        ]
      }
      treatise_term_homes: {
        Row: {
          term_slug: string
          section_id: string
          rank: number
        }
        Insert: {
          term_slug: string
          section_id: string
          rank: number
        }
        Update: {
          term_slug?: string
          section_id?: string
          rank?: number
        }
        Relationships: [
          {
            foreignKeyName: 'treatise_term_homes_section_id_fkey'
            columns: ['section_id']
            referencedRelation: 'treatise_sections'
            referencedColumns: ['id']
          }
        ]
      }
      rag_documents: {
        Row: {
          id: string
          title: string
          content: string | null
          file_url: string | null
          file_type: string | null
          metadata: Json | null
          uploaded_by: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          title: string
          content?: string | null
          file_url?: string | null
          file_type?: string | null
          metadata?: Json | null
          uploaded_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          title?: string
          content?: string | null
          file_url?: string | null
          file_type?: string | null
          metadata?: Json | null
          uploaded_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'rag_documents_uploaded_by_fkey'
            columns: ['uploaded_by']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      research_documents: {
        Row: {
          id: string
          title: string
          description: string | null
          file_url: string
          file_type: string
          file_size: number | null
          uploaded_by: string | null
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          file_url: string
          file_type: string
          file_size?: number | null
          uploaded_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          file_url?: string
          file_type?: string
          file_size?: number | null
          uploaded_by?: string | null
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'research_documents_uploaded_by_fkey'
            columns: ['uploaded_by']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      download_tracking: {
        Row: {
          id: string
          user_id: string
          document_id: string
          downloaded_at: string
          user_email: string
          user_metadata: Json | null
        }
        Insert: {
          id?: string
          user_id: string
          document_id: string
          downloaded_at?: string
          user_email: string
          user_metadata?: Json | null
        }
        Update: {
          id?: string
          user_id?: string
          document_id?: string
          downloaded_at?: string
          user_email?: string
          user_metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: 'download_tracking_user_id_fkey'
            columns: ['user_id']
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'download_tracking_document_id_fkey'
            columns: ['document_id']
            referencedRelation: 'research_documents'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      match_documents: {
        Args: {
          query_embedding: number[]
          match_threshold?: number
          match_count?: number
          p_document_type?: string | null
          p_source?: string | null
        }
        Returns: {
          chunk_text: string
          metadata: Json | null
          document_id: string
          chunk_index: number
          similarity_score: number
        }[]
      }
      match_treatise_sections: {
        Args: {
          query_embedding: number[]
          query_text: string
          match_count?: number
        }
        Returns: {
          section_id: string
          score: number
        }[]
      }
      treatise_section_best_chunks: {
        Args: {
          target_section_id: string
          query_embedding: number[]
          match_count?: number
        }
        Returns: {
          chunk_index: number
          chunk_text: string
          distance: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  storage: {
    Tables: {
      buckets: {
        Row: {
          allowed_mime_types: string[] | null
          avif_autodetection: boolean | null
          created_at: string | null
          file_size_limit: number | null
          id: string
          name: string
          owner: string | null
          public: boolean | null
          updated_at: string | null
        }
        Insert: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id: string
          name: string
          owner?: string | null
          public?: boolean | null
          updated_at?: string | null
        }
        Update: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id?: string
          name?: string
          owner?: string | null
          public?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'buckets_owner_fkey'
            columns: ['owner']
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      migrations: {
        Row: {
          executed_at: string | null
          hash: string
          id: number
          name: string
        }
        Insert: {
          executed_at?: string | null
          hash: string
          id: number
          name: string
        }
        Update: {
          executed_at?: string | null
          hash?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      objects: {
        Row: {
          bucket_id: string | null
          created_at: string | null
          id: string
          last_accessed_at: string | null
          metadata: Json | null
          name: string | null
          owner: string | null
          path_tokens: string[] | null
          updated_at: string | null
          version: string | null
        }
        Insert: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          version?: string | null
        }
        Update: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'objects_bucketId_fkey'
            columns: ['bucket_id']
            referencedRelation: 'buckets'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_insert_object: {
        Args: {
          bucketid: string
          name: string
          owner: string
          metadata: Json
        }
        Returns: undefined
      }
      extension: {
        Args: {
          name: string
        }
        Returns: string
      }
      filename: {
        Args: {
          name: string
        }
        Returns: string
      }
      foldername: {
        Args: {
          name: string
        }
        Returns: unknown
      }
      get_size_by_bucket: {
        Args: Record<PropertyKey, never>
        Returns: {
          size: number
          bucket_id: string
        }[]
      }
      search: {
        Args: {
          prefix: string
          bucketname: string
          limits?: number
          levels?: number
          offsets?: number
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          name: string
          id: string
          updated_at: string
          created_at: string
          last_accessed_at: string
          metadata: Json
        }[]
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
