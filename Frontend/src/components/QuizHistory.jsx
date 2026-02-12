import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getQuizzes } from '../services/api';
import { Calendar } from 'lucide-react';

const QuizHistory = ({ showCreateButton = true }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const data = await getQuizzes();
        setQuizzes(data);
        setError(null);
      } catch (err) {
        console.error('Ошибка загрузки квизов:', err);
        setError('Не удалось загрузить список квизов');
      }
    };

    fetchQuizzes();
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (error) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6">
        <div className="bg-red-500/20 border border-red-500 text-red-200 px-6 py-4 rounded-xl">
          {error}
        </div>
      </div>
    );
  }

  if (quizzes.length === 0) {
    return (
      <div className="bg-[#1f1047] rounded-2xl p-6 text-center py-12">
        <p className="text-gray-400 text-lg">У вас пока нет созданных квизов</p>
        {showCreateButton && (
          <button
            onClick={() => navigate('/newQuiz')}
            className="mt-4 px-6 py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white rounded-lg transition-colors"
          >
            Создать первый квиз
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#1f1047] rounded-2xl p-6 font-nunito font-bold">
      <h2 className="text-2xl font-black text-white mb-6">Мои квизы</h2>
      
      <div className="grid gap-4">
        {quizzes.map((quiz) => (
          <div
            key={quiz.id}
            className="bg-[#2a1f44] border border-gray-600 transition-colors rounded-xl p-5 flex items-center justify-between"
          >
            <div className="flex-1">
              <h3 className="text-lg font-black text-white mb-1">
                {quiz.title}
              </h3>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(quiz.created_at)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate(`/startQuiz/${quiz.id}`)}
              className="ml-4 px-4 py-2 bg-[#6746f9] hover:bg-[#5435d6] text-white rounded-lg transition-colors "
            >
              Провести этот квиз
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuizHistory;