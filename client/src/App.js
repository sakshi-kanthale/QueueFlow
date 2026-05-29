import React from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import CreateQueue from './pages/CreateQueue';
import AdminPanel from './pages/AdminPanel';
import VisitorPage from './pages/VisitorPage';
import StatusDisplay from './pages/StatusDisplay';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

function PrivateRoute({ children }) {
  const token = localStorage.getItem('qf_token');
  return token ? children : <Navigate to="/login" />;
}

function Navbar() {
  const token = localStorage.getItem('qf_token');
  const email = localStorage.getItem('qf_email');

  function logout() {
    localStorage.removeItem('qf_token');
    localStorage.removeItem('qf_email');
    window.location.href = '/login';
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">🎯 QueueFlow</Link>
      <div style={{display:'flex', gap:10, alignItems:'center'}}>
        {token ? (
          <>
            <span style={{fontSize:13, color:'var(--text-muted)', display:'none'}}>
              {email}
            </span>
            <Link to="/dashboard" className="btn btn-secondary btn-sm">📊 Dashboard</Link>
            <button className="btn btn-sm" style={{background:'#fee', color:'var(--danger)'}} onClick={logout}>
              🚪 Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Full screen pages - no navbar */}
        <Route path="/status/:queueId" element={<StatusDisplay />} />

        {/* All other pages with navbar */}
        <Route path="/*" element={
          <>
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={
                <PrivateRoute><Dashboard /></PrivateRoute>
              } />
              <Route path="/create" element={
                <PrivateRoute><CreateQueue /></PrivateRoute>
              } />
              <Route path="/a/:queueId" element={
                <PrivateRoute><AdminPanel /></PrivateRoute>
              } />
              <Route path="/q/:queueId" element={<VisitorPage />} />
              <Route path="*" element={
                <div className="not-found fade-in">
                  <h1>404</h1>
                  <p style={{fontSize:18, color:'var(--text-muted)', marginTop:12}}>Page not found</p>
                  <Link to="/" className="btn btn-primary" style={{marginTop:24}}>Go Home</Link>
                </div>
              } />
            </Routes>
          </>
        } />
      </Routes>
    </BrowserRouter>
  );
}