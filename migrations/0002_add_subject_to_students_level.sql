-- Add subjectId column to students_level table
ALTER TABLE "students_level" ADD COLUMN "subject_id" varchar NOT NULL DEFAULT gen_random_uuid();

-- Add foreign key constraint
ALTER TABLE "students_level" ADD CONSTRAINT "students_level_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE;

-- Create index for better query performance
CREATE INDEX "idx_students_level_subject_id" ON "students_level"("subject_id");
