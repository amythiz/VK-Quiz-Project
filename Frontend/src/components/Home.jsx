import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, PlusCircle, LogIn, Code, Zap, LogOut } from 'lucide-react';
import QuizHistory from './QuizHistory';
import SessionHistory from './SessionHistory';
import UserSessionHistory from './UserSessionHistory';
import ToggleSwitch from './ToggleSwitch';
import { getSessionByCode } from '../services/api';

const HomePage = ({ user = null }) => {
  const navigate = useNavigate();
  const [quizCode, setQuizCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [organizerView, setOrganizerView] = useState('myQuizzes');

  const handleJoinQuiz = async () => {
    const code = quizCode.trim().toUpperCase();
    if (!code) {
        alert('Пожалуйста, введите код квиза');
        return;
    }

    try {
        const session = await getSessionByCode(code);
        if (session.status !== 'waiting') {
        setJoinError('Игра уже началась или завершена');
        return;
        }
        navigate(`/play/${code}`);
    } catch (err) {
        console.error(err);
        if (err.response?.status === 404) {
        setJoinError('Комната не найдена');
        } else {
        setJoinError('Не удалось подключиться');
        }
    }
  };

  const handleCreateQuiz = () => {
    navigate('/newQuiz');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
  };

  // Неавторизован
  if (!user) {
    return (
      <div className={"min-h-screen bg-[#0a0718] flex items-center justify-center p-4 font-nunito font-bold"}>
        <div className={"bg-[#1f1047] rounded-2xl p-8 w-full max-w-4xl text-center"}>
          <div className="w-16 h-16 bg-[#6746f9]/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-[#6746f9]" />
          </div>
          <h1 className="text-2xl font-black text-white mb-4">
            Добро пожаловать!
          </h1>
          <p className="text-gray-400 mb-6">
            Чтобы участвовать в квизах или создавать их, войдите или зарегистрируйтесь.
          </p>
          <div className="space-y-3">
            <Link
              to="/register"
              className="block w-full py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black rounded-lg transition-colors"
            >
              Регистрация
            </Link>
            <Link
              to="/login"
              className="block w-full py-3 border-2 border-[#6746f9] text-[#6746f9] hover:bg-[#6746f9]/10 font-black rounded-lg transition-colors"
            >
              Вход
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Участник
  if (user.role === 'participant') {
    return (
      <div className="min-h-screen bg-[#0a0718] px-4 py-4 font-nunito font-bold">
        <div className="w-full max-w-4xl mx-auto space-y-6">
          <div className="bg-[#1f1047] rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-xl font-black text-white">
                  Здравствуйте, {user.name || 'Участник'}!
                </h1>
                <p className="text-gray-400 text-sm">
                  Вы вошли как участник
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-gray-200 hover:bg-[#2a1f44] font-black rounded transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Выйти
              </button>
            </div>

            <div>
              <h2 className="text-lg font-black text-white mb-4">
                Присоединиться к квизу
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-200 mb-2">
                    Код квиза
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={quizCode}
                      onChange={(e) => {
                        setQuizCode(e.target.value.toUpperCase());
                        setJoinError('');
                      }}
                      placeholder="Введите код"
                      className="flex-1 p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] uppercase"
                      maxLength="8"
                    />
                    <button
                      onClick={handleJoinQuiz}
                      className="px-4 py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black rounded-lg flex items-center justify-center gap-2 sm:w-auto w-full"
                    >
                      <Zap className="w-4 h-4" />
                      Войти
                    </button>
                  </div>
                  {joinError && (
                    <p className="mt-2 text-sm text-red-400">{joinError}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
					<UserSessionHistory />
        </div>
      </div>
    );
  }

  // Организатор
  if (user.role === 'organizer') {
    return (
      <div className={"min-h-screen bg-[#0a0718] px-4 py-4 font-nunito font-bold"}>
        <div className="w-full max-w-4xl mx-auto space-y-6">
          <div className={"bg-[#1f1047] rounded-2xl p-6"}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-xl font-black text-white">
                  Здравствуйте, {user.name || 'Организатор'}!
                </h1>
                <p className="text-gray-400 text-sm">
                  Вы вошли как организатор
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-gray-200 hover:bg-[#2a1f44] font-black rounded transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Выйти
              </button>
            </div>

            <div>
              <h2 className="text-lg font-black text-white mb-4">
                Создание квиза
              </h2>
              <button
                onClick={handleCreateQuiz}
                className="w-full py-4 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black rounded-lg flex items-center justify-center gap-3"
              >
                <PlusCircle className="w-5 h-5" />
                Создать новый квиз
              </button>
            </div>
          </div>

        	<div className="bg-[#1f1047] rounded-2xl p-6">
            <ToggleSwitch
                label="Отображение"
                value={organizerView}
                onChange={(newView) => setOrganizerView(newView)}
                leftLabel="Мои квизы"
                leftValue="myQuizzes"
                rightLabel="История сессий"
                rightValue="sessionHistory"
            />

            <div className="mt-6">
                {organizerView === 'myQuizzes' ? (
                <QuizHistory showCreateButton={false} />
                ) : (
                <SessionHistory />
                )}
            </div>
          </div>
        </div>
      </div>
    );
  }

};

export default HomePage;