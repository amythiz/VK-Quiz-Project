const express = require('express');
const router = express.Router();
const {
  createQuiz,
  createQuestion,
  getQuizById,
  getQuizzesByOrganizer,
  getQuestionsByQuizId,
  createQuizSession,
  getSessionByCodeHandler,
  startQuizSession,
  getLeaderboard,
  getActiveSessionByQuizId,
  getSessionsByOrganizer,
  getUserSessions,
} = require('../controllers/quizController');
const { authMiddleware, requireOrganizer } = require('../middleware/authMiddleware');

router.use(authMiddleware);

// ===== Сессии =====
router.post('/sessions', requireOrganizer, createQuizSession); // создание сессии
router.patch('/sessions/start', requireOrganizer, startQuizSession); // запуск сессии (альтернативно)
router.get('/sessions/code/:code', getSessionByCodeHandler); // получение сессии по коду (для проверки)
router.get('/sessions/:sessionId/leaderboard', getLeaderboard); // получение лидерборда
router.get('/sessions/active/:quizId', requireOrganizer, getActiveSessionByQuizId); // получение активной сессии по quizId
router.get('/sessions', requireOrganizer, getSessionsByOrganizer);

// ===== Квизы =====
router.post('/', requireOrganizer, createQuiz);
router.post('/questions', requireOrganizer, createQuestion);
router.get('/', getQuizzesByOrganizer);
router.get('/:quizId/questions', getQuestionsByQuizId);
router.get('/:id', getQuizById);

router.get('/user/sessions', authMiddleware, getUserSessions);

module.exports = router;