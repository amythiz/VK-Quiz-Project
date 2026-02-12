import React from 'react';
import { X, Plus, Clock, Award, Check } from 'lucide-react';


const QuestionCreator = ({ value, onChange }) => {
  const question = value;

  const handleTextChange = (e) => {
    onChange({ ...question, text: e.target.value });
  };

  const handleImageUrlChange = (e) => {
    onChange({ ...question, imageUrl: e.target.value });
  };

  const handleTimeLimitChange = (e) => {
    onChange({ ...question, timeLimit: parseInt(e.target.value) || 0 });
  };

  const handlePointsChange = (e) => {
    onChange({ ...question, points: parseInt(e.target.value) || 0 });
  };

  const addAnswer = () => {
    const newAnswer = {
      id: Date.now() + Math.random(),
      text: '',
      isCorrect: false,
    };
    onChange({
      ...question,
      answers: [...question.answers, newAnswer],
    });
  };

  const updateAnswer = (id, field, val) => {
    onChange({
      ...question,
      answers: question.answers.map((answer) =>
        answer.id === id ? { ...answer, [field]: val } : answer
      ),
    });
  };

  const removeAnswer = (id) => {
    onChange({
      ...question,
      answers: question.answers.filter((answer) => answer.id !== id),
    });
  };

  return (
    <div className="bg-[#1f1047] rounded-2xl p-6 font-nunito font-bold">
      {/* Текст вопроса */}
      <div className="mb-6">
        <label className="block text-sm font-black text-gray-200 mb-2">
          Текст вопроса *
        </label>
        <textarea
          value={question.text}
          onChange={handleTextChange}
          placeholder="Введите текст вопроса..."
          className="w-full h-32 p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] resize-none"
          required
        />
      </div>

      {/* URL картинки */}
      <div className="mb-6">
        <label className="block text-sm font-black text-gray-200 mb-2">
          URL картинки (необязательно)
        </label>
        <input
          type="url"
          value={question.imageUrl}
          onChange={handleImageUrlChange}
          placeholder="https://example.com/image.jpg"
          className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9]"
        />
      </div>

      {/* Настройки вопроса */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div>
          <label className="block text-sm mediumfont- text-gray-200 mb-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#6746f9]" />
              Ограничение времени (секунды)
            </div>
          </label>
          <input
            type="number"
            min="0"
            max="300"
            value={question.timeLimit}
            onChange={handleTimeLimitChange}
            className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 focus:outline-none focus:border-[#6746f9]"
          />
          <p className="text-sm text-gray-400 mt-1">
            0 = без ограничения
          </p>
        </div>

        <div>
          <label className="block text-sm font-black text-gray-200 mb-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#6746f9]" />
              Количество очков
            </div>
          </label>
          <input
            type="number"
            min="1"
            value={question.points}
            onChange={handlePointsChange}
            className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 focus:outline-none focus:border-[#6746f9]"
          />
        </div>
      </div>

      {/* Варианты ответов */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">
          Варианты ответов *
        </h3>

        {question.answers.length === 0 ? (
          <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-600 rounded-lg mb-4">
            Пока нет вариантов ответов. Нажмите "Добавить вариант ответа" ниже
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            {question.answers.map((answer, index) => (
              <div
                key={answer.id}
                className="border border-gray-600 rounded-lg overflow-hidden"
              >
                <div className="bg-[#2a1f44] px-4 py-3 border-b border-gray-600">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-black text-gray-200">
                        Вариант {index + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAnswer(answer.id)}
                      className="p-1.5 text-gray-400 hover:text-red-400 transition-colors rounded-full hover:bg-red-500/20"
                      aria-label="Удалить вариант"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-[#1f1047]">
                  <div className="mb-4">
                    <label className="block text-sm font-black text-gray-200 mb-2">
                      Текст ответа
                    </label>
                    <textarea
                      value={answer.text}
                      onChange={(e) => updateAnswer(answer.id, 'text', e.target.value)}
                      placeholder="Введите текст варианта ответа..."
                      className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] resize-none"
                      rows={3}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <input
                        type="checkbox"
                        id={`correct-${answer.id}`}
                        checked={answer.isCorrect}
                        onChange={(e) => updateAnswer(answer.id, 'isCorrect', e.target.checked)}
                        className="sr-only peer"
                      />
                      <label
                        htmlFor={`correct-${answer.id}`}
                        className={`
                          flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer
                          transition-all duration-200 select-none
                          ${
                            answer.isCorrect
                              ? 'bg-[#6746f9]/20 border-[#6746f9] text-[#6746f9]'
                              : 'bg-[#1e173b] border-gray-600 text-gray-300 hover:bg-[#2a1f44]'
                          }
                        `}
                      >
                        <div
                          className={`
                            w-5 h-5 rounded border flex items-center justify-center
                            ${
                              answer.isCorrect
                                ? 'bg-[#6746f9] border-[#6746f9]'
                                : 'bg-[#1e173b] border-gray-500'
                            }
                          `}
                        >
                          {answer.isCorrect && (
                            <Check className="w-3.5 h-3.5 text-white" />
                          )}
                        </div>
                        <span className="">
                          {answer.isCorrect ? 'Правильный ответ' : 'Отметить как правильный'}
                        </span>
                      </label>
                    </div>

                    {answer.isCorrect && (
                      <span className="text-sm text-[#8a6cff] flex items-center gap-1">
                        <Check className="w-4 h-4" />
                        Этот вариант будет считаться правильным
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-center">
          <button
            type="button"
            onClick={addAnswer}
            className="inline-flex items-center gap-3 px-6 py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Добавить вариант ответа
          </button>
          <p className="text-sm text-gray-400 mt-2">
            Новые варианты будут добавляться выше этой кнопки
          </p>
        </div>
      </div>
    </div>
  );
};

export default QuestionCreator;