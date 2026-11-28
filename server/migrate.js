require('dotenv').config();

const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function migrate() {
  const migrationPath = path.join(__dirname, 'migrations', '001_admin_audit.sql');
  const statements = fs.readFileSync(migrationPath, 'utf8').split(';').map((statement) => statement.trim()).filter(Boolean);
  for (const statement of statements) await pool.query(statement);
  const [tables] = await pool.query(`SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('admins', 'auditlogs')`);
  if (tables.length !== 2) throw new Error('The admin and audit tables were not both created');
  console.log(`Admin and audit tables are ready in database "${process.env.MYSQL_DATABASE}".`);
}

migrate()
  .catch((error) => {
    console.error(`Database migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());