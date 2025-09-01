import React, { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import TechnicianPage from './pages/TechnicianPage';
import DentistPage from './pages/DentistPage';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));

  // Sync localStorage with state (optional for multi-tab)
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedRole = localStorage.getItem('role');
    if (storedToken && storedRole) {
      setToken(storedToken);
      setRole(storedRole);
    }
  }, []);

  const handleLogin = (token, role) => {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
    setToken(token);
    setRole(role);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setToken(null);
    setRole(null);
  };

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div>
      <button onClick={logout} style={{ float: 'right', margin: 10 }}>Logout</button>
      {role === 'Technician' && <TechnicianPage token={token} />}
      {role === 'Dentist' && <DentistPage token={token} />}
    </div>
  );
}

export default App;

