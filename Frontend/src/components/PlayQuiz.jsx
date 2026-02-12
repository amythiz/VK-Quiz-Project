import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSessionByCode } from '../services/api';
import { connectSocket, getSocket } from '../services/socket';
import QuestionViewer from './QuestionViewer';

const PlayQuiz = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [gameStatus, setGameStatus] = useState('waiting');
  const [players, setPlayers] = useState([]);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');

    if (!token || !user) {
      navigate('/login');
      return;
    }

    const fetchSession = async () => {
      try {
        const session = await getSessionByCode(roomCode);
        setSessionInfo(session);
        const isOwner = user.role === 'organizer' && session.organizer_id === user.id;
        setIsOrganizer(isOwner);
        setGameStatus(session.status);
      } catch (err) {
        console.error(err);
        setError('Комната не найдена или недоступна');
      }
    };

    fetchSession();
  }, [roomCode, navigate]);

  useEffect(() => {
    if (!sessionInfo) return;

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const socket = connectSocket(token);

    const handleConnect = () => {
      if (isOrganizer) {
        socket.emit('organizer:join-room', { roomCode });
      } else {
        socket.emit('player:join-room', {
          roomCode,
          playerName: user.name || 'Участник',
        });
      }
    };

    // --- События игры ---
    const handleGameStarted = () => {
      setGameStatus('active');
      setCurrentQuestion(null);
    };

    // Преобразуем вопрос из формата сервера в формат QuestionViewer
    const handleNewQuestion = (questionData) => {
      const formattedQuestion = {
        id: questionData.id,
        text: questionData.text,
        imageUrl: questionData.imageUrl,
        timeLimit: questionData.timeLimit || 30,
        points: questionData.points || 10,
        multiple: questionData.multiple || false,
        answers: questionData.options.map((opt, idx) => ({
          id: `opt-${idx}-${Date.now()}`,
          text: opt.text,
        })),
      };
      setCurrentQuestion(formattedQuestion);
      setIsSubmitting(false);
    };

    const handleGameFinished = ({ leaderboard }) => {
      setGameStatus('finished');
      setLeaderboard(leaderboard || []);
      setCurrentQuestion(null);
    };

    // --- События участников (для отображения списка) ---
    const handlePlayerJoined = (player) => {
      setPlayers((prev) => {
        if (prev.some(p => p.userId === player.userId)) return prev;
        return [...prev, { userId: player.userId, name: player.name }];
      });
    };

    const handlePlayerLeft = (player) => {
      setPlayers((prev) => prev.filter(p => p.userId !== player.userId));
    };

    // --- Ошибки ---
    const handleError = (errMsg) => {
      setError(errMsg);
    };

    socket.on('connect', handleConnect);
    socket.on('game:started', handleGameStarted);
    socket.on('question:new', handleNewQuestion);
    socket.on('game:finished', handleGameFinished);
    socket.on('player:joined', handlePlayerJoined);
    socket.on('player:left', handlePlayerLeft);
    socket.on('error', handleError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('game:started', handleGameStarted);
      socket.off('question:new', handleNewQuestion);
      socket.off('game:finished', handleGameFinished);
      socket.off('player:joined', handlePlayerJoined);
      socket.off('player:left', handlePlayerLeft);
      socket.off('error', handleError);
    };
  }, [sessionInfo, roomCode, isOrganizer]);

  // --- Отправка ответа ---
  const handleAnswerSubmit = async (selectedAnswerIds, timeSpent) => {
    if (!currentQuestion || isSubmitting) return;

    setIsSubmitting(true);

    // Преобразуем id ответов в тексты
    const selectedTexts = currentQuestion.answers
      .filter(ans => selectedAnswerIds.includes(ans.id))
      .map(ans => ans.text);

    const socket = getSocket();
    if (socket) {
      socket.emit('player:submit-answer', {
        roomCode,
        questionId: currentQuestion.id,
        answer: selectedTexts,
      });
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0718] flex items-center justify-center p-4">
        <div className="bg-[#1f1047] rounded-2xl p-8 max-w-md w-full text-center">
          <div className="text-red-400 text-xl mb-4">⚠️ Ошибка</div>
          <p className="text-gray-300 mb-6">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="w-full py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-bold rounded-lg"
          >
            Вернуться на главную
          </button>
        </div>
      </div>
    );
  }

  // --- Игра завершена ---
  if (gameStatus === 'finished') {
    return (
      <div className="min-h-screen bg-[#0a0718] px-4 py-4 font-nunito font-bold">
        <div className="w-full max-w-2xl mx-auto">
          <div className="bg-[#1f1047] rounded-2xl p-8">
            <h1 className="text-3xl font-black text-white mb-6 text-center">
              Квиз завершён!
            </h1>
            {leaderboard.length > 0 ? (
              <div className="space-y-3 mb-8">
                {leaderboard.map((player, index) => (
                  <div
                    key={player.user_id}
                    className="bg-[#2a1f44] rounded-xl p-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-[#6746f9]">
                        #{index + 1}
                      </span>
                      <span className="text-white font-semibold">{player.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-white font-bold">{player.score}</span>
                      <span className="text-gray-400 text-sm ml-1">очков</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-300 text-center mb-8">
                Результаты скоро появятся...
              </p>
            )}
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-bold rounded-lg"
            >
              На главную
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Основной экран игры ---
  return (
    <div className="min-h-screen bg-[#0a0718] px-4 py-4 font-nunito font-bold">
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-[#1f1047] rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-black text-white">
                Комната: <span className="font-mono text-[#6746f9]">{roomCode}</span>
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                {isOrganizer ? 'Вы организатор' : 'Вы участник'}
              </p>
            </div>
          </div>

          {/* Ожидание начала */}
          {gameStatus === 'waiting' && (
            <div className="text-center pb-14">
              <h2 className="text-xl font-black text-white mb-2">
                Ожидание начала квиза
              </h2>
            </div>
          )}

          {/* Игра активна */}
          {gameStatus === 'active' && (
            <div className="py-4">
              {isOrganizer ? (
                // Организатор видит только сообщение о ходе игры
                <div className="text-center py-12">
                  <h2 className="text-xl font-black text-white mb-2">
                    Игра идёт 🎮
                  </h2>
                  <p className="text-gray-400">
                    Следите за экраном участников.
                  </p>
                  <p className="text-gray-500 text-sm mt-4">
                    После завершения всех вопросов будут показаны результаты.
                  </p>
                </div>
              ) : (
                // Участник видит вопрос, если он есть
                <>
                  {currentQuestion ? (
                    <QuestionViewer
                      question={currentQuestion}
                      onAnswerSubmit={handleAnswerSubmit}
                      isSubmitting={isSubmitting}
                    />
                  ) : (
                    <div className="text-center py-12">
                      <p className="text-gray-300 text-lg">
                        Загружаем вопрос...
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlayQuiz;