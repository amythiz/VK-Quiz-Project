import { React, useState } from 'react';
import { useNavigate, BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Register from './components/Register';
import Login from './components/Login';
import QuizCreator from './components/QuizCreator';
import Home from './components/Home';
import QuizRoom from './components/QuizRoom';
import PlayQuiz from './components/PlayQuiz';

import './tailwind.css';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  });
  {console.log(user)}

  const handleLogin = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser)
  };

  // Присоединение к квизу по коду (ОТРЕДАЧИТЬ!)
  const handleJoinQuiz = async (quizCode) => {
    try {
      // 1. Отправляем запрос на сервер для проверки кода
      const response = await fetch('/api/quiz/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: quizCode }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Неверный код квиза');
      }

      const data = await response.json();
      
      // 2. При успехе — переходим на страницу квиза
      navigate(`/quiz/${data.quizId}/play`);
      
      // (опционально) можно обновить данные пользователя
    } catch (err) {
      alert(`Ошибка: ${err.message}`);
    }
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home user={user}  />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="/newQuiz" element={<QuizCreator />} />
        <Route path="/startQuiz/:quizId" element={<QuizRoom />} />
        <Route path="/play/:roomCode" element={<PlayQuiz />} />

      </Routes>
    </Router>
  );
}

export default App;