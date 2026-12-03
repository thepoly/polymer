import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Photos get their own caption (also their alt text), an optional
 * "describe differently" alt text, the shoot they came from, the day they
 * were taken, and the Google Drive file they were imported from (unique, so a
 * frame can't be imported twice).
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "caption" varchar;
    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "description" varchar;
    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "shoot" varchar;
    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "taken_on" timestamp(3) with time zone;
    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "drive_file_id" varchar;
    CREATE UNIQUE INDEX IF NOT EXISTS "media_drive_file_id_idx" ON "media" USING btree ("drive_file_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "media_drive_file_id_idx";
    ALTER TABLE "media" DROP COLUMN IF EXISTS "drive_file_id";
    ALTER TABLE "media" DROP COLUMN IF EXISTS "taken_on";
    ALTER TABLE "media" DROP COLUMN IF EXISTS "shoot";
    ALTER TABLE "media" DROP COLUMN IF EXISTS "description";
    ALTER TABLE "media" DROP COLUMN IF EXISTS "caption";
  `)
}
