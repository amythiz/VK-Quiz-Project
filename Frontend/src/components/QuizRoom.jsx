import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, Check, Users, Loader } from 'lucide-react';
import { createQuizSession, getActiveSessionByQuizId } from '../services/api';                   // импорт API-функции
import { connectSocket, getSocket, disconnectSocket } from '../services/socket'; // клиентский сокет

const QuizRoom = ({ onStart }) => {
  const [roomCode, setRoomCode] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const { quizId } = useParams();
  const socketListeners = useRef([]);


  // --- Функция добавления участника ---
  const handlePlayerJoined = useCallback((player) => {
    setParticipants((prev) => {
      // Не добавляем дубликатов (по userId)
      if (prev.some(p => p.userId === player.userId)) return prev;
      return [...prev, { userId: player.userId, name: player.name }];
    });
  }, []);

  // --- Функция удаления участника ---
  const handlePlayerLeft = useCallback((player) => {
    setParticipants((prev) => prev.filter(p => p.userId !== player.userId));
  }, []);

  // --- 1. Создание сессии при монтировании ---
  useEffect(() => {
    const setupRoom = async () => {
      try {
        setLoading(true);
        
        // Проверяем авторизацию
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        let session;

        // Сначала пытаемся получить активную сессию для этого квиза
        try {
          session = await getActiveSessionByQuizId(quizId);
          console.log('Найдена существующая сессия:', session);
        } catch (err) {
          // Если 404 — сессии нет, создаём новую
          if (err.response?.status === 404) {
            console.log('Активная сессия не найдена, создаём новую');
            session = await createQuizSession(quizId);
          } else {
            // Другая ошибка (например, 403, 500)
            throw err;
          }
        }

        const code = session.room_code;
        setRoomCode(code);

        // Подключаемся к сокету и входим в комнату как организатор
        const socket = connectSocket(token);
        socket.emit('organizer:join-room', { roomCode: code });

        setError(null);
      } catch (err) {
        console.error('Ошибка создания/получения комнаты:', err);
        setError(err.response?.data?.error || 'Не удалось создать комнату');
      } finally {
        setLoading(false);
      }
    };

    if (quizId) {
      setupRoom();
    } else {
      setError('ID квиза не указан');
      setLoading(false);
    }

    // Очистка при размонтировании
    return () => {
      const socket = getSocket();
      if (socket) {
        socket.off('player:joined', handlePlayerJoined);
        socket.off('player:left', handlePlayerLeft);
      }
    };
  }, [quizId, navigate, handlePlayerJoined, handlePlayerLeft]);

  // --- 2. Подписка на события сокета (участники) ---
  useEffect(() => {
    if (!roomCode) return;

    const socket = getSocket();
    if (!socket) return;

    // Подписываемся
    socket.on('player:joined', handlePlayerJoined);
    socket.on('player:left', handlePlayerLeft);

    // Запоминаем для очистки
    socketListeners.current = [
      { event: 'player:joined', handler: handlePlayerJoined },
      { event: 'player:left', handler: handlePlayerLeft },
    ];

    return () => {
      socketListeners.current.forEach(({ event, handler }) => {
        socket.off(event, handler);
      });
      socketListeners.current = [];
    };
  }, [roomCode, handlePlayerJoined, handlePlayerLeft]);

  // --- Копирование кода ---
  const handleCopyCode = () => {
    if (roomCode) {
      navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // --- Запуск квиза ---
  const handleStartQuiz = () => {
    const socket = getSocket();
    if (socket) {
        socket.emit('organizer:start-game', { roomCode });
    }
    // Переходим на страницу игры
    navigate(`/play/${roomCode}`);
  };

  // --- Состояния загрузки и ошибки ---
  if (loading) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-8 flex justify-center items-center">
        <Loader className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6">
        <div className="bg-red-500/20 border border-red-500 text-red-200 px-6 py-4 rounded-xl">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0718] flex items-center justify-center p-4 font-balsamiq">
      <div className="w-full max-w-4xl bg-[#1f1047] rounded-2xl p-6">
        <h2 className="text-2xl font-black text-white mb-6">Комната создана</h2>

        {/* Код комнаты */}
        <div className="bg-[#2a1f44] border border-gray-600 rounded-xl p-5 mb-6">
          <p className="text-gray-400 text-sm mb-2">Код для подключения</p>
          <div className="flex items-center gap-3">
            <span className="text-4xl font-mono font-bold text-white tracking-wider">
              {roomCode}
            </span>
            <button
              onClick={handleCopyCode}
              className="p-2 text-gray-300 hover:text-white hover:bg-[#6746f9] rounded-lg transition-colors"
              title="Скопировать код"
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Кнопка начать квиз */}
        <button
          onClick={handleStartQuiz}
          className="w-full py-4 bg-[#6746f9] hover:bg-[#5435d6] text-white font-bold text-lg rounded-xl transition-colors mb-8"
        >
          Начать квиз
        </button>

        {/* Список участников */}
        <div>
          <div className="flex items-center gap-2 text-gray-300 mb-3">
            <Users className="w-5 h-5" />
            <span className="font-semibold">Участники ({participants.length})</span>
          </div>
          {participants.length === 0 ? (
            <p className="text-gray-500 text-center py-4">Ожидаем подключения...</p>
          ) : (
            <ul className="space-y-2">
              {participants.map((p) => (
                <li
                  key={p.userId}
                  className="bg-[#2a1f44] px-4 py-2 rounded-lg text-white flex items-center gap-2"
                >
                  <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                  {p.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizRoom;