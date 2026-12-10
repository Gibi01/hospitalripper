import { Migration } from '@mikro-orm/migrations';

export class Migration20261209000000 extends Migration {
  async up(): Promise<void> {
    const columnas = await this.execute("SHOW COLUMNS FROM doctor LIKE 'tratamiento'");
    if (columnas.length === 0) {
      this.addSql('ALTER TABLE doctor ADD COLUMN tratamiento VARCHAR(3) NULL;');
    }
  }
}
