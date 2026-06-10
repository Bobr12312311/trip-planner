const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

(async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS trips (
        id SERIAL PRIMARY KEY,
        creator_id INTEGER REFERENCES users(id),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        destination VARCHAR(255),
        start_date DATE,
        end_date DATE,
        invite_code VARCHAR(36) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS trip_participants (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id),
        status VARCHAR(20) DEFAULT 'accepted'
      );
      CREATE TABLE IF NOT EXISTS itinerary_items (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        item_date DATE,
        item_time TIME,
        item_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL DEFAULT 'invite',
        message TEXT NOT NULL,
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS trip_comments (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id),
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS trip_expenses (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id),
        amount DECIMAL(10,2) NOT NULL,
        description VARCHAR(255),
        category VARCHAR(100),
        expense_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS favourites (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, trip_id)
      );
      CREATE TABLE IF NOT EXISTS join_requests (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER REFERENCES trips(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Добавляем новые колонки, если их ещё нет
    await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS budget DECIMAL(10,2)`);
    await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS transport_type VARCHAR(50)`);
    await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS visibility VARCHAR(20) DEFAULT 'private'`);
    await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS image_url VARCHAR(500)`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user'`);

    // Создаём администратора по умолчанию
    const adminEmail = 'admin@mail.com';
    const adminPassword = 'admin123';
    const existingAdmin = await pool.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
    if (existingAdmin.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await pool.query(
        'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)',
        ['admin', adminEmail, hashedPassword, 'admin']
      );
      console.log('✅ Admin created: admin@mail.com / admin123');
    } else {
      await pool.query('UPDATE users SET role = $1 WHERE email = $2 AND role != $1', ['admin', adminEmail]);
    }

    console.log('All tables and columns are up to date');
  } catch (err) {
    console.error('DB init error', err);
  }
})();

module.exports = pool;