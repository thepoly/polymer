import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Create the `newsletter_signups` table backing the Newsletter Signups
 * collection: emails left in the homepage's newsletter box before launch.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "newsletter_signups" (
      "id" serial PRIMARY KEY NOT NULL,
      "email" varchar NOT NULL,
      "source" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS "newsletter_signups_email_idx" ON "newsletter_signups" USING btree ("email");
    CREATE INDEX IF NOT EXISTS "newsletter_signups_updated_at_idx" ON "newsletter_signups" USING btree ("updated_at");
    CREATE INDEX IF NOT EXISTS "newsletter_signups_created_at_idx" ON "newsletter_signups" USING btree ("created_at");

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "newsletter_signups_id" integer;

    DO $$ BEGIN
      ALTER TABLE "payload_locked_documents_rels"
        ADD CONSTRAINT "payload_locked_documents_rels_newsletter_signups_fk"
        FOREIGN KEY ("newsletter_signups_id") REFERENCES "public"."newsletter_signups"("id")
        ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_newsletter_signups_id_idx"
      ON "payload_locked_documents_rels" ("newsletter_signups_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_newsletter_signups_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_newsletter_signups_id_idx";
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "newsletter_signups_id";
    DROP TABLE IF EXISTS "newsletter_signups";
  `)
}
