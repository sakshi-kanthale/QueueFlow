import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || '';

export default function CreateQueue() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = localStorage.getItem('qf_token');

  const [form, setForm] = useState({
    name: '',
    greeting: '',
    instructions: '',
    avgServiceTime: 5,
    maxInQueue: 0,
  });

  function set(field, val) { setForm(f => ({ ...f, [field]: val })); }

  async function create() {
    if (!form.name.trim()) { setError('Queue name is required'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}/api/queues`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create queue');
      navigate(`/a/${data.id}`);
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
          <h1 className="section-title">Set Up Your Queue</h1>
          <p style={{color:'var(--text-muted)'}}>Takes only a few minutes.</p>
        </div>

        <div className="steps" style={{marginBottom:36}}>
          {['Configure','Review','Done'].map((label, i) => (
            <div key={label} className={`step ${step > i+1 ? 'done' : step === i+1 ? 'active' : ''}`}>
              <div className="step-circle">{step > i+1 ? '✓' : i+1}</div>
              <div className="step-text">{label}</div>
            </div>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Step 1 */}
        {step === 1 && (
          <div className="card fade-in">
            <h2 style={{fontFamily:'var(--font-display)', fontWeight:800, marginBottom:24, fontSize:20}}>
              Queue Configuration
            </h2>
            <div className="form-group">
              <label className="form-label">Queue Name *</label>
              <input className="form-input" placeholder="e.g. Dr. Smith's Clinic" value={form.name} onChange={e => set('name', e.target.value)} />
              <div className="form-hint">Visitors will see this name when they join</div>
            </div>
            <div className="form-group">
              <label className="form-label">Greeting Message</label>
              <input className="form-input" placeholder="e.g. Welcome! Please join our queue." value={form.greeting} onChange={e => set('greeting', e.target.value)} />
              <div className="form-hint">Shown to visitors when they scan the QR code</div>
            </div>
            <div className="form-group">
              <label className="form-label">Instructions for Visitors</label>
              <textarea className="form-textarea" placeholder="e.g. Please have your ID ready." value={form.instructions} onChange={e => set('instructions', e.target.value)} />
              <div className="form-hint">Optional instructions shown on the visitor's screen</div>
            </div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16}}>
              <div className="form-group">
                <label className="form-label">Avg. Service Time (min)</label>
                <input className="form-input" type="number" min="1" max="120" value={form.avgServiceTime} onChange={e => set('avgServiceTime', e.target.value)} />
                <div className="form-hint">Used to estimate wait time</div>
              </div>
              <div className="form-group">
                <label className="form-label">Max in Queue</label>
                <input className="form-input" type="number" min="0" value={form.maxInQueue} onChange={e => set('maxInQueue', e.target.value)} />
                <div className="form-hint">0 = unlimited</div>
              </div>
            </div>
            <button className="btn btn-primary btn-full" onClick={() => {
              if(!form.name.trim()){setError('Queue name is required');return;}
              setError(''); setStep(2);
            }}>
              Continue →
            </button>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="card fade-in">
            <h2 style={{fontFamily:'var(--font-display)', fontWeight:800, marginBottom:24, fontSize:20}}>
              Review Your Queue
            </h2>
            <div style={{display:'flex', flexDirection:'column', gap:12, marginBottom:28}}>
              {[
                { label: 'Queue Name', val: form.name },
                { label: 'Greeting', val: form.greeting || '—' },
                { label: 'Instructions', val: form.instructions || '—' },
                { label: 'Avg. Service Time', val: `${form.avgServiceTime} minutes` },
                { label: 'Max in Queue', val: form.maxInQueue === 0 || form.maxInQueue === '0' ? 'Unlimited' : form.maxInQueue },
              ].map(row => (
                <div key={row.label} style={{display:'flex', gap:16, padding:'10px 0', borderBottom:'1px solid var(--border)'}}>
                  <div style={{width:160, fontWeight:600, fontSize:13, color:'var(--text-muted)', flexShrink:0}}>{row.label}</div>
                  <div style={{fontSize:14}}>{row.val}</div>
                </div>
              ))}
            </div>
            <div style={{display:'flex', gap:12}}>
              <button className="btn btn-secondary" onClick={() => setStep(1)} style={{flex:1}}>← Edit</button>
              <button className="btn btn-primary" style={{flex:2}} onClick={create} disabled={loading}>
                {loading ? 'Creating...' : '🚀 Create Queue'}
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div style={{marginTop:40}}>
            <h2 className="section-title" style={{fontSize:22}}>How to Set Up</h2>
            <div style={{display:'flex', flexDirection:'column', gap:16, marginTop:16}}>
              {[
                {icon:'⚙️', title:'1. Configure your queue', desc:'Enter your queue name, greeting message, and instructions for visitors.'},
                {icon:'🖨️', title:'2. Print the QR code', desc:'After creating your queue, go to the Admin Panel to download and print the QR code.'},
                {icon:'📱', title:'3. Visitors scan & join', desc:'Visitors scan the QR code with their smartphone camera. No app needed.'},
                {icon:'🎛️', title:'4. Manage from your phone', desc:"Open the Admin Panel on your phone. Tap 'Call Next' when ready."},
                {icon:'📺', title:'5. Optional: Status display', desc:'Open the Status Display URL on any TV to show the currently serving number.'},
              ].map(item => (
                <div key={item.title} className="card" style={{display:'flex', gap:16, padding:'20px 24px'}}>
                  <div style={{fontSize:28, flexShrink:0}}>{item.icon}</div>
                  <div>
                    <div style={{fontWeight:700, marginBottom:4}}>{item.title}</div>
                    <div style={{fontSize:14, color:'var(--text-muted)', lineHeight:1.6}}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}