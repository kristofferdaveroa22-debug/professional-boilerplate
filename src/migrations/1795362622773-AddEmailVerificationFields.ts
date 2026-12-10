
import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailVerificationFields1795362622773
    implements MigrationInterface {

    name = "AddEmailVerificationFields1795362622773";

    public async up(queryRunner: QueryRunner): Promise<void> {
        // All email verification and password reset columns
        // and indexes already exist in the database.
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Intentionally empty to preserve existing data.
    }
}
