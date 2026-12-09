import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796775823784 implements MigrationInterface {
  name = 'InitialSchema1796775823784';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."usuario_rol_enum" AS ENUM('ALUMNO', 'RESPONSABLE_LABORATORIO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "usuario" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "password" character varying NOT NULL, "rol" "public"."usuario_rol_enum" NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_2863682842e688ca198eb25c124" UNIQUE ("email"), CONSTRAINT "PK_a56c58e5cabaa04fb2c98d2d7e2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skill" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nombre" character varying NOT NULL, "categoria" character varying, "es_predefinida" boolean NOT NULL, "creada_por_alumno_id" uuid, CONSTRAINT "PK_a0d33334424e64fb78dc3ce7196" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "laboratorio" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nombre" character varying NOT NULL, "descripcion" character varying NOT NULL, "email_contacto" character varying, CONSTRAINT "PK_0da9d571d9f912a3329aa4bdbda" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "responsable_laboratorio" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nombre" character varying NOT NULL, "apellido" character varying NOT NULL, "usuario_id" uuid, "laboratorio_id" uuid, CONSTRAINT "REL_1fbdc087a34440c76ab39ff040" UNIQUE ("usuario_id"), CONSTRAINT "PK_e61a749968b44479202fc3a3986" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "alumno" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "legajo" character varying NOT NULL, "nombre" character varying NOT NULL, "apellido" character varying NOT NULL, "anio_en_curso" integer NOT NULL, "bio" character varying, "cv_url" character varying, "cv_archivo_path" character varying, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "usuario_id" uuid, CONSTRAINT "REL_24b5ddf504e01ffd9972d31b2a" UNIQUE ("usuario_id"), CONSTRAINT "PK_7f3dc49afa47af23777d1ddf00c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."proyecto_estado_enum" AS ENUM('ACTIVO', 'CERRADO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "proyecto" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "titulo" character varying NOT NULL, "descripcion" text NOT NULL, "estado" "public"."proyecto_estado_enum" NOT NULL DEFAULT 'ACTIVO', "cupos" integer NOT NULL DEFAULT '0', "duracion" character varying, "fecha_cierre" date, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "laboratorio_id" uuid, CONSTRAINT "PK_589bf061fd654da7076e68e1699" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."postulacion_estado_enum" AS ENUM('PENDIENTE', 'EN_REVISION', 'ACEPTADA', 'RECHAZADA')`,
    );
    await queryRunner.query(
      `CREATE TABLE "postulacion" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "estado" "public"."postulacion_estado_enum" NOT NULL DEFAULT 'PENDIENTE', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "alumno_id" uuid, "proyecto_id" uuid, CONSTRAINT "PK_606e6f7fd8223b56c0defa8017b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notificacion_tipo_enum" AS ENUM('NUEVA_POSTULACION', 'ESTADO_ACTUALIZADO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notificacion" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "tipo" "public"."notificacion_tipo_enum" NOT NULL, "mensaje" text NOT NULL, "leida" boolean NOT NULL DEFAULT false, "email_enviado" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "usuario_id" uuid, "postulacion_id" uuid, CONSTRAINT "PK_b4402a54386266ca21a86420f77" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token_hash" character varying NOT NULL, "expira_en" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "usuario_id" uuid, CONSTRAINT "PK_b575dd3c21fb0831013c909e7fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "alumno_skill" ("alumno_id" uuid NOT NULL, "skill_id" uuid NOT NULL, CONSTRAINT "PK_81949c4099cb4679b8575147f22" PRIMARY KEY ("alumno_id", "skill_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa2673745e3b7b26a0218c3f8b" ON "alumno_skill" ("alumno_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0773a7bba68369a08bc06d3dd3" ON "alumno_skill" ("skill_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "proyecto_skill" ("proyecto_id" uuid NOT NULL, "skill_id" uuid NOT NULL, CONSTRAINT "PK_e52af0ec1702c81bd2d05b39e7d" PRIMARY KEY ("proyecto_id", "skill_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5db1cc259d89ee5c2c2b6b5e2f" ON "proyecto_skill" ("proyecto_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f1369a24434e955a24000b915f" ON "proyecto_skill" ("skill_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "responsable_laboratorio" ADD CONSTRAINT "FK_1fbdc087a34440c76ab39ff040c" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "responsable_laboratorio" ADD CONSTRAINT "FK_7fcc7ceb5f64eadc7db0a505557" FOREIGN KEY ("laboratorio_id") REFERENCES "laboratorio"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "alumno" ADD CONSTRAINT "FK_24b5ddf504e01ffd9972d31b2a1" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proyecto" ADD CONSTRAINT "FK_2a968b83caa725353c65fbac717" FOREIGN KEY ("laboratorio_id") REFERENCES "laboratorio"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "postulacion" ADD CONSTRAINT "FK_04c203a9af1f3915a389bc43b91" FOREIGN KEY ("alumno_id") REFERENCES "alumno"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "postulacion" ADD CONSTRAINT "FK_ccc9d76daa1a4d629e3e985ab37" FOREIGN KEY ("proyecto_id") REFERENCES "proyecto"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notificacion" ADD CONSTRAINT "FK_6c7a40c0a97e2d62f07156c2943" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notificacion" ADD CONSTRAINT "FK_5e9af2ee1cfaa40ec7e2fe0360b" FOREIGN KEY ("postulacion_id") REFERENCES "postulacion"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token" ADD CONSTRAINT "FK_43414ed51c593a004dce41487f0" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "alumno_skill" ADD CONSTRAINT "FK_fa2673745e3b7b26a0218c3f8b3" FOREIGN KEY ("alumno_id") REFERENCES "alumno"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "alumno_skill" ADD CONSTRAINT "FK_0773a7bba68369a08bc06d3dd33" FOREIGN KEY ("skill_id") REFERENCES "skill"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "proyecto_skill" ADD CONSTRAINT "FK_5db1cc259d89ee5c2c2b6b5e2f8" FOREIGN KEY ("proyecto_id") REFERENCES "proyecto"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "proyecto_skill" ADD CONSTRAINT "FK_f1369a24434e955a24000b915f2" FOREIGN KEY ("skill_id") REFERENCES "skill"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "proyecto_skill" DROP CONSTRAINT "FK_f1369a24434e955a24000b915f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proyecto_skill" DROP CONSTRAINT "FK_5db1cc259d89ee5c2c2b6b5e2f8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alumno_skill" DROP CONSTRAINT "FK_0773a7bba68369a08bc06d3dd33"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alumno_skill" DROP CONSTRAINT "FK_fa2673745e3b7b26a0218c3f8b3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token" DROP CONSTRAINT "FK_43414ed51c593a004dce41487f0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notificacion" DROP CONSTRAINT "FK_5e9af2ee1cfaa40ec7e2fe0360b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notificacion" DROP CONSTRAINT "FK_6c7a40c0a97e2d62f07156c2943"`,
    );
    await queryRunner.query(
      `ALTER TABLE "postulacion" DROP CONSTRAINT "FK_ccc9d76daa1a4d629e3e985ab37"`,
    );
    await queryRunner.query(
      `ALTER TABLE "postulacion" DROP CONSTRAINT "FK_04c203a9af1f3915a389bc43b91"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proyecto" DROP CONSTRAINT "FK_2a968b83caa725353c65fbac717"`,
    );
    await queryRunner.query(
      `ALTER TABLE "alumno" DROP CONSTRAINT "FK_24b5ddf504e01ffd9972d31b2a1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "responsable_laboratorio" DROP CONSTRAINT "FK_7fcc7ceb5f64eadc7db0a505557"`,
    );
    await queryRunner.query(
      `ALTER TABLE "responsable_laboratorio" DROP CONSTRAINT "FK_1fbdc087a34440c76ab39ff040c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f1369a24434e955a24000b915f"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5db1cc259d89ee5c2c2b6b5e2f"`,
    );
    await queryRunner.query(`DROP TABLE "proyecto_skill"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0773a7bba68369a08bc06d3dd3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa2673745e3b7b26a0218c3f8b"`,
    );
    await queryRunner.query(`DROP TABLE "alumno_skill"`);
    await queryRunner.query(`DROP TABLE "refresh_token"`);
    await queryRunner.query(`DROP TABLE "notificacion"`);
    await queryRunner.query(`DROP TYPE "public"."notificacion_tipo_enum"`);
    await queryRunner.query(`DROP TABLE "postulacion"`);
    await queryRunner.query(`DROP TYPE "public"."postulacion_estado_enum"`);
    await queryRunner.query(`DROP TABLE "proyecto"`);
    await queryRunner.query(`DROP TYPE "public"."proyecto_estado_enum"`);
    await queryRunner.query(`DROP TABLE "alumno"`);
    await queryRunner.query(`DROP TABLE "responsable_laboratorio"`);
    await queryRunner.query(`DROP TABLE "laboratorio"`);
    await queryRunner.query(`DROP TABLE "skill"`);
    await queryRunner.query(`DROP TABLE "usuario"`);
    await queryRunner.query(`DROP TYPE "public"."usuario_rol_enum"`);
  }
}
