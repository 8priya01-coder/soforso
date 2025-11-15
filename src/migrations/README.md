# Database Migrations

This directory contains SQL migration files for Supabase database schema changes and security policies.

## Migration Files

### 000_create_feedback_table.sql
- Creates the feedback table with proper schema
- Sets up foreign key relationship with auth.users
- Enables Row Level Security (RLS) and creates initial policies

### 001_feedback_rls_policies.sql
- Updates Row Level Security (RLS) policies on the feedback table
- Ensures data isolation between users

### 002_check_feedback_table.sql
- Diagnostic file to check feedback table structure
- Verifies columns, RLS status, and existing policies

### 003_fix_feedback_table.sql
- Fixes any issues with the feedback table structure
- Ensures all required columns exist with correct constraints
- Reapplies RLS policies

### 004_complete_feedback_setup.sql
- Comprehensive setup that ensures feedback table is properly structured
- Checks for table existence and creates if missing
- Verifies all required columns exist
- Sets up proper RLS policies and permissions

## Applying Migrations

To apply these migrations to your Supabase database:

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and run the contents of each migration file in order

## Row Level Security Policies

The feedback table has the following RLS policies:

1. **feedback_insert_by_user**: Users can only insert feedback records where the user_id matches their authenticated user ID
2. **feedback_select_by_user**: Users can only select feedback records where the user_id matches their authenticated user ID

These policies ensure that users cannot access or modify other users' feedback data.