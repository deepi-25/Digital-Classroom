import React from 'react';
import { useAuth } from '../context/AuthContext';

const Header = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <header style={{
      background: user?.role === 'student' ? '#3b82f6' : '#10b981',
      color: 'white',
      padding: '1rem 0',
      marginBottom: '2rem',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <div className="container" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700' }}>
            {user?.role === 'student' ? 'Student Portal' : 'Teacher Portal'}
          </h1>
          <p style={{ opacity: 0.9, fontSize: '0.9rem' }}>
            Welcome back, {user?.name}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.9rem', opacity: 0.9 }}>
            {user?.role === 'student' ? 
              `Class: ${user?.class} | Roll: ${user?.rollNumber}` : 
              `Subject: ${user?.subject}`
            }
          </span>
          <button 
            onClick={handleLogout}
            className="btn"
            style={{
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.3)',
              backdropFilter: 'blur(10px)'
            }}
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;