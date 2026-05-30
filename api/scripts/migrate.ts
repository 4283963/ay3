import pool from '../config/database';
import fs from 'fs';
import path from 'path';

async function runMigrations() {
  try {
    console.log('Running database migrations...');
    
    const migrationFiles = [
      '001_create_tables.sql',
      '002_seed_data.sql'
    ];

    for (const file of migrationFiles) {
      const filePath = path.join(process.cwd(), 'migrations', file);
      const sql = fs.readFileSync(filePath, 'utf8');
      
      console.log(`Executing: ${file}`);
      await pool.query(sql);
      console.log(`Completed: ${file}`);
    }

    console.log('All migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();
