import { initDatabase, closeDatabase } from '../config/database.js';
import { seedIfEmpty, ensureUpgradeCatalogData } from './seed.js';

async function main() {
  const mode = await initDatabase();
  const seeded = await seedIfEmpty();
  await ensureUpgradeCatalogData();
  console.log(`Database migration complete (mode: ${mode}, initial seed applied: ${seeded}).`);
  await closeDatabase();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
