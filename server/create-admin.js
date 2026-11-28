require('dotenv').config();

const bcrypt = require('bcryptjs');
const readline = require('readline');
const pool = require('./db');

function prompt(question) {
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => terminal.question(question, (answer) => {
    terminal.close();
    resolve(answer.trim());
  }));
}

function promptPassword() {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in an interactive terminal or provide SUPER_ADMIN_PASSWORD through the environment'));
  }
  process.stdout.write('Super admin password (minimum 12 characters): ');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  return new Promise((resolve, reject) => {
    let password = '';
    const finish = (error) => {
      process.stdin.removeListener('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(password);
    };
    const onData = (input) => {
      const value = input.toString('utf8');
      if (value === '\u0003') return finish(new Error('Cancelled'));
      if (value === '\r' || value === '\n') return finish();
      if (value === '\u007f' || value === '\b') {
        if (password) {
          password = password.slice(0, -1);
          process.stdout.write('\b \b');
        }
        return;
      }
      if (!value.startsWith('\u001b') && value >= ' ') {
        password += value;
        process.stdout.write('*');
      }
    };
    process.stdin.on('data', onData);
  });
}

async function createAdmin() {
  const name = String(process.env.SUPER_ADMIN_NAME || await prompt('Super admin name: ')).trim();
  const email = String(process.env.SUPER_ADMIN_EMAIL || await prompt('Super admin email: ')).trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || await promptPassword();

  if (!name || !email || !password) {
    throw new Error('Set SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, and SUPER_ADMIN_PASSWORD before running this command');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('SUPER_ADMIN_EMAIL must be a valid email address');
  }
  if (password.length < 12) {
    throw new Error('SUPER_ADMIN_PASSWORD must contain at least 12 characters');
  }

  const [existing] = await pool.execute('SELECT AdminID FROM admins WHERE Email = ? LIMIT 1', [email]);
  if (existing[0]) throw new Error('A super admin with this email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.execute('INSERT INTO admins (AdminName, Email, PasswordHash) VALUES (?, ?, ?)', [name, email, passwordHash]);
  console.log('Super admin account created. Remove the temporary credentials from your environment.');
}

createAdmin()
  .catch((error) => {
    console.error(`Could not create super admin: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());