import { initDatabase, closeDatabase, getDbMode } from '../config/database.js';
import { seedIfEmpty } from './seed.js';

async function main() {
  const mode = await initDatabase();
  const seeded = await seedIfEmpty();
  console.log(`Database migration complete (mode: ${mode}, initial seed applied: ${seeded}).`);
  await closeDatabase();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
