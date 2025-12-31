CREATE TABLE "students" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"grade" text NOT NULL,
	"section" text NOT NULL,
	"roll_number" text,
	"status" text DEFAULT 'active' NOT NULL,
	"gender" text,
	"date_of_birth" text,
	"address" text,
	"guardian_name" text,
	"guardian_phone" text,
	"admission_date" text,
	"image_url" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
