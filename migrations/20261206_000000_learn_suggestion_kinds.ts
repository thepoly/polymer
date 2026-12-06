import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Handbook suggestions can now add, remove and move items (style guide
 * entries, kickers) as well as edit text. `kind` says which; `anchor`,
 * `target` and `term` carry what the new kinds need, and the columns only an
 * edit uses become optional.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "learn_suggestions" ADD COLUMN IF NOT EXISTS "kind" varchar DEFAULT 'edit' NOT NULL;
    ALTER TABLE "learn_suggestions" ADD COLUMN IF NOT EXISTS "anchor" varchar;
    ALTER TABLE "learn_suggestions" ADD COLUMN IF NOT EXISTS "target" varchar;
    ALTER TABLE "learn_suggestions" ADD COLUMN IF NOT EXISTS "term" varchar;
    ALTER TABLE "learn_suggestions" ALTER COLUMN "block" DROP NOT NULL;
    ALTER TABLE "learn_suggestions" ALTER COLUMN "base_hash" DROP NOT NULL;
    ALTER TABLE "learn_suggestions" ALTER COLUMN "html" DROP NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "learn_suggestions" WHERE "kind" <> 'edit';
    ALTER TABLE "learn_suggestions" ALTER COLUMN "block" SET NOT NULL;
    ALTER TABLE "learn_suggestions" ALTER COLUMN "base_hash" SET NOT NULL;
    ALTER TABLE "learn_suggestions" ALTER COLUMN "html" SET NOT NULL;
    ALTER TABLE "learn_suggestions" DROP COLUMN IF EXISTS "kind";
    ALTER TABLE "learn_suggestions" DROP COLUMN IF EXISTS "anchor";
    ALTER TABLE "learn_suggestions" DROP COLUMN IF EXISTS "target";
    ALTER TABLE "learn_suggestions" DROP COLUMN IF EXISTS "term";
  `)
}
