import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section style={{
        background: 'linear-gradient(135deg, #e8f0fe 0%, #f0f7ff 60%, #fff 100%)',
        padding: '80px 16px 60px',
        textAlign: 'center',
        borderBottom: '1px solid var(--border)',
      }}>
        <div className="container-sm">
          <div style={{
            display:'inline-block',
            background:'var(--primary-light)',
            color:'var(--primary-dark)',
            borderRadius:20, padding:'5px 16px',
            fontSize:13, fontWeight:700,
            letterSpacing:0.5, marginBottom:20,
          }}>
            ✨ Free Queue Management System
          </div>
          <h1 style={{
            fontFamily:'var(--font-display)',
            fontSize:'clamp(32px,6vw,54px)',
            fontWeight:900,
            lineHeight:1.15,
            marginBottom:20,
            color:'var(--text)',
          }}>
            Smart Queue Management
            <br />
            <span style={{color:'var(--primary)'}}>For Everyone</span>
          </h1>
          <p style={{
            fontSize:17,
            color:'var(--text-muted)',
            marginBottom:36,
            maxWidth:480,
            margin:'0 auto 36px',
            lineHeight:1.7,
          }}>
            Improve your visitors' waiting experience. Visitors can follow the queue on
            their smartphones — no app needed, no sign-up required.
          </p>
          <Link to="/create" className="btn btn-primary btn-lg">
            🚀 Set up QueueFlow — Free
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section style={{padding:'64px 16px', background:'#fff'}}>
        <div className="container">
          <h2 className="section-title" style={{textAlign:'center'}}>How It Works</h2>
          <p className="section-sub" style={{textAlign:'center',maxWidth:520,margin:'0 auto 48px'}}>
            Three simple steps — no hardware, no app installation required
          </p>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:24}}>
            {[
              {
                num:'1', icon:'📱',
                title:'Visitor Scans QR Code',
                desc:'Visitors scan a QR code displayed at your entrance. Their position in the queue and estimated wait time instantly appears on their smartphone.',
                color:'#e8f0fe',
              },
              {
                num:'2', icon:'🚶',
                title:'Wait Anywhere',
                desc:"Visitors can wait outside, sit in their car, or walk around nearby. No need to stand in a physical line.",
                color:'#e8f8f0',
              },
              {
                num:'3', icon:'🔔',
                title:'Get Notified in Real-Time',
                desc:'QueueFlow updates information on their screen in real-time so no one misses their turn.',
                color:'#fff8e1',
              },
            ].map(step => (
              <div key={step.num} className="card fade-in" style={{textAlign:'center', background:step.color, border:'none'}}>
                <div style={{fontSize:48, marginBottom:12}}>{step.icon}</div>
                <div style={{
                  width:30, height:30, borderRadius:'50%',
                  background:'var(--primary)', color:'#fff',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontWeight:800, fontSize:14,
                  margin:'0 auto 14px',
                }}>
                  {step.num}
                </div>
                <h3 style={{fontFamily:'var(--font-display)', fontWeight:800, fontSize:18, marginBottom:10}}>{step.title}</h3>
                <p style={{color:'var(--text-muted)', fontSize:14, lineHeight:1.7}}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{padding:'60px 16px', background:'var(--bg)'}}>
        <div className="container">
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:32, alignItems:'center'}}>
            <div>
              <h2 className="section-title">Manage Your Queue</h2>
              <p style={{color:'var(--text-muted)', lineHeight:1.8, marginBottom:24}}>
                Manage the queue with a simple and beautiful interface — all on your smartphone.
                No software installation needed.
              </p>
              <div style={{display:'flex', flexDirection:'column', gap:12}}>
                {[
                  '✅ Real-time updates via WebSocket',
                  '📊 See all waiting visitors',
                  '⏭️ Call next, skip, or recall',
                  '⏸️ Pause queue anytime',
                  '📺 Status display for your waiting room',
                  '🎨 Customizable greeting & instructions',
                ].map(f => (
                  <div key={f} style={{display:'flex', alignItems:'center', gap:8, fontSize:15}}>
                    {f}
                  </div>
                ))}
              </div>
              <Link to="/create" className="btn btn-primary" style={{marginTop:28}}>Get Started Free</Link>
            </div>
            <div style={{display:'flex', gap:16, flexWrap:'wrap', justifyContent:'center'}}>
              {[
                {icon:'⚡', label:'Real-time', sub:'WebSocket live updates'},
                {icon:'🆓', label:'Free', sub:'No credit card needed'},
                {icon:'📱', label:'Mobile', sub:'Works on any device'},
                {icon:'⚙️', label:'Customizable', sub:'Your branding, your rules'},
              ].map(f => (
                <div key={f.label} className="card" style={{
                  width:140, textAlign:'center', padding:'20px 16px',
                  border:'none', boxShadow:'0 2px 12px rgba(0,0,0,0.07)',
                }}>
                  <div style={{fontSize:32, marginBottom:8}}>{f.icon}</div>
                  <div style={{fontWeight:800, fontSize:15}}>{f.label}</div>
                  <div style={{fontSize:12, color:'var(--text-muted)', marginTop:4}}>{f.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section style={{padding:'60px 16px', background:'#fff'}}>
        <div className="container">
          <h2 className="section-title" style={{textAlign:'center'}}>Works For Everyone</h2>
          <p className="section-sub" style={{textAlign:'center', maxWidth:480, margin:'0 auto 36px'}}>
            QueueFlow is flexible and can be applied to many scenarios
          </p>
          <div style={{display:'flex', flexWrap:'wrap', gap:12, justifyContent:'center'}}>
            {[
              '🏥 Clinics','🏦 Banks','🏛️ Government Offices','💇 Salons',
              '🚗 Car Wash','🏪 Retail Stores','🍽️ Restaurants','🎓 Universities',
              '🏋️ Gyms','🎟️ Ticket Counters','🧰 Repair Shops','🏨 Hotels',
            ].map(u => (
              <div key={u} style={{
                background:'var(--primary-light)',
                color:'var(--primary-dark)',
                borderRadius:20, padding:'8px 18px',
                fontWeight:600, fontSize:14,
              }}>
                {u}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{
        padding:'64px 16px',
        background:'linear-gradient(135deg, var(--primary) 0%, #6faff7 100%)',
        textAlign:'center',
      }}>
        <div className="container-sm">
          <h2 style={{fontFamily:'var(--font-display)', fontWeight:900, fontSize:32, color:'#fff', marginBottom:12}}>
            Ready to eliminate queues?
          </h2>
          <p style={{color:'rgba(255,255,255,0.85)', marginBottom:32, fontSize:16}}>
            Set up your queue in minutes. Completely free. No sign-up required.
          </p>
          <Link to="/create" className="btn btn-lg" style={{background:'#fff', color:'var(--primary)', boxShadow:'0 4px 20px rgba(0,0,0,0.15)'}}>
            🎯 Set up QueueFlow Now
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        textAlign:'center', padding:'32px 16px',
        background:'var(--text)', color:'rgba(255,255,255,0.5)',
        fontSize:13,
      }}>
        <p>© 2025 QueueFlow — Simple Queue Management System</p>
        <p style={{marginTop:6}}>Built with ❤️ for better waiting experiences</p>
      </footer>
    </div>
  );
}