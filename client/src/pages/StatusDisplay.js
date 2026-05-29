import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import io from 'socket.io-client';

const API = process.env.REACT_APP_API_URL || '';
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || '';

export default function StatusDisplay() {
  const { queueId } = useParams();
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(false);
  const prevServing = useRef(null);

  useEffect(() => {
    fetch(`${API}/api/queues/${queueId}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setQueue(d); })
      .catch(() => setError('Queue not found'));

    const socket = io(SOCKET_URL || window.location.origin);
    socket.emit('join_queue_room', { queueId });
    socket.on('queue_update', (data) => {
      setQueue(data);
      if (prevServing.current !== data.currentlyServing) {
        setFlash(true);
        setTimeout(() => setFlash(false), 1000);
        prevServing.current = data.currentlyServing;
      }
    });
    return () => socket.disconnect();
  }, [queueId]);

  if (error) return (
    <div className="status-page">
      <div style={{textAlign:'center', color:'var(--danger)'}}>
        <div style={{fontSize:48, marginBottom:12}}>❌</div>
        <h2>Queue not found</h2>
        <p style={{color:'var(--text-muted)', marginTop:8}}>{error}</p>
      </div>
    </div>
  );

  if (!queue) return (
    <div className="status-page">
      <div className="spinner" />
    </div>
  );

  return (
    <div className="status-page" style={{
      background: flash
        ? 'linear-gradient(135deg, #e8f8f0 0%, #d4f5e7 100%)'
        : 'linear-gradient(135deg, #f0f5ff 0%, #e8f0fe 100%)',
      transition: 'background 0.4s',
    }}>
      <div style={{
        fontFamily:'var(--font-display)',
        fontSize:'clamp(18px,3vw,28px)',
        fontWeight:800,
        color:'var(--text-muted)',
        textTransform:'uppercase',
        letterSpacing:2,
        marginBottom:32,
        textAlign:'center',
      }}>
        {queue.name}
      </div>

      <div style={{textAlign:'center', marginBottom:48}}>
        <div style={{
          fontSize:'clamp(14px,2.5vw,18px)',
          fontWeight:700,
          color:'var(--text-muted)',
          textTransform:'uppercase',
          letterSpacing:3,
          marginBottom:8,
        }}>
          Now Serving
        </div>
        <div className="status-serving" style={{
          color: flash ? 'var(--success)' : 'var(--primary)',
          transition: 'color 0.4s',
        }}>
          {queue.currentlyServing || '—'}
        </div>
      </div>

      <div style={{
        display:'flex', gap:32, flexWrap:'wrap',
        justifyContent:'center', marginBottom:48,
      }}>
        {[
          { label:'Waiting', val: queue.waitingCount, color:'var(--warning)' },
          { label:'Served Today', val: queue.totalServed, color:'var(--success)' },
          { label:'Avg Wait (min)', val: queue.avgServiceTime, color:'var(--primary)' },
        ].map(s => (
          <div key={s.label} style={{
            background:'#fff', borderRadius:16,
            padding:'20px 36px', textAlign:'center',
            boxShadow:'0 4px 16px rgba(0,0,0,0.08)',
          }}>
            <div style={{fontFamily:'var(--font-display)', fontSize:48, fontWeight:900, color:s.color, lineHeight:1}}>{s.val}</div>
            <div style={{fontSize:13, color:'var(--text-muted)', marginTop:6, fontWeight:700, textTransform:'uppercase', letterSpacing:1}}>{s.label}</div>
          </div>
        ))}
      </div>

      {queue.isPaused && (
        <div style={{
          background:'#fff3cd', color:'#856404',
          border:'2px solid #ffe08a', borderRadius:12,
          padding:'12px 28px', fontWeight:700, fontSize:18,
        }}>
          ⏸️ Queue Temporarily Paused
        </div>
      )}

      <div style={{
        position:'absolute', bottom:24,
        textAlign:'center', fontSize:13,
        color:'var(--text-muted)', fontWeight:600, letterSpacing:0.5,
      }}>
        Scan QR to join · Updates in real-time
      </div>
    </div>
  );
}