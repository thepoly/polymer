import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** The audit log is only ever added to: the database itself refuses to change or remove a row, whatever asks. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE OR REPLACE FUNCTION "audit_events_kept"() RETURNS trigger LANGUAGE plpgsql AS $kept$
    BEGIN
      RAISE EXCEPTION 'The audit log cannot be changed.';
    END
    $kept$;
    CREATE OR REPLACE TRIGGER "audit_events_kept" BEFORE UPDATE OR DELETE OR TRUNCATE ON "audit_events"
      FOR EACH STATEMENT EXECUTE FUNCTION "audit_events_kept"();
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TRIGGER IF EXISTS "audit_events_kept" ON "audit_events";
    DROP FUNCTION IF EXISTS "audit_events_kept"();
  `)
}
