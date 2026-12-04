import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const BG_IMAGE = "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1400";



function LandingPage() {
  const navigate = useNavigate();
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setInView(true), 100);
    return () => clearTimeout(t);
  }, []);

  const bars = [42, 68, 55, 82, 64, 90, 73];

  return (
    <div className="landing-page">
      {/* Top nav: Home, Contact Us, Login */}
      <header className="header">
        <div className="container header-inner">
          <div className="logo">RetailAnalysis</div>
          <nav className="nav-links">
            <a href="#home">Home</a>
            <a href="#contact">Contact Us</a>
            <Link to="/login" className="nav-btn primary">Login</Link>
          </nav>
        </div>
      </header>

      {/* Hero with chart background + floating mini charts */}
      <section id="home" className="hero-section">
        <svg className="hero-bg" viewBox="0 0 1400 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="bgArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 40, 80, 120, 160, 200, 240, 280].map((y) => (
            <line key={y} x1="0" y1={y} x2="1400" y2={y} stroke="rgba(59,130,246,0.14)" strokeWidth="1" />
          ))}
          {[0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="640" stroke="rgba(59,130,246,0.10)" strokeWidth="1" />
          ))}
          <polygon points="0,560 100,470 200,520 300,380 400,440 500,300 600,360 700,240 800,330 900,190 1000,280 1100,150 1200,230 1300,110 1400,200 1400,640 0,640" fill="url(#bgArea)" />
          <polyline points="0,560 100,470 200,520 300,380 400,440 500,300 600,360 700,240 800,330 900,190 1000,280 1100,150 1200,230 1300,110 1400,200" fill="none" stroke="#38bdf8" strokeWidth="3" />
          {[[100,470],[300,380],[500,300],[700,240],[900,190],[1100,150],[1300,110]].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="5" fill="#0ea5e9" stroke="#7dd3fc" strokeWidth="2" />
          ))}
          {[[170,420],[330,350],[580,280],[820,250],[1040,170],[1240,120],[1380,180]].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="46" height={640 - y} rx="4" fill={i % 2 ? "rgba(16,185,129,0.35)" : "rgba(37,99,235,0.35)"} />
          ))}
          <text x="30" y="40" fill="rgba(30,64,175,0.9)" fontSize="20" fontFamily="monospace">₹ Revenue / Profit trend</text>
          <text x="30" y="65" fill="rgba(30,64,175,0.5)" fontSize="14" fontFamily="monospace">Sales trend • category share • stock level</text>
        </svg>
        <div className="hero-overlay container">
          <h1>Retail Analysis &amp; Business Decision Support System</h1>
        </div>

        {/* Floating mini charts */}
        <div className="hero-charts">
          <div className="hero-chart-card">
            <h4>Weekly Sales</h4>
            <div className="mini-bars">
              {bars.map((h, i) => <div key={i} className="mini-bar" style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }} />)}
            </div>
          </div>
          <div className="hero-chart-card">
            <h4>Category Split</h4>
            <div className="domut-wrap">
              <div className="domut" style={{ background: "conic-gradient(#2563eb 0 45%, #10b981 45% 70%, #f59e0b 70% 88%, #60a5fa 88% 100%)" }}>100%</div>
              <div className="domut-legend">
                <span>🛒 Grocery 👥</span>
                <span>🥤 Beverages</span>
                <span>📦 Others</span>
              </div>
            </div>
          </div>
          <div className="hero-chart-card">
            <h4>Profit Trend</h4>
            <div className="mini-bars">
              {[30, 55, 45, 70, 60, 85, 75].map((h, i) => <div key={i} className="mini-bar" style={{ height: `${h}%`, background: "linear-gradient(180deg,#34d399,#059669)", animationDelay: `${i * 0.1}s` }} />)}
            </div>
          </div>
        </div>
      </section>

      
      

      {/* Contact */}
      <section id="contact" className="contact-section">
        <div className="container">
          <h3>Contact Us</h3>
          <div className="contact-grid">
            <div className="contact-card"><div className="icon">📞</div><p>+91 98765 43210</p></div>
            <div className="contact-card"><div className="icon">✉️</div><p>info@retailanalysis.com</p></div>
            <div className="contact-card"><div className="icon">📍</div><p>Chennai, Tamil Nadu</p></div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <p>&copy; 2026 Retail Analysis System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;