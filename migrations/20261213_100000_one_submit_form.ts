import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Tips are sent in with everything else, anything can be anonymous, and files can come with it. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_submissions_opinion_type" ADD VALUE IF NOT EXISTS 'tip';
    ALTER TABLE "submissions" ALTER COLUMN "author_name" DROP NOT NULL;
    ALTER TABLE "submissions" ALTER COLUMN "contact" DROP NOT NULL;
    ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "files" jsonb;
  `)
}

// 'tip' stays in the type, which can't give a value up, and tips stay without names.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "submissions" DROP COLUMN IF EXISTS "files";`)
}
