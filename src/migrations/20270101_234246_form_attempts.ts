import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "form_attempts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"visitor" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "form_attempts_id" integer;
  CREATE INDEX "form_attempts_visitor_idx" ON "form_attempts" USING btree ("visitor");
  CREATE INDEX "form_attempts_updated_at_idx" ON "form_attempts" USING btree ("updated_at");
  CREATE INDEX "form_attempts_created_at_idx" ON "form_attempts" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_form_attempts_fk" FOREIGN KEY ("form_attempts_id") REFERENCES "public"."form_attempts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_form_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("form_attempts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "form_attempts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "form_attempts" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_form_attempts_fk";
  
  DROP INDEX "payload_locked_documents_rels_form_attempts_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "form_attempts_id";`)
}
