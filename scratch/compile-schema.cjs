const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, '..', 'supabase', 'migrations');
const outputFile = path.join(__dirname, '..', 'supabase_schema.sql');

try {
  const files = fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith('.sql'))
    .sort(); // Sort chronologically by timestamp prefix

  console.log(`Found ${files.length} migration files.`);

  let consolidatedSql = `-- Consolidated Supabase Schema migrations\n`;
  consolidatedSql += `-- Generated on ${new Date().toISOString()}\n\n`;

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const content = fs.readFileSync(filePath, 'utf8');
    consolidatedSql += `-- ==========================================\n`;
    consolidatedSql += `-- MIGRATION: ${file}\n`;
    consolidatedSql += `-- ==========================================\n\n`;
    consolidatedSql += content;
    consolidatedSql += `\n\n`;
  }

  fs.writeFileSync(outputFile, consolidatedSql, 'utf8');
  console.log(`Successfully compiled schema into: ${outputFile}`);
} catch (error) {
  console.error('Failed to compile schema:', error);
}
