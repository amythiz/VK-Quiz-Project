const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const register = async (req, res) => {
  try {
    const { name, login, password, role } = req.body;

    const existingUsers = await pool.query(
        'SELECT * FROM users WHERE login = $1',
        [login]
    );

    if (existingUsers.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь уже существует' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await pool.query(
      'INSERT INTO users (login, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, login, name, role',
      [login, hashedPassword, name, role]
    );

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Пользователь успешно зарегистрирован',
      token,
      user: {
        id: user.id,
        name: user.name,
        login: user.login,
        role: user.role
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const login = async (req, res) => {
  try {
    const { login, password } = req.body;

    const users = await pool.query(
      'SELECT * FROM users WHERE login = $1',
      [login]
    );
    
    if (users.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const user = users.rows[0];

    console.log(user);

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Успешный вход',
      token,
      user: {
        id: user.id,
        name: user.name,
        login: user.login,
        role: user.role
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getProfile = async (req, res) => {
  try {
    
    const users = await pool.query(
      'SELECT id, login, name, role FROM users WHERE id = $1',
      [req.userId]
    );

    if (users.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const user = users.rows[0];

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = { register, login, getProfile };