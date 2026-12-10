import { orm } from '../db/orm.js';

try {
  await orm.migrator.up();
} finally {
  await orm.close();
}
