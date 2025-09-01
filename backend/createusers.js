require('dotenv').config();
const bcrypt = require('bcrypt');
const { initDB } = require('./db');

(async () => {
  const db = await initDB();

  const users = [
    { email: 'technician@example.com', password: 'tech123', role: 'Technician' },
    { email: 'dentist@example.com', password: 'dent123', role: 'Dentist' }
  ];

  for (let user of users) {
    const hash = await bcrypt.hash(user.password, 10);
    try {
      await db.run(
        `INSERT INTO users (email, password, role) VALUES (?, ?, ?)`,
        [user.email, hash, user.role]
      );
      console.log(`User ${user.email} created.`);
    } catch (err) {
      if (err.message.includes('UNIQUE')) {
        console.log(`User ${user.email} already exists.`);
      } else {
        console.error(err);
      }
    }
  }

  process.exit(0);
})();

