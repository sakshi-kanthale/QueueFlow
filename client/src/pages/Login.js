import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || '';

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    if (!form.email || !form.password) { setError('Email aur password dono required hain'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('qf_token', data.token);
      localStorage.setItem('qf_email', data.email);
      navigate('/dashboard');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page fade-in">
      <div className="container-sm">
        <div style={{textAlign:'center', marginBottom:32}}>
          <div style={{fontSize:48, marginBottom:8}}>🔐</div>
          <h1 className="section-title">Admin Login</h1>
          <p style={{color:'var(--text-muted)'}}>Login to manage your queues</p>
        </div>

        <div className="card">
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="form-input"
              type="email"
              placeholder="admin@example.com"
              value={form.email}
              onChange={e => setForm(f => ({...f, email: e.target.value}))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm(f => ({...f, password: e.target.value}))}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
            />
          </div>

          <button
            className="btn btn-primary btn-full"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? 'Logging in...' : '🔐 Login'}
          </button>

          <p style={{textAlign:'center', marginTop:20, fontSize:14, color:'var(--text-muted)'}}>
            Don't have an account?{' '}
            <Link to="/register" style={{fontWeight:700}}>Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}