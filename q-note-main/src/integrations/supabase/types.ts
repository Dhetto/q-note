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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      books: {
        Row: {
          chapters: string | null
          created_at: string
          description: string | null
          for_hurf_makhraj: boolean
          for_tahfidz: boolean
          for_tajweed: boolean
          id: string
          is_default: boolean
          module_id: string | null
          module_key: string | null
          title: string
          total_pages: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          chapters?: string | null
          created_at?: string
          description?: string | null
          for_hurf_makhraj?: boolean
          for_tahfidz?: boolean
          for_tajweed?: boolean
          id?: string
          is_default?: boolean
          module_id?: string | null
          module_key?: string | null
          title: string
          total_pages?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          chapters?: string | null
          created_at?: string
          description?: string | null
          for_hurf_makhraj?: boolean
          for_tahfidz?: boolean
          for_tajweed?: boolean
          id?: string
          is_default?: boolean
          module_id?: string | null
          module_key?: string | null
          title?: string
          total_pages?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "books_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      category_assessment_criteria: {
        Row: {
          category_id: string
          created_at: string
          id: string
          name: string
          sort_order: number
          weight_percentage: number
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          weight_percentage?: number
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          weight_percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "category_assessment_criteria_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "competition_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_assessment_criteria: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          name: string
          sort_order: number
          weight_percentage: number
        }
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          weight_percentage?: number
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          weight_percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "competition_assessment_criteria_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_categories: {
        Row: {
          category_type: Database["public"]["Enums"]["category_type"]
          competition_id: string
          config: Json | null
          created_at: string
          id: string
          name: string
          status: string
          updated_at: string
        }
        Insert: {
          category_type?: Database["public"]["Enums"]["category_type"]
          competition_id: string
          config?: Json | null
          created_at?: string
          id?: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          category_type?: Database["public"]["Enums"]["category_type"]
          competition_id?: string
          config?: Json | null
          created_at?: string
          id?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_categories_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_judges: {
        Row: {
          competition_id: string
          created_at: string
          display_name: string | null
          id: string
          password_hash: string
          username: string
        }
        Insert: {
          competition_id: string
          created_at?: string
          display_name?: string | null
          id?: string
          password_hash: string
          username: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          display_name?: string | null
          id?: string
          password_hash?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_judges_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_members: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["competition_role"]
          user_id: string
        }
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["competition_role"]
          user_id: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["competition_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_members_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_participants: {
        Row: {
          age: number
          category_id: string | null
          competition_id: string
          created_at: string
          id: string
          name: string
          photo_url: string | null
          sex: Database["public"]["Enums"]["participant_sex"]
          student_id: string | null
          updated_at: string
        }
        Insert: {
          age: number
          category_id?: string | null
          competition_id: string
          created_at?: string
          id?: string
          name: string
          photo_url?: string | null
          sex?: Database["public"]["Enums"]["participant_sex"]
          student_id?: string | null
          updated_at?: string
        }
        Update: {
          age?: number
          category_id?: string | null
          competition_id?: string
          created_at?: string
          id?: string
          name?: string
          photo_url?: string | null
          sex?: Database["public"]["Enums"]["participant_sex"]
          student_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_participants_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "competition_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_participants_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_prompts: {
        Row: {
          created_at: string
          end_verse: number | null
          id: string
          participant_selection_method: Database["public"]["Enums"]["selection_method"]
          prompt_number: number
          round_id: string
          selection_method: Database["public"]["Enums"]["selection_method"]
          start_verse: number | null
          status: Database["public"]["Enums"]["round_status"]
          surah_number: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_verse?: number | null
          id?: string
          participant_selection_method?: Database["public"]["Enums"]["selection_method"]
          prompt_number?: number
          round_id: string
          selection_method?: Database["public"]["Enums"]["selection_method"]
          start_verse?: number | null
          status?: Database["public"]["Enums"]["round_status"]
          surah_number?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_verse?: number | null
          id?: string
          participant_selection_method?: Database["public"]["Enums"]["selection_method"]
          prompt_number?: number
          round_id?: string
          selection_method?: Database["public"]["Enums"]["selection_method"]
          start_verse?: number | null
          status?: Database["public"]["Enums"]["round_status"]
          surah_number?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_prompts_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "competition_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_rounds: {
        Row: {
          category_id: string
          competition_id: string
          created_at: string
          display_format: string | null
          id: string
          prompts_per_participant: number
          round_number: number
          round_type: Database["public"]["Enums"]["round_type"]
          scoring_method: Database["public"]["Enums"]["scoring_method"]
          status: Database["public"]["Enums"]["round_status"]
          title: string
          updated_at: string
          verse_control: string | null
          verses_per_prompt: number
        }
        Insert: {
          category_id: string
          competition_id: string
          created_at?: string
          display_format?: string | null
          id?: string
          prompts_per_participant?: number
          round_number?: number
          round_type?: Database["public"]["Enums"]["round_type"]
          scoring_method?: Database["public"]["Enums"]["scoring_method"]
          status?: Database["public"]["Enums"]["round_status"]
          title: string
          updated_at?: string
          verse_control?: string | null
          verses_per_prompt?: number
        }
        Update: {
          category_id?: string
          competition_id?: string
          created_at?: string
          display_format?: string | null
          id?: string
          prompts_per_participant?: number
          round_number?: number
          round_type?: Database["public"]["Enums"]["round_type"]
          scoring_method?: Database["public"]["Enums"]["scoring_method"]
          status?: Database["public"]["Enums"]["round_status"]
          title?: string
          updated_at?: string
          verse_control?: string | null
          verses_per_prompt?: number
        }
        Relationships: [
          {
            foreignKeyName: "competition_rounds_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "competition_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_rounds_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      competitions: {
        Row: {
          banner_url: string | null
          created_at: string
          end_date: string | null
          id: string
          start_date: string | null
          status: Database["public"]["Enums"]["competition_status"]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          banner_url?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["competition_status"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          banner_url?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["competition_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      correction_notes: {
        Row: {
          category: string
          created_at: string
          id: string
          letter_text: string
          level: number
          mistake_type: string
          module: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          letter_text: string
          level: number
          mistake_type: string
          module?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          letter_text?: string
          level?: number
          mistake_type?: string
          module?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      guardian_students: {
        Row: {
          created_at: string
          guardian_id: string
          id: string
          student_id: string
        }
        Insert: {
          created_at?: string
          guardian_id: string
          id?: string
          student_id: string
        }
        Update: {
          created_at?: string
          guardian_id?: string
          id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardian_students_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "guardians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardian_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      guardians: {
        Row: {
          contact: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          password_hash: string | null
          photo_url: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          contact?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          password_hash?: string | null
          photo_url?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          contact?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          password_hash?: string | null
          photo_url?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      letter_notes: {
        Row: {
          audio_url: string | null
          category: string | null
          created_at: string | null
          id: string
          letter: string
          note_text: string | null
          practice_date: string
          severity: string | null
          student_id: string | null
          subcategory: string | null
          teacher_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          audio_url?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          letter: string
          note_text?: string | null
          practice_date?: string
          severity?: string | null
          student_id?: string | null
          subcategory?: string | null
          teacher_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          audio_url?: string | null
          category?: string | null
          created_at?: string | null
          id?: string
          letter?: string
          note_text?: string | null
          practice_date?: string
          severity?: string | null
          student_id?: string | null
          subcategory?: string | null
          teacher_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "letter_notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letter_notes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      level_modules: {
        Row: {
          book_id: string | null
          created_at: string
          id: string
          level_id: string
          module_key: string
          user_id: string
        }
        Insert: {
          book_id?: string | null
          created_at?: string
          id?: string
          level_id: string
          module_key: string
          user_id: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          id?: string
          level_id?: string
          module_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "level_modules_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "level_modules_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "student_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      prompt_participants: {
        Row: {
          created_at: string
          id: string
          participant_id: string
          prompt_id: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          participant_id: string
          prompt_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          participant_id?: string
          prompt_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "prompt_participants_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "competition_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_participants_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "competition_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      prompt_scores: {
        Row: {
          created_at: string
          criterion_id: string
          id: string
          judge_user_id: string
          participant_id: string
          prompt_id: string
          score: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          criterion_id: string
          id?: string
          judge_user_id: string
          participant_id: string
          prompt_id: string
          score?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          criterion_id?: string
          id?: string
          judge_user_id?: string
          participant_id?: string
          prompt_id?: string
          score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_scores_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "competition_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_scores_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "competition_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_progress: {
        Row: {
          book_id: string | null
          created_at: string
          id: string
          last_chapter_read: string | null
          last_page_read: number | null
          practice_date: string
          remarks: string | null
          student_id: string | null
          teacher_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id?: string | null
          created_at?: string
          id?: string
          last_chapter_read?: string | null
          last_page_read?: number | null
          practice_date?: string
          remarks?: string | null
          student_id?: string | null
          teacher_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          id?: string
          last_chapter_read?: string | null
          last_page_read?: number | null
          practice_date?: string
          remarks?: string | null
          student_id?: string | null
          teacher_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_progress_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reading_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reading_progress_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      round_assessment_criteria: {
        Row: {
          created_at: string
          id: string
          name: string
          round_id: string
          sort_order: number
          weight_percentage: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          round_id: string
          sort_order?: number
          weight_percentage?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          round_id?: string
          sort_order?: number
          weight_percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "round_assessment_criteria_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "competition_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      session_students: {
        Row: {
          created_at: string
          id: string
          session_id: string
          sort_order: number
          student_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          session_id: string
          sort_order?: number
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          session_id?: string
          sort_order?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_students_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "teaching_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_levels: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      student_notes: {
        Row: {
          created_at: string
          id: string
          letter_note_id: string
          note_text: string
          student_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          letter_note_id: string
          note_text: string
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          letter_note_id?: string
          note_text?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_notes_letter_note_id_fkey"
            columns: ["letter_note_id"]
            isOneToOne: false
            referencedRelation: "letter_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          age: number | null
          created_at: string | null
          id: string
          level: string | null
          level_id: string | null
          name: string
          notes: string | null
          password_hash: string | null
          photo_url: string | null
          teacher_id: string | null
          updated_at: string | null
          user_id: string
          username: string | null
        }
        Insert: {
          age?: number | null
          created_at?: string | null
          id?: string
          level?: string | null
          level_id?: string | null
          name: string
          notes?: string | null
          password_hash?: string | null
          photo_url?: string | null
          teacher_id?: string | null
          updated_at?: string | null
          user_id: string
          username?: string | null
        }
        Update: {
          age?: number | null
          created_at?: string | null
          id?: string
          level?: string | null
          level_id?: string | null
          name?: string
          notes?: string | null
          password_hash?: string | null
          photo_url?: string | null
          teacher_id?: string | null
          updated_at?: string | null
          user_id?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "student_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      surah_notes: {
        Row: {
          audio_url: string | null
          ayah_number: number | null
          category: string | null
          created_at: string
          end_offset: number | null
          highlighted_text: string | null
          id: string
          note_text: string | null
          note_type: string | null
          severity: string
          start_offset: number | null
          status: string
          student_id: string | null
          subcategory: string | null
          surah_number: number
          teacher_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          audio_url?: string | null
          ayah_number?: number | null
          category?: string | null
          created_at?: string
          end_offset?: number | null
          highlighted_text?: string | null
          id?: string
          note_text?: string | null
          note_type?: string | null
          severity?: string
          start_offset?: number | null
          status?: string
          student_id?: string | null
          subcategory?: string | null
          surah_number: number
          teacher_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          audio_url?: string | null
          ayah_number?: number | null
          category?: string | null
          created_at?: string
          end_offset?: number | null
          highlighted_text?: string | null
          id?: string
          note_text?: string | null
          note_type?: string | null
          severity?: string
          start_offset?: number | null
          status?: string
          student_id?: string | null
          subcategory?: string | null
          surah_number?: number
          teacher_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "surah_notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surah_notes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          contact: string | null
          created_at: string
          gender: string | null
          id: string
          name: string
          notes: string | null
          password_hash: string | null
          photo_url: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          contact?: string | null
          created_at?: string
          gender?: string | null
          id?: string
          name: string
          notes?: string | null
          password_hash?: string | null
          photo_url?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          contact?: string | null
          created_at?: string
          gender?: string | null
          id?: string
          name?: string
          notes?: string | null
          password_hash?: string | null
          photo_url?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      teaching_sessions: {
        Row: {
          book_id: string | null
          book_number: string | null
          created_at: string
          end_chapter: string | null
          end_page: number | null
          ended_at: string | null
          id: string
          level_id: string | null
          module_key: string | null
          session_name: string | null
          start_page: number | null
          started_at: string | null
          status: string
          teacher_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id?: string | null
          book_number?: string | null
          created_at?: string
          end_chapter?: string | null
          end_page?: number | null
          ended_at?: string | null
          id?: string
          level_id?: string | null
          module_key?: string | null
          session_name?: string | null
          start_page?: number | null
          started_at?: string | null
          status?: string
          teacher_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string | null
          book_number?: string | null
          created_at?: string
          end_chapter?: string | null
          end_page?: number | null
          ended_at?: string | null
          id?: string
          level_id?: string | null
          module_key?: string | null
          session_name?: string | null
          start_page?: number | null
          started_at?: string | null
          status?: string
          teacher_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_sessions_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_sessions_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "student_levels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_sessions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      theory_entries: {
        Row: {
          audio_url: string | null
          category: string | null
          common_mistakes: string | null
          content: string
          correction_tips: string | null
          created_at: string | null
          example: string | null
          id: string
          image_url: string | null
          is_published: boolean | null
          metadata: Json | null
          module: string
          sort_order: number | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          audio_url?: string | null
          category?: string | null
          common_mistakes?: string | null
          content: string
          correction_tips?: string | null
          created_at?: string | null
          example?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          metadata?: Json | null
          module: string
          sort_order?: number | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          audio_url?: string | null
          category?: string | null
          common_mistakes?: string | null
          content?: string
          correction_tips?: string | null
          created_at?: string | null
          example?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          metadata?: Json | null
          module?: string
          sort_order?: number | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_competition_judge: {
        Args: {
          _competition_id: string
          _display_name?: string
          _password: string
          _username: string
        }
        Returns: string
      }
      get_guardian_children: { Args: { _guardian_id: string }; Returns: Json }
      get_guardian_children_sessions: {
        Args: { _guardian_id: string }
        Returns: Json
      }
      get_judge_competition_data: { Args: { _judge_id: string }; Returns: Json }
      get_judge_round_data: {
        Args: { _judge_id: string; _round_id: string }
        Returns: Json
      }
      get_student_class_sessions: {
        Args: { _student_id: string }
        Returns: Json
      }
      get_student_session_corrections: {
        Args: { _session_id: string; _student_id: string }
        Returns: Json
      }
      get_student_theory_entries: {
        Args: { _student_id: string }
        Returns: Json
      }
      get_teacher_letter_notes: {
        Args: { _student_id?: string; _teacher_id: string }
        Returns: Json
      }
      get_teacher_session_detail: {
        Args: { _session_id: string; _teacher_id: string }
        Returns: Json
      }
      get_teacher_sessions: { Args: { _teacher_id: string }; Returns: Json }
      get_teacher_students: { Args: { _teacher_id: string }; Returns: Json }
      get_theory_related_corrections: {
        Args: { _category?: string; _module: string; _student_id: string }
        Returns: Json
      }
      has_competition_role: {
        Args: {
          _competition_id: string
          _roles: Database["public"]["Enums"]["competition_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      is_competition_owner: {
        Args: { _competition_id: string; _user_id: string }
        Returns: boolean
      }
      judge_submit_score: {
        Args: {
          _criterion_id: string
          _judge_id: string
          _participant_id: string
          _prompt_id: string
          _score: number
        }
        Returns: undefined
      }
      set_guardian_credentials: {
        Args: { _guardian_id: string; _password: string; _username: string }
        Returns: undefined
      }
      set_student_credentials: {
        Args: { _password: string; _student_id: string; _username: string }
        Returns: undefined
      }
      set_teacher_credentials: {
        Args: { _password: string; _teacher_id: string; _username: string }
        Returns: undefined
      }
      student_create_note: {
        Args: {
          _letter_note_id: string
          _note_text: string
          _student_id: string
        }
        Returns: Json
      }
      student_delete_note: {
        Args: { _note_id: string; _student_id: string }
        Returns: undefined
      }
      student_update_note: {
        Args: { _note_id: string; _note_text: string; _student_id: string }
        Returns: undefined
      }
      teacher_create_letter_note: {
        Args: {
          _category?: string
          _letter: string
          _note_text?: string
          _severity?: string
          _student_id: string
          _subcategory?: string
          _teacher_id: string
        }
        Returns: Json
      }
      teacher_create_session:
        | {
            Args: {
              _book_id?: string
              _book_number?: string
              _session_name?: string
              _start_page?: number
              _teacher_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              _book_id?: string
              _book_number?: string
              _level_id?: string
              _module_key?: string
              _session_name?: string
              _start_page?: number
              _teacher_id: string
            }
            Returns: Json
          }
      teacher_toggle_session_student: {
        Args: { _session_id: string; _student_id: string; _teacher_id: string }
        Returns: undefined
      }
      teacher_update_session_status: {
        Args: { _session_id: string; _status: string; _teacher_id: string }
        Returns: undefined
      }
      update_competition_judge: {
        Args: {
          _display_name?: string
          _judge_id: string
          _password?: string
          _username: string
        }
        Returns: undefined
      }
      verify_guardian_credentials: {
        Args: { _password: string; _username: string }
        Returns: Json
      }
      verify_judge_credentials: {
        Args: { _competition_id: string; _password: string; _username: string }
        Returns: string
      }
      verify_judge_credentials_any: {
        Args: { _password: string; _username: string }
        Returns: Json
      }
      verify_student_credentials: {
        Args: { _password: string; _username: string }
        Returns: Json
      }
      verify_teacher_credentials: {
        Args: { _password: string; _username: string }
        Returns: Json
      }
    }
    Enums: {
      category_type: "age_range" | "level_based"
      competition_role: "admin" | "judge" | "viewer"
      competition_status: "planned" | "live" | "completed"
      participant_sex: "male" | "female"
      round_status: "planned" | "live" | "completed"
      round_type: "reading" | "memorizing"
      scoring_method: "manual" | "automatic" | "hybrid"
      selection_method: "random" | "manual"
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
      category_type: ["age_range", "level_based"],
      competition_role: ["admin", "judge", "viewer"],
      competition_status: ["planned", "live", "completed"],
      participant_sex: ["male", "female"],
      round_status: ["planned", "live", "completed"],
      round_type: ["reading", "memorizing"],
      scoring_method: ["manual", "automatic", "hybrid"],
      selection_method: ["random", "manual"],
    },
  },
} as const
