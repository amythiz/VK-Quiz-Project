import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { register } from '../services/api';
import ToggleSwitch from '../components/ToggleSwitch'; // путь может отличаться

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    login: '',
    password: '',
    confirmPassword: '',
    role: 'participant',
  });

  const navigate = useNavigate();
  const timerRef = useRef(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    try {
      const { name, login, password, role } = formData;
      const result = await register({ name, login, password, role });
      setSuccess('Регистрация успешна!');
      console.log(result);

      timerRef.current = setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка регистрации');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0718] flex items-center justify-center p-4 font-balsamiq">
      <div className="w-full max-w-4xl bg-[#1f1047] rounded-2xl p-8">
        <h2 className="text-2xl font-bold text-white mb-6 text-center">
          Регистрация
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Имя */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-200">
              Имя
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] transition-colors"
              placeholder="Введите ваше имя"
            />
          </div>

          {/* Логин */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-200">
              Логин
            </label>
            <input
              type="text"
              name="login"
              value={formData.login}
              onChange={handleChange}
              required
              className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] transition-colors"
              placeholder="Введите логин"
            />
          </div>

          {/* Пароль */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-200">
              Пароль
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] transition-colors"
              placeholder="Введите пароль"
            />
          </div>

          {/* Подтверждение пароля */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-200">
              Подтвердите пароль
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              className="w-full p-3 bg-[#1e173b] border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#6746f9] transition-colors"
              placeholder="Повторите пароль"
            />
          </div>

          {/* Переключатель роли */}
          <ToggleSwitch
            label="Выберите роль"
            value={formData.role}
            onChange={(newRole) => setFormData({ ...formData, role: newRole })}
            leftLabel="Участник"
            leftValue="participant"
            rightLabel="Организатор"
            rightValue="organizer"
          />

          {/* Сообщения об ошибке/успехе */}
          {error && (
            <div className="text-red-400 text-sm mt-2">
              {error}
            </div>
          )}
          {success && (
            <div className="text-green-400 text-sm mt-2">
              {success}
            </div>
          )}

          {/* Кнопка отправки */}
          <button
            type="submit"
            className="w-full py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Зарегистрироваться
          </button>

          {/* Ссылка на вход */}
          <div className="text-center text-sm">
            <span className="text-gray-400">Уже есть аккаунт?</span>{' '}
            <Link
              to="/login"
              className="text-[#6746f9] hover:text-[#8a6cff] font-medium transition-colors"
            >
              Войти
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;