import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';

const API = process.env.REACT_APP_API_URL || '';
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || '';

export default function AdminPanel() {
  const { queueId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('qf_token');
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [tab, setTab] = useState('manage');
  const [qrData, setQrData] = useState(null);
  const [settings, setSettings] = useState({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [copied, setCopied] = useState('');
  const socketRef = useRef(null);

  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/queues/${queueId}/admin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { navigate('/login'); return; }
      if (!res.ok) throw new Error('Queue not found');
      const data = await res.json();
      setQueue(data);
      setSettings({
        name: data.name,
        greeting: data.greeting,
        instructions: data.instructions,
        avgServiceTime: data.avgServiceTime,
        maxInQueue: data.maxInQueue,
        isPaused: data.isPaused,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [queueId, token, navigate]);

  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    fetchQueue();
    const socket = io(SOCKET_URL || window.location.origin);
    socketRef.current = socket;
    socket.emit('join_admin_room', { queueId });
    socket.on('admin_update', (data) => setQueue(data));
    return () => socket.disconnect();
  }, [queueId, token, fetchQueue, navigate]);

  async function apiPost(path, body = {}) {
    const res = await fetch(`${API}/api/queues/${queueId}/${path}`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(body),
    });
    return res.json();
  }

  function flash(msg) {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(''), 2500);
  }

  async function callNext() {
    const data = await apiPost('next');
    if (data.error) flash('❌ ' + data.error);
    else flash(`✅ Called: Token ${data.called?.token}`);
  }

  async function recall() {
    await apiPost('recall');
    flash('🔁 Recalled current visitor');
  }

  async function markDone(skip = false) {
    await apiPost('done', { skip });
    flash(skip ? '⏭️ Visitor skipped' : '✅ Marked as done');
  }

  async function removeVisitor(visitorToken) {
    await fetch(`${API}/api/queues/${queueId}/visitor/${visitorToken}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    flash('🗑️ Visitor removed');
  }

  async function clearDone() {
    await apiPost('clear');
    flash('🧹 Cleared done visitors');
  }

  async function saveSettings() {
    setSavingSettings(true);
    const res = await fetch(`${API}/api/queues/${queueId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    setQueue(data);
    setSavingSettings(false);
    flash('💾 Settings saved!');
  }

  async function togglePause() {
    const newPaused = !queue.isPaused;
    const res = await fetch(`${API}/api/queues/${queueId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ isPaused: newPaused }),
    });
    const data = await res.json();
    setQueue(data);
    flash(newPaused ? '⏸️ Queue paused' : '▶️ Queue resumed');
  }

  async function loadQR() {
  const res = await fetch(`${API}/api/queues/${queueId}/qr?baseUrl=${window.location.origin}`);
    const data = await res.json();
    setQrData(data);
  }

  useEffect(() => { if (tab === 'qr') loadQR(); }, [tab]);

  function copy(text, key) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (error) return (
    <div className="page"><div className="container-sm">
      <div className="alert alert-error">{error}</div>
      <Link to="/dashboard" className="btn btn-secondary">← Dashboard</Link>
    </div></div>
  );

  const waiting = queue?.visitors?.filter(v => v.status === 'waiting') || [];
  const called = queue?.visitors?.find(v => v.status === 'called');
  const done = queue?.visitors?.filter(v => v.status === 'done' || v.status === 'skipped') || [];
  const visitorUrl = `${window.location.origin}/q/${queueId}`;
  const statusUrl = `${window.location.origin}/status/${queueId}`;

  return (
    <div className="page fade-in">
      <div className="container">
        <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, flexWrap:'wrap', gap:12}}>
          <div>
            <Link to="/dashboard" style={{fontSize:13, color:'var(--text-muted)', marginBottom:4, display:'block'}}>← Dashboard</Link>
            <h1 style={{fontFamily:'var(--font-display)', fontWeight:900, fontSize:26}}>{queue?.name}</h1>
            <div style={{display:'flex', gap:8, alignItems:'center', marginTop:6}}>
              <span className={`badge ${queue?.isPaused ? 'badge-warning' : 'badge-success'}`}>
                {queue?.isPaused ? '⏸ Paused' : '🟢 Active'}
              </span>
              <span className="badge badge-primary">{waiting.length} waiting</span>
              <span className="badge badge-muted">{queue?.totalServed || 0} served</span>
            </div>
          </div>
          <a href={visitorUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
            👁️ Preview Visitor Page
          </a>
        </div>

        {actionMsg && <div className="alert alert-info">{actionMsg}</div>}

        <div className="tabs">
          {[['manage','🎛️ Manage'],['settings','⚙️ Settings'],['qr','📱 QR Code']].map(([key,label]) => (
            <button key={key} className={`tab ${tab===key?'active':''}`} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>

        {tab === 'manage' && (
          <div style={{display:'flex', flexDirection:'column', gap:20}}>
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-value" style={{color:'var(--primary)'}}>{waiting.length}</div>
                <div className="stat-label">Waiting</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{color:'var(--success)'}}>{queue?.totalServed || 0}</div>
                <div className="stat-label">Served Today</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{color:'var(--warning)'}}>{queue?.avgServiceTime}</div>
                <div className="stat-label">Avg Min/Person</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{color:'var(--accent2)'}}>{waiting.length * (queue?.avgServiceTime || 5)}</div>
                <div className="stat-label">Total Wait Min</div>
              </div>
            </div>

            <div className="card">
              <h3 style={{fontWeight:700, marginBottom:16, fontSize:13, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:0.5}}>
                Currently Serving
              </h3>
              {called ? (
                <div style={{display:'flex', alignItems:'center', gap:16, flexWrap:'wrap'}}>
                  <div style={{background:'linear-gradient(135deg,var(--success),#27ae60)', color:'#fff', borderRadius:12, padding:'16px 24px', textAlign:'center', minWidth:100}}>
                    <div style={{fontFamily:'var(--font-display)', fontSize:36, fontWeight:900}}>{called.token}</div>
                    <div style={{fontSize:11, opacity:0.8, textTransform:'uppercase'}}>Token</div>
                  </div>
                  <div style={{flex:1}}>
                    {called.name && <div style={{fontWeight:700, fontSize:16}}>{called.name}</div>}
                    {called.phone && <div style={{color:'var(--text-muted)', fontSize:13}}>{called.phone}</div>}
                    <div style={{color:'var(--text-muted)', fontSize:12, marginTop:4}}>
                      Called at {new Date(called.calledAt).toLocaleTimeString()}
                    </div>
                  </div>
                  <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                    <button className="btn btn-success btn-sm" onClick={() => markDone(false)}>✅ Done</button>
                    <button className="btn btn-warning btn-sm" onClick={recall}>🔁 Recall</button>
                    <button className="btn btn-danger btn-sm" onClick={() => markDone(true)}>⏭️ Skip</button>
                  </div>
                </div>
              ) : (
                <div style={{color:'var(--text-muted)', fontSize:14, textAlign:'center', padding:'16px 0'}}>
                  No one currently being served
                </div>
              )}
            </div>

            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:12}}>
              <button className="btn btn-primary btn-full" onClick={callNext} disabled={waiting.length===0}>
                ⏭️ Call Next ({waiting.length})
              </button>
              <button className="btn btn-warning btn-full" onClick={togglePause}>
                {queue?.isPaused ? '▶️ Resume Queue' : '⏸️ Pause Queue'}
              </button>
              <button className="btn btn-secondary btn-full" onClick={clearDone} disabled={done.length===0}>
                🧹 Clear Done ({done.length})
              </button>
            </div>

            <div className="card">
              <h3 style={{fontWeight:700, marginBottom:16, fontSize:15}}>Waiting List ({waiting.length})</h3>
              {waiting.length === 0 ? (
                <div style={{color:'var(--text-muted)', textAlign:'center', padding:'24px 0', fontSize:14}}>
                  No one in queue right now
                </div>
              ) : (
                <div className="visitor-list">
                  {waiting.map((v, i) => (
                    <div key={v.token} className="visitor-item">
                      <div className="visitor-pos">{i+1}</div>
                      <div className="visitor-info">
                        <div style={{display:'flex', alignItems:'center', gap:8}}>
                          <span className="visitor-token">#{v.token}</span>
                          {v.name && <span className="visitor-name">— {v.name}</span>}
                          {v.phone && <span style={{fontSize:12, color:'var(--text-muted)'}}>{v.phone}</span>}
                        </div>
                        <div style={{fontSize:12, color:'var(--text-muted)', marginTop:2}}>
                          Joined {new Date(v.joinedAt).toLocaleTimeString()} · ~{i * (queue?.avgServiceTime||5)} min wait
                        </div>
                      </div>
                      <button className="btn btn-sm" style={{background:'#fee',color:'var(--danger)',fontSize:13}} onClick={() => removeVisitor(v.token)}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {done.length > 0 && (
              <div className="card">
                <h3 style={{fontWeight:700, marginBottom:16, fontSize:15, color:'var(--text-muted)'}}>Done / Skipped ({done.length})</h3>
                <div className="visitor-list">
                  {done.map(v => (
                    <div key={v.token} className="visitor-item done">
                      <div className="visitor-pos" style={{background:'#eee',color:'#888'}}>
                        {v.status === 'done' ? '✓' : '⏭'}
                      </div>
                      <div className="visitor-info">
                        <span className="visitor-token">#{v.token}</span>
                        {v.name && <span className="visitor-name"> — {v.name}</span>}
                        <span className={`badge ${v.status==='done'?'badge-success':'badge-warning'}`} style={{marginLeft:8, fontSize:11}}>
                          {v.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'settings' && (
          <div className="card fade-in">
            <h2 style={{fontFamily:'var(--font-display)', fontWeight:800, marginBottom:24, fontSize:20}}>Queue Settings</h2>
            <div className="form-group">
              <label className="form-label">Queue Name</label>
              <input className="form-input" value={settings.name||''} onChange={e => setSettings(s=>({...s,name:e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Greeting Message</label>
              <input className="form-input" value={settings.greeting||''} onChange={e => setSettings(s=>({...s,greeting:e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Instructions for Visitors</label>
              <textarea className="form-textarea" value={settings.instructions||''} onChange={e => setSettings(s=>({...s,instructions:e.target.value}))} />
            </div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16}}>
              <div className="form-group">
                <label className="form-label">Avg. Service Time (min)</label>
                <input className="form-input" type="number" min="1" value={settings.avgServiceTime||5} onChange={e => setSettings(s=>({...s,avgServiceTime:+e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Max in Queue (0 = unlimited)</label>
                <input className="form-input" type="number" min="0" value={settings.maxInQueue||0} onChange={e => setSettings(s=>({...s,maxInQueue:+e.target.value}))} />
              </div>
            </div>
            <div className="toggle-row" style={{borderTop:'1px solid var(--border)', borderBottom:'1px solid var(--border)', marginBottom:24}}>
              <div>
                <div className="toggle-label">Pause Queue</div>
                <div className="toggle-sub">New visitors won't be able to join when paused</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={settings.isPaused||false} onChange={e => setSettings(s=>({...s,isPaused:e.target.checked}))} />
                <span className="toggle-slider" />
              </label>
            </div>
            <button className="btn btn-primary btn-full" onClick={saveSettings} disabled={savingSettings}>
              {savingSettings ? 'Saving...' : '💾 Save Settings'}
            </button>
            <hr className="divider" />
            <div style={{fontWeight:700, marginBottom:12}}>Queue Links</div>
            <div style={{display:'flex', flexDirection:'column', gap:10}}>
              <div>
                <div className="form-label" style={{marginBottom:6}}>Visitor URL</div>
                <div className="copy-row">
                  <input className="form-input" readOnly value={visitorUrl} />
                  <button className="btn btn-secondary btn-sm" onClick={() => copy(visitorUrl,'v')}>{copied==='v'?'✓':'Copy'}</button>
                </div>
              </div>
              <div>
                <div className="form-label" style={{marginBottom:6}}>Status Display URL</div>
                <div className="copy-row">
                  <input className="form-input" readOnly value={statusUrl} />
                  <button className="btn btn-secondary btn-sm" onClick={() => copy(statusUrl,'s')}>{copied==='s'?'✓':'Copy'}</button>
                  <a href={statusUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">Open</a>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'qr' && (
          <div className="card fade-in" style={{textAlign:'center'}}>
            <h2 style={{fontFamily:'var(--font-display)', fontWeight:800, marginBottom:8, fontSize:20}}>QR Code</h2>
            <p style={{color:'var(--text-muted)', marginBottom:28, fontSize:14}}>
              Print and display this QR code at your entrance.
            </p>
            {qrData ? (
              <div className="qr-wrapper" style={{margin:'0 auto'}}>
                <img src={qrData.qr} alt="Queue QR Code" style={{width:240,height:240}} />
                <div style={{fontFamily:'monospace', fontSize:13, color:'var(--text-muted)'}}>{qrData.url}</div>
                <div style={{display:'flex', gap:12, marginTop:8}}>
                  <a href={qrData.qr} download={`queue-${queueId}-qr.png`} className="btn btn-primary btn-sm">
                    ⬇️ Download QR
                  </a>
                  <button className="btn btn-secondary btn-sm" onClick={() => copy(qrData.url,'qr')}>
                    {copied==='qr'?'✓ Copied':'Copy URL'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="spinner" />
            )}
            <hr className="divider" />
            <div style={{background:'var(--primary-light)', borderRadius:12, padding:20, textAlign:'left'}}>
              <div style={{fontWeight:700, marginBottom:10, color:'var(--primary-dark)'}}>🖨️ Printing Tips</div>
              <ul style={{paddingLeft:20, color:'var(--text-muted)', fontSize:14, display:'flex', flexDirection:'column', gap:6}}>
                <li>Print the QR code at least 10cm × 10cm for easy scanning</li>
                <li>Place it at eye level near your entrance door</li>
                <li>Add a small sign: "Scan to join the queue"</li>
                <li>Test that the QR code works before visitors arrive</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}