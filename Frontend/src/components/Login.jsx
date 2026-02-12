import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { login } from '../services/api';

const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    login: '',
    password: '',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const result = await login(formData);
      console.log('Вход успешен:', result);
      onLogin(result.token, result.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка входа');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0718] flex items-center justify-center p-4 font-nunito font-bold">
      <div className="w-full max-w-4xl bg-[#1f1047] rounded-2xl p-8">
        <h2 className="text-2xl font-black text-white mb-6 text-center">
          Вход
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-sm text-gray-200">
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

          <div className="space-y-2">
            <label className="block text-sm font-bold text-gray-200">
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

          {error && (
            <div className="text-red-400 text-sm mt-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-[#6746f9] hover:bg-[#5435d6] text-white font-black rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            Войти
          </button>

          <div className="text-center text-sm">
            <span className="text-gray-400">Нет аккаунта?</span>{' '}
            <Link
              to="/register"
              className="text-[#6746f9] hover:text-[#8a6cff] transition-colors"
            >
              Зарегистрироваться
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;