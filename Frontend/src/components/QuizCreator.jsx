import React, { useState } from 'react';
import QuestionCreator from './QuestionCreator';
import { Plus, Save, Loader } from 'lucide-react';
import { createQuiz, createQuestion } from '../services/api';

const QuizCreator = ({ onSave }) => {
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addQuestion = () => {
    const newQuestion = {
      id: Date.now() + Math.random(),
      text: '',
      imageUrl: '',
      answers: [],
      timeLimit: 30,
      points: 10,
    };
    setQuestions([...questions, newQuestion]);
  };

  const updateQuestion = (id, updatedData) => {
    setQuestions(questions.map((q) =>
      q.id === id ? { ...updatedData, id } : q
    ));
  };

  const removeQuestion = (id) => {
    if (window.confirm('Удалить этот вопрос?')) {
      setQuestions(questions.filter((q) => q.id !== id));
    }
  };

  // Валидация перед отправкой
  const validateQuiz = () => {
    if (!title.trim()) {
      alert('Введите название квиза');
      return false;
    }
    if (questions.length === 0) {
      alert('Добавьте хотя бы один вопрос');
      return false;
    }
    for (const q of questions) {
      if (!q.text.trim()) {
        alert('Есть вопрос без текста');
        return false;
      }
      if (q.answers.length === 0) {
        alert(`В вопросе "${q.text.slice(0, 30)}..." нет вариантов ответа`);
        return false;
      }
      // Проверяем, что хотя бы один ответ заполнен текстом
      if (q.answers.every((a) => !a.text.trim())) {
        alert(`В вопросе "${q.text.slice(0, 30)}..." не заполнен ни один текст ответа`);
        return false;
      }
      // Проверяем, что выбран хотя бы один правильный ответ
      if (!q.answers.some((a) => a.isCorrect)) {
        alert(`В вопросе "${q.text.slice(0, 30)}..." не отмечен правильный ответ`);
        return false;
      }
    }
    return true;
  };

  // Преобразование вопроса в формат бэкенда
  const prepareQuestionData = (question, quizId, questionNumber) => {

    const answerOptions = question.answers.map((ans) => ({
      text: ans.text,
      correct: ans.isCorrect,
    }));

    return {
      quiz_id: quizId,
      question_text: question.text,
      image_url: question.imageUrl || null,
      answer_options: answerOptions,
      question_number: questionNumber,
      time_limit: question.timeLimit || null,
      points: question.points || null,
    };
  };

  const handleSaveQuiz = async () => {
    if (!validateQuiz()) return;

    setLoading(true);
    setError('');

    try {
      // 1. Создаём квиз
      const createdQuiz = await createQuiz({ title });
      const quizId = createdQuiz.id;

      // 2. Для каждого вопроса создаём запись в БД
      for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        const questionData = prepareQuestionData(question, quizId, i + 1);
        await createQuestion(questionData);
      }

      // 3. Успех – вызываем колбэк onSave и очищаем форму
      alert('Квиз успешно сохранён!');
      onSave?.(createdQuiz);
      
      setTitle('');
      setQuestions([]);
      
    } catch (err) {
      console.error('Ошибка сохранения квиза:', err);
      setError(err.response?.data?.error || 'Не удалось сохранить квиз. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0718] py-8 px-4 font-nunito font-black">
      <div className="w-full max-w-4xl mx-auto">
        <h1 className="text-3xl font-black text-white mb-8 text-center">
          Создание квиза
        </h1>

        {/* Поле для названия квиза */}
        <div className="bg-[#1f1047] rounded-2xl p-6 mb-8">
          <label className="block text-sm font-black text-gray-200 mb-2">
            Название квиза *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Викторина по JavaScript"
            className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9]"
            required
          />
        </div>

        {/* Список вопросов */}
        <div className="space-y-8 mb-8">
          {questions.map((question, index) => (
            <div key={question.id} className="relative">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-semibold text-white">
                  Вопрос {index + 1}
                </h3>
                <button
                  onClick={() => removeQuestion(question.id)}
                  className="px-4 py-2 text-sm text-red-400 border border-red-400/50 rounded-lg hover:bg-red-500/10 transition-colors"
                >
                  Удалить вопрос
                </button>
              </div>
              <QuestionCreator
                value={question}
                onChange={(updated) => updateQuestion(question.id, updated)}
              />
            </div>
          ))}
        </div>

        {/* Кнопка добавления вопроса */}
        <div className="text-center mb-10">
          <button
            onClick={addQuestion}
            className="inline-flex items-center gap-3 px-8 py-4 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black rounded-xl transition-colors text-lg"
          >
            <Plus className="w-6 h-6" />
            Добавить вопрос
          </button>
          <p className="text-sm text-gray-400 mt-2">
            Новые вопросы добавляются над этой кнопкой
          </p>
        </div>

        {/* Сообщение об ошибке */}
        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 px-6 py-4 rounded-xl mb-6">
            {error}
          </div>
        )}

        {/* Кнопка сохранения квиза */}
        {questions.length > 0 && (
          <div className="flex justify-center pt-6 border-t border-gray-700">
            <button
              onClick={handleSaveQuiz}
              disabled={loading}
              className={`
                px-10 py-4 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black 
                rounded-xl transition-colors flex items-center gap-3 text-lg
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {loading ? (
                <>
                  <Loader className="w-6 h-6 animate-spin" />
                  Сохранение...
                </>
              ) : (
                <>
                  <Save className="w-6 h-6" />
                  Сохранить квиз
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizCreator;