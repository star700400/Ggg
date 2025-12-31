-- Create student_status_history table
CREATE TABLE IF NOT EXISTS student_status_history (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id varchar NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status text NOT NULL,
  month timestamp NOT NULL,
  notes text,
  created_at timestamp DEFAULT now() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_student_status_history_student_id ON student_status_history(student_id);
CREATE INDEX IF NOT EXISTS idx_student_status_history_month ON student_status_history(month);
