// Pokreće sql/schema.sql nad bazom iz .env (kreira bazu ako ne postoji).
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import config from '../src/config.js';

const schemaPath = new URL('../sql/schema.sql', import.meta.url);

async function main() {
  const { database, ...connOptions } = config.db;
  const conn = await mysql.createConnection({ ...connOptions, multipleStatements: true });

  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.query(`USE \`${database}\``);
  await conn.query(await readFile(schemaPath, 'utf8'));
  await conn.end();

  console.log(`Migracija završena: baza "${database}" je spremna.`);
}

main().catch((err) => {
  console.error('Migracija nije uspela:', err.message);
  process.exit(1);
});
