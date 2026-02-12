import React, { useState, useEffect } from 'react';
import { Clock, Award, AlertCircle, Check } from 'lucide-react';

const QuestionViewer = ({
  question,
  onAnswerSubmit,
  isSubmitting = false,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(question.timeLimit);
  const [timeSpent, setTimeSpent] = useState(0);
  const [isTimeUp, setIsTimeUp] = useState(false);

  const isMultiple = question.multiple === true;

  // Сброс состояния при смене вопроса
  useEffect(() => {
    setSelectedAnswers([]);
    setTimeLeft(question.timeLimit);
    setTimeSpent(0);
    setIsTimeUp(false);
  }, [question.id, question.timeLimit]);

  // Таймер
  useEffect(() => {
    if (question.timeLimit <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTimeUp(true);
          return 0;
        }
        return prev - 1;
      });
      setTimeSpent(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [question.id, question.timeLimit]);

  // Авто-отправка при истечении времени
  useEffect(() => {
    if (isTimeUp && !isSubmitting) {
      handleSubmit();
    }
  }, [isTimeUp, isSubmitting]);

  const toggleAnswer = (answerId) => {
    if (isMultiple) {
      setSelectedAnswers(prev =>
        prev.includes(answerId)
          ? prev.filter(id => id !== answerId)
          : [...prev, answerId]
      );
    } else {
      setSelectedAnswers(prev =>
        prev.includes(answerId) ? [] : [answerId]
      );
    }
  };

  const handleSubmit = () => {
    onAnswerSubmit(selectedAnswers, timeSpent);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-3xl mx-auto font-balsamiq">
      {/* Основная карточка вопроса */}
      <div className="bg-[#1f1047] rounded-2xl p-6 mb-6">
        {/* Таймер и очки */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1e173b] rounded-lg">
              <Clock className="w-6 h-6 text-[#6746f9]" />
            </div>
            <div>
              <div className="text-sm text-gray-400">Осталось времени</div>
              <div className={`text-2xl font-bold ${timeLeft < 10 ? 'text-red-400' : 'text-white'}`}>
                {question.timeLimit > 0 ? formatTime(timeLeft) : '∞'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1e173b] rounded-lg">
              <Award className="w-6 h-6 text-[#6746f9]" />
            </div>
            <div>
              <div className="text-sm text-gray-400">Очки за вопрос</div>
              <div className="text-2xl font-bold text-white">{question.points}</div>
            </div>
          </div>
        </div>

        {/* Текст вопроса */}
        <h2 className="text-2xl font-bold text-white mb-6">
          {question.text}
        </h2>

        {/* Изображение */}
        {question.imageUrl && (
          <div className="mb-8">
            <img
              src={question.imageUrl}
              alt="Иллюстрация к вопросу"
              className="w-full max-h-96 object-contain rounded-lg"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Пояснение: сколько ответов можно выбрать */}
        <div className="mb-4">
          {!isMultiple ? (
            <p className="text-sm text-gray-400">Можно выбрать только один вариант</p>
          ) : (
            <p className="text-sm text-gray-400">Можно выбрать несколько вариантов</p>
          )}
        </div>

        {/* Варианты ответов */}
        <div className="space-y-4 mb-8">
          {question.answers.map((answer, index) => {
            const isSelected = selectedAnswers.includes(answer.id);
            const letter = String.fromCharCode(65 + index); // A, B, C, D...

            return (
              <button
                key={answer.id}
                onClick={() => toggleAnswer(answer.id)}
                disabled={isSubmitting || isTimeUp}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                  isSelected
                    ? 'border-[#6746f9] bg-[#6746f9]/10'
                    : 'border-gray-700 hover:border-gray-500 hover:bg-[#2a1f44]'
                } ${isSubmitting || isTimeUp ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className="flex items-center gap-4">
                  {/* Буква варианта */}
                  <div className={`shrink-0 w-10 h-10 flex items-center justify-center rounded-full font-bold ${
                    isSelected
                      ? 'bg-[#6746f9] text-white'
                      : 'bg-[#1e173b] text-gray-300'
                  }`}>
                    {letter}
                  </div>

                  {/* Текст ответа */}
                  <div className="flex-1">
                    <p className="text-lg text-gray-200">{answer.text}</p>
                  </div>

                  {/* Индикатор выбора */}
                  {isSelected && (
                    <div className="shrink-0">
                      {isMultiple ? (
                        <div className="w-6 h-6 bg-[#6746f9] rounded flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 bg-[#6746f9] rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Предупреждение о времени */}
        {isTimeUp && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <p className="text-red-300 font-medium">Время вышло! Ответ будет отправлен автоматически.</p>
            </div>
          </div>
        )}

        {/* Кнопка отправки */}
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || selectedAnswers.length === 0 || isTimeUp}
            className={`px-8 py-3 text-lg font-medium rounded-lg transition-colors ${
              isSubmitting || selectedAnswers.length === 0 || isTimeUp
                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                : 'bg-[#6746f9] hover:bg-[#5435d6] text-white'
            }`}
          >
            {isSubmitting ? 'Отправка...' : 'Ответить'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionViewer;