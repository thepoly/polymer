import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Create the `learn_suggestions` table backing the LearnSuggestions
 * collection: inline edits to the staff handbook at /learn, which stay
 * suggestions until an editor in chief approves them.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_learn_suggestions_status" AS ENUM('pending', 'approved', 'rejected');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE TABLE IF NOT EXISTS "learn_suggestions" (
      "id" serial PRIMARY KEY NOT NULL,
      "page" varchar NOT NULL,
      "block" numeric NOT NULL,
      "base_hash" varchar NOT NULL,
      "html" varchar NOT NULL,
      "status" "public"."enum_learn_suggestions_status" DEFAULT 'pending' NOT NULL,
      "author_id" integer,
      "author_name" varchar,
      "reviewed_by_id" integer,
      "reviewed_by_name" varchar,
      "reviewed_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    DO $$ BEGIN
      ALTER TABLE "learn_suggestions"
        ADD CONSTRAINT "learn_suggestions_author_id_users_id_fk"
        FOREIGN KEY ("author_id") REFERENCES "public"."users"("id")
        ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      ALTER TABLE "learn_suggestions"
        ADD CONSTRAINT "learn_suggestions_reviewed_by_id_users_id_fk"
        FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id")
        ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE INDEX IF NOT EXISTS "learn_suggestions_page_idx" ON "learn_suggestions" USING btree ("page");
    CREATE INDEX IF NOT EXISTS "learn_suggestions_author_idx" ON "learn_suggestions" USING btree ("author_id");
    CREATE INDEX IF NOT EXISTS "learn_suggestions_reviewed_by_idx" ON "learn_suggestions" USING btree ("reviewed_by_id");
    CREATE INDEX IF NOT EXISTS "learn_suggestions_updated_at_idx" ON "learn_suggestions" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "learn_suggestions_created_at_idx" ON "learn_suggestions" USING btree ("created_at");

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "learn_suggestions_id" integer;

    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels"
        ADD CONSTRAINT "payload_locked_documents_rels_learn_suggestions_fk"
        FOREIGN KEY ("learn_suggestions_id") REFERENCES "public"."learn_suggestions"("id")
        ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_learn_suggestions_id_idx"
      ON "payload_locked_documents_rels" ("learn_suggestions_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_learn_suggestions_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_learn_suggestions_id_idx";
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "learn_suggestions_id";
    DROP TABLE IF EXISTS "learn_suggestions";
    DROP TYPE IF EXISTS "public"."enum_learn_suggestions_status";
  `)
}
