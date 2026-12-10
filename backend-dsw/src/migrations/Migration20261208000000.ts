import { Migration } from '@mikro-orm/migrations';

export class Migration20261208000000 extends Migration {
  async up(): Promise<void> {
    // Algunas bases ya aplicaron el SQL de la versión 1.0.1.
    const columnas = await this.execute("SHOW COLUMNS FROM doctor LIKE 'descripcion'");
    if (columnas.length === 0) {
      this.addSql('ALTER TABLE doctor ADD COLUMN descripcion VARCHAR(500) NULL;');
    }
  }
}
