import { Migration } from '@mikro-orm/migrations';

export class Migration20261211000000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE notificacion_turno MODIFY tipo
      ENUM('recordatorio','asistido','no_asistido','cancelado','recordatorio_24h','recordatorio_2h','cancelado_doctor')
      NOT NULL;
    `);

    const fecha = await this.execute("SHOW COLUMNS FROM agenda LIKE 'fecha'");
    if (fecha.length === 0) this.addSql('ALTER TABLE agenda ADD fecha DATE NULL;');

    const primeraConsulta = await this.execute("SHOW COLUMNS FROM turno LIKE 'primera_consulta'");
    if (primeraConsulta.length === 0) this.addSql('ALTER TABLE turno ADD primera_consulta TINYINT(1) NULL;');
  }
}
