import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** The website's half of the audit log (lib/audit.ts). A plain table, not a Payload collection, so nothing can edit it. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "audit_events" (
      "id" bigserial PRIMARY KEY,
      "at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "user_id" varchar,
      "user_name" varchar,
      "action" varchar NOT NULL,
      "kind" varchar NOT NULL,
      "subject" varchar,
      "title" varchar,
      "what" jsonb DEFAULT '{}'::jsonb NOT NULL,
      "via" varchar
    );
    CREATE INDEX IF NOT EXISTS "audit_events_at_idx" ON "audit_events" ("at", "id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "audit_events";`)
}
