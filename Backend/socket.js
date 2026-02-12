const jwt = require('jsonwebtoken');
const quizController = require('./controllers/quizController');


const activeSessions = new Map();
const setupSocket = (io) => {

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error: token missing'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Connected: ${socket.userId} (${socket.userRole})`);

    // ----- Организатор: вход в комнату -----
    socket.on('organizer:join-room', async ({ roomCode }) => {
      try {
        const session = await quizController.getSessionByCode(roomCode);
        if (!session) return socket.emit('error', 'Сессия не найдена');
        if (session.organizer_id !== socket.userId) return socket.emit('error', 'Нет доступа');

        socket.join(roomCode);
        socket.roomCode = roomCode;
        socket.isOrganizer = true;

        if (!activeSessions.has(roomCode)) {
          activeSessions.set(roomCode, {
            sessionId: session.id,
            quizId: session.quiz_id,
            players: new Map(),
            questions: [],
            currentQuestionIndex: 0,
            status: 'waiting',
            questionStartTime: null,
          });
        }
        console.log(`👑 Организатор ${socket.userId} вошёл в ${roomCode}`);
      } catch (err) {
        console.error(err);
        socket.emit('error', 'Ошибка входа в комнату');
      }
    });

    // ----- Участник: вход в комнату -----
    socket.on('player:join-room', async ({ roomCode, playerName }) => {
      try {
        const session = await quizController.getSessionByCode(roomCode);
        if (!session) return socket.emit('error', 'Комната не найдена');
        if (session.status !== 'waiting') return socket.emit('error', 'Игра уже началась');

        socket.join(roomCode);
				await quizController.saveParticipant(session.id, socket.userId);
        socket.roomCode = roomCode;
        socket.playerName = playerName;

        const state = activeSessions.get(roomCode);
        if (state) {
          state.players.set(socket.userId, {
            name: playerName,
            score: 0,
            totalTime: 0,
            answers: [],
          });
        }

        io.to(roomCode).emit('player:joined', { userId: socket.userId, name: playerName });
        console.log(`👤 Участник ${playerName} (${socket.userId}) вошёл в ${roomCode}`);
      } catch (err) {
        console.error(err);
        socket.emit('error', 'Ошибка входа в комнату');
      }
    });

    // ----- Организатор: запуск игры -----
    socket.on('organizer:start-game', async ({ roomCode }) => {
      if (!socket.isOrganizer) return;
      const state = activeSessions.get(roomCode);
      if (!state || state.status !== 'waiting') return socket.emit('error', 'Игра не может быть запущена');

      try {
        const questions = await quizController.fetchQuestionsByQuizId(state.quizId);
        if (!questions.length) return socket.emit('error', 'В этом квизе нет вопросов');

        state.questions = questions;
        state.currentQuestionIndex = 0;
        state.status = 'active';
        state.questionStartTime = null;

        await quizController.updateSessionStatus(state.sessionId, 'active');

        io.to(roomCode).emit('game:started', { totalQuestions: questions.length });
        sendQuestion(io, roomCode, state);
      } catch (err) {
        console.error(err);
        socket.emit('error', 'Не удалось запустить игру');
      }
    });

    // ----- Участник: отправка ответа -----
    socket.on('player:submit-answer', async ({ roomCode, questionId, answer }) => {
			const state = activeSessions.get(roomCode);
			if (!state || state.status !== 'active') return;

			const currentQ = state.questions[state.currentQuestionIndex];
			if (!currentQ || currentQ.id !== questionId) return;

			const player = state.players.get(socket.userId);
			if (!player || player.answers.some(a => a.questionId === questionId)) return;

			const answerTime = Date.now() - state.questionStartTime;

			// Проверка правильности
			const correctOptions = currentQ.answer_options
				.filter(opt => opt.correct)
				.map(opt => opt.text)
				.sort();
			const isCorrect = arraysEqual(correctOptions, [...answer].sort());

			let bonus = 0;
			let earnedScore = 0;

			if (isCorrect) {
				earnedScore = currentQ.points || 0;
				
				// Расчёт бонуса за скорость (только если есть ограничение времени)
				if (currentQ.time_limit && currentQ.time_limit > 0) {
				const maxTimeMs = currentQ.time_limit * 1000;
				// Бонус = базовые очки * (оставшееся время / максимальное время) * 0.5
				const ratio = Math.max(0, Math.min(1, (maxTimeMs - answerTime) / maxTimeMs));
				bonus = Math.round(currentQ.points * ratio * 0.5);
				earnedScore += bonus;
				}
			}

			try {
				await quizController.saveAnswer(
				state.sessionId,
				socket.userId,
				questionId,
				answer,
				isCorrect,
				answerTime,
				bonus
				);

				player.score += earnedScore;
				player.totalTime += answerTime;
				player.answers.push({ 
				questionId, 
				isCorrect, 
				points: earnedScore, 
				answerTime,
				bonus 
				});

			} catch (err) {
				console.error(err);
				socket.emit('error', 'Ошибка сохранения ответа');
			}
			});

    // ----- Отключение -----
    socket.on('disconnect', () => {
      console.log(`❌ Отключился: ${socket.userId}`);
      if (socket.roomCode) {
        const state = activeSessions.get(socket.roomCode);
        if (state) {
          state.players.delete(socket.userId);
          io.to(socket.roomCode).emit('player:left', {
            userId: socket.userId,
            name: socket.playerName,
          });
        }
      }
    });
  });
};

const sendQuestion = (io, roomCode, state) => {
  const question = state.questions[state.currentQuestionIndex];
  if (!question) {
    endGame(io, roomCode, state);
    return;
  }

  // Определяем, является ли вопрос мультивыбором (больше одного правильного ответа)
  const correctCount = question.answer_options.filter(opt => opt.correct).length;
  const multiple = correctCount > 1;

  // Убираем правильные ответы перед отправкой
  const sanitizedOptions = question.answer_options.map(opt => ({ text: opt.text }));

  state.questionStartTime = Date.now();
  const timeLimit = question.time_limit || 30;

  io.to(roomCode).emit('question:new', {
    id: question.id,
    text: question.question_text,
    imageUrl: question.image_url,
    options: sanitizedOptions,
    timeLimit,
    points: question.points || 10,
    questionNumber: question.question_number,
    totalQuestions: state.questions.length,
    multiple,
  });

  setTimeout(() => {
    const current = state.currentQuestionIndex;
    if (state.status === 'active' && state.questions[current]?.id === question.id) {
      state.currentQuestionIndex++;
      sendQuestion(io, roomCode, state);
    }
  }, timeLimit * 1000 + 200);
};

// Завершение игры и отправка лидерборда
const endGame = async (io, roomCode, state) => {
  state.status = 'completed';
  try {
    await quizController.updateSessionStatus(state.sessionId, 'completed');
    const leaderboard = await quizController.getLeaderboardBySessionId(state.sessionId);
    io.to(roomCode).emit('game:finished', { leaderboard });
  } catch (err) {
    console.error(err);
    io.to(roomCode).emit('error', 'Ошибка при завершении игры');
  }

  // Очистка памяти через 10 минут
  setTimeout(() => activeSessions.delete(roomCode), 600000);
};

// Вспомогательная функция сравнения массивов
const arraysEqual = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

module.exports = { setupSocket };