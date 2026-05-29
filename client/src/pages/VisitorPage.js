import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import io from 'socket.io-client';

const API = process.env.REACT_APP_API_URL || '';
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || '';
const STORAGE_KEY = (queueId) => `qf_token_${queueId}`;

export default function VisitorPage() {
  const { queueId } = useParams();
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY(queueId)));
  const [visitorInfo, setVisitorInfo] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [yourTurn, setYourTurn] = useState(false);
  const [dots, setDots] = useState(1);
  const socketRef = useRef(null);

  // Animated dots for waiting
  useEffect(() => {
    const interval = setInterval(() => setDots(d => d === 3 ? 1 : d + 1), 600);
    return () => clearInterval(interval);
  }, []);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/queues/${queueId}`);
      if (!res.ok) throw new Error('Queue not found');
      setQueue(await res.json());
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [queueId]);

  const fetchVisitor = useCallback(async (tok) => {
    if (!tok) return;
    try {
      const res = await fetch(`${API}/api/queues/${queueId}/visitor/${tok}`);
      if (!res.ok) { localStorage.removeItem(STORAGE_KEY(queueId)); setToken(null); return; }
      const data = await res.json();
      setVisitorInfo(data);
      if (data.status === 'called') setYourTurn(true);
    } catch {}
  }, [queueId]);

  useEffect(() => {
    fetchQueue();
    if (token) fetchVisitor(token);
  }, [fetchQueue, fetchVisitor, token]);

  useEffect(() => {
    const socket = io(SOCKET_URL || window.location.origin);
    socketRef.current = socket;
    socket.emit('join_queue_room', { queueId });
    socket.on('queue_update', (data) => {
      setQueue(data);
      if (token) fetchVisitor(token);
    });
    if (token) {
      socket.emit('join_visitor_room', { queueId, token });
      socket.on('your_turn', () => {
        setYourTurn(true);
        if (Notification.permission === 'granted') {
          new Notification("It's your turn!", { body: 'Please proceed now.' });
        }
      });
    }
    return () => socket.disconnect();
  }, [queueId, token, fetchVisitor]);

  async function join() {
    setJoining(true);
    try {
      const res = await fetch(`${API}/api/queues/${queueId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to join');
      localStorage.setItem(STORAGE_KEY(queueId), data.token);
      setToken(data.token);
      setVisitorInfo({ ...data, status: 'waiting' });
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }
      socketRef.current?.emit('join_visitor_room', { queueId, token: data.token });
    } catch (e) {
      alert(e.message);
    } finally {
      setJoining(false);
    }
  }

  function leaveQueue() {
    localStorage.removeItem(STORAGE_KEY(queueId));
    setToken(null);
    setVisitorInfo(null);
    setYourTurn(false);
  }

  if (loading) return (
    <div style={{minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#667eea 0%,#764ba2 100%)'}}>
      <div style={{textAlign:'center', color:'#fff'}}>
        <div style={{fontSize:48, marginBottom:16, animation:'spin 1s linear infinite'}}>⏳</div>
        <div style={{fontSize:18, fontWeight:600}}>Loading...</div>
      </div>
    </div>
  );

  if (error) return (
    <div style={{minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#667eea 0%,#764ba2 100%)'}}>
      <div style={{textAlign:'center', color:'#fff', padding:32}}>
        <div style={{fontSize:64, marginBottom:16}}>❌</div>
        <h2 style={{fontFamily:'var(--font-display)', fontWeight:900}}>Queue not found</h2>
        <p style={{opacity:0.8, marginTop:8}}>{error}</p>
      </div>
    </div>
  );

  // YOUR TURN screen
  if (yourTurn && visitorInfo?.status === 'called') {
    return (
      <div style={{
        minHeight:'100vh',
        background:'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        display:'flex', flexDirection:'column',
        alignItems:'center', justifyContent:'center',
        padding:24, textAlign:'center',
        animation:'fadeIn 0.5s ease',
      }}>
        <style>{`
          @keyframes fadeIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
          @keyframes bounce { 0%,100% { transform:scale(1); } 50% { transform:scale(1.1); } }
          @keyframes float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-10px); } }
          @keyframes spin { to { transform:rotate(360deg); } }
          @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
          @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        `}</style>
        <div style={{fontSize:80, animation:'bounce 1s ease infinite', marginBottom:16}}>🎉</div>
        <div style={{
          background:'rgba(255,255,255,0.15)',
          backdropFilter:'blur(10px)',
          borderRadius:24, padding:'32px 48px',
          marginBottom:24, border:'2px solid rgba(255,255,255,0.3)',
        }}>
          <div style={{fontSize:14, fontWeight:700, color:'rgba(255,255,255,0.8)', textTransform:'uppercase', letterSpacing:3, marginBottom:8}}>
            Your Token
          </div>
          <div style={{
            fontFamily:'var(--font-display)', fontSize:72, fontWeight:900, color:'#fff',
            lineHeight:1, textShadow:'0 4px 20px rgba(0,0,0,0.2)',
          }}>
            {visitorInfo.token}
          </div>
        </div>
        <h1 style={{fontFamily:'var(--font-display)', fontWeight:900, fontSize:36, color:'#fff', marginBottom:12, textShadow:'0 2px 10px rgba(0,0,0,0.1)'}}>
          It's Your Turn!
        </h1>
        <p style={{color:'rgba(255,255,255,0.9)', fontSize:18, marginBottom:32}}>
          Please proceed to the service area now 🚶
        </p>
        <div style={{
          background:'rgba(255,255,255,0.15)', borderRadius:16,
          padding:'16px 28px', marginBottom:24, fontSize:15,
          color:'rgba(255,255,255,0.9)',
        }}>
          📍 {queue?.name}
        </div>
        <button onClick={leaveQueue} style={{
          background:'rgba(255,255,255,0.2)', color:'#fff',
          border:'2px solid rgba(255,255,255,0.5)',
          padding:'12px 32px', borderRadius:50, fontSize:15,
          fontWeight:600, cursor:'pointer', fontFamily:'var(--font-main)',
        }}>
          Leave Queue
        </button>
      </div>
    );
  }

  // WAITING screen
  if (token && visitorInfo) {
    const pos = visitorInfo.position;
    const waitMin = visitorInfo.waitTime;
    const isNext = pos === 1;

    return (
      <div style={{
        minHeight:'100vh',
        background: isNext
          ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
          : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        transition:'background 1s ease',
        padding:'32px 16px',
        display:'flex', flexDirection:'column', alignItems:'center',
      }}>
        <style>{`
          @keyframes fadeIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
          @keyframes float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-8px); } }
          @keyframes pulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.8; transform:scale(0.98); } }
          @keyframes spin { to { transform:rotate(360deg); } }
          @keyframes wave { 0%,100% { transform:rotate(0deg); } 25% { transform:rotate(10deg); } 75% { transform:rotate(-10deg); } }
        `}</style>

        {/* Queue name */}
        <div style={{
          color:'rgba(255,255,255,0.9)', fontSize:14, fontWeight:700,
          textTransform:'uppercase', letterSpacing:2, marginBottom:24, marginTop:8,
        }}>
          {queue?.name}
        </div>

        {/* Token card - floating */}
        <div style={{
          background:'rgba(255,255,255,0.2)',
          backdropFilter:'blur(20px)',
          borderRadius:28, padding:'32px 48px',
          textAlign:'center', marginBottom:24,
          border:'2px solid rgba(255,255,255,0.4)',
          boxShadow:'0 20px 60px rgba(0,0,0,0.15)',
          animation:'float 3s ease-in-out infinite',
          width:'100%', maxWidth:340,
        }}>
          <div style={{fontSize:12, fontWeight:700, color:'rgba(255,255,255,0.7)', textTransform:'uppercase', letterSpacing:3, marginBottom:8}}>
            Your Token
          </div>
          <div style={{
            fontFamily:'var(--font-display)', fontSize:64, fontWeight:900,
            color:'#fff', lineHeight:1,
            textShadow:'0 4px 20px rgba(0,0,0,0.2)',
          }}>
            {visitorInfo.token}
          </div>
          {visitorInfo.name && (
            <div style={{color:'rgba(255,255,255,0.85)', marginTop:10, fontSize:15, fontWeight:600}}>
              👋 {visitorInfo.name}
            </div>
          )}
        </div>

        {/* Position & Wait */}
        <div style={{
          display:'grid', gridTemplateColumns:'1fr 1fr',
          gap:12, width:'100%', maxWidth:340, marginBottom:16,
        }}>
          <div style={{
            background:'rgba(255,255,255,0.2)',
            backdropFilter:'blur(10px)',
            borderRadius:20, padding:'20px 16px', textAlign:'center',
            border:'1px solid rgba(255,255,255,0.3)',
            animation: isNext ? 'pulse 1s ease infinite' : 'none',
          }}>
            <div style={{fontFamily:'var(--font-display)', fontSize:42, fontWeight:900, color:'#fff', lineHeight:1}}>
              {pos}
            </div>
            <div style={{fontSize:11, color:'rgba(255,255,255,0.8)', fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginTop:4}}>
              Position
            </div>
          </div>
          <div style={{
            background:'rgba(255,255,255,0.2)',
            backdropFilter:'blur(10px)',
            borderRadius:20, padding:'20px 16px', textAlign:'center',
            border:'1px solid rgba(255,255,255,0.3)',
          }}>
            <div style={{fontFamily:'var(--font-display)', fontSize:42, fontWeight:900, color:'#fff', lineHeight:1}}>
              {waitMin}
            </div>
            <div style={{fontSize:11, color:'rgba(255,255,255,0.8)', fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginTop:4}}>
              Min Wait
            </div>
          </div>
        </div>

        {/* Now serving */}
        {queue?.currentlyServing && (
          <div style={{
            background:'rgba(255,255,255,0.15)',
            backdropFilter:'blur(10px)',
            borderRadius:16, padding:'12px 24px',
            color:'rgba(255,255,255,0.9)', fontSize:14,
            fontWeight:600, marginBottom:16,
            border:'1px solid rgba(255,255,255,0.2)',
          }}>
            🎯 Now Serving: <strong style={{fontSize:16}}>{queue.currentlyServing}</strong>
          </div>
        )}

        {/* Next alert */}
        {isNext && (
          <div style={{
            background:'rgba(255,255,255,0.25)',
            borderRadius:16, padding:'14px 24px',
            color:'#fff', fontSize:16, fontWeight:700,
            marginBottom:16, textAlign:'center',
            animation:'pulse 1s ease infinite',
            border:'2px solid rgba(255,255,255,0.5)',
          }}>
            🔔 You're next! Get ready!
          </div>
        )}

        {/* Waiting message */}
        <div style={{
          background:'rgba(255,255,255,0.15)',
          backdropFilter:'blur(10px)',
          borderRadius:20, padding:'20px 24px',
          width:'100%', maxWidth:340, marginBottom:16,
          border:'1px solid rgba(255,255,255,0.2)',
          textAlign:'center',
        }}>
          <div style={{fontSize:28, marginBottom:8, animation:'wave 2s ease infinite'}}>
            {'⏳' + '.'.repeat(dots)}
          </div>
          <div style={{color:'#fff', fontWeight:700, fontSize:15, marginBottom:4}}>
            Please wait{'.'.repeat(dots)}
          </div>
          <div style={{color:'rgba(255,255,255,0.8)', fontSize:13, lineHeight:1.6}}>
            💡 You can wait anywhere! This page updates automatically. We'll notify you when it's your turn.
          </div>
        </div>

        {/* Instructions */}
        {queue?.instructions && (
          <div style={{
            background:'rgba(255,255,255,0.15)',
            borderRadius:16, padding:'16px 20px',
            width:'100%', maxWidth:340, marginBottom:16,
            border:'1px solid rgba(255,255,255,0.2)',
          }}>
            <div style={{color:'rgba(255,255,255,0.7)', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:6}}>
              📋 Instructions
            </div>
            <div style={{color:'#fff', fontSize:13, lineHeight:1.7}}>{queue.instructions}</div>
          </div>
        )}

        <button onClick={leaveQueue} style={{
          background:'rgba(255,255,255,0.15)', color:'rgba(255,255,255,0.8)',
          border:'1px solid rgba(255,255,255,0.3)',
          padding:'10px 28px', borderRadius:50, fontSize:14,
          fontWeight:600, cursor:'pointer', fontFamily:'var(--font-main)',
          marginTop:8,
        }}>
          Leave Queue
        </button>
      </div>
    );
  }

  // JOIN form
  return (
    <div style={{
      minHeight:'100vh',
      background:'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding:'32px 16px',
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
    }}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:none; } }
        @keyframes float { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-6px); } }
        .join-input { width:100%; padding:14px 16px; border:2px solid rgba(255,255,255,0.3); border-radius:14px; font-family:'Poppins',sans-serif; font-size:15px; background:rgba(255,255,255,0.15); color:#fff; outline:none; transition:all 0.2s; }
        .join-input::placeholder { color:rgba(255,255,255,0.6); }
        .join-input:focus { border-color:rgba(255,255,255,0.8); background:rgba(255,255,255,0.25); }
      `}</style>

      {/* Header */}
      <div style={{textAlign:'center', marginBottom:32, animation:'fadeIn 0.5s ease'}}>
        <div style={{fontSize:56, marginBottom:12, animation:'float 3s ease-in-out infinite'}}>🎫</div>
        <h1 style={{
          fontFamily:'var(--font-display)', fontWeight:900, fontSize:28,
          color:'#fff', marginBottom:8, textShadow:'0 2px 10px rgba(0,0,0,0.2)',
        }}>
          {queue?.name}
        </h1>
        {queue?.greeting && (
          <p style={{color:'rgba(255,255,255,0.85)', fontSize:15, lineHeight:1.6, maxWidth:300, margin:'0 auto'}}>
            {queue.greeting}
          </p>
        )}
      </div>

      {queue?.isPaused ? (
        <div style={{
          background:'rgba(255,255,255,0.15)', borderRadius:20,
          padding:'24px 32px', textAlign:'center', color:'#fff',
          border:'2px solid rgba(255,255,255,0.3)',
        }}>
          <div style={{fontSize:48, marginBottom:12}}>⏸️</div>
          <div style={{fontWeight:700, fontSize:18}}>Queue is Paused</div>
          <div style={{opacity:0.8, marginTop:8}}>Please check back soon.</div>
        </div>
      ) : (
        <div style={{
          background:'rgba(255,255,255,0.15)',
          backdropFilter:'blur(20px)',
          borderRadius:28, padding:'32px 24px',
          width:'100%', maxWidth:380,
          border:'2px solid rgba(255,255,255,0.3)',
          boxShadow:'0 20px 60px rgba(0,0,0,0.2)',
          animation:'fadeIn 0.6s ease',
        }}>
          {/* Live stats */}
          <div style={{display:'flex', gap:10, marginBottom:28}}>
            <div style={{flex:1, background:'rgba(255,255,255,0.15)', borderRadius:16, padding:'14px 10px', textAlign:'center'}}>
              <div style={{fontFamily:'var(--font-display)', fontWeight:900, fontSize:28, color:'#fff'}}>{queue?.waitingCount || 0}</div>
              <div style={{fontSize:11, color:'rgba(255,255,255,0.75)', fontWeight:700, textTransform:'uppercase', letterSpacing:1}}>Waiting</div>
            </div>
            <div style={{flex:1, background:'rgba(255,255,255,0.15)', borderRadius:16, padding:'14px 10px', textAlign:'center'}}>
              <div style={{fontFamily:'var(--font-display)', fontWeight:900, fontSize:28, color:'#fff'}}>
                {(queue?.waitingCount || 0) * (queue?.avgServiceTime || 5)}
              </div>
              <div style={{fontSize:11, color:'rgba(255,255,255,0.75)', fontWeight:700, textTransform:'uppercase', letterSpacing:1}}>Min Wait</div>
            </div>
            {queue?.currentlyServing && (
              <div style={{flex:1, background:'rgba(255,255,255,0.15)', borderRadius:16, padding:'14px 10px', textAlign:'center'}}>
                <div style={{fontFamily:'var(--font-display)', fontWeight:900, fontSize:20, color:'#fff', marginTop:4}}>{queue.currentlyServing}</div>
                <div style={{fontSize:11, color:'rgba(255,255,255,0.75)', fontWeight:700, textTransform:'uppercase', letterSpacing:1}}>Serving</div>
              </div>
            )}
          </div>

          {/* Form */}
          <div style={{marginBottom:16}}>
            <div style={{color:'rgba(255,255,255,0.8)', fontSize:12, fontWeight:700, marginBottom:6, textTransform:'uppercase', letterSpacing:1}}>
              Your Name (optional)
            </div>
            <input
              className="join-input"
              placeholder="Enter your name"
              value={form.name}
              onChange={e => setForm(f => ({...f, name: e.target.value}))}
            />
          </div>
          <div style={{marginBottom:24}}>
            <div style={{color:'rgba(255,255,255,0.8)', fontSize:12, fontWeight:700, marginBottom:6, textTransform:'uppercase', letterSpacing:1}}>
              Phone Number (optional)
            </div>
            <input
              className="join-input"
              placeholder="+91 9999999999"
              value={form.phone}
              onChange={e => setForm(f => ({...f, phone: e.target.value}))}
            />
          </div>

          {queue?.instructions && (
            <div style={{
              background:'rgba(255,255,255,0.1)', borderRadius:12,
              padding:'12px 16px', marginBottom:20,
              color:'rgba(255,255,255,0.9)', fontSize:13, lineHeight:1.6,
            }}>
              📋 {queue.instructions}
            </div>
          )}

          <button
            onClick={join}
            disabled={joining}
            style={{
              width:'100%', padding:'16px',
              background: joining ? 'rgba(255,255,255,0.3)' : '#fff',
              color: joining ? '#fff' : '#764ba2',
              border:'none', borderRadius:16,
              fontSize:16, fontWeight:800,
              cursor: joining ? 'not-allowed' : 'pointer',
              fontFamily:'var(--font-main)',
              boxShadow:'0 8px 24px rgba(0,0,0,0.2)',
              transition:'all 0.2s',
            }}
          >
            {joining ? '⏳ Joining...' : '🎫 Get My Ticket'}
          </button>

          <p style={{textAlign:'center', fontSize:12, color:'rgba(255,255,255,0.6)', marginTop:12}}>
            No app needed · Updates in real-time
          </p>
        </div>
      )}
    </div>
  );
}