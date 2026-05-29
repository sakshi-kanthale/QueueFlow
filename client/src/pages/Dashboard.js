import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API = process.env.REACT_APP_API_URL || '';

export default function Dashboard() {
  const navigate = useNavigate();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const email = localStorage.getItem('qf_email');
  const token = localStorage.getItem('qf_token');

  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    fetchQueues();
  }, []);

  async function fetchQueues() {
    try {
      const res = await fetch(`${API}/api/queues`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { logout(); return; }
      const data = await res.json();
      setQueues(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function deleteQueue(queueId) {
    if (!window.confirm('Are you sure?')) return;
    await fetch(`${API}/api/queues/${queueId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchQueues();
  }

  function logout() {
    localStorage.removeItem('qf_token');
    localStorage.removeItem('qf_email');
    navigate('/login');
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  return (
    <div className="page fade-in">
      <div className="container">
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:32,flexWrap:'wrap',gap:12}}>
          <div>
            <h1 style={{fontFamily:'var(--font-display)',fontWeight:900,fontSize:28}}>My Queues</h1>
            <p style={{color:'var(--text-muted)',fontSize:14,marginTop:4}}>👤 {email}</p>
          </div>
          <div style={{display:'flex',gap:12}}>
            <Link to="/create" className="btn btn-primary">➕ New Queue</Link>
            <button className="btn btn-secondary" onClick={logout}>🚪 Logout</button>
          </div>
        </div>

        {queues.length === 0 ? (
          <div className="card" style={{textAlign:'center',padding:'60px 32px'}}>
            <div style={{fontSize:64,marginBottom:16}}>🎯</div>
            <h2 style={{fontFamily:'var(--font-display)',fontWeight:800,fontSize:22,marginBottom:8}}>No Queues Yet</h2>
            <p style={{color:'var(--text-muted)',marginBottom:24}}>Create your first queue — completely free!</p>
            <Link to="/create" className="btn btn-primary">➕ Create Queue</Link>
          </div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(300px, 1fr))',gap:20}}>
            {queues.map(queue => (
              <div key={queue.id} className="card" style={{display:'flex',flexDirection:'column',gap:16}}>

                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:8}}>
                  <div>
                    <h3 style={{fontFamily:'var(--font-display)',fontWeight:800,fontSize:18}}>{queue.name}</h3>
                    <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>ID: {queue.id}</div>
                  </div>
                  <span className={`badge ${queue.isPaused ? 'badge-warning' : 'badge-success'}`}>
                    {queue.isPaused ? '⏸ Paused' : '🟢 Active'}
                  </span>
                </div>

                <div style={{display:'flex',gap:12}}>
                  <div style={{flex:1,background:'var(--bg)',borderRadius:10,padding:'10px',textAlign:'center'}}>
                    <div style={{fontFamily:'var(--font-display)',fontWeight:900,fontSize:24,color:'var(--primary)'}}>{queue.waitingCount}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)',fontWeight:600}}>WAITING</div>
                  </div>
                  <div style={{flex:1,background:'var(--bg)',borderRadius:10,padding:'10px',textAlign:'center'}}>
                    <div style={{fontFamily:'var(--font-display)',fontWeight:900,fontSize:24,color:'var(--success)'}}>{queue.totalServed}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)',fontWeight:600}}>SERVED</div>
                  </div>
                  <div style={{flex:1,background:'var(--bg)',borderRadius:10,padding:'10px',textAlign:'center'}}>
                    <div style={{fontFamily:'var(--font-display)',fontWeight:900,fontSize:24,color:'var(--warning)'}}>{queue.avgServiceTime}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)',fontWeight:600}}>AVG MIN</div>
                  </div>
                </div>

                {queue.currentlyServing && (
                  <div style={{background:'#e8f8f0',borderRadius:10,padding:'10px 14px',display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontSize:16}}>🎯</span>
                    <span style={{fontSize:13,fontWeight:600}}>Now Serving: <strong>{queue.currentlyServing}</strong></span>
                  </div>
                )}

                <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                  <Link to={`/a/${queue.id}`} className="btn btn-primary btn-sm" style={{flex:1,justifyContent:'center'}}>
                    🎛️ Manage
                  </Link>
                  <a href={`/q/${queue.id}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    👁️ View
                  </a>
                  <button className="btn btn-sm" style={{background:'#fee',color:'var(--danger)'}} onClick={() => deleteQueue(queue.id)}>
                    🗑️
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}