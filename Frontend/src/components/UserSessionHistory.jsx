import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { getUserSessions } from '../services/api';

const UserSessionHistory = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        const data = await getUserSessions();
        setSessions(data);
        setError(null);
      } catch (err) {
        console.error('Ошибка загрузки истории:', err);
        setError('Не удалось загрузить историю участия');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6 flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6746f9]"></div>
        <span className="ml-3 text-gray-300">Загрузка истории...</span>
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

  if (sessions.length === 0) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6 text-center py-12">
        <p className="text-gray-400 text-lg">Вы ещё не участвовали ни в одном квизе</p>
        <p className="text-gray-500 text-sm mt-2">
          Введите код комнаты на главной странице, чтобы присоединиться
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#1f1047] rounded-2xl p-6 font-nunito font-bold">
      <h2 className="text-2xl font-black text-white mb-6">Мои участия в квизах</h2>

      <div className="space-y-4">
        {sessions.map((session) => (
          <div
            key={`${session.session_id}-${session.joined_at}`}
            className="bg-[#2a1f44] border border-gray-600 rounded-xl p-5 hover:bg-[#2f2450] transition-colors"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-lg font-black text-white mb-2">
                  {session.quiz_title}
                </h3>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>Участвовал: {formatDate(session.joined_at)}</span>
                </div>
              </div>
              {session.session_status === 'finished' && (
                <button
                  onClick={() => navigate(`/session/${session.session_id}/results`)}
                  className="px-4 py-2 bg-[#6746f9] hover:bg-[#5435d6] text-white rounded-lg transition-colors self-end md:self-auto"
                >
                  Результаты
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserSessionHistory;