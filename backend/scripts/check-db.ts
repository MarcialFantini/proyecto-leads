import { getDb } from '../src/infrastructure/persistence/sqlite/db';

async function checkTables() {
  const db = await getDb();
  const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
  console.log('Tables:', tables.map(t => t.name));
  
  // Check leads table schema
  const schema = await db.all("PRAGMA table_info(leads)");
  console.log('\nLeads columns:', schema.map(c => c.name));
  
  // Check jobs table
  try {
    const jobsSchema = await db.all("PRAGMA table_info(jobs)");
    console.log('\nJobs columns:', jobsSchema.map(c => c.name));
  } catch(e) {
    console.log('\nNo jobs table yet');
  }
  
  process.exit(0);
}

checkTables().catch(e => { console.error(e); process.exit(1); });