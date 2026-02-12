import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Eye } from 'lucide-react';
import { getOrganizerSessions } from '../services/api';

const SessionHistory = ({ showEmptyMessage = true }) => {
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const data = await getOrganizerSessions();
        const finished = data.filter(s => s.status === 'completed');
        setSessions(finished);
        setError(null);
      } catch (err) {
        console.error('Ошибка загрузки сессий:', err);
        setError('Не удалось загрузить историю квизов');
      }
    };

    fetchSessions();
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

  if (error) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6">
        <div className="bg-red-500/20 border border-red-500 text-red-200 px-6 py-4 rounded-xl font-nunito">
          {error}
        </div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6 text-center py-12 font-nunito">
        <p className="text-gray-400 text-lg">У вас пока нет завершённых квизов</p>
        {showEmptyMessage && (
          <p className="text-gray-500 text-sm mt-2">
            Проведите квиз, и он появится в этой истории
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#1f1047] rounded-2xl p-6 font-nunito font-bold">
      <h2 className="text-2xl font-black text-white mb-6">История проведённых квизов</h2>

      <div className="space-y-4">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="bg-[#2a1f44] border border-gray-600 rounded-xl p-5 transition-colors"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-lg font-black text-white mb-2">
                  {session.quiz_title}
                </h3>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>Дата проведения: {formatDate(session.created_at)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SessionHistory;