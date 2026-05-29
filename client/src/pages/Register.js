import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || '';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRegister() {
    if (!form.email || !form.password) { setError('Email aur password required hain'); return; }
    if (form.password.length < 6) { setError('Password kam se kam 6 characters ka hona chahiye'); return; }
    if (form.password !== form.confirm) { setError('Dono passwords match nahi kar rahe!'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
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
          <div style={{fontSize:48, marginBottom:8}}>✨</div>
          <h1 className="section-title">Create Account</h1>
          <p style={{color:'var(--text-muted)'}}>Register to start managing queues</p>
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
              placeholder="Min. 6 characters"
              value={form.password}
              onChange={e => setForm(f => ({...f, password: e.target.value}))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input
              className="form-input"
              type="password"
              placeholder="Same password dobara likho"
              value={form.confirm}
              onChange={e => setForm(f => ({...f, confirm: e.target.value}))}
              onKeyDown={e => e.key === 'Enter' && handleRegister()}
            />
          </div>

          <button
            className="btn btn-primary btn-full"
            onClick={handleRegister}
            disabled={loading}
          >
            {loading ? 'Creating account...' : '✨ Register'}
          </button>

          <p style={{textAlign:'center', marginTop:20, fontSize:14, color:'var(--text-muted)'}}>
            Already have an account?{' '}
            <Link to="/login" style={{fontWeight:700}}>Login here</Link>
          </p>
        </div>

        <div className="card" style={{marginTop:20, background:'var(--primary-light)', border:'none'}}>
          <div style={{fontWeight:700, marginBottom:8, color:'var(--primary-dark)'}}>ℹ️ Why Register?</div>
          <ul style={{paddingLeft:20, fontSize:14, color:'var(--text-muted)', display:'flex', flexDirection:'column', gap:6}}>
            <li>Manage all your queues in one place</li>
            <li>Data is permanently saved in database</li>
            <li>Data stays safe even after server restarts</li>
            <li>Create and manage multiple queues</li>
          </ul>
        </div>
      </div>
    </div>
  );
}