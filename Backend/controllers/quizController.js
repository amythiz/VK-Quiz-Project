const pool = require('../db');

const checkQuizOwnership = async (quizId, userId) => {
  const result = await pool.query(
    'SELECT organizer_id FROM quizzes WHERE id = $1',
    [quizId]
  );
  if (result.rows.length === 0) return { exists: false, owned: false };
  return { exists: true, owned: result.rows[0].organizer_id === userId };
};

const createQuiz = async (req, res) => {
  try {
    const { title } = req.body;
    const organizer_id = req.userId;
    if (!title?.trim()) {
      return res.status(400).json({ error: 'Название квиза обязательно' });
    }
    const result = await pool.query(
      'INSERT INTO quizzes (organizer_id, title) VALUES ($1, $2) RETURNING *',
      [organizer_id, title]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const createQuestion = async (req, res) => {
  try {
    const {
      quiz_id,
      question_text,
      image_url,
      answer_options,
      question_number,
      time_limit,
      points
    } = req.body;

    // ---- Валидация ----
    if (!quiz_id) return res.status(400).json({ error: 'ID квиза обязателен' });
    if (!question_text?.trim()) return res.status(400).json({ error: 'Текст вопроса обязателен' });
    if (!Array.isArray(answer_options) || answer_options.length === 0) {
      return res.status(400).json({ error: 'answer_options должен быть непустым массивом' });
    }
    if (question_number === undefined || question_number === null) {
      return res.status(400).json({ error: 'Номер вопроса обязателен' });
    }

    // ---- Права доступа ----
    const ownership = await checkQuizOwnership(quiz_id, req.userId);
    if (!ownership.exists) return res.status(404).json({ error: 'Квиз не найден' });
    if (!ownership.owned) return res.status(403).json({ error: 'Нет доступа' });

    const answerOptionsJson = JSON.stringify(answer_options);

    const result = await pool.query(
      `INSERT INTO questions 
       (quiz_id, question_text, image_url, answer_options, question_number, time_limit, points)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        quiz_id,
        question_text,
        image_url || null,
        answerOptionsJson,
        question_number,
        time_limit || null,
        points || null
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Ошибка createQuestion:', error);
    res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
  }
};

const getQuizById = async (req, res) => {
  try {
    const quizId = req.params.id;
    const ownership = await checkQuizOwnership(quizId, req.userId);
    if (!ownership.exists) return res.status(404).json({ error: 'Квиз не найден' });
    if (!ownership.owned) return res.status(403).json({ error: 'Нет доступа' });
    const result = await pool.query(
      'SELECT id, organizer_id, title FROM quizzes WHERE id = $1',
      [quizId]
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getQuizzesByOrganizer = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, organizer_id, title, created_at FROM quizzes WHERE organizer_id = $1 ORDER BY created_at DESC, id',
      [req.userId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const fetchQuestionsByQuizId = async (quizId) => {
  const result = await pool.query(
    `SELECT id, quiz_id, question_text, image_url, answer_options, 
            question_number, time_limit, points
     FROM questions
     WHERE quiz_id = $1
     ORDER BY question_number`,
    [quizId]
  );
  return result.rows;
};

const getQuestionsByQuizId = async (req, res) => {
  try {
    const quizId = req.params.quizId;
    
    const ownership = await checkQuizOwnership(quizId, req.userId);
    if (!ownership.exists) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }
    if (!ownership.owned) {
      return res.status(403).json({ error: 'Нет доступа к этому квизу' });
    }

    const questions = await fetchQuestionsByQuizId(quizId);
    res.json(questions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// ========== Управление сессиями ==========
const generateUniqueRoomCode = async () => {
  const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code, exists = true;
  while (exists) {
    code = '';
    for (let i = 0; i < 6; i++) code += characters.charAt(Math.floor(Math.random() * characters.length));
    const result = await pool.query('SELECT id FROM quiz_sessions WHERE room_code = $1', [code]);
    exists = result.rows.length > 0;
  }
  return code;
};

const createQuizSession = async (req, res) => {
  try {
    const { quiz_id } = req.body;
    if (!quiz_id) return res.status(400).json({ error: 'ID квиза обязателен' });

    const ownership = await checkQuizOwnership(quiz_id, req.userId);
    if (!ownership.exists) return res.status(404).json({ error: 'Квиз не найден' });
    if (!ownership.owned) return res.status(403).json({ error: 'Нет доступа' });

    const roomCode = await generateUniqueRoomCode();
    const result = await pool.query(
      `INSERT INTO quiz_sessions (quiz_id, room_code, status) VALUES ($1, $2, 'waiting') RETURNING *`,
      [quiz_id, roomCode]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getSessionByCode = async (code) => {
  const result = await pool.query(
    `SELECT s.id, s.quiz_id, s.room_code, s.status, s.started_at,
            q.title as quiz_title, q.organizer_id
     FROM quiz_sessions s
     JOIN quizzes q ON s.quiz_id = q.id
     WHERE s.room_code = $1`,
    [code.toUpperCase()]
  );
  return result.rows[0] || null;
};

const getSessionByCodeHandler = async (req, res) => {
  try {
    const session = await getSessionByCode(req.params.code);
    if (!session) return res.status(404).json({ error: 'Сессия не найдена' });
    res.json(session);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const startQuizSession = async (req, res) => {
  try {
    const { session_id } = req.body;
    const session = await pool.query('SELECT quiz_id FROM quiz_sessions WHERE id = $1', [session_id]);
    if (session.rows.length === 0) return res.status(404).json({ error: 'Сессия не найдена' });

    const ownership = await checkQuizOwnership(session.rows[0].quiz_id, req.userId);
    if (!ownership.owned) return res.status(403).json({ error: 'Нет доступа' });

    const result = await pool.query(
      `UPDATE quiz_sessions SET status = 'active', started_at = NOW() WHERE id = $1 AND status = 'waiting' RETURNING *`,
      [session_id]
    );
    if (result.rows.length === 0) return res.status(400).json({ error: 'Сессия не может быть запущена' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const updateSessionStatus = async (sessionId, status) => {
  const result = await pool.query(
    'UPDATE quiz_sessions SET status = $1 WHERE id = $2 RETURNING *',
    [status, sessionId]
  );
  return result.rows[0];
};

// ========== Ответы ==========
const saveAnswer = async (sessionId, userId, questionId, userAnswer, isCorrect, answerTimeMs, bonus) => {
  const points = isCorrect ? await getQuestionPoints(questionId) : 0; // или передавать points из currentQ
  const result = await pool.query(
    `INSERT INTO answers 
     (session_id, user_id, question_id, user_answer, is_correct, answer_time_ms, answered_at, bonus)
     VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
     RETURNING id`,
    [sessionId, userId, questionId, JSON.stringify(userAnswer), isCorrect, answerTimeMs, bonus]
  );
  return result.rows[0];
};

const getQuestionPoints = async (questionId) => {
  const result = await pool.query('SELECT points FROM questions WHERE id = $1', [questionId]);
  return result.rows[0]?.points || 0;
};

// ========== Лидерборд ==========
const getLeaderboardBySessionId = async (sessionId) => {
  const result = await pool.query(
    `SELECT 
       a.user_id,
       u.name,
       SUM(CASE WHEN a.is_correct THEN q.points ELSE 0 END + a.bonus) as score,
       SUM(a.answer_time_ms) as total_time
     FROM answers a
     JOIN users u ON a.user_id = u.id
     JOIN questions q ON a.question_id = q.id
     WHERE a.session_id = $1
     GROUP BY a.user_id, u.name
     ORDER BY score DESC, total_time ASC`,
    [sessionId]
  );
  return result.rows;
};

const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await getLeaderboardBySessionId(req.params.sessionId);
    res.json(leaderboard);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const getActiveSessionByQuizId = async (req, res) => {
  try {
    const { quizId } = req.params;
    
    const ownership = await checkQuizOwnership(quizId, req.userId);
    if (!ownership.exists) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }
    if (!ownership.owned) {
      return res.status(403).json({ error: 'Нет доступа к этому квизу' });
    }

    const result = await pool.query(
      `SELECT id, quiz_id, room_code, status 
       FROM quiz_sessions 
       WHERE quiz_id = $1 AND status = 'waiting'
       LIMIT 1`,
      [quizId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Активная сессия не найдена' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// ========== История сессий ==========
const getSessionsByOrganizer = async (req, res) => {
  try {
    const organizerId = req.userId;

    const result = await pool.query(
      `SELECT 
         s.id,
         s.room_code,
         s.status,
         s.created_at,
         s.started_at,
         q.id as quiz_id,
         q.title as quiz_title
       FROM quiz_sessions s
       JOIN quizzes q ON s.quiz_id = q.id
       WHERE q.organizer_id = $1
       ORDER BY s.created_at DESC`,
      [organizerId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

const saveParticipant = async (sessionId, userId) => {
  await pool.query(
    `INSERT INTO session_participants (session_id, user_id, joined_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (session_id, user_id) DO NOTHING`, 
    [sessionId, userId]
  );
};

const getUserSessionsHistory = async (userId) => {
  const result = await pool.query(
    `SELECT 
       sp.session_id,
       sp.joined_at,
       s.room_code,
       s.status as session_status,
       s.created_at as session_created_at,
       q.id as quiz_id,
       q.title as quiz_title
     FROM session_participants sp
     JOIN quiz_sessions s ON sp.session_id = s.id
     JOIN quizzes q ON s.quiz_id = q.id
     WHERE sp.user_id = $1
     ORDER BY sp.joined_at DESC`,
    [userId]
  );
  return result.rows;
};

const getUserSessions = async (req, res) => {
  try {
    const userId = req.userId;
    const sessions = await getUserSessionsHistory(userId);
    res.json(sessions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};

module.exports = {
  createQuiz,
  createQuestion,
  getQuizById,
  getQuizzesByOrganizer,
  getQuestionsByQuizId,
  fetchQuestionsByQuizId,
  createQuizSession,
  getSessionByCode,
  getSessionByCodeHandler,
  startQuizSession,
  updateSessionStatus,
  saveAnswer,
  getLeaderboard,
  getLeaderboardBySessionId,
  getActiveSessionByQuizId,
  getSessionsByOrganizer,
  saveParticipant,
  getUserSessions,
};