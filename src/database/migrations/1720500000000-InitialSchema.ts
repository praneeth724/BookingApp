import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1720500000000 implements MigrationInterface {
  name = 'InitialSchema1720500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Required for uuid_generate_v4().
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // ---- users ----
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(120) NOT NULL,
        "email" character varying NOT NULL,
        "password" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id")
      )
    `);

    // ---- services ----
    await queryRunner.query(`
      CREATE TABLE "services" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying(150) NOT NULL,
        "description" text,
        "duration" integer NOT NULL,
        "price" numeric(10,2) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_services_id" PRIMARY KEY ("id")
      )
    `);

    // ---- bookings status enum ----
    await queryRunner.query(`
      CREATE TYPE "public"."bookings_status_enum" AS ENUM (
        'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'
      )
    `);

    // ---- bookings ----
    await queryRunner.query(`
      CREATE TABLE "bookings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "customer_name" character varying(120) NOT NULL,
        "customer_email" character varying NOT NULL,
        "customer_phone" character varying(30) NOT NULL,
        "service_id" uuid NOT NULL,
        "booking_date" date NOT NULL,
        "booking_time" time NOT NULL,
        "status" "public"."bookings_status_enum" NOT NULL DEFAULT 'PENDING',
        "notes" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bookings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bookings_service" FOREIGN KEY ("service_id")
          REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_bookings_slot"
      ON "bookings" ("service_id", "booking_date", "booking_time")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_bookings_slot"`);
    await queryRunner.query(`DROP TABLE "bookings"`);
    await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);
    await queryRunner.query(`DROP TABLE "services"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
