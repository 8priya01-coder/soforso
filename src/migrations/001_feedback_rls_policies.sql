-- Enable Row Level Security for feedback table
alter table feedback enable row level security;

-- Drop existing policies if they exist
drop policy if exists "feedback_insert_by_user" on feedback;
drop policy if exists "feedback_select_by_user" on feedback;

-- Create policy for inserting feedback - users can only insert feedback for themselves
create policy "feedback_insert_by_user"
on feedback for insert
with check (auth.uid() = user_id);

-- Create policy for selecting feedback - users can only select their own feedback
create policy "feedback_select_by_user"
on feedback for select
using (auth.uid() = user_id);