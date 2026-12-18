// Šalje sve knjige iz MySQL-a u Meilisearch indeks i primenjuje podešavanja indeksa.
//
// Upotreba:
//   npm run index            # dodaje/ažurira sve knjige
//   npm run index -- --fresh # briše indeks i pravi ga ispočetka
import pool from '../src/db.js';
import { meili, booksIndex, INDEX_SETTINGS, loadBookDocuments } from '../src/meili.js';
import config from '../src/config.js';

const BATCH_SIZE = 500;

async function main() {
  const fresh = process.argv.includes('--fresh');

  await meili.health(); // baca grešku ako Meilisearch nije pokrenut

  if (fresh) {
    console.log(`Brišem indeks "${config.meili.index}"...`);
    await meili.deleteIndexIfExists(config.meili.index);
  }

  await meili.createIndex(config.meili.index, { primaryKey: 'id' }).waitTask().catch(() => {});
  console.log('Primenjujem podešavanja indeksa...');
  await booksIndex.updateSettings(INDEX_SETTINGS).waitTask();

  const docs = await loadBookDocuments(pool);
  console.log(`Šaljem ${docs.length} knjiga u Meilisearch...`);

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    const task = await booksIndex.addDocuments(batch).waitTask({ timeout: 60_000 });
    if (task.status !== 'succeeded') {
      throw new Error(`Indeksiranje nije uspelo: ${JSON.stringify(task.error)}`);
    }
    console.log(`  indeksirano ${Math.min(i + BATCH_SIZE, docs.length)}/${docs.length}`);
  }

  const stats = await booksIndex.getStats();
  console.log(`Gotovo: indeks "${config.meili.index}" ima ${stats.numberOfDocuments} dokumenata.`);
}

main()
  .catch((err) => {
    console.error('Sinhronizacija indeksa nije uspela:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
