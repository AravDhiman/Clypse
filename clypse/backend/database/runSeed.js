/**
 * Convenience script: node database/runSeed.js
 * Reads ../../database/schema.sql and seed.sql and executes them against
 * the configured MySQL instance. Useful if you'd rather not use the
 * mysql CLI directly.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  const schemaPath = path.join(__dirname, '..', '..', 'database', 'schema.sql');
  const seedPath = path.join(__dirname, '..', '..', 'database', 'seed.sql');
  const databaseName = process.env.DB_NAME || 'clypse';

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log('[seed] Applying schema...');
    for (const statement of schemaSql.split(';').map((sql) => sql.trim()).filter(Boolean)) {
      const addsMovieSearchIndex = /ALTER\s+TABLE\s+movies\s+ADD\s+FULLTEXT\s+(?:INDEX|KEY)\s+ft_movies_search\b/i.test(statement);

      if (addsMovieSearchIndex) {
        const [indexes] = await connection.query(
          `SELECT 1
           FROM information_schema.statistics
           WHERE table_schema = ? AND table_name = 'movies' AND index_name = 'ft_movies_search'
           LIMIT 1`,
          [databaseName]
        );
        if (indexes.length > 0) continue;
      }

      await connection.query(statement);
    }

    await connection.query('USE ??', [databaseName]);
    const [movieCounts] = await connection.query('SELECT COUNT(*) AS total FROM movies');

    if (movieCounts[0].total === 0) {
      console.log('[seed] Loading movie data...');
      await connection.query(seedSql);
    } else {
      console.log(`[seed] Skipping movie data; ${movieCounts[0].total} movies already exist.`);
    }

    console.log('[seed] Done! Database is ready.');
  } catch (err) {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

run().catch((err) => {
  console.error('[seed] Failed:', err.message);
  process.exitCode = 1;
});
