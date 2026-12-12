
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "agenda_items": {
                  Row: {
                    "at_time": string | null,"created_at": string,"details": string | null,"id": string,"minutes": number,"on_date": string,"professional_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at_time"?: string | null,"created_at"?: string,"details"?: string | null,"id"?: string,"minutes"?: number,"on_date": string,"professional_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "at_time"?: string | null,"created_at"?: string,"details"?: string | null,"id"?: string,"minutes"?: number,"on_date"?: string,"professional_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agenda_items_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"care_link_id": string | null,"created_at": string,"id": number,"patient_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"care_link_id"?: string | null,"created_at"?: string,"id"?: never,"patient_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"care_link_id"?: string | null,"created_at"?: string,"id"?: never,"patient_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"calendar_feeds": {
                  Row: {
                    "created_at": string,"initials": boolean,"professional_id": string,"read_at": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"initials"?: boolean,"professional_id": string,"read_at"?: string | null,"token_hash": string
                  }
                  Update: {
                    "created_at"?: string,"initials"?: boolean,"professional_id"?: string,"read_at"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_feeds_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"care_links": {
                  Row: {
                    "confirmed_on": string | null,"confirmed_time": string | null,"consent_version": string,"consented_at": string,"created_at": string,"ended_at": string | null,"ended_by": string | null,"id": string,"next_is_extra": boolean,"next_session_on": string | null,"next_session_time": string,"patient_id": string,"patient_name": string,"professional_id": string | null,"professional_name": string | null,"regular_session_on": string | null,"regular_session_time": string | null,"session_every_days": number,"session_minutes": number,"status": Database["public"]['Enums']["link_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_on"?: string | null,"confirmed_time"?: string | null,"consent_version": string,"consented_at"?: string,"created_at"?: string,"ended_at"?: string | null,"ended_by"?: string | null,"id"?: string,"next_is_extra"?: boolean,"next_session_on"?: string | null,"next_session_time"?: string,"patient_id": string,"patient_name": string,"professional_id"?: string | null,"professional_name"?: string | null,"regular_session_on"?: string | null,"regular_session_time"?: string | null,"session_every_days"?: number,"session_minutes"?: number,"status"?: Database["public"]['Enums']["link_status"],"updated_at"?: string
                  }
                  Update: {
                    "confirmed_on"?: string | null,"confirmed_time"?: string | null,"consent_version"?: string,"consented_at"?: string,"created_at"?: string,"ended_at"?: string | null,"ended_by"?: string | null,"id"?: string,"next_is_extra"?: boolean,"next_session_on"?: string | null,"next_session_time"?: string,"patient_id"?: string,"patient_name"?: string,"professional_id"?: string | null,"professional_name"?: string | null,"regular_session_on"?: string | null,"regular_session_time"?: string | null,"session_every_days"?: number,"session_minutes"?: number,"status"?: Database["public"]['Enums']["link_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "care_links_patient_id_fkey"
      columns: ["patient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "care_links_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_records": {
                  Row: {
                    "created_at": string,"id": string,"record_date": string,"timezone": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"record_date": string,"timezone"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"record_date"?: string,"timezone"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_records_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invites": {
                  Row: {
                    "canceled_at": string | null,"created_at": string,"expires_at": string,"id": string,"next_session_on": string | null,"next_session_time": string | null,"patient_name": string,"professional_id": string,"question_ids": (string)[],"session_every_days": number,"token": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "canceled_at"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"next_session_on"?: string | null,"next_session_time"?: string | null,"patient_name": string,"professional_id": string,"question_ids"?: (string)[],"session_every_days"?: number,"token"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "canceled_at"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"next_session_on"?: string | null,"next_session_time"?: string | null,"patient_name"?: string,"professional_id"?: string,"question_ids"?: (string)[],"session_every_days"?: number,"token"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_professional_id_fkey"
      columns: ["professional_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invites_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"link_questions": {
                  Row: {
                    "care_link_id": string,"disabled_at": string | null,"enabled_at": string,"variable_definition_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "care_link_id": string,"disabled_at"?: string | null,"enabled_at"?: string,"variable_definition_id": string
                  }
                  Update: {
                    "care_link_id"?: string,"disabled_at"?: string | null,"enabled_at"?: string,"variable_definition_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "link_questions_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "link_questions_variable_definition_id_fkey"
      columns: ["variable_definition_id"]
isOneToOne: false
      referencedRelation: "variable_definitions"
      referencedColumns: ["id"]
    }
                  ]
                },"message_reads": {
                  Row: {
                    "care_link_id": string,"last_read_id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "care_link_id": string,"last_read_id": number,"user_id": string
                  }
                  Update: {
                    "care_link_id"?: string,"last_read_id"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_reads_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_reads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"care_link_id": string,"client_id": string,"created_at": string,"from_patient": boolean,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"care_link_id": string,"client_id": string,"created_at"?: string,"from_patient": boolean,"id"?: never
                  }
                  Update: {
                    "body"?: string,"care_link_id"?: string,"client_id"?: string,"created_at"?: string,"from_patient"?: boolean,"id"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    }
                  ]
                },"metric_entries": {
                  Row: {
                    "created_at": string,"daily_record_id": string,"scale_version_id": string,"updated_at": string,"user_id": string,"value_numeric": number,"variable_definition_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"daily_record_id": string,"scale_version_id": string,"updated_at"?: string,"user_id": string,"value_numeric": number,"variable_definition_id": string
                  }
                  Update: {
                    "created_at"?: string,"daily_record_id"?: string,"scale_version_id"?: string,"updated_at"?: string,"user_id"?: string,"value_numeric"?: number,"variable_definition_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "metric_entries_daily_record_id_fkey"
      columns: ["daily_record_id"]
isOneToOne: false
      referencedRelation: "daily_records"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "metric_entries_scale_version_id_fkey"
      columns: ["scale_version_id"]
isOneToOne: false
      referencedRelation: "scale_versions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "metric_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "metric_entries_variable_definition_id_fkey"
      columns: ["variable_definition_id"]
isOneToOne: false
      referencedRelation: "variable_definitions"
      referencedColumns: ["id"]
    }
                  ]
                },"notes": {
                  Row: {
                    "body": string,"care_link_id": string | null,"created_at": string,"id": string,"kind": Database["public"]['Enums']["note_kind"],"record_date": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"care_link_id"?: string | null,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["note_kind"],"record_date": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"care_link_id"?: string | null,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["note_kind"],"record_date"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notices": {
                  Row: {
                    "care_link_id": string,"created_at": string,"data": NonNullable<Json>,"id": string,"kind": string,"read_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "care_link_id": string,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"kind": string,"read_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "care_link_id"?: string,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"kind"?: string,"read_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notices_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notices_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"planned_sessions": {
                  Row: {
                    "at_time": string,"care_link_id": string,"created_at": string,"is_series": boolean,"on_date": string,"regular_on": string | null,"regular_time": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at_time": string,"care_link_id": string,"created_at"?: string,"is_series"?: boolean,"on_date": string,"regular_on"?: string | null,"regular_time"?: string | null
                  }
                  Update: {
                    "at_time"?: string,"care_link_id"?: string,"created_at"?: string,"is_series"?: boolean,"on_date"?: string,"regular_on"?: string | null,"regular_time"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "planned_sessions_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    }
                  ]
                },"professional_profiles": {
                  Row: {
                    "council": string,"council_number": string,"council_state": string,"created_at": string,"id": string,"updated_at": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "council": string,"council_number": string,"council_state": string,"created_at"?: string,"id": string,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Update: {
                    "council"?: string,"council_number"?: string,"council_state"?: string,"created_at"?: string,"id"?: string,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "professional_profiles_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"id": string,"onboarded_at": string | null,"reminder_time": string | null,"role": Database["public"]['Enums']["user_role"],"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"id": string,"onboarded_at"?: string | null,"reminder_time"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"id"?: string,"onboarded_at"?: string | null,"reminder_time"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"record_revisions": {
                  Row: {
                    "changed_at": string,"daily_record_id": string,"id": number,"previous_value": NonNullable<Json>,"table_name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"daily_record_id": string,"id"?: never,"previous_value": NonNullable<Json>,"table_name": string,"user_id": string
                  }
                  Update: {
                    "changed_at"?: string,"daily_record_id"?: string,"id"?: never,"previous_value"?: NonNullable<Json>,"table_name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "record_revisions_daily_record_id_fkey"
      columns: ["daily_record_id"]
isOneToOne: false
      referencedRelation: "daily_records"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "record_revisions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"scale_versions": {
                  Row: {
                    "anchors": (string)[] | null,"high_label": string | null,"id": string,"label": string,"low_label": string | null,"short_label": string | null,"valid_from": string,"variable_definition_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "anchors"?: (string)[] | null,"high_label"?: string | null,"id"?: string,"label": string,"low_label"?: string | null,"short_label"?: string | null,"valid_from"?: string,"variable_definition_id": string,"version": number
                  }
                  Update: {
                    "anchors"?: (string)[] | null,"high_label"?: string | null,"id"?: string,"label"?: string,"low_label"?: string | null,"short_label"?: string | null,"valid_from"?: string,"variable_definition_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "scale_versions_variable_definition_id_fkey"
      columns: ["variable_definition_id"]
isOneToOne: false
      referencedRelation: "variable_definitions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_requests": {
                  Row: {
                    "care_link_id": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["session_request_kind"],"proposed_on": string | null,"proposed_time": string | null,"resolved_at": string | null,"session_on": string,"session_time": string,"status": Database["public"]['Enums']["session_request_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "care_link_id": string,"created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["session_request_kind"],"proposed_on"?: string | null,"proposed_time"?: string | null,"resolved_at"?: string | null,"session_on": string,"session_time": string,"status"?: Database["public"]['Enums']["session_request_status"]
                  }
                  Update: {
                    "care_link_id"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["session_request_kind"],"proposed_on"?: string | null,"proposed_time"?: string | null,"resolved_at"?: string | null,"session_on"?: string,"session_time"?: string,"status"?: Database["public"]['Enums']["session_request_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_requests_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    }
                  ]
                },"sessions": {
                  Row: {
                    "care_link_id": string,"closed_at": string,"created_at": string,"held_on": string,"held_time": string | null,"id": string,"moved": Json | null,"outcome": Database["public"]['Enums']["session_outcome"]
                  }
                  ComputedFields: never
                  Insert: {
                    "care_link_id": string,"closed_at"?: string,"created_at"?: string,"held_on": string,"held_time"?: string | null,"id"?: string,"moved"?: Json | null,"outcome"?: Database["public"]['Enums']["session_outcome"]
                  }
                  Update: {
                    "care_link_id"?: string,"closed_at"?: string,"created_at"?: string,"held_on"?: string,"held_time"?: string | null,"id"?: string,"moved"?: Json | null,"outcome"?: Database["public"]['Enums']["session_outcome"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "sessions_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    }
                  ]
                },"share_grants": {
                  Row: {
                    "care_link_id": string,"category": Database["public"]['Enums']["share_category"],"granted_at": string,"id": string,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "care_link_id": string,"category": Database["public"]['Enums']["share_category"],"granted_at"?: string,"id"?: string,"revoked_at"?: string | null
                  }
                  Update: {
                    "care_link_id"?: string,"category"?: Database["public"]['Enums']["share_category"],"granted_at"?: string,"id"?: string,"revoked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "share_grants_care_link_id_fkey"
      columns: ["care_link_id"]
isOneToOne: false
      referencedRelation: "care_links"
      referencedColumns: ["id"]
    }
                  ]
                },"variable_definitions": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"current_version_id": string | null,"id": string,"is_core": boolean,"key": string,"kind": Database["public"]['Enums']["variable_kind"],"owner_id": string | null,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"current_version_id"?: string | null,"id"?: string,"is_core"?: boolean,"key": string,"kind": Database["public"]['Enums']["variable_kind"],"owner_id"?: string | null,"sort_order"?: number
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"current_version_id"?: string | null,"id"?: string,"is_core"?: boolean,"key"?: string,"kind"?: Database["public"]['Enums']["variable_kind"],"owner_id"?: string | null,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "variable_definitions_current_version_fk"
      columns: ["current_version_id"]
isOneToOne: false
      referencedRelation: "scale_versions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "variable_definitions_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invite":
{ Args: { "p_consent_version": string,"p_token": string }; Returns: string
                           },
"add_session":
{ Args: { "p_link": string,"p_on": string,"p_time": string }; Returns: undefined
                           },
"advance_next_session":
{ Args: { "p_after": string,"p_link": string }; Returns: Json
                           },
"answer_session_request":
{ Args: { "p_accept": boolean,"p_request": string }; Returns: undefined
                           },
"become_professional":
{ Args: { "p_council": string,"p_number": string,"p_state": string }; Returns: undefined
                           },
"calendar_feed":
{ Args: { "p_token": string }; Returns: Json
                           },
"can_read_messages":
{ Args: { "p_link": string }; Returns: boolean
                           },
"can_see_variable":
{ Args: { "p_var": string }; Returns: boolean
                           },
"can_view":
{ Args: { "p_category": Database["public"]['Enums']["share_category"],"p_patient": string }; Returns: boolean
                           },
"confirm_session":
{ Args: { "p_link": string,"p_on": string,"p_time": string }; Returns: undefined
                           },
"create_calendar_feed":
{ Args: { "p_initials": boolean }; Returns: string
                           },
"create_question":
{ Args: { "p_kind": Database["public"]['Enums']["variable_kind"],"p_label": string }; Returns: string
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"end_sharing":
{ Args: { "p_link": string }; Returns: undefined
                           },
"invite_info":
{ Args: { "p_token": string }; Returns: {
              "council": string,"patient_name": string,"professional_name": string,"status": string
            }[]
                           },
"is_link_patient":
{ Args: { "p_link": string }; Returns: boolean
                           },
"is_professional":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"kind_accepts":
{ Args: { "k": Database["public"]['Enums']["variable_kind"],"v": number }; Returns: boolean
                           },
"log_summary_read":
{ Args: { "p_link": string }; Returns: undefined
                           },
"mark_messages_read":
{ Args: { "p_link": string,"p_upto": number }; Returns: undefined
                           },
"my_care_links":
{ Args: Record<PropertyKey, never>; Returns: {
              "consented_at": string,"council": string,"ended_at": string,"ended_by": string,"id": string,"last_read_at": string,"professional_left": boolean,"professional_name": string,"reads": number,"status": Database["public"]['Enums']["link_status"]
            }[]
                           },
"my_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_unread_messages":
{ Args: Record<PropertyKey, never>; Returns: {
              "care_link_id": string,"unread": number
            }[]
                           },
"owns_link":
{ Args: { "p_link": string }; Returns: boolean
                           },
"record_session":
{ Args: { "p_link": string,"p_on": string,"p_outcome": Database["public"]['Enums']["session_outcome"],"p_time": string }; Returns: undefined
                           },
"remove_session":
{ Args: { "p_link": string,"p_on": string }; Returns: undefined
                           },
"rename_question":
{ Args: { "p_label": string,"p_var": string }; Returns: undefined
                           },
"request_session_change":
{ Args: { "p_kind": Database["public"]['Enums']["session_request_kind"],"p_link": string,"p_on"?: string,"p_time"?: string }; Returns: string
                           },
"require_second_factor":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"save_professional":
{ Args: { "p_council": string,"p_number": string,"p_state": string,"p_uid": string }; Returns: undefined
                           },
"seed_default_questions":
{ Args: { "p_owner": string }; Returns: undefined
                           },
"send_message":
{ Args: { "p_body": string,"p_client_id": string,"p_link": string }; Returns: {
              "body": string,
"care_link_id": string,
"client_id": string,
"created_at": string,
"from_patient": boolean,
"id": number
            }
                          SetofOptions: {
        from: "*"
        to: "messages"
        isOneToOne: true
        isSetofReturn: false
      } },
"session_closed_at":
{ Args: { "p_on": string,"p_recorded": string,"p_time": string,"p_tz": string }; Returns: string
                           },
"set_next_session":
{ Args: { "p_every": number,"p_link": string,"p_minutes"?: number,"p_on": string,"p_time": string }; Returns: undefined
                           },
"set_share_grant":
{ Args: { "p_category": Database["public"]['Enums']["share_category"],"p_link": string,"p_on": boolean }; Returns: undefined
                           },
"settle_next_session":
{ Args: { "p_link": string }; Returns: undefined
                           },
"undo_session":
{ Args: { "p_link": string,"p_on": string }; Returns: undefined
                           },
"withdraw_session_request":
{ Args: { "p_request": string }; Returns: undefined
                           }
          }
          Enums: {
            "link_status": "active"|"ended","note_kind": "session"|"private"|"day","session_outcome": "held"|"missed"|"canceled","session_request_kind": "reschedule"|"cancel","session_request_status": "pending"|"accepted"|"declined"|"withdrawn"|"superseded","share_category": "daily_records"|"session_notes"|"day_phrase","user_role": "patient"|"professional","variable_kind": "hours"|"scale3"|"scale5"|"yes_no"|"medication"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "link_status": ["active", "ended"],"note_kind": ["session", "private", "day"],"session_outcome": ["held", "missed", "canceled"],"session_request_kind": ["reschedule", "cancel"],"session_request_status": ["pending", "accepted", "declined", "withdrawn", "superseded"],"share_category": ["daily_records", "session_notes", "day_phrase"],"user_role": ["patient", "professional"],"variable_kind": ["hours", "scale3", "scale5", "yes_no", "medication"]
          }
        }
} as const
