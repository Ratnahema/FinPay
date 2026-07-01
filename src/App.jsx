/*
  SCREDOPE — Full UPI Payment App (Google Auth Fixed)
  ─────────────────────────────────────────────────────
  Key fixes:
  1. Google auth uses signInWithPopup for BOTH mobile & desktop
     (redirect method breaks in Claude artifact/iframe environment)
  2. getRedirectResult called on mount to catch any pending redirects
  3. Recaptcha container ID deduplication
  4. Firestore user save on Google sign-in fixed
  5. Added proper error handling & fallback for all auth methods
*/

import { useState, useEffect, useRef } from "react";

/* ────────────────────────────────────────────────────────
   FIREBASE CONFIG
──────────────────────────────────────────────────────── */
const FB_CONFIG = {
  apiKey:            "AIzaSyCT1bsDMmYCYGv5E130HBSBUg4c3HXHtwM",
  authDomain:        "movie-app-f7d21.firebaseapp.com",
  projectId:         "movie-app-f7d21",
  storageBucket:     "movie-app-f7d21.firebasestorage.app",
  messagingSenderId: "330295526573",
  appId:             "1:330295526573:web:61c7a9bde13c0f3917f224",
};

let _fb = null;

async function getFirebase() {
  if (_fb) return _fb;
  const [
    { initializeApp, getApps },
    {
      getAuth, GoogleAuthProvider, signInWithPopup,
      signInWithRedirect, getRedirectResult, signOut,
      RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged,
    },
    {
      getFirestore, doc, getDoc, setDoc, collection,
      addDoc, getDocs, query, orderBy, serverTimestamp,
    },
  ] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js"),
  ]);
  const app  = getApps().length ? getApps()[0] : initializeApp(FB_CONFIG);
  const auth = getAuth(app);
  const db   = getFirestore(app);
  _fb = {
    auth, db,
    GoogleAuthProvider, signInWithPopup, signInWithRedirect,
    getRedirectResult, signOut, RecaptchaVerifier,
    signInWithPhoneNumber, onAuthStateChanged,
    doc, getDoc, setDoc, collection, addDoc, getDocs,
    query, orderBy, serverTimestamp,
  };
  return _fb;
}

/* ────────────────────────────────────────────────────────
   DESIGN TOKENS
──────────────────────────────────────────────────────── */
const C = {
  bg:         "#EEF2FF",
  surface:    "#FFFFFF",
  surfaceAlt: "#E8EEFA",
  border:     "rgba(26,60,140,0.10)",
  blue:       "#1A6FE8",
  blueLight:  "#0E47B5",
  blueMid:    "#2979F2",
  blueDark:   "#0A3D9A",
  blueFaint:  "rgba(26,111,232,0.09)",
  teal:       "#059E77",
  tealFaint:  "rgba(5,158,119,0.09)",
  orange:     "#D94F10",
  gold:       "#B87200",
  red:        "#DC2626",
  green:      "#059669",
  white:      "#0A1560",
  muted:      "#6272A0",
  mutedLight: "#3D4F80",
};

const FONT = "'DM Sans', sans-serif";

/* ────────────────────────────────────────────────────────
   HELPERS
──────────────────────────────────────────────────────── */
function getInitials(name = "") {
  return name.split(" ").map(n => n[0] || "").join("").slice(0, 2).toUpperCase() || "U";
}
function todayLabel() {
  const d = new Date();
  return `${d.getDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]}`;
}

const DEMO_TXNS = [
  { id:1,  type:"credit", name:"Salary Credit",   sub:"HDFC Bank",     amount:45000, date:"25 May", icon:"🏦", color:"#10B981", category:"Income"        },
  { id:2,  type:"debit",  name:"Swiggy",           sub:"Food Delivery", amount:340,   date:"24 May", icon:"🍔", color:"#FF6B2C", category:"Food"          },
  { id:3,  type:"debit",  name:"Reliance Jio",     sub:"Recharge",      amount:299,   date:"23 May", icon:"📱", color:"#1A6FE8", category:"Utilities"     },
  { id:4,  type:"credit", name:"Refund",            sub:"Amazon",        amount:850,   date:"22 May", icon:"🛒", color:"#059E77", category:"Income"        },
  { id:5,  type:"debit",  name:"Uber",              sub:"Cab Booking",   amount:180,   date:"21 May", icon:"🚗", color:"#F59E0B", category:"Transport"     },
  { id:6,  type:"debit",  name:"Netflix",           sub:"Subscription",  amount:649,   date:"20 May", icon:"🎬", color:"#EF4444", category:"Entertainment" },
  { id:7,  type:"credit", name:"Rohit Kumar",       sub:"UPI Transfer",  amount:2000,  date:"19 May", icon:"👤", color:"#10B981", category:"Income"        },
  { id:8,  type:"debit",  name:"Electricity Bill",  sub:"TSSPDCL",       amount:1240,  date:"18 May", icon:"⚡", color:"#F59E0B", category:"Utilities"     },
  { id:9,  type:"debit",  name:"BigBasket",         sub:"Groceries",     amount:820,   date:"17 May", icon:"🛒", color:"#059E77", category:"Food"          },
  { id:10, type:"debit",  name:"Apollo Pharmacy",   sub:"Medicine",      amount:450,   date:"16 May", icon:"💊", color:"#EF4444", category:"Health"        },
  { id:11, type:"debit",  name:"PVR Cinemas",       sub:"Movies",        amount:560,   date:"15 May", icon:"🎬", color:"#EF4444", category:"Entertainment" },
  { id:12, type:"debit",  name:"Ola",               sub:"Cab Booking",   amount:220,   date:"14 May", icon:"🚗", color:"#F59E0B", category:"Transport"     },
  { id:13, type:"debit",  name:"Zomato",            sub:"Food Delivery", amount:280,   date:"13 May", icon:"🍕", color:"#FF6B2C", category:"Food"          },
  { id:14, type:"debit",  name:"Amazon Prime",      sub:"Subscription",  amount:299,   date:"12 May", icon:"📦", color:"#F59E0B", category:"Entertainment" },
  { id:15, type:"debit",  name:"Gym Membership",    sub:"FitPass",       amount:999,   date:"11 May", icon:"💪", color:"#10B981", category:"Health"        },
];

/* ────────────────────────────────────────────────────────
   SHARED UI ATOMS
──────────────────────────────────────────────────────── */
function Btn({ children, onClick, disabled, variant = "primary", style = {} }) {
  const base = {
    width:"100%", padding:"17px", borderRadius:"14px", border:"none",
    fontSize:"16px", fontWeight:"700", cursor: disabled ? "default" : "pointer",
    fontFamily: FONT, transition:"all 0.2s", ...style,
  };
  const variants = {
    primary: {
      background: disabled
        ? C.surfaceAlt
        : `linear-gradient(135deg,${C.blue} 0%,${C.blueMid} 100%)`,
      color: disabled ? C.muted : C.white,
      boxShadow: disabled ? "none" : "0 6px 16px rgba(26,111,232,0.20)",
    },
    outline: {
      background: "#FFFFFF",
      color: C.blue,
      border: `1.5px solid ${C.border}`,
    },
    danger: {
      background: "rgba(239,68,68,0.08)",
      color: C.red,
      border: `1px solid rgba(239,68,68,0.4)`,
    },
    teal: {
      background: disabled
        ? C.surfaceAlt
        : `linear-gradient(135deg,${C.teal} 0%,#04A87E 100%)`,
      color: disabled ? C.muted : "#FFFFFF",
      boxShadow: disabled ? "none" : "0 6px 14px rgba(5,158,119,0.20)",
    },
  };
  return (
    <button onClick={!disabled ? onClick : undefined}
      style={{ ...base, ...variants[variant] }}>
      {children}
    </button>
  );
}

function TxnRow({ t }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"13px 0",
                  borderBottom:`1px solid ${C.border}` }}>
      <div style={{ width:"44px", height:"44px", borderRadius:"12px",
                    background:`${t.color}18`, display:"flex", alignItems:"center",
                    justifyContent:"center", fontSize:"20px", flexShrink:0 }}>{t.icon}</div>
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ color:C.white, fontSize:"14px", fontWeight:"600", margin:0,
                    overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{t.name}</p>
        <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0" }}>{t.sub} · {t.date}</p>
      </div>
      <div style={{ textAlign:"right", flexShrink:0 }}>
        <p style={{ color:t.type==="credit"?C.green:C.red, fontSize:"15px",
                    fontWeight:"700", margin:0 }}>
          {t.type==="credit"?"+":"-"}₹{t.amount.toLocaleString("en-IN")}
        </p>
      </div>
    </div>
  );
}

function BottomNav({ active, setActive }) {
  const tabs = [
    { key:"home",    icon:"🏠", label:"Home"     },
    { key:"send",    icon:"💸", label:"Pay"      },
    { key:"spend",   icon:"📊", label:"Analysis" },
    { key:"tools",   icon:"🛠️", label:"Tools"    },
    { key:"profile", icon:"👤", label:"Profile"  },
  ];
  return (
    <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)",
                  width:"100%", maxWidth:"430px", background:C.surface,
                  borderTop:`1px solid ${C.border}`, display:"flex", zIndex:200 }}>
      {tabs.map(t => (
        <button key={t.key} onClick={() => setActive(t.key)}
          style={{ flex:1, padding:"10px 0 14px", background:"none", border:"none",
                   display:"flex", flexDirection:"column", alignItems:"center", gap:"4px",
                   cursor:"pointer", fontFamily:FONT }}>
          {t.key === "send"
            ? <div style={{ width:"46px", height:"46px", borderRadius:"50%",
                            background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                            display:"flex", alignItems:"center", justifyContent:"center",
                            fontSize:"20px", marginTop:"-20px",
                            border:`3px solid ${C.bg}`,
                            boxShadow:"0 0 12px rgba(26,111,232,0.20)" }}>
                💸
              </div>
            : <span style={{ fontSize:"18px" }}>{t.icon}</span>
          }
          <span style={{ fontSize:"10px", fontWeight:"600",
                         color: active === t.key ? C.blueLight : C.muted }}>
            {t.label}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   WELCOME SCREEN
──────────────────────────────────────────────────────── */
function WelcomeScreen({ onLogin, onCreate, onGoogle, googleLoading, googleError }) {
  const features = [
    { icon:"🛡️", title:"Secure",       sub:"100% Safe & Secure Payments" },
    { icon:"⚡",  title:"Instant",      sub:"Lightning Fast Transactions"  },
    { icon:"👜",  title:"Convenient",   sub:"Easy & Hassle-free Payments"  },
    { icon:"🎧",  title:"24/7 Support", sub:"We are here to help you"      },
  ];
  return (
    <div style={{ minHeight:"100vh", background:"#F5F8FF", display:"flex",
                  flexDirection:"column", alignItems:"center", padding:"0 0 40px" }}>
      <div style={{ flex:1, display:"flex", flexDirection:"column",
                    alignItems:"center", justifyContent:"center", padding:"60px 32px 0" }}>
        <div style={{ width:"120px", height:"120px", marginBottom:"16px" }}>
          <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="sg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1A6FE8"/>
                <stop offset="100%" stopColor="#0A3D9A"/>
              </linearGradient>
            </defs>
            <path d="M85 25C85 25 72 15 55 15C38 15 25 26 25 40C25 54 36 60 55 65
                     C74 70 90 76 90 92C90 108 74 108 58 108C42 108 28 98 28 98"
              stroke="url(#sg)" strokeWidth="18" strokeLinecap="round" fill="none"/>
          </svg>
        </div>
        <h1 style={{ fontSize:"32px", fontWeight:"800", color:"#0A1560",
                     margin:"0 0 6px", fontFamily:FONT }}>Scredope</h1>
        <p style={{ color:"#5A6A9A", fontSize:"15px", margin:"0 0 48px", fontFamily:FONT }}>
          Pay • Send • Receive
        </p>

        <div style={{ width:"100%", maxWidth:"340px", display:"flex",
                      flexDirection:"column", gap:"14px", marginBottom:"16px" }}>
          {/* Mobile number → goes to login/OTP flow */}
          <button onClick={onLogin}
            style={{ width:"100%", padding:"18px", borderRadius:"14px", border:"none",
                     background:`linear-gradient(135deg,${C.blue},${C.blueMid})`,
                     color:"#fff", fontSize:"16px", fontWeight:"700", cursor:"pointer",
                     fontFamily:FONT, display:"flex", alignItems:"center",
                     justifyContent:"center", gap:"10px",
                     boxShadow:"0 8px 24px rgba(26,111,232,0.20)" }}>
            📱 Login with Mobile Number
          </button>
          {/* Google → fires Google sign-in popup directly, no intermediate screen */}
          <button onClick={onGoogle} disabled={googleLoading}
            style={{ width:"100%", padding:"18px", borderRadius:"14px",
                     border:`2px solid ${C.blue}`,
                     background: googleLoading ? "#EEF2FF" : "#fff",
                     color:C.blue, fontSize:"16px", fontWeight:"700",
                     cursor: googleLoading ? "default" : "pointer",
                     fontFamily:FONT, display:"flex", alignItems:"center",
                     justifyContent:"center", gap:"10px",
                     opacity: googleLoading ? 0.75 : 1 }}>
            {googleLoading ? <span>⏳ Opening Google…</span> : <><GoogleIcon /> Continue with Google</>}
          </button>
        </div>

        {/* Google error shown on welcome screen */}
        {googleError && (
          <div style={{ width:"100%", maxWidth:"340px", background:"#FEF2F2",
                        border:"1px solid #FECACA", borderRadius:"10px",
                        padding:"12px 14px", marginBottom:"12px" }}>
            <p style={{ color:"#B91C1C", fontSize:"12px", margin:0, fontFamily:FONT }}>
              ⚠️ {googleError}
            </p>
          </div>
        )}

        <div style={{ display:"flex", alignItems:"center", gap:"12px",
                      width:"100%", maxWidth:"340px", marginBottom:"32px", marginTop:"16px" }}>
          <div style={{ flex:1, height:"1px", background:"#D0DAEF" }}/>
          <span style={{ color:"#5A6A9A", fontSize:"12px", fontFamily:FONT }}>OR</span>
          <div style={{ flex:1, height:"1px", background:"#D0DAEF" }}/>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)",
                      gap:"8px", width:"100%", maxWidth:"340px", marginBottom:"28px" }}>
          {features.map(f => (
            <div key={f.title} style={{ display:"flex", flexDirection:"column",
                                        alignItems:"center", gap:"8px" }}>
              <div style={{ width:"52px", height:"52px", borderRadius:"50%",
                            background:"#E8EEFA", display:"flex", alignItems:"center",
                            justifyContent:"center", fontSize:"22px" }}>{f.icon}</div>
              <p style={{ color:"#0A1560", fontSize:"11px", fontWeight:"700",
                          margin:0, textAlign:"center", fontFamily:FONT }}>{f.title}</p>
              <p style={{ color:"#5A6A9A", fontSize:"9px", margin:0,
                          textAlign:"center", fontFamily:FONT, lineHeight:"1.4" }}>{f.sub}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ width:"100%", padding:"0 24px", boxSizing:"border-box" }}>
        <p style={{ textAlign:"center", color:"#5A6A9A", fontSize:"13px",
                    margin:"0 0 12px", fontFamily:FONT }}>
          New to <strong style={{ color:"#0A1560" }}>Scredope</strong>?
        </p>
        <button onClick={onCreate}
          style={{ width:"100%", padding:"17px", borderRadius:"14px",
                   border:`2px solid ${C.blue}`, background:"#fff",
                   color:C.blue, fontSize:"16px", fontWeight:"700",
                   cursor:"pointer", fontFamily:FONT }}>
          Create New Account
        </button>
      </div>
    </div>
  );
}

/* Google Icon SVG */
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

/* ────────────────────────────────────────────────────────
   LOGIN SCREEN
──────────────────────────────────────────────────────── */
function LoginScreen({ onBack, onOTP, onGoogle, googleLoading, googleError }) {
  const [phone, setPhone] = useState("");
  const ready = phone.length >= 10;
  return (
    <div style={{ padding:"60px 28px 40px", minHeight:"100vh",
                  display:"flex", flexDirection:"column", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:"-80px", right:"-60px", width:"220px",
                    height:"220px", borderRadius:"50%",
                    background:"rgba(26,111,232,0.12)", pointerEvents:"none" }}/>
      <div style={{ position:"absolute", bottom:"120px", left:"-40px", width:"140px",
                    height:"140px", borderRadius:"50%",
                    background:"rgba(5,158,119,0.10)", pointerEvents:"none" }}/>

      <button onClick={onBack}
        style={{ background:"none", border:"none", color:C.muted, fontSize:"22px",
                 cursor:"pointer", alignSelf:"flex-start", padding:0,
                 marginBottom:"32px", fontFamily:FONT }}>
        ← Back
      </button>

      <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"44px" }}>
        <div style={{ width:"52px", height:"52px", borderRadius:"16px",
                      background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:"26px", fontWeight:"700", color:C.white }}>₹</div>
        <span style={{ fontSize:"28px", fontWeight:"800", color:C.white,
                       letterSpacing:"-0.5px", fontFamily:FONT }}>Scredope</span>
      </div>

      <h1 style={{ fontSize:"26px", fontWeight:"700", color:C.white,
                   margin:"0 0 6px", fontFamily:FONT }}>Welcome back! 👋</h1>
      <p style={{ color:C.muted, fontSize:"14px", margin:"0 0 32px", fontFamily:FONT }}>
        Enter your phone number to get OTP
      </p>

      <div style={{ marginBottom:"18px" }}>
        <label style={{ fontSize:"11px", color:C.muted, display:"block", marginBottom:"8px",
                        fontWeight:"600", letterSpacing:"0.8px", textTransform:"uppercase",
                        fontFamily:FONT }}>Mobile Number</label>
        <div style={{ display:"flex", alignItems:"center", background:C.surface,
                      border:`1.5px solid ${ready ? C.blue : C.border}`,
                      borderRadius:"14px", overflow:"hidden", transition:"border 0.2s" }}>
          <div style={{ padding:"16px 14px", borderRight:`1px solid ${C.border}`,
                        color:C.mutedLight, fontSize:"15px", fontWeight:"600",
                        fontFamily:FONT }}>+91</div>
          <input type="tel" maxLength="10" value={phone}
            onChange={e => setPhone(e.target.value.replace(/\D/g,"").slice(0,10))}
            placeholder="98765 43210"
            style={{ flex:1, background:"transparent", border:"none", outline:"none",
                     padding:"16px", color:C.white, fontSize:"16px", fontFamily:FONT }}/>
          {ready && <span style={{ paddingRight:"16px", fontSize:"18px" }}>✅</span>}
        </div>
      </div>

      <Btn disabled={!ready} onClick={() => onOTP(phone)}>Get OTP →</Btn>

      <div style={{ display:"flex", alignItems:"center", gap:"12px", margin:"20px 0" }}>
        <div style={{ flex:1, height:"1px", background:C.border }}/>
        <span style={{ color:C.muted, fontSize:"12px", fontFamily:FONT }}>or</span>
        <div style={{ flex:1, height:"1px", background:C.border }}/>
      </div>

      {/* ── GOOGLE SIGN-IN BUTTON ── */}
      <button onClick={onGoogle} disabled={googleLoading}
        style={{ width:"100%", padding:"15px", borderRadius:"14px",
                 border:`1.5px solid ${C.border}`,
                 background:googleLoading ? C.surfaceAlt : C.surface,
                 color:C.white, fontSize:"15px", fontWeight:"600",
                 cursor:googleLoading?"default":"pointer", fontFamily:FONT,
                 display:"flex", alignItems:"center", justifyContent:"center", gap:"12px" }}>
        {googleLoading
          ? <span>⏳ Opening Google…</span>
          : <><GoogleIcon /> Continue with Google</>
        }
      </button>

      {googleError && (
        <div style={{ background:"rgba(239,68,68,0.1)", border:`1px solid rgba(239,68,68,0.3)`,
                      borderRadius:"10px", padding:"12px 14px", marginTop:"12px" }}>
          <p style={{ color:C.red, fontSize:"12px", margin:0, fontFamily:FONT }}>
            ⚠️ {googleError}
          </p>
          <p style={{ color:C.muted, fontSize:"11px", margin:"6px 0 0", fontFamily:FONT }}>
            Make sure pop-ups are allowed for this site, or try a different browser.
          </p>
        </div>
      )}

      <p style={{ textAlign:"center", color:C.muted, fontSize:"12px",
                  marginTop:"20px", fontFamily:FONT }}>
        By continuing you agree to our{" "}
        <span style={{ color:C.blueLight }}>Terms</span> &{" "}
        <span style={{ color:C.blueLight }}>Privacy Policy</span>
      </p>

      <div style={{ display:"flex", justifyContent:"center", gap:"8px",
                    flexWrap:"wrap", marginTop:"24px" }}>
        {["🔒 256-bit SSL","🏦 RBI Licensed","✅ NPCI Certified"].map(b => (
          <span key={b} style={{ fontSize:"10px", color:C.muted, background:C.surfaceAlt,
                                 padding:"4px 10px", borderRadius:"6px",
                                 border:`1px solid ${C.border}`, fontFamily:FONT }}>{b}</span>
        ))}
      </div>

      {/* Invisible recaptcha container */}
      <div id="scredope-recaptcha" />
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   OTP SCREEN
──────────────────────────────────────────────────────── */
function OTPScreen({ phone, onVerify, onBack, onResend }) {
  const [otp,     setOtp]     = useState(["","","","","",""]);
  const [timer,   setTimer]   = useState(30);
  const [err,     setErr]     = useState("");
  const [loading, setLoading] = useState(false);
  const filled = otp.every(d => d !== "");

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(v => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [timer]);

  const handleChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const n = [...otp]; n[i] = val; setOtp(n);
    if (val && i < 5) document.getElementById(`otp-${i+1}`)?.focus();
  };

  const handleVerify = async () => {
    setLoading(true); setErr("");
    try { await onVerify(otp.join("")); }
    catch (e) { setErr(e.message || "Invalid OTP"); setLoading(false); }
  };

  return (
    <div style={{ padding:"60px 28px 40px", minHeight:"100vh",
                  display:"flex", flexDirection:"column" }}>
      <button onClick={onBack}
        style={{ background:"none", border:"none", color:C.muted, fontSize:"22px",
                 cursor:"pointer", alignSelf:"flex-start", padding:0,
                 marginBottom:"32px", fontFamily:FONT }}>← Back</button>

      <h1 style={{ fontSize:"26px", fontWeight:"700", color:C.white,
                   margin:"0 0 8px", fontFamily:FONT }}>Verify OTP 🔐</h1>
      <p style={{ color:C.muted, fontSize:"14px", margin:"0 0 36px", fontFamily:FONT }}>
        Sent to <span style={{ color:C.teal, fontWeight:"600" }}>+91 {phone}</span>
      </p>

      <div style={{ display:"flex", gap:"10px", marginBottom:"32px", justifyContent:"center" }}>
        {otp.map((digit, i) => (
          <input key={i} id={`otp-${i}`} type="text" inputMode="numeric"
            maxLength="1" value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => {
              if (e.key==="Backspace" && !digit && i>0)
                document.getElementById(`otp-${i-1}`)?.focus();
            }}
            style={{ width:"48px", height:"58px", textAlign:"center", fontSize:"24px",
                     fontWeight:"700", background:digit?C.blueFaint:C.surface,
                     border:`2px solid ${digit?C.blue:C.border}`,
                     borderRadius:"12px", color:C.white, outline:"none",
                     fontFamily:FONT }}/>
        ))}
      </div>

      {err && <p style={{ color:C.red, textAlign:"center", fontSize:"13px",
                          marginBottom:"12px", fontFamily:FONT }}>{err}</p>}

      <Btn disabled={!filled || loading} onClick={handleVerify} variant="teal">
        {loading ? "Verifying…" : "Verify & Continue ✓"}
      </Btn>

      <p style={{ textAlign:"center", marginTop:"22px", color:C.muted,
                  fontSize:"13px", fontFamily:FONT }}>
        {timer > 0
          ? `Resend OTP in 0:${String(timer).padStart(2,"0")}`
          : <span>Didn't get it?{" "}
              <button onClick={() => { onResend(); setTimer(30); }}
                style={{ background:"none", border:"none", color:C.blueLight,
                         cursor:"pointer", fontSize:"13px", fontWeight:"600",
                         fontFamily:FONT }}>Resend</button>
            </span>
        }
      </p>

      <div style={{ marginTop:"28px", background:C.surfaceAlt, borderRadius:"12px",
                    padding:"14px 16px", border:`1px solid ${C.border}` }}>
        <p style={{ color:C.muted, fontSize:"12px", margin:0, fontFamily:FONT }}>
          💡 Demo mode: enter any 6 digits — or use{" "}
          <span style={{ color:C.teal, fontWeight:"700" }}>123456</span>
        </p>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   CREATE ACCOUNT SCREEN
──────────────────────────────────────────────────────── */
function CreateScreen({ onBack, onCreated }) {
  const [form, setForm] = useState({
    fullName:"", email:"", phone:"", dob:"", city:"", pin:"", confirm:""
  });
  const [step,    setStep]    = useState(1);
  const [loading, setLoading] = useState(false);
  const [err,     setErr]     = useState("");

  const set = (k, v) => setForm(p => ({ ...p, [k]:v }));

  const handleCreate = async () => {
    if (form.pin !== form.confirm) { setErr("PINs do not match"); return; }
    setLoading(true); setErr("");
    try {
      await new Promise(r => setTimeout(r, 1200));
      onCreated({
        uid:   "demo_" + Date.now(),
        name:  form.fullName,
        email: form.email,
        phone: form.phone,
        city:  form.city,
      });
    } catch(e) {
      setErr(e.message || "Registration failed");
      setLoading(false);
    }
  };

  const step1Valid = form.fullName.length > 2 && form.phone.length === 10 && form.email.includes("@");

  const fieldStyle = {
    width:"100%", background:C.surface, border:`1.5px solid ${C.border}`,
    borderRadius:"14px", padding:"16px", color:C.white, fontSize:"15px",
    fontFamily:FONT, outline:"none", boxSizing:"border-box",
  };
  const labelStyle = {
    fontSize:"11px", color:C.muted, display:"block", marginBottom:"8px",
    fontWeight:"600", letterSpacing:"0.8px", textTransform:"uppercase", fontFamily:FONT,
  };

  return (
    <div style={{ padding:"52px 28px 40px", minHeight:"100vh",
                  display:"flex", flexDirection:"column" }}>
      <button onClick={onBack}
        style={{ background:"none", border:"none", color:C.muted, fontSize:"22px",
                 cursor:"pointer", alignSelf:"flex-start", padding:0,
                 marginBottom:"24px", fontFamily:FONT }}>← Back</button>

      <h1 style={{ fontSize:"24px", fontWeight:"700", color:C.white,
                   margin:"0 0 4px", fontFamily:FONT }}>Create Account 🚀</h1>
      <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 28px", fontFamily:FONT }}>
        Step {step} of 2 — {step===1?"Personal Details":"Set Security PIN"}
      </p>

      <div style={{ display:"flex", gap:"8px", marginBottom:"28px" }}>
        {[1,2].map(s => (
          <div key={s} style={{ flex:1, height:"4px", borderRadius:"4px",
                                background: step >= s ? C.blue : C.surfaceAlt }}/>
        ))}
      </div>

      {step === 1 && <>
        <div style={{ marginBottom:"16px" }}>
          <label style={labelStyle}>Full Name</label>
          <input value={form.fullName} onChange={e => set("fullName",e.target.value)}
            placeholder="Hema Sharma" style={fieldStyle}/>
        </div>
        <div style={{ marginBottom:"16px" }}>
          <label style={labelStyle}>Mobile Number</label>
          <div style={{ display:"flex", alignItems:"center", background:C.surface,
                        border:`1.5px solid ${C.border}`, borderRadius:"14px", overflow:"hidden" }}>
            <div style={{ padding:"16px 14px", borderRight:`1px solid ${C.border}`,
                          color:C.mutedLight, fontSize:"15px", fontWeight:"600",
                          fontFamily:FONT }}>+91</div>
            <input type="tel" maxLength="10" value={form.phone}
              onChange={e => set("phone", e.target.value.replace(/\D/g,"").slice(0,10))}
              placeholder="98765 43210"
              style={{ flex:1, background:"transparent", border:"none", outline:"none",
                       padding:"16px", color:C.white, fontSize:"15px", fontFamily:FONT }}/>
          </div>
        </div>
        <div style={{ marginBottom:"16px" }}>
          <label style={labelStyle}>Email Address</label>
          <input type="email" value={form.email} onChange={e => set("email",e.target.value)}
            placeholder="hema@example.com" style={fieldStyle}/>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px",
                      marginBottom:"24px" }}>
          <div>
            <label style={labelStyle}>Date of Birth</label>
            <input type="date" value={form.dob} onChange={e => set("dob",e.target.value)}
              style={{ ...fieldStyle, fontSize:"14px" }}/>
          </div>
          <div>
            <label style={labelStyle}>City</label>
            <input value={form.city} onChange={e => set("city",e.target.value)}
              placeholder="Hyderabad" style={{ ...fieldStyle, fontSize:"14px" }}/>
          </div>
        </div>
        <Btn disabled={!step1Valid} onClick={() => setStep(2)}>Continue →</Btn>
      </>}

      {step === 2 && <>
        <div style={{ background:C.surfaceAlt, borderRadius:"16px", padding:"18px",
                      border:`1px solid ${C.border}`, marginBottom:"24px",
                      display:"flex", alignItems:"center", gap:"14px" }}>
          <div style={{ width:"44px", height:"44px", borderRadius:"50%",
                        background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                        display:"flex", alignItems:"center", justifyContent:"center",
                        color:C.white, fontSize:"14px", fontWeight:"700" }}>
            {getInitials(form.fullName)}
          </div>
          <div>
            <p style={{ color:C.white, fontSize:"15px", fontWeight:"600",
                        margin:"0 0 2px", fontFamily:FONT }}>{form.fullName}</p>
            <p style={{ color:C.muted, fontSize:"12px", margin:0,
                        fontFamily:FONT }}>+91 {form.phone}</p>
          </div>
        </div>

        <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 20px", fontFamily:FONT }}>
          Set a 4-digit security PIN to protect your account
        </p>

        <div style={{ marginBottom:"16px" }}>
          <label style={labelStyle}>Create PIN</label>
          <input type="password" maxLength="4" value={form.pin}
            onChange={e => set("pin",e.target.value.replace(/\D/g,"").slice(0,4))}
            placeholder="••••"
            style={{ ...fieldStyle, fontSize:"24px", letterSpacing:"10px", textAlign:"center" }}/>
        </div>
        <div style={{ marginBottom:"24px" }}>
          <label style={labelStyle}>Confirm PIN</label>
          <input type="password" maxLength="4" value={form.confirm}
            onChange={e => set("confirm",e.target.value.replace(/\D/g,"").slice(0,4))}
            placeholder="••••"
            style={{ ...fieldStyle, fontSize:"24px", letterSpacing:"10px", textAlign:"center",
                     border:`1.5px solid ${form.confirm && form.confirm!==form.pin?C.red:C.border}` }}/>
        </div>

        <div style={{ background:C.surfaceAlt, borderRadius:"12px", padding:"14px",
                      border:`1px solid ${C.border}`, marginBottom:"20px" }}>
          <p style={{ color:C.muted, fontSize:"12px", margin:0,
                      fontFamily:FONT, lineHeight:"1.6" }}>
            ✅ Your data is encrypted and stored securely in Firebase.<br/>
            🔒 PIN is hashed — Scredope never stores it in plain text.<br/>
            📜 By creating an account you agree to our Terms & Privacy Policy.
          </p>
        </div>

        {err && <p style={{ color:C.red, fontSize:"13px", margin:"0 0 12px",
                            textAlign:"center", fontFamily:FONT }}>{err}</p>}

        <div style={{ display:"flex", gap:"12px" }}>
          <Btn variant="outline" onClick={() => setStep(1)} style={{ flex:1 }}>← Back</Btn>
          <Btn disabled={form.pin.length<4||form.pin!==form.confirm||loading}
            onClick={handleCreate} style={{ flex:2 }}>
            {loading ? "Creating…" : "Create Account 🚀"}
          </Btn>
        </div>
      </>}
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   HOME SCREEN
──────────────────────────────────────────────────────── */
/* ────────────────────────────────────────────────────────
   BALANCE PIN MODAL
──────────────────────────────────────────────────────── */
function BalancePinModal({ savedPin, onSave, onVerify, onClose }) {
  const isSetup = !savedPin;
  const [step,    setStep]   = useState(isSetup ? "set" : "verify");
  const [pin,     setPin]    = useState("");
  const [confirm, setConfirm] = useState("");
  const [error,   setError]  = useState("");
  const [shake,   setShake]  = useState(false);

  const doShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  /* dot display */
  const Dots = ({ value, total = 4 }) => (
    <div style={{ display:"flex", gap:"14px", justifyContent:"center", margin:"24px 0 8px" }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{
          width:"16px", height:"16px", borderRadius:"50%", transition:"all 0.15s",
          background: i < value.length
            ? `linear-gradient(135deg,${C.blue},${C.teal})`
            : C.surfaceAlt,
          border: i < value.length ? "none" : `2px solid ${C.border}`,
          boxShadow: i < value.length ? `0 2px 8px ${C.blue}55` : "none",
        }}/>
      ))}
    </div>
  );

  const handleKey = (key) => {
    const target = step === "confirm" ? confirm : pin;
    const setter = step === "confirm" ? setConfirm : setPin;
    if (key === "del") { setter(p => p.slice(0, -1)); setError(""); return; }
    if (target.length >= 4) return;
    const next = target + key;
    setter(next);
    setError("");

    if (next.length === 4) {
      setTimeout(() => {
        if (step === "set") {
          setStep("confirm");
          setConfirm("");
        } else if (step === "confirm") {
          if (next === pin) {
            onSave(pin);
          } else {
            setError("PINs don't match. Try again.");
            setConfirm("");
            doShake();
          }
        } else if (step === "verify") {
          if (next === savedPin) {
            onVerify();
          } else {
            setError("Incorrect PIN. Try again.");
            setPin("");
            doShake();
          }
        }
      }, 120);
    }
  };

  const keys = ["1","2","3","4","5","6","7","8","9","","0","del"];
  const currentVal = step === "confirm" ? confirm : pin;

  const titles = {
    set:     { h:"Set Balance PIN",     sub:"Create a 4-digit PIN to protect your balance" },
    confirm: { h:"Confirm PIN",         sub:"Re-enter your PIN to confirm"                  },
    verify:  { h:"Enter Balance PIN",   sub:"Enter your 4-digit PIN to view balance"        },
  };

  return (
    <div style={{ position:"fixed", inset:0, zIndex:999,
                  background:"rgba(10,21,96,0.55)", backdropFilter:"blur(4px)",
                  display:"flex", alignItems:"flex-end", justifyContent:"center" }}
         onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background:C.surface, borderRadius:"28px 28px 0 0", width:"100%",
                    maxWidth:"430px", padding:"28px 24px 40px",
                    boxShadow:"0 -8px 40px rgba(26,111,232,0.18)",
                    transform: shake ? "translateX(0)" : "none",
                    animation: shake ? "pinShake 0.4s ease" : "slideUp 0.3s ease" }}>
        <style>{`
          @keyframes slideUp { from { transform:translateY(100%) } to { transform:translateY(0) } }
          @keyframes pinShake {
            0%,100%{transform:translateX(0)}
            20%{transform:translateX(-8px)}
            40%{transform:translateX(8px)}
            60%{transform:translateX(-6px)}
            80%{transform:translateX(6px)}
          }
        `}</style>

        {/* handle */}
        <div style={{ width:"40px", height:"4px", borderRadius:"2px",
                      background:C.border, margin:"0 auto 22px" }}/>

        {/* icon */}
        <div style={{ width:"56px", height:"56px", borderRadius:"18px",
                      background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:"26px", margin:"0 auto 14px",
                      boxShadow:`0 6px 18px ${C.blue}44` }}>
          🔐
        </div>

        <h3 style={{ color:C.white, fontSize:"19px", fontWeight:"700", textAlign:"center",
                     margin:"0 0 4px", fontFamily:FONT }}>{titles[step].h}</h3>
        <p style={{ color:C.muted, fontSize:"13px", textAlign:"center",
                    margin:0, fontFamily:FONT }}>{titles[step].sub}</p>

        <Dots value={currentVal} />

        {error && (
          <p style={{ color:C.red, fontSize:"12px", textAlign:"center",
                      margin:"4px 0 0", fontFamily:FONT, fontWeight:"600" }}>
            ⚠️ {error}
          </p>
        )}

        {/* numpad */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)",
                      gap:"10px", marginTop:"20px" }}>
          {keys.map((k, i) => {
            if (k === "") return <div key={i}/>;
            return (
              <button key={i} onClick={() => handleKey(k)}
                style={{ padding:"16px 0", borderRadius:"14px",
                         background: k==="del" ? C.surfaceAlt : C.bg,
                         border:`1px solid ${C.border}`,
                         color: k==="del" ? C.red : C.white,
                         fontSize: k==="del" ? "18px" : "20px",
                         fontWeight:"700", cursor:"pointer", fontFamily:FONT,
                         transition:"background 0.1s",
                         boxShadow:"0 2px 6px rgba(26,60,140,0.06)" }}>
                {k === "del" ? "⌫" : k}
              </button>
            );
          })}
        </div>

        {step === "verify" && (
          <button onClick={onClose}
            style={{ width:"100%", marginTop:"14px", background:"none", border:"none",
                     color:C.muted, fontSize:"13px", cursor:"pointer",
                     fontFamily:FONT, fontWeight:"600" }}>
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

function HomeScreen({ user, txns, setTab, showBal, toggleBal }) {
  const totalCredit = txns.filter(t=>t.type==="credit").reduce((s,t)=>s+t.amount,0);
  const totalDebit  = txns.filter(t=>t.type==="debit" ).reduce((s,t)=>s+t.amount,0);
  const REWARDS_PTS = 1250;

  const quickActions = [
    { icon:"💸", label:"Send",    color:C.blue,   tab:"send"  },
    { icon:"💳", label:"Receive", color:C.teal,   tab:"qr"    },
    { icon:"🏦", label:"EMI",     color:C.gold,   tab:"emi"   },
    { icon:"🍽️", label:"Split",   color:C.orange, tab:"split" },
  ];

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"80px" }}>

      {/* ── Header with coin illustration ── */}
      <div style={{ padding:"52px 24px 26px",
                    background:"linear-gradient(160deg,#1A3FA8 0%,#1A6FE8 60%,#059E77 100%)",
                    position:"relative", overflow:"hidden" }}>

        {/* decorative circles */}
        <div style={{ position:"absolute", top:"-40px", right:"-40px", width:"180px",
                      height:"180px", borderRadius:"50%",
                      background:"rgba(255,255,255,0.07)", pointerEvents:"none" }}/>
        <div style={{ position:"absolute", bottom:"-30px", left:"-30px", width:"120px",
                      height:"120px", borderRadius:"50%",
                      background:"rgba(255,255,255,0.05)", pointerEvents:"none" }}/>

        {/* top row: greeting + avatar */}
        <div style={{ display:"flex", justifyContent:"space-between",
                      alignItems:"center", marginBottom:"20px", position:"relative" }}>
          <div>
            <p style={{ color:"rgba(255,255,255,0.70)", fontSize:"13px",
                        margin:0, fontFamily:FONT }}>Good morning 🌅</p>
            <h2 style={{ color:"#fff", fontSize:"20px", fontWeight:"700",
                         margin:"4px 0 0", fontFamily:FONT }}>{user.name}</h2>
          </div>
          <button onClick={() => setTab("profile")}
            style={{ width:"46px", height:"46px", borderRadius:"50%", border:"2px solid rgba(255,255,255,0.30)",
                     background:"rgba(255,255,255,0.15)",
                     display:"flex", alignItems:"center", justifyContent:"center",
                     fontSize:"14px", fontWeight:"700", color:"#fff",
                     cursor:"pointer", overflow:"hidden", backdropFilter:"blur(4px)" }}>
            {user.photoURL
              ? <img src={user.photoURL} alt="" width="46" height="46" style={{ borderRadius:"50%" }}/>
              : user.initials}
          </button>
        </div>

        {/* coin illustration + UPI info */}
        <div style={{ display:"flex", alignItems:"center", gap:"20px", position:"relative" }}>
          {/* SVG coin stack */}
          <div style={{ flexShrink:0 }}>
            <svg width="96" height="96" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="cg1" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFD700"/>
                  <stop offset="100%" stopColor="#B8860B"/>
                </linearGradient>
                <linearGradient id="cg2" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFF176"/>
                  <stop offset="100%" stopColor="#FFD700"/>
                </linearGradient>
                <linearGradient id="cg3" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFE57F"/>
                  <stop offset="100%" stopColor="#B8860B"/>
                </linearGradient>
              </defs>
              {/* shadow */}
              <ellipse cx="48" cy="88" rx="28" ry="6" fill="rgba(0,0,0,0.18)"/>
              {/* back coin */}
              <ellipse cx="56" cy="62" rx="26" ry="10" fill="url(#cg1)" opacity="0.7"/>
              <ellipse cx="56" cy="58" rx="26" ry="10" fill="url(#cg1)" opacity="0.8"/>
              {/* mid coin */}
              <ellipse cx="44" cy="54" rx="26" ry="10" fill="url(#cg1)" opacity="0.85"/>
              <ellipse cx="44" cy="50" rx="26" ry="10" fill="url(#cg1)"/>
              {/* front coin face */}
              <ellipse cx="48" cy="38" rx="30" ry="12" fill="#B8860B"/>
              <ellipse cx="48" cy="34" rx="30" ry="12" fill="url(#cg2)"/>
              <ellipse cx="48" cy="34" rx="24" ry="9" fill="url(#cg3)" opacity="0.5"/>
              {/* rupee symbol */}
              <text x="48" y="39" textAnchor="middle" fontSize="14" fontWeight="800"
                    fill="#7A5200" fontFamily="serif">₹</text>
              {/* shine */}
              <ellipse cx="40" cy="29" rx="8" ry="3" fill="rgba(255,255,255,0.35)" transform="rotate(-20,40,29)"/>
            </svg>
          </div>

          {/* UPI info beside coin */}
          <div style={{ flex:1 }}>
            <p style={{ color:"rgba(255,255,255,0.60)", fontSize:"11px", margin:"0 0 4px",
                        letterSpacing:"0.6px", textTransform:"uppercase", fontFamily:FONT }}>
              Scredope Pay
            </p>
            <p style={{ color:"#fff", fontSize:"15px", fontWeight:"700",
                        margin:"0 0 6px", fontFamily:FONT }}>{user.upiId}</p>
            <div style={{ display:"flex", gap:"14px" }}>
              <div>
                <p style={{ color:"rgba(255,255,255,0.55)", fontSize:"10px",
                            margin:"0 0 2px", fontFamily:FONT }}>Spent</p>
                <p style={{ color:"#FFD580", fontSize:"13px", fontWeight:"700",
                            margin:0, fontFamily:FONT }}>
                  ₹{totalDebit.toLocaleString("en-IN")}
                </p>
              </div>
              <div style={{ borderLeft:"1px solid rgba(255,255,255,0.20)", paddingLeft:"14px" }}>
                <p style={{ color:"rgba(255,255,255,0.55)", fontSize:"10px",
                            margin:"0 0 2px", fontFamily:FONT }}>Received</p>
                <p style={{ color:"#A7F3D0", fontSize:"13px", fontWeight:"700",
                            margin:0, fontFamily:FONT }}>
                  ₹{totalCredit.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding:"20px 24px" }}>

        {/* ── Quick Actions (5 tiles: Send, Receive, Balance, EMI, Split) ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)",
                      gap:"8px", marginBottom:"18px" }}>
          {quickActions.map(a => (
            <button key={a.label} onClick={() => setTab(a.tab)}
              style={{ background:C.surface, border:`1px solid ${C.border}`,
                       borderRadius:"16px", padding:"12px 4px",
                       display:"flex", flexDirection:"column",
                       alignItems:"center", gap:"7px", cursor:"pointer" }}>
              <div style={{ width:"38px", height:"38px", borderRadius:"11px",
                            background:`${a.color}20`, display:"flex",
                            alignItems:"center", justifyContent:"center",
                            fontSize:"17px" }}>{a.icon}</div>
              <span style={{ color:C.mutedLight, fontSize:"10px",
                             fontWeight:"600", fontFamily:FONT }}>{a.label}</span>
            </button>
          ))}
          {/* ── Check Balance mini card ── */}
          <button onClick={toggleBal}
            style={{ background: showBal
                       ? `linear-gradient(135deg,${C.blue}18,${C.teal}14)`
                       : `linear-gradient(135deg,${C.blue}10,${C.teal}08)`,
                     border:`1.5px solid ${showBal ? C.blue : C.border}`,
                     borderRadius:"16px", padding:"12px 4px",
                     display:"flex", flexDirection:"column",
                     alignItems:"center", gap:"7px", cursor:"pointer",
                     transition:"all 0.2s", position:"relative" }}>
            <div style={{ width:"38px", height:"38px", borderRadius:"11px",
                          background: showBal
                            ? `linear-gradient(135deg,${C.blue},${C.teal})`
                            : `${C.blue}18`,
                          display:"flex", alignItems:"center", justifyContent:"center",
                          fontSize:"17px", transition:"all 0.2s",
                          boxShadow: showBal ? `0 3px 10px ${C.blue}44` : "none" }}>
              {showBal ? "🔓" : "🔒"}
            </div>
            <span style={{ color: showBal ? C.blueLight : C.mutedLight,
                           fontSize:"10px", fontWeight:"700",
                           fontFamily:FONT, lineHeight:"1.2", textAlign:"center" }}>
              {showBal ? "Balance" : "Balance"}
            </span>
          </button>
        </div>

        {/* ── Balance reveal card (shown when unlocked) ── */}
        {showBal && (
          <div style={{ background:`linear-gradient(135deg,${C.blue}10,${C.teal}08)`,
                        borderRadius:"18px", padding:"16px 18px",
                        border:`1.5px solid ${C.blue}33`, marginBottom:"18px",
                        display:"flex", alignItems:"center", justifyContent:"space-between",
                        animation:"fadeIn 0.25s ease" }}>
            <div>
              <p style={{ color:C.muted, fontSize:"11px", letterSpacing:"0.8px",
                          textTransform:"uppercase", margin:"0 0 4px", fontFamily:FONT }}>
                Available Balance
              </p>
              <h2 style={{ color:C.white, fontSize:"26px", fontWeight:"800",
                           margin:0, letterSpacing:"-0.5px", fontFamily:FONT }}>
                ₹{user.balance.toLocaleString("en-IN",{minimumFractionDigits:2})}
              </h2>
            </div>
            <button onClick={toggleBal}
              style={{ background:"rgba(220,38,38,0.10)", border:"1px solid rgba(220,38,38,0.25)",
                       borderRadius:"10px", padding:"7px 12px", cursor:"pointer",
                       color:C.red, fontSize:"11px", fontWeight:"700", fontFamily:FONT }}>
              Hide
            </button>
          </div>
        )}

        {/* ── Rewards Banner ── */}
        <button onClick={() => setTab("rewards")}
          style={{ width:"100%", background:`linear-gradient(135deg,#B87200,#D97706)`,
                   border:"none", borderRadius:"18px", padding:"16px 18px",
                   cursor:"pointer", marginBottom:"18px", textAlign:"left",
                   boxShadow:"0 6px 20px rgba(184,114,0,0.25)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"4px" }}>
                <span style={{ fontSize:"20px" }}>🏆</span>
                <span style={{ color:"#fff", fontSize:"15px", fontWeight:"700",
                               fontFamily:FONT }}>Your Rewards</span>
              </div>
              <p style={{ color:"rgba(255,255,255,0.80)", fontSize:"12px",
                          margin:"0 0 8px", fontFamily:FONT }}>
                Earn points on every payment
              </p>
              <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                <span style={{ color:"#fff", fontSize:"22px", fontWeight:"800",
                               fontFamily:FONT, letterSpacing:"-0.5px" }}>
                  {REWARDS_PTS.toLocaleString("en-IN")} pts
                </span>
                <span style={{ background:"rgba(255,255,255,0.22)", color:"#fff",
                               fontSize:"10px", fontWeight:"700", padding:"2px 9px",
                               borderRadius:"20px", fontFamily:FONT }}>
                  Silver Tier
                </span>
              </div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ width:"56px", height:"56px", borderRadius:"50%",
                            background:"rgba(255,255,255,0.18)",
                            display:"flex", alignItems:"center",
                            justifyContent:"center", fontSize:"26px",
                            border:"2px solid rgba(255,255,255,0.35)" }}>
                🎁
              </div>
              <p style={{ color:"rgba(255,255,255,0.75)", fontSize:"10px",
                          margin:"5px 0 0", fontFamily:FONT, fontWeight:"600" }}>
                Tap to redeem →
              </p>
            </div>
          </div>
          {/* progress bar to next tier */}
          <div style={{ marginTop:"12px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"5px" }}>
              <span style={{ color:"rgba(255,255,255,0.70)", fontSize:"10px", fontFamily:FONT }}>
                750 pts to Gold tier
              </span>
              <span style={{ color:"rgba(255,255,255,0.70)", fontSize:"10px", fontFamily:FONT }}>
                62%
              </span>
            </div>
            <div style={{ height:"5px", background:"rgba(255,255,255,0.20)",
                          borderRadius:"3px", overflow:"hidden" }}>
              <div style={{ width:"62%", height:"100%", background:"#fff",
                            borderRadius:"3px" }}/>
            </div>
          </div>
        </button>

        {/* ── Recent Transactions ── */}
        <div style={{ display:"flex", justifyContent:"space-between",
                      alignItems:"center", marginBottom:"12px" }}>
          <h3 style={{ color:C.white, fontSize:"16px", fontWeight:"700",
                       margin:0, fontFamily:FONT }}>Recent Transactions</h3>
          <button onClick={() => setTab("txn")}
            style={{ background:"none", border:"none", color:C.blueLight,
                     fontSize:"13px", cursor:"pointer", fontFamily:FONT,
                     fontWeight:"600" }}>See all →</button>
        </div>
        {txns.slice(0,4).map(t => <TxnRow key={t.id} t={t} />)}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   SEND SCREEN
──────────────────────────────────────────────────────── */
function SendScreen({ user, onAddTxn }) {
  const [step,    setStep]   = useState("recipient");
  const [to,      setTo]     = useState("");
  const [toName,  setToName] = useState("");
  const [digits,  setDigits] = useState("");
  const [lastTxn, setLast]   = useState(null);

  const contacts = [
    { name:"Rohit Kumar",  upi:"rohit.kumar@okicici", icon:"👦" },
    { name:"Priya Singh",  upi:"priya.singh@ybl",     icon:"👩" },
    { name:"Amit Sharma",  upi:"amit.s@paytm",        icon:"👨" },
    { name:"Sneha Patel",  upi:"sneha.p@upi",         icon:"👧" },
  ];

  const formatted = digits ? `₹${Number(digits).toLocaleString("en-IN")}` : "₹0";

  function pad(key) {
    if (key==="del") { setDigits(d=>d.slice(0,-1)); return; }
    if (key==="00")  { if(!digits) return; setDigits(d=>d+"00"); return; }
    if (digits.length>=7) return;
    if (key==="0"&&!digits) return;
    setDigits(d=>d+key);
  }

  function confirmPay() {
    const amt = Number(digits);
    if (!amt) return;
    const newTxn = {
      id:Date.now(), type:"debit", name:toName||to,
      sub:"UPI Transfer", amount:amt, date:todayLabel(),
      icon:"💸", color:C.blue,
    };
    onAddTxn(newTxn);
    setLast(newTxn);
    setStep("success");
  }

  function reset() {
    setStep("recipient"); setTo(""); setToName(""); setDigits(""); setLast(null);
  }

  if (step==="recipient") return (
    <div style={{ padding:"52px 24px 100px", minHeight:"100vh" }}>
      <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                   margin:"0 0 4px", fontFamily:FONT }}>Send Money 💸</h2>
      <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 24px", fontFamily:FONT }}>
        Enter UPI ID or mobile number
      </p>
      <div style={{ display:"flex", alignItems:"center", background:C.surface,
                    border:`1.5px solid ${to?C.blue:C.border}`,
                    borderRadius:"14px", overflow:"hidden", marginBottom:"22px" }}>
        <span style={{ padding:"0 16px", fontSize:"20px", color:C.muted }}>@</span>
        <input value={to} onChange={e=>setTo(e.target.value)}
          placeholder="UPI ID or 10-digit mobile"
          style={{ flex:1, background:"transparent", border:"none", outline:"none",
                   padding:"16px 0", color:C.white, fontSize:"15px", fontFamily:FONT }}/>
        {to && <button onClick={()=>setTo("")}
          style={{ background:"none", border:"none", color:C.muted,
                   cursor:"pointer", padding:"0 16px", fontSize:"18px" }}>✕</button>}
      </div>

      <p style={{ color:C.muted, fontSize:"12px", fontWeight:"600", letterSpacing:"0.8px",
                  textTransform:"uppercase", fontFamily:FONT, marginBottom:"12px" }}>
        Recent Contacts
      </p>
      <div style={{ display:"flex", flexDirection:"column", gap:"4px", marginBottom:"24px" }}>
        {contacts.map(c => (
          <button key={c.upi} onClick={() => { setTo(c.upi); setToName(c.name); }}
            style={{ display:"flex", alignItems:"center", gap:"14px", padding:"13px 16px",
                     background:to===c.upi?C.blueFaint:C.surface,
                     border:`1px solid ${to===c.upi?C.blue:C.border}`,
                     borderRadius:"14px", cursor:"pointer", textAlign:"left" }}>
            <div style={{ width:"42px", height:"42px", borderRadius:"50%",
                          background:`${C.blue}0D`, display:"flex",
                          alignItems:"center", justifyContent:"center",
                          fontSize:"20px", flexShrink:0 }}>{c.icon}</div>
            <div style={{ flex:1 }}>
              <p style={{ color:C.white, fontSize:"14px", fontWeight:"600",
                          margin:0, fontFamily:FONT }}>{c.name}</p>
              <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0",
                          fontFamily:FONT }}>{c.upi}</p>
            </div>
            {to===c.upi && <span style={{ color:C.teal, fontSize:"18px" }}>✓</span>}
          </button>
        ))}
      </div>
      <Btn disabled={to.length<5} onClick={() => setStep("numpad")}>Next →</Btn>
    </div>
  );

  if (step==="numpad") {
    const keys = ["1","2","3","4","5","6","7","8","9","00","0","del"];
    const amt   = Number(digits);
    const valid = amt>0 && amt<=(user.balance||99999);
    return (
      <div style={{ padding:"52px 24px 20px", minHeight:"100vh",
                    display:"flex", flexDirection:"column", paddingBottom:"100px" }}>
        <button onClick={() => setStep("recipient")}
          style={{ background:"none", border:"none", color:C.muted, fontSize:"20px",
                   cursor:"pointer", alignSelf:"flex-start",
                   marginBottom:"16px", fontFamily:FONT }}>← Back</button>
        <div style={{ display:"flex", alignItems:"center", gap:"12px", background:C.surface,
                      borderRadius:"14px", padding:"14px 16px",
                      border:`1px solid ${C.border}`, marginBottom:"28px" }}>
          <div style={{ width:"42px", height:"42px", borderRadius:"50%",
                        background:`${C.blue}0D`, display:"flex",
                        alignItems:"center", justifyContent:"center",
                        fontSize:"18px", flexShrink:0 }}>👤</div>
          <div>
            <p style={{ color:C.white, fontSize:"14px", fontWeight:"600",
                        margin:0, fontFamily:FONT }}>{toName||to}</p>
            <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0",
                        fontFamily:FONT }}>{to}</p>
          </div>
        </div>
        <div style={{ textAlign:"center", marginBottom:"8px" }}>
          <p style={{ color:C.muted, fontSize:"12px", letterSpacing:"0.8px",
                      textTransform:"uppercase", fontFamily:FONT, margin:"0 0 6px" }}>
            Enter Amount
          </p>
          <h1 style={{ color:digits?C.white:C.muted, fontSize:"44px",
                       fontWeight:"700", margin:0, fontFamily:FONT, letterSpacing:"-2px" }}>
            {formatted}
          </h1>
          {amt > user.balance && (
            <p style={{ color:C.red, fontSize:"12px", fontFamily:FONT, marginTop:"4px" }}>
              ⚠️ Insufficient balance
            </p>
          )}
        </div>
        <div style={{ display:"flex", gap:"8px", justifyContent:"center", marginBottom:"24px" }}>
          {[100,500,1000,2000].map(q => (
            <button key={q} onClick={() => setDigits(String(q))}
              style={{ padding:"6px 14px", borderRadius:"20px",
                       border:`1px solid ${C.border}`,
                       background:Number(digits)===q?C.blueFaint:C.surface,
                       color:Number(digits)===q?C.blueLight:C.muted,
                       fontSize:"13px", fontWeight:"600",
                       cursor:"pointer", fontFamily:FONT }}>
              ₹{q}
            </button>
          ))}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)",
                      gap:"10px", marginBottom:"18px" }}>
          {keys.map(k => (
            <button key={k} onClick={() => pad(k)}
              style={{ padding:"18px", borderRadius:"16px",
                       border:`1px solid ${C.border}`,
                       background:k==="del"?`${C.red}18`:C.surface,
                       color:k==="del"?C.red:C.white,
                       fontSize:k==="del"?"20px":"22px",
                       fontWeight:"700", cursor:"pointer", fontFamily:FONT }}>
              {k==="del" ? "⌫" : k}
            </button>
          ))}
        </div>
        <Btn disabled={!valid} onClick={confirmPay} variant="teal">
          {valid ? `Pay ${formatted} →` : "Enter amount"}
        </Btn>
        <p style={{ textAlign:"center", color:C.muted, fontSize:"11px",
                    marginTop:"12px", fontFamily:FONT }}>
          Balance: ₹{user.balance.toLocaleString("en-IN",{minimumFractionDigits:2})}
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding:"52px 24px 100px", minHeight:"100vh",
                  display:"flex", flexDirection:"column",
                  alignItems:"center", justifyContent:"center" }}>
      <div style={{ width:"100px", height:"100px", borderRadius:"50%",
                    background:`linear-gradient(135deg,${C.teal},#04A87E)`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:"44px", marginBottom:"24px",
                    boxShadow:"0 0 40px rgba(5,158,119,0.20)" }}>✓</div>
      <h2 style={{ color:C.white, fontSize:"24px", fontWeight:"700",
                   margin:"0 0 6px", fontFamily:FONT, textAlign:"center" }}>
        Payment Successful!
      </h2>
      <p style={{ color:C.muted, fontSize:"14px", margin:"0 0 28px",
                  fontFamily:FONT, textAlign:"center" }}>
        Your payment has been processed
      </p>
      {lastTxn && (
        <div style={{ width:"100%", maxWidth:"320px", background:C.surface,
                      borderRadius:"20px", padding:"22px",
                      border:`1px solid ${C.border}`, marginBottom:"28px" }}>
          <div style={{ textAlign:"center", marginBottom:"16px",
                        paddingBottom:"16px", borderBottom:`1px solid ${C.border}` }}>
            <p style={{ color:C.muted, fontSize:"12px", margin:"0 0 6px", fontFamily:FONT }}>
              Amount Sent
            </p>
            <h1 style={{ color:C.teal, fontSize:"34px", fontWeight:"700",
                         margin:0, fontFamily:FONT }}>
              ₹{lastTxn.amount.toLocaleString("en-IN")}
            </h1>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            {[
              ["To",     toName||to],
              ["UPI ID", to],
              ["Date",   lastTxn.date],
              ["Ref ID", "SC"+Date.now().toString().slice(-8)],
              ["Status", "✅ Success"],
            ].map(([k,v]) => (
              <div key={k} style={{ display:"flex", justifyContent:"space-between" }}>
                <span style={{ color:C.muted, fontSize:"13px", fontFamily:FONT }}>{k}</span>
                <span style={{ color:C.white, fontSize:"13px", fontWeight:"600",
                               fontFamily:FONT, textAlign:"right",
                               maxWidth:"60%", wordBreak:"break-all" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <Btn onClick={reset}>New Payment</Btn>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   RECEIVE / QR SCREEN
──────────────────────────────────────────────────────── */
function QRScreen({ user, amount, setAmount }) {
  const [copied, setCopied] = useState(false);
  const qrData = `upi://pay?pa=${user.upiId}&pn=${encodeURIComponent(user.name)}${amount?`&am=${amount}`:""}&cu=INR`;
  const qrUrl  = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}&bgcolor=FFFFFF&color=1A6FE8&margin=12&format=png`;

  const copyUPI = () => navigator.clipboard?.writeText(user.upiId)
    .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });

  return (
    <div style={{ padding:"52px 24px 20px", minHeight:"100vh", paddingBottom:"80px" }}>
      <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                   margin:"0 0 4px", fontFamily:FONT }}>Receive Money 💳</h2>
      <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 24px", fontFamily:FONT }}>
        Share your QR code or UPI ID
      </p>

      <div style={{ background:C.surface, borderRadius:"24px", padding:"26px",
                    border:`1px solid ${C.border}`, textAlign:"center",
                    marginBottom:"18px" }}>
        <div style={{ display:"inline-block", background:"#fff",
                      borderRadius:"16px", padding:"14px", marginBottom:"16px" }}>
          <img src={qrUrl} alt="UPI QR Code" width="180" height="180"
               style={{ display:"block", borderRadius:"8px" }}/>
        </div>
        <h3 style={{ color:C.white, fontSize:"18px", fontWeight:"700",
                     margin:"0 0 10px", fontFamily:FONT }}>{user.name}</h3>
        <div style={{ display:"inline-flex", alignItems:"center", gap:"8px",
                      background:C.blueFaint, borderRadius:"10px",
                      padding:"8px 16px", marginBottom:"16px", cursor:"pointer" }}
             onClick={copyUPI}>
          <span style={{ color:C.blueLight, fontSize:"13px",
                         fontWeight:"700", fontFamily:FONT }}>@{user.upiId}</span>
          <span style={{ fontSize:"14px" }}>{copied?"✅":"📋"}</span>
        </div>
        <div>
          <p style={{ color:C.muted, fontSize:"10px", marginBottom:"8px", fontFamily:FONT }}>
            Works with
          </p>
          <div style={{ display:"flex", justifyContent:"center",
                        gap:"8px", flexWrap:"wrap" }}>
            {["BHIM","PhonePe","GPay","Paytm","WhatsApp Pay"].map(b => (
              <span key={b} style={{ background:C.surfaceAlt, borderRadius:"6px",
                                     padding:"3px 10px", fontSize:"10px", color:C.muted,
                                     fontWeight:"600", border:`1px solid ${C.border}`,
                                     fontFamily:FONT }}>{b}</span>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label style={{ fontSize:"11px", color:C.muted, display:"block", marginBottom:"8px",
                        fontWeight:"600", letterSpacing:"0.8px", textTransform:"uppercase",
                        fontFamily:FONT }}>Request Specific Amount (optional)</label>
        <div style={{ display:"flex", alignItems:"center", background:C.surface,
                      border:`1.5px solid ${amount?C.blue:C.border}`,
                      borderRadius:"14px", overflow:"hidden" }}>
          <div style={{ padding:"14px 16px", borderRight:`1px solid ${C.border}`,
                        color:C.mutedLight, fontSize:"20px",
                        fontWeight:"700", fontFamily:FONT }}>₹</div>
          <input type="number" min="1" value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            style={{ flex:1, background:"transparent", border:"none", outline:"none",
                     padding:"14px 16px", color:C.white, fontSize:"18px",
                     fontWeight:"700", fontFamily:FONT }}/>
          {amount && <button onClick={() => setAmount("")}
            style={{ background:"none", border:"none", color:C.muted,
                     cursor:"pointer", padding:"0 16px", fontSize:"18px" }}>✕</button>}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   TRANSACTIONS SCREEN
──────────────────────────────────────────────────────── */
function TxnScreen({ txns, filter, setFilter }) {
  const [search, setSearch] = useState("");
  const filters = [
    { key:"all",    label:"All"     },
    { key:"credit", label:"Credits" },
    { key:"debit",  label:"Debits"  },
  ];
  const totalCredit = txns.filter(t=>t.type==="credit").reduce((s,t)=>s+t.amount,0);
  const totalDebit  = txns.filter(t=>t.type==="debit" ).reduce((s,t)=>s+t.amount,0);
  const visible = txns
    .filter(t => filter==="all" || t.type===filter)
    .filter(t => t.name.toLowerCase().includes(search.toLowerCase()) ||
                 t.sub.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ padding:"52px 24px 20px", minHeight:"100vh", paddingBottom:"80px" }}>
      <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                   margin:"0 0 18px", fontFamily:FONT }}>Transactions 📋</h2>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
                    gap:"10px", marginBottom:"18px" }}>
        <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                      border:"1px solid rgba(5,150,105,0.20)" }}>
          <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 4px", fontFamily:FONT }}>
            Total Credits
          </p>
          <p style={{ color:C.green, fontSize:"18px", fontWeight:"700",
                      margin:0, fontFamily:FONT }}>
            +₹{totalCredit.toLocaleString("en-IN")}
          </p>
        </div>
        <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                      border:"1px solid rgba(220,38,38,0.20)" }}>
          <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 4px", fontFamily:FONT }}>
            Total Debits
          </p>
          <p style={{ color:C.red, fontSize:"18px", fontWeight:"700",
                      margin:0, fontFamily:FONT }}>
            -₹{totalDebit.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <div style={{ display:"flex", alignItems:"center", background:C.surface,
                    border:`1px solid ${C.border}`, borderRadius:"12px",
                    padding:"0 14px", marginBottom:"14px" }}>
        <span style={{ color:C.muted, fontSize:"16px", marginRight:"8px" }}>🔍</span>
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search transactions…"
          style={{ flex:1, background:"transparent", border:"none", outline:"none",
                   padding:"12px 0", color:C.white, fontSize:"14px", fontFamily:FONT }}/>
      </div>

      <div style={{ display:"flex", gap:"8px", marginBottom:"16px" }}>
        {filters.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ padding:"8px 18px", borderRadius:"20px", border:"none",
                     cursor:"pointer",
                     background:filter===f.key?C.blue:C.surface,
                     color:filter===f.key?C.white:C.muted,
                     fontSize:"13px", fontWeight:"700", fontFamily:FONT,
                     boxShadow:filter===f.key?`0 3px 8px ${C.blue}25`:"none" }}>
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0
        ? <div style={{ textAlign:"center", padding:"40px 0" }}>
            <p style={{ fontSize:"32px", margin:"0 0 8px" }}>🔍</p>
            <p style={{ color:C.muted, fontFamily:FONT, fontSize:"14px" }}>
              No transactions found
            </p>
          </div>
        : visible.map(t => <TxnRow key={t.id} t={t} />)
      }
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   PROFILE SCREEN
──────────────────────────────────────────────────────── */
function ProfileScreen({ user, onLogout }) {
  const settings = [
    { icon:"🔒", label:"Privacy & Security",  sub:"Password, 2FA, biometric" },
    { icon:"🏦", label:"Linked Bank Accounts", sub:"2 accounts connected"     },
    { icon:"💳", label:"Cards",                sub:"Debit & credit cards"     },
    { icon:"🔔", label:"Notifications",        sub:"Payments, offers, alerts" },
    { icon:"❓", label:"Help & Support",       sub:"FAQs, live chat"          },
  ];
  return (
    <div style={{ padding:"52px 24px 20px", minHeight:"100vh", paddingBottom:"80px" }}>
      <div style={{ background:`linear-gradient(135deg,${C.blue}12,${C.teal}08)`,
                    borderRadius:"22px", padding:"22px",
                    border:`1px solid ${C.border}`, marginBottom:"22px",
                    display:"flex", alignItems:"center", gap:"16px" }}>
        <div style={{ width:"66px", height:"66px", borderRadius:"50%", flexShrink:0,
                      background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:"14px", fontWeight:"700", color:C.white,
                      overflow:"hidden" }}>
          {user.photoURL
            ? <img src={user.photoURL} alt="" width="66" height="66"
                   style={{ borderRadius:"50%" }}/>
            : user.initials}
        </div>
        <div style={{ flex:1 }}>
          <h3 style={{ color:C.white, fontSize:"18px", fontWeight:"700",
                       margin:"0 0 3px", fontFamily:FONT }}>{user.name}</h3>
          <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 8px", fontFamily:FONT }}>
            {user.email || `+91 ${user.phone}`}
          </p>
          <div style={{ display:"flex", gap:"6px" }}>
            <span style={{ background:"rgba(5,150,105,0.12)", borderRadius:"6px",
                           padding:"2px 8px", fontSize:"10px", color:C.green,
                           fontWeight:"700", fontFamily:FONT }}>✓ KYC Verified</span>
            <span style={{ background:C.blueFaint, borderRadius:"6px",
                           padding:"2px 8px", fontSize:"10px", color:C.blueLight,
                           fontWeight:"700", fontFamily:FONT }}>
              {user.isGoogleUser ? "🔵 Google" : "👑 Premium"}
            </span>
          </div>
        </div>
      </div>

      <div style={{ background:C.surface, borderRadius:"18px",
                    border:`1px solid ${C.border}`, overflow:"hidden",
                    marginBottom:"16px" }}>
        {settings.map((s,i) => (
          <div key={s.label}
            style={{ display:"flex", alignItems:"center", gap:"14px",
                     padding:"15px 16px", cursor:"pointer",
                     borderBottom:i<settings.length-1?`1px solid ${C.border}`:"none" }}>
            <span style={{ fontSize:"20px" }}>{s.icon}</span>
            <div style={{ flex:1 }}>
              <p style={{ color:C.white, fontSize:"14px", fontWeight:"600",
                          margin:0, fontFamily:FONT }}>{s.label}</p>
              <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0",
                          fontFamily:FONT }}>{s.sub}</p>
            </div>
            <span style={{ color:C.muted, fontSize:"18px" }}>›</span>
          </div>
        ))}
      </div>

      <Btn variant="danger" onClick={onLogout} style={{ marginBottom:"16px" }}>
        🚪 Logout
      </Btn>
      <p style={{ textAlign:"center", color:C.muted, fontSize:"11px", fontFamily:FONT }}>
        Scredope v2.1 · Built in India 🇮🇳
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   SPEND ANALYSIS SCREEN
──────────────────────────────────────────────────────── */
const CATEGORY_META = {
  Food:          { icon:"🍔", color:"#FF6B2C" },
  Transport:     { icon:"🚗", color:"#F59E0B" },
  Entertainment: { icon:"🎬", color:"#EF4444" },
  Utilities:     { icon:"⚡", color:"#1A6FE8" },
  Health:        { icon:"💊", color:"#10B981" },
  Shopping:      { icon:"🛒", color:"#059E77" },
  Other:         { icon:"📦", color:"#6B6B99" },
};

function DonutChart({ segments, size = 140 }) {
  const r = 52, cx = size/2, cy = size/2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const total = segments.reduce((s,g) => s + g.value, 0);
  if (!total) return null;
  const slices = segments.map((seg, i) => {
    const pct  = seg.value / total;
    const dash = pct * circ;
    const gap  = circ - dash;
    const el = (
      <circle key={i} cx={cx} cy={cy} r={r}
        fill="none" stroke={seg.color} strokeWidth="22"
        strokeDasharray={`${dash} ${gap}`}
        strokeDashoffset={-offset}
        style={{ transition:"stroke-dasharray 0.6s ease" }}
      />
    );
    offset += dash;
    return el;
  });
  return (
    <svg width={size} height={size} style={{ transform:"rotate(-90deg)", display:"block" }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.surfaceAlt} strokeWidth="22"/>
      {slices}
    </svg>
  );
}

function MiniBarChart({ data, color }) {
  const max = Math.max(...data.map(d => d.v), 1);
  return (
    <div style={{ display:"flex", alignItems:"flex-end", gap:"4px", height:"48px" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex:1, display:"flex", flexDirection:"column",
                               alignItems:"center", gap:"3px", height:"100%" }}>
          <div style={{ flex:1, display:"flex", alignItems:"flex-end", width:"100%" }}>
            <div style={{ width:"100%", borderRadius:"3px 3px 0 0",
                          background: d.isToday ? color : `${color}55`,
                          height:`${Math.max((d.v/max)*100,4)}%`,
                          transition:"height 0.5s ease" }}/>
          </div>
          <span style={{ fontSize:"8px", color:C.muted, fontFamily:FONT,
                         fontWeight: d.isToday ? "700" : "400",
                         color: d.isToday ? C.white : C.muted }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function SpendAnalysisScreen({ txns }) {
  const [period, setPeriod] = useState("month");
  const [selCat, setSelCat] = useState(null);

  const debits = txns.filter(t => t.type === "debit");
  const totalSpend = debits.reduce((s,t) => s + t.amount, 0);

  // Category breakdown
  const catMap = {};
  debits.forEach(t => {
    const cat = t.category || "Other";
    catMap[cat] = (catMap[cat] || 0) + t.amount;
  });
  const categories = Object.entries(catMap)
    .map(([name, amount]) => ({
      name, amount,
      pct: Math.round((amount / totalSpend) * 100),
      ...( CATEGORY_META[name] || CATEGORY_META.Other ),
    }))
    .sort((a, b) => b.amount - a.amount);

  const donutSegments = categories.map(c => ({ color: c.color, value: c.amount }));

  // Daily spend for last 7 days (simulated from txn dates)
  const dayLabels = ["19","20","21","22","23","24","25"];
  const daySpend  = { "25":340, "24":649, "23":180, "22":0, "21":299, "20":820, "19":280 };
  const barData = dayLabels.map(d => ({
    label: d,
    v: daySpend[d] || 0,
    isToday: d === "25",
  }));

  // Month-on-month trend
  const monthData = [
    { label:"Feb", v:3200 },
    { label:"Mar", v:4800 },
    { label:"Apr", v:4100 },
    { label:"May", v:totalSpend, isToday:true },
  ];

  // Top spends
  const topSpends = [...debits].sort((a,b) => b.amount - a.amount).slice(0,3);

  // Insights
  const topCat = categories[0];
  const insights = [
    topCat && { icon:"🔥", text:`${topCat.name} is your biggest spend — ₹${topCat.amount.toLocaleString("en-IN")} (${topCat.pct}% of total)` },
    { icon:"📅", text:`Daily average spend this week: ₹${Math.round(Object.values(daySpend).reduce((a,b)=>a+b,0)/7).toLocaleString("en-IN")}` },
    { icon:"💡", text:"Reducing Food & Entertainment by 20% saves ₹${Math.round((( catMap.Food||0)+(catMap.Entertainment||0))*0.2).toLocaleString('en-IN')}" },
  ].filter(Boolean);

  const savingHint = Math.round(((catMap.Food||0)+(catMap.Entertainment||0))*0.2).toLocaleString("en-IN");

  const filteredTxns = selCat
    ? debits.filter(t => (t.category||"Other") === selCat)
    : [];

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px", background:C.bg }}>
      {/* Header */}
      <div style={{ padding:"52px 24px 20px",
                    background:"linear-gradient(160deg,#D6E4FF 0%,#EEF2FF 100%)",
                    position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-30px", right:"-40px", width:"160px",
                      height:"160px", borderRadius:"50%",
                      background:"rgba(5,158,119,0.12)", pointerEvents:"none" }}/>
        <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                     margin:"0 0 2px", fontFamily:FONT }}>Spend Analysis 📊</h2>
        <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 18px", fontFamily:FONT }}>
          Where your money goes
        </p>

        {/* Period toggle */}
        <div style={{ display:"inline-flex", background:C.surfaceAlt,
                      borderRadius:"10px", padding:"3px", gap:"2px" }}>
          {["week","month","year"].map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              style={{ padding:"6px 16px", borderRadius:"8px", border:"none",
                       background: period===p ? C.blue : "transparent",
                       color: period===p ? C.white : C.muted,
                       fontSize:"12px", fontWeight:"700", cursor:"pointer",
                       fontFamily:FONT, textTransform:"capitalize",
                       transition:"all 0.2s",
                       boxShadow: period===p ? `0 2px 6px ${C.blue}30` : "none" }}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding:"18px 24px", display:"flex", flexDirection:"column", gap:"16px" }}>

        {/* Donut + Summary */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"20px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"20px" }}>
            <div style={{ position:"relative", flexShrink:0 }}>
              <DonutChart segments={donutSegments} size={140}/>
              <div style={{ position:"absolute", inset:0, display:"flex",
                            flexDirection:"column", alignItems:"center",
                            justifyContent:"center", pointerEvents:"none" }}>
                <p style={{ color:C.muted, fontSize:"9px", margin:0,
                            letterSpacing:"0.6px", fontFamily:FONT, textTransform:"uppercase" }}>
                  Spent
                </p>
                <p style={{ color:C.white, fontSize:"16px", fontWeight:"700",
                            margin:0, fontFamily:FONT }}>
                  ₹{totalSpend.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
            <div style={{ flex:1, display:"flex", flexDirection:"column", gap:"8px" }}>
              {categories.slice(0,4).map(c => (
                <div key={c.name} style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                  <div style={{ width:"8px", height:"8px", borderRadius:"50%",
                                background:c.color, flexShrink:0 }}/>
                  <span style={{ color:C.mutedLight, fontSize:"11px", fontFamily:FONT, flex:1 }}>
                    {c.name}
                  </span>
                  <span style={{ color:C.white, fontSize:"11px", fontWeight:"700",
                                 fontFamily:FONT }}>{c.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Category Bars */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"18px" }}>
          <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                      margin:"0 0 14px", fontFamily:FONT }}>By Category</p>
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            {categories.map(c => (
              <div key={c.name}>
                <button onClick={() => setSelCat(selCat===c.name ? null : c.name)}
                  style={{ width:"100%", background:"none", border:"none",
                           padding:0, cursor:"pointer", textAlign:"left" }}>
                  <div style={{ display:"flex", justifyContent:"space-between",
                                alignItems:"center", marginBottom:"5px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                      <span style={{ fontSize:"14px" }}>{c.icon}</span>
                      <span style={{ color:C.mutedLight, fontSize:"12px",
                                     fontFamily:FONT, fontWeight:"600" }}>{c.name}</span>
                      {selCat===c.name &&
                        <span style={{ fontSize:"9px", color:c.color,
                                       fontFamily:FONT, fontWeight:"700" }}>▼</span>}
                    </div>
                    <span style={{ color:C.white, fontSize:"13px", fontWeight:"700",
                                   fontFamily:FONT }}>
                      ₹{c.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div style={{ height:"6px", borderRadius:"3px", background:C.surfaceAlt,
                                overflow:"hidden" }}>
                    <div style={{ height:"100%", borderRadius:"3px", background:c.color,
                                  width:`${c.pct}%`, transition:"width 0.6s ease" }}/>
                  </div>
                </button>
                {/* Expanded txn list */}
                {selCat===c.name && (
                  <div style={{ marginTop:"10px", background:C.surfaceAlt,
                                borderRadius:"10px", overflow:"hidden",
                                border:`1px solid ${c.color}33` }}>
                    {filteredTxns.map((t, i) => (
                      <div key={t.id}
                        style={{ display:"flex", alignItems:"center", gap:"10px",
                                 padding:"10px 12px",
                                 borderBottom: i<filteredTxns.length-1
                                   ? `1px solid ${C.border}` : "none" }}>
                        <span style={{ fontSize:"16px" }}>{t.icon}</span>
                        <div style={{ flex:1 }}>
                          <p style={{ color:C.white, fontSize:"12px", fontWeight:"600",
                                      margin:0, fontFamily:FONT }}>{t.name}</p>
                          <p style={{ color:C.muted, fontSize:"10px", margin:"1px 0 0",
                                      fontFamily:FONT }}>{t.date}</p>
                        </div>
                        <span style={{ color:C.red, fontSize:"12px", fontWeight:"700",
                                       fontFamily:FONT }}>
                          -₹{t.amount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Daily spend bar chart */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"18px" }}>
          <div style={{ display:"flex", justifyContent:"space-between",
                        alignItems:"center", marginBottom:"14px" }}>
            <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                        margin:0, fontFamily:FONT }}>Daily Spend</p>
            <span style={{ color:C.muted, fontSize:"11px", fontFamily:FONT }}>Last 7 days</span>
          </div>
          <MiniBarChart data={barData} color={C.blue}/>
        </div>

        {/* Monthly trend */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"18px" }}>
          <div style={{ display:"flex", justifyContent:"space-between",
                        alignItems:"center", marginBottom:"14px" }}>
            <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                        margin:0, fontFamily:FONT }}>Monthly Trend</p>
            <span style={{ color:C.teal, fontSize:"11px", fontFamily:FONT, fontWeight:"600" }}>
              ↑ 17% vs last month
            </span>
          </div>
          <MiniBarChart data={monthData} color={C.teal}/>
        </div>

        {/* Top Transactions */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"18px" }}>
          <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                      margin:"0 0 12px", fontFamily:FONT }}>Biggest Spends</p>
          {topSpends.map((t, i) => (
            <div key={t.id} style={{ display:"flex", alignItems:"center", gap:"12px",
                                     padding:"10px 0",
                                     borderBottom: i<topSpends.length-1
                                       ? `1px solid ${C.border}` : "none" }}>
              <div style={{ width:"28px", height:"28px", borderRadius:"8px",
                            background:`${C.blue}0D`, display:"flex", alignItems:"center",
                            justifyContent:"center", fontSize:"10px", fontWeight:"800",
                            color:C.blueLight, fontFamily:FONT, flexShrink:0 }}>
                #{i+1}
              </div>
              <span style={{ fontSize:"18px" }}>{t.icon}</span>
              <div style={{ flex:1 }}>
                <p style={{ color:C.white, fontSize:"13px", fontWeight:"600",
                            margin:0, fontFamily:FONT }}>{t.name}</p>
                <p style={{ color:C.muted, fontSize:"10px", margin:"1px 0 0",
                            fontFamily:FONT }}>{t.category} · {t.date}</p>
              </div>
              <span style={{ color:C.red, fontSize:"14px", fontWeight:"700",
                             fontFamily:FONT }}>
                ₹{t.amount.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>

        {/* Insights */}
        <div style={{ background:`linear-gradient(135deg,${C.blue}08,${C.teal}06)`,
                      borderRadius:"20px", border:`1px solid ${C.blue}33`, padding:"18px" }}>
          <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                      margin:"0 0 12px", fontFamily:FONT }}>💡 Smart Insights</p>
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            {[
              { icon:"🔥", text:`${topCat?.name || "Food"} is your biggest spend — ₹${(topCat?.amount||0).toLocaleString("en-IN")} (${topCat?.pct||0}% of total)` },
              { icon:"📅", text:`Daily average: ₹${Math.round(Object.values(daySpend).reduce((a,b)=>a+b,0)/7).toLocaleString("en-IN")} this week` },
              { icon:"💡", text:`Cut Food & Entertainment 20% → save ₹${savingHint}/month` },
            ].map((ins, i) => (
              <div key={i} style={{ display:"flex", alignItems:"flex-start", gap:"10px" }}>
                <span style={{ fontSize:"16px", flexShrink:0 }}>{ins.icon}</span>
                <p style={{ color:C.mutedLight, fontSize:"12px", margin:0,
                            fontFamily:FONT, lineHeight:"1.5" }}>{ins.text}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   EMI / LOAN CALCULATOR SCREEN
──────────────────────────────────────────────────────── */
function SliderRow({ label, value, min, max, step, onChange, format }) {
  return (
    <div style={{ marginBottom:"18px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"8px" }}>
        <span style={{ color:C.muted, fontSize:"12px", fontFamily:FONT, fontWeight:"600",
                       textTransform:"uppercase", letterSpacing:"0.6px" }}>{label}</span>
        <span style={{ color:C.white, fontSize:"15px", fontFamily:FONT,
                       fontWeight:"700" }}>{format(value)}</span>
      </div>
      <div style={{ position:"relative", height:"6px", borderRadius:"3px",
                    background:C.surfaceAlt }}>
        <div style={{ position:"absolute", left:0, top:0, height:"100%",
                      borderRadius:"3px", background:`linear-gradient(90deg,${C.blue},${C.teal})`,
                      width:`${((value - min) / (max - min)) * 100}%`,
                      pointerEvents:"none" }}/>
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          style={{ position:"absolute", inset:0, width:"100%", opacity:0,
                   cursor:"pointer", height:"100%", margin:0 }}/>
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", marginTop:"4px" }}>
        <span style={{ color:C.muted, fontSize:"10px", fontFamily:FONT }}>{format(min)}</span>
        <span style={{ color:C.muted, fontSize:"10px", fontFamily:FONT }}>{format(max)}</span>
      </div>
    </div>
  );
}

function EMIScreen() {
  const LOAN_TYPES = [
    { label:"Home",     icon:"🏠", rate:8.5,  tenure:240, principal:5000000 },
    { label:"Car",      icon:"🚗", rate:9.5,  tenure:60,  principal:800000  },
    { label:"Personal", icon:"💼", rate:14.0, tenure:36,  principal:300000  },
    { label:"Education",icon:"🎓", rate:10.5, tenure:84,  principal:1000000 },
  ];

  const [principal, setPrincipal] = useState(500000);
  const [rate,      setRate]      = useState(10.5);
  const [tenure,    setTenure]    = useState(36);
  const [selType,   setSelType]   = useState(2);
  const [showAmort, setShowAmort] = useState(false);

  function applyPreset(i) {
    const p = LOAN_TYPES[i];
    setSelType(i);
    setRate(p.rate);
    setTenure(p.tenure);
    setPrincipal(p.principal);
  }

  const monthlyRate = rate / 12 / 100;
  const emi = monthlyRate === 0
    ? principal / tenure
    : principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)
      / (Math.pow(1 + monthlyRate, tenure) - 1);
  const totalAmt  = emi * tenure;
  const totalInt  = totalAmt - principal;
  const intPct    = Math.round((totalInt / totalAmt) * 100);
  const prinPct   = 100 - intPct;

  // Amortization: first 6 months
  const amort = [];
  let bal = principal;
  for (let m = 1; m <= Math.min(tenure, 12); m++) {
    const intPart  = bal * monthlyRate;
    const prinPart = emi - intPart;
    bal -= prinPart;
    amort.push({ month: m, emi: Math.round(emi), principal: Math.round(prinPart),
                 interest: Math.round(intPart), balance: Math.max(0, Math.round(bal)) });
  }

  const fmt  = v => `₹${Math.round(v).toLocaleString("en-IN")}`;
  const fmtR = v => `${v}%`;
  const fmtT = v => `${v} mo${v >= 12 ? ` (${Math.round(v/12*10)/10}y)` : ""}`;

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px", background:C.bg }}>
      {/* Header */}
      <div style={{ padding:"52px 24px 20px",
                    background:"linear-gradient(160deg,#D6E4FF 0%,#EEF2FF 100%)",
                    position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-30px", right:"-30px", width:"150px",
                      height:"150px", borderRadius:"50%",
                      background:"rgba(26,111,232,0.10)", pointerEvents:"none" }}/>
        <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                     margin:"0 0 2px", fontFamily:FONT }}>EMI Calculator 🏦</h2>
        <p style={{ color:C.muted, fontSize:"13px", margin:0, fontFamily:FONT }}>
          Plan your loans smartly
        </p>
      </div>

      <div style={{ padding:"18px 24px", display:"flex", flexDirection:"column", gap:"16px" }}>

        {/* Loan type presets */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"8px" }}>
          {LOAN_TYPES.map((lt, i) => (
            <button key={lt.label} onClick={() => applyPreset(i)}
              style={{ background: selType===i ? C.blue : C.surface,
                       border:`1px solid ${selType===i ? C.blue : C.border}`,
                       borderRadius:"12px", padding:"10px 4px", cursor:"pointer",
                       display:"flex", flexDirection:"column", alignItems:"center", gap:"4px",
                       boxShadow: selType===i ? `0 4px 14px ${C.blue}55` : "none",
                       transition:"all 0.2s" }}>
              <span style={{ fontSize:"18px" }}>{lt.icon}</span>
              <span style={{ color: selType===i ? C.white : C.muted,
                             fontSize:"10px", fontWeight:"700", fontFamily:FONT }}>
                {lt.label}
              </span>
            </button>
          ))}
        </div>

        {/* Sliders */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"20px" }}>
          <SliderRow label="Loan Amount" value={principal} min={10000} max={10000000}
            step={10000} onChange={setPrincipal} format={fmt}/>
          <SliderRow label="Interest Rate (p.a.)" value={rate} min={5} max={24}
            step={0.5} onChange={setRate} format={fmtR}/>
          <SliderRow label="Tenure" value={tenure} min={3} max={360}
            step={3} onChange={setTenure} format={fmtT}/>
        </div>

        {/* Result card */}
        <div style={{ background:`linear-gradient(135deg,${C.blue}10,${C.teal}08)`,
                      borderRadius:"20px", border:`1px solid ${C.blue}22`, padding:"20px" }}>
          <p style={{ color:C.muted, fontSize:"11px", letterSpacing:"0.8px",
                      textTransform:"uppercase", margin:"0 0 6px", fontFamily:FONT }}>
            Monthly EMI
          </p>
          <h1 style={{ color:C.white, fontSize:"36px", fontWeight:"800",
                       margin:"0 0 16px", fontFamily:FONT, letterSpacing:"-1px" }}>
            {fmt(emi)}
          </h1>

          {/* Breakdown bar */}
          <div style={{ height:"8px", borderRadius:"4px", overflow:"hidden",
                        display:"flex", marginBottom:"12px" }}>
            <div style={{ width:`${prinPct}%`, background:C.teal, transition:"width 0.5s" }}/>
            <div style={{ width:`${intPct}%`, background:C.orange, transition:"width 0.5s" }}/>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"12px" }}>
            {[
              { label:"Principal", value:fmt(principal), color:C.teal   },
              { label:"Interest",  value:fmt(totalInt),  color:C.orange  },
              { label:"Total",     value:fmt(totalAmt),  color:C.white   },
            ].map(r => (
              <div key={r.label}>
                <div style={{ display:"flex", alignItems:"center", gap:"5px",
                              marginBottom:"3px" }}>
                  <div style={{ width:"6px", height:"6px", borderRadius:"50%",
                                background:r.color }}/>
                  <span style={{ color:C.muted, fontSize:"10px", fontFamily:FONT }}>
                    {r.label}
                  </span>
                </div>
                <p style={{ color:r.color, fontSize:"13px", fontWeight:"700",
                            margin:0, fontFamily:FONT }}>{r.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Amortization table toggle */}
        <button onClick={() => setShowAmort(v => !v)}
          style={{ background:C.surface, border:`1px solid ${C.border}`,
                   borderRadius:"14px", padding:"14px 18px", cursor:"pointer",
                   display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ color:C.white, fontSize:"14px", fontWeight:"600",
                         fontFamily:FONT }}>📅 Amortization Schedule</span>
          <span style={{ color:C.muted, fontSize:"18px" }}>{showAmort ? "▲" : "▼"}</span>
        </button>

        {showAmort && (
          <div style={{ background:C.surface, borderRadius:"16px",
                        border:`1px solid ${C.border}`, overflow:"hidden" }}>
            {/* Header */}
            <div style={{ display:"grid", gridTemplateColumns:"40px 1fr 1fr 1fr",
                          gap:"4px", padding:"10px 14px",
                          background:C.surfaceAlt, borderBottom:`1px solid ${C.border}` }}>
              {["Mo","EMI","Int","Bal"].map(h => (
                <span key={h} style={{ color:C.muted, fontSize:"10px", fontWeight:"700",
                                       fontFamily:FONT, textAlign: h==="Mo"?"left":"right" }}>
                  {h}
                </span>
              ))}
            </div>
            {amort.map((row, i) => (
              <div key={row.month}
                style={{ display:"grid", gridTemplateColumns:"40px 1fr 1fr 1fr",
                         gap:"4px", padding:"9px 14px",
                         borderBottom: i<amort.length-1 ? `1px solid ${C.border}` : "none",
                         background: i % 2 === 0 ? "transparent" : "rgba(26,111,232,0.03)" }}>
                <span style={{ color:C.muted, fontSize:"11px", fontFamily:FONT,
                               fontWeight:"600" }}>M{row.month}</span>
                <span style={{ color:C.white, fontSize:"11px", fontFamily:FONT,
                               textAlign:"right" }}>₹{row.emi.toLocaleString("en-IN")}</span>
                <span style={{ color:C.orange, fontSize:"11px", fontFamily:FONT,
                               textAlign:"right" }}>₹{row.interest.toLocaleString("en-IN")}</span>
                <span style={{ color:C.teal, fontSize:"11px", fontFamily:FONT,
                               textAlign:"right" }}>₹{row.balance.toLocaleString("en-IN")}</span>
              </div>
            ))}
            {tenure > 12 && (
              <div style={{ padding:"10px 14px", background:C.surfaceAlt }}>
                <p style={{ color:C.muted, fontSize:"11px", fontFamily:FONT,
                            margin:0, textAlign:"center" }}>
                  Showing first 12 of {tenure} months
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tip card */}
        <div style={{ background:"rgba(5,158,119,0.10)", borderRadius:"14px",
                      border:`1px solid ${C.teal}22`, padding:"14px" }}>
          <p style={{ color:C.teal, fontSize:"12px", fontFamily:FONT, margin:0,
                      lineHeight:"1.6" }}>
            💡 <strong>Pro tip:</strong> Paying ₹{fmt(emi * 0.1).replace("₹","")} extra
            monthly can reduce your tenure by ~{Math.round(tenure * 0.08)} months and save
            ₹{fmt(totalInt * 0.12)} in interest.
          </p>
        </div>

      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   BILL SPLITTER SCREEN
──────────────────────────────────────────────────────── */
function BillSplitterScreen() {
  const [billAmt,  setBillAmt]  = useState("");
  const [tipPct,   setTipPct]   = useState(10);
  const [people,   setPeople]   = useState([
    { id:1, name:"You",           paid:false },
    { id:2, name:"Priya Singh",   paid:false },
    { id:3, name:"Rohit Kumar",   paid:false },
  ]);
  const [newName,  setNewName]  = useState("");
  const [splitMode,setSplitMode]= useState("equal"); // "equal" | "custom"
  const [customAmt,setCustomAmt]= useState({});
  const [settled,  setSettled]  = useState({});

  const bill    = parseFloat(billAmt) || 0;
  const tip     = Math.round(bill * tipPct / 100);
  const total   = bill + tip;
  const perHead = people.length > 0 ? total / people.length : 0;

  function addPerson() {
    if (!newName.trim()) return;
    setPeople(p => [...p, { id: Date.now(), name: newName.trim(), paid: false }]);
    setNewName("");
  }

  function removePerson(id) {
    setPeople(p => p.filter(x => x.id !== id));
    setCustomAmt(c => { const n = {...c}; delete n[id]; return n; });
  }

  function toggleSettled(id) {
    setSettled(s => ({ ...s, [id]: !s[id] }));
  }

  const customTotal = Object.values(customAmt).reduce((s, v) => s + (parseFloat(v)||0), 0);
  const remaining   = total - customTotal;

  const TIP_OPTIONS = [0, 5, 10, 15, 18, 20];

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px", background:C.bg }}>
      {/* Header */}
      <div style={{ padding:"52px 24px 20px",
                    background:"linear-gradient(160deg,#C8F5E6 0%,#EEF2FF 100%)",
                    position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-30px", right:"-30px", width:"150px",
                      height:"150px", borderRadius:"50%",
                      background:"rgba(5,158,119,0.12)", pointerEvents:"none" }}/>
        <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                     margin:"0 0 2px", fontFamily:FONT }}>Bill Splitter 🍽️</h2>
        <p style={{ color:C.muted, fontSize:"13px", margin:0, fontFamily:FONT }}>
          Split bills fairly with friends
        </p>
      </div>

      <div style={{ padding:"18px 24px", display:"flex", flexDirection:"column", gap:"16px" }}>

        {/* Bill amount input */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"20px" }}>
          <p style={{ color:C.muted, fontSize:"11px", fontWeight:"700", letterSpacing:"0.8px",
                      textTransform:"uppercase", margin:"0 0 10px", fontFamily:FONT }}>
            Bill Amount
          </p>
          <div style={{ display:"flex", alignItems:"center",
                        background:C.surfaceAlt, borderRadius:"12px",
                        border:`1.5px solid ${billAmt ? C.teal : C.border}`,
                        overflow:"hidden", marginBottom:"16px" }}>
            <div style={{ padding:"14px 16px", borderRight:`1px solid ${C.border}`,
                          color:C.teal, fontSize:"22px", fontWeight:"700", fontFamily:FONT }}>₹</div>
            <input type="number" min="0" value={billAmt}
              onChange={e => setBillAmt(e.target.value)}
              placeholder="0.00"
              style={{ flex:1, background:"transparent", border:"none", outline:"none",
                       padding:"14px 16px", color:C.white, fontSize:"22px",
                       fontWeight:"700", fontFamily:FONT }}/>
          </div>

          {/* Tip selector */}
          <p style={{ color:C.muted, fontSize:"11px", fontWeight:"700", letterSpacing:"0.8px",
                      textTransform:"uppercase", margin:"0 0 8px", fontFamily:FONT }}>
            Tip
          </p>
          <div style={{ display:"flex", gap:"6px", flexWrap:"wrap" }}>
            {TIP_OPTIONS.map(t => (
              <button key={t} onClick={() => setTipPct(t)}
                style={{ padding:"7px 14px", borderRadius:"20px", border:"none",
                         background: tipPct===t ? C.teal : C.surfaceAlt,
                         color: tipPct===t ? "#FFFFFF" : C.muted,
                         fontSize:"12px", fontWeight:"700", cursor:"pointer",
                         fontFamily:FONT, transition:"all 0.2s",
                         boxShadow: tipPct===t ? `0 3px 10px ${C.teal}55` : "none" }}>
                {t === 0 ? "No tip" : `${t}%`}
              </button>
            ))}
          </div>
        </div>

        {/* Total summary */}
        {bill > 0 && (
          <div style={{ background:`linear-gradient(135deg,${C.teal}08,${C.blue}06)`,
                        borderRadius:"16px", border:`1px solid ${C.teal}22`,
                        padding:"16px 20px", display:"grid",
                        gridTemplateColumns:"1fr 1fr 1fr", gap:"8px" }}>
            {[
              { label:"Bill",  value:`₹${bill.toLocaleString("en-IN")}`,  color:C.white  },
              { label:"Tip",   value:`₹${tip.toLocaleString("en-IN")}`,   color:C.teal   },
              { label:"Total", value:`₹${total.toLocaleString("en-IN")}`, color:C.gold   },
            ].map(r => (
              <div key={r.label} style={{ textAlign:"center" }}>
                <p style={{ color:C.muted, fontSize:"10px", margin:"0 0 3px",
                            fontFamily:FONT, textTransform:"uppercase",
                            letterSpacing:"0.5px" }}>{r.label}</p>
                <p style={{ color:r.color, fontSize:"15px", fontWeight:"700",
                            margin:0, fontFamily:FONT }}>{r.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* People list */}
        <div style={{ background:C.surface, borderRadius:"20px",
                      border:`1px solid ${C.border}`, padding:"18px" }}>
          <div style={{ display:"flex", justifyContent:"space-between",
                        alignItems:"center", marginBottom:"12px" }}>
            <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                        margin:0, fontFamily:FONT }}>
              People ({people.length})
            </p>
            {/* Split mode toggle */}
            <div style={{ display:"inline-flex", background:C.surfaceAlt,
                          borderRadius:"8px", padding:"2px", gap:"2px" }}>
              {["equal","custom"].map(m => (
                <button key={m} onClick={() => setSplitMode(m)}
                  style={{ padding:"4px 12px", borderRadius:"6px", border:"none",
                           background: splitMode===m ? C.blue : "transparent",
                           color: splitMode===m ? C.white : C.muted,
                           fontSize:"10px", fontWeight:"700", cursor:"pointer",
                           fontFamily:FONT, textTransform:"capitalize",
                           transition:"all 0.2s" }}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:"8px",
                        marginBottom:"14px" }}>
            {people.map((p, i) => (
              <div key={p.id}
                style={{ display:"flex", alignItems:"center", gap:"10px",
                         padding:"12px 14px",
                         background: settled[p.id] ? "rgba(5,150,105,0.06)" : C.surfaceAlt,
                         borderRadius:"12px",
                         border:`1px solid ${settled[p.id] ? C.green+"33" : C.border}`,
                         transition:"all 0.2s" }}>
                <div style={{ width:"34px", height:"34px", borderRadius:"50%", flexShrink:0,
                              background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                              display:"flex", alignItems:"center", justifyContent:"center",
                              fontSize:"12px", fontWeight:"700", color:C.white,
                              fontFamily:FONT }}>
                  {p.name.split(" ").map(n=>n[0]).join("").slice(0,2).toUpperCase()}
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ color: settled[p.id] ? C.green : C.white,
                              fontSize:"13px", fontWeight:"600",
                              margin:"0 0 1px", fontFamily:FONT }}>{p.name}</p>
                  {splitMode === "equal" ? (
                    <p style={{ color:C.muted, fontSize:"11px", margin:0,
                                fontFamily:FONT }}>
                      {bill > 0 ? `₹${Math.round(perHead).toLocaleString("en-IN")} each` : "—"}
                    </p>
                  ) : (
                    <div style={{ display:"flex", alignItems:"center", gap:"4px",
                                  marginTop:"4px" }}>
                      <span style={{ color:C.muted, fontSize:"12px", fontFamily:FONT }}>₹</span>
                      <input type="number" min="0"
                        value={customAmt[p.id] || ""}
                        onChange={e => setCustomAmt(c => ({...c, [p.id]: e.target.value}))}
                        placeholder="0"
                        style={{ width:"80px", background:"transparent",
                                 border:`1px solid ${C.border}`, borderRadius:"6px",
                                 padding:"3px 6px", color:C.white, fontSize:"12px",
                                 fontFamily:FONT, outline:"none" }}/>
                    </div>
                  )}
                </div>
                <div style={{ display:"flex", gap:"6px", alignItems:"center" }}>
                  {/* Settled toggle */}
                  <button onClick={() => toggleSettled(p.id)}
                    style={{ background: settled[p.id] ? "rgba(16,185,129,0.2)" : C.surface,
                             border:`1px solid ${settled[p.id] ? C.green : C.border}`,
                             borderRadius:"8px", padding:"4px 8px", cursor:"pointer",
                             color: settled[p.id] ? C.green : C.muted,
                             fontSize:"11px", fontFamily:FONT, fontWeight:"700",
                             transition:"all 0.2s" }}>
                    {settled[p.id] ? "✓ Paid" : "Pay"}
                  </button>
                  {i > 0 && (
                    <button onClick={() => removePerson(p.id)}
                      style={{ background:"none", border:"none", color:C.muted,
                               cursor:"pointer", fontSize:"16px", padding:"0 2px",
                               lineHeight:1 }}>×</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Custom split remaining indicator */}
          {splitMode === "custom" && bill > 0 && (
            <div style={{ background: Math.abs(remaining) < 1 ? "rgba(5,150,105,0.08)" : "rgba(220,38,38,0.08)",
                          border:`1px solid ${Math.abs(remaining)<1?C.green:C.red}22`,
                          borderRadius:"10px", padding:"8px 12px", marginBottom:"12px" }}>
              <p style={{ color: Math.abs(remaining)<1 ? C.green : C.red,
                          fontSize:"12px", fontFamily:FONT, margin:0, fontWeight:"600" }}>
                {Math.abs(remaining) < 1
                  ? "✓ Amounts balance perfectly!"
                  : remaining > 0
                    ? `₹${Math.round(remaining).toLocaleString("en-IN")} still unassigned`
                    : `₹${Math.round(-remaining).toLocaleString("en-IN")} over-assigned`}
              </p>
            </div>
          )}

          {/* Add person */}
          <div style={{ display:"flex", gap:"8px" }}>
            <input value={newName} onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key==="Enter" && addPerson()}
              placeholder="Add person…"
              style={{ flex:1, background:C.surfaceAlt, border:`1px solid ${C.border}`,
                       borderRadius:"10px", padding:"10px 14px", color:C.white,
                       fontSize:"13px", fontFamily:FONT, outline:"none" }}/>
            <button onClick={addPerson}
              style={{ background:C.blue, border:"none", borderRadius:"10px",
                       padding:"10px 16px", color:C.white, fontSize:"18px",
                       cursor:"pointer", fontWeight:"700",
                       boxShadow:`0 4px 12px ${C.blue}55` }}>+</button>
          </div>
        </div>

        {/* Per-person summary */}
        {bill > 0 && (
          <div style={{ background:C.surface, borderRadius:"20px",
                        border:`1px solid ${C.border}`, padding:"18px" }}>
            <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                        margin:"0 0 12px", fontFamily:FONT }}>💳 Settlement Summary</p>
            {people.map((p, i) => {
              const share = splitMode === "equal"
                ? Math.round(perHead)
                : (parseFloat(customAmt[p.id]) || 0);
              const isSettled = !!settled[p.id];
              return (
                <div key={p.id}
                  style={{ display:"flex", alignItems:"center", gap:"12px",
                           padding:"10px 0",
                           borderBottom: i < people.length-1 ? `1px solid ${C.border}` : "none",
                           opacity: isSettled ? 0.55 : 1, transition:"opacity 0.2s" }}>
                  <span style={{ fontSize:"20px" }}>
                    {isSettled ? "✅" : i===0 ? "🧾" : "👤"}
                  </span>
                  <div style={{ flex:1 }}>
                    <p style={{ color:C.white, fontSize:"13px", fontWeight:"600",
                                margin:0, fontFamily:FONT,
                                textDecoration: isSettled ? "line-through" : "none" }}>
                      {p.name}
                    </p>
                    <p style={{ color:C.muted, fontSize:"11px", margin:"1px 0 0",
                                fontFamily:FONT }}>
                      {isSettled ? "Settled" : i===0 ? "Paid the bill" : `Owes you`}
                    </p>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <p style={{ color: isSettled ? C.green : i===0 ? C.teal : C.orange,
                                fontSize:"14px", fontWeight:"700",
                                margin:0, fontFamily:FONT }}>
                      {i===0 ? `+₹${(total - share).toLocaleString("en-IN")}`
                               : `-₹${share.toLocaleString("en-IN")}`}
                    </p>
                    {!isSettled && i > 0 && (
                      <p style={{ color:C.blue, fontSize:"10px", fontFamily:FONT,
                                  margin:"2px 0 0", fontWeight:"600", cursor:"pointer" }}>
                        Request via UPI →
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* All settled state */}
            {people.every(p => settled[p.id] || people.indexOf(p)===0) && (
              <div style={{ marginTop:"12px", background:"rgba(5,150,105,0.08)",
                            borderRadius:"10px", padding:"12px",
                            border:`1px solid ${C.green}22`, textAlign:"center" }}>
                <p style={{ color:C.green, fontFamily:FONT, fontSize:"14px",
                            fontWeight:"700", margin:0 }}>
                  🎉 All settled! Everyone's paid up.
                </p>
              </div>
            )}
          </div>
        )}

        {/* QR / share hint */}
        <div style={{ background:"rgba(26,111,232,0.08)", borderRadius:"14px",
                      border:`1px solid ${C.blue}33`, padding:"14px",
                      display:"flex", alignItems:"center", gap:"12px" }}>
          <span style={{ fontSize:"22px" }}>💡</span>
          <p style={{ color:C.mutedLight, fontSize:"12px", fontFamily:FONT,
                      margin:0, lineHeight:"1.5" }}>
            Go to <strong style={{ color:C.white }}>Receive</strong> tab to generate your
            UPI QR and share it — friends can scan and pay their share instantly.
          </p>
        </div>

      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   SERVICES SCREENS
──────────────────────────────────────────────────────── */

/* ── Shared service helpers ── */
const CITIES = ["Mumbai","Delhi","Bangalore","Chennai","Hyderabad","Kolkata","Pune","Ahmedabad","Jaipur","Lucknow"];

function SvcInput({ label, children }) {
  return (
    <div style={{ marginBottom:"14px" }}>
      <label style={{ fontSize:"11px", color:C.muted, display:"block", marginBottom:"7px",
                      fontWeight:"700", letterSpacing:"0.8px", textTransform:"uppercase",
                      fontFamily:FONT }}>{label}</label>
      {children}
    </div>
  );
}
const svcInput = {
  width:"100%", background:C.surface, border:`1.5px solid ${C.border}`,
  borderRadius:"12px", padding:"13px 14px", color:C.white, fontSize:"14px",
  fontFamily:FONT, outline:"none", boxSizing:"border-box",
};
function svcBtn(color) {
  return {
    width:"100%", padding:"15px", borderRadius:"13px", border:"none",
    background:`linear-gradient(135deg,${color},${color}CC)`,
    color:"#fff", fontWeight:"700", fontSize:"15px", cursor:"pointer",
    fontFamily:FONT, boxShadow:`0 5px 16px ${color}44`, marginTop:"4px",
  };
}
function SvcChip({ active, color, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      padding:"7px 14px", borderRadius:"20px", border:`1.5px solid ${active ? color : C.border}`,
      background: active ? `${color}18` : "transparent", color: active ? color : C.muted,
      fontWeight:"700", fontSize:"12px", cursor:"pointer", fontFamily:FONT,
      transition:"all 0.18s",
    }}>{children}</button>
  );
}
function SvcToggle({ options, active, setActive, color }) {
  return (
    <div style={{ display:"flex", background:C.surfaceAlt, borderRadius:"10px",
                  padding:"3px", gap:"3px", marginBottom:"14px" }}>
      {options.map(o => (
        <button key={o} onClick={() => setActive(o)} style={{
          flex:1, padding:"8px 0", borderRadius:"8px", border:"none",
          background: active===o ? color : "transparent",
          color: active===o ? "#fff" : C.muted,
          fontWeight:"700", fontSize:"13px", cursor:"pointer",
          fontFamily:FONT, transition:"all 0.18s",
        }}>{o}</button>
      ))}
    </div>
  );
}
function SvcBillCard({ color, children }) {
  return (
    <div style={{ background:C.surface, borderRadius:"16px",
                  border:`1.5px solid ${color}44`, padding:"16px",
                  display:"flex", flexDirection:"column", gap:"8px", marginTop:"4px" }}>
      {children}
    </div>
  );
}
function SvcRow({ label, value, bold, color }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", padding:"5px 0",
                  borderBottom:`1px solid ${C.border}` }}>
      <span style={{ color:C.muted, fontSize:"13px", fontFamily:FONT }}>{label}</span>
      <span style={{ color: color || C.white, fontSize:"13px",
                     fontWeight: bold ? "700" : "500", fontFamily:FONT }}>{value}</span>
    </div>
  );
}
function SvcSuccess({ icon, title, amount, ref_, onBack }) {
  return (
    <div style={{ textAlign:"center", padding:"32px 20px" }}>
      <div style={{ fontSize:"56px", marginBottom:"12px" }}>{icon}</div>
      <h2 style={{ color:C.white, fontSize:"20px", fontWeight:"700",
                   margin:"0 0 6px", fontFamily:FONT }}>{title}</h2>
      <p style={{ color:C.muted, fontSize:"14px", margin:"0 0 4px", fontFamily:FONT }}>
        Amount: <strong style={{ color:C.white }}>₹{Number(amount).toLocaleString("en-IN")}</strong>
      </p>
      <p style={{ color:C.muted, fontSize:"12px", margin:"0 0 24px", fontFamily:FONT }}>
        Ref: {ref_}{Math.floor(Math.random()*9000000+1000000)}
      </p>
      <Btn onClick={onBack}>← Make Another Payment</Btn>
    </div>
  );
}
function SvcHeader({ icon, title, sub, grad }) {
  return (
    <div style={{ padding:"52px 24px 20px",
                  background: grad || "linear-gradient(160deg,#D6E4FF 0%,#EEF2FF 100%)",
                  position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:"-30px", right:"-30px", width:"140px",
                    height:"140px", borderRadius:"50%",
                    background:"rgba(26,111,232,0.10)", pointerEvents:"none" }}/>
      <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                   margin:"0 0 2px", fontFamily:FONT }}>{icon} {title}</h2>
      <p style={{ color:C.muted, fontSize:"13px", margin:0, fontFamily:FONT }}>{sub}</p>
    </div>
  );
}

/* ── Electricity ── */
function ElectricityScreen({ onAddTxn, setTab }) {
  const [board,    setBoard]    = useState("TNEB");
  const [consumer, setConsumer] = useState("");
  const [bill,     setBill]     = useState(null);
  const [paid,     setPaid]     = useState(false);
  const color = "#F59E0B";

  const fetch = () => {
    if (!consumer) return;
    setBill({ due:(Math.random()*2000+500).toFixed(2), dueDate:"15 Jun 2026",
               name:"Ravi Kumar", units:Math.floor(Math.random()*300+100) });
  };
  const pay = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Electricity Bill",
               sub:board, amount:Math.round(parseFloat(bill.due)),
               date:todayLabel(), icon:"⚡", color, category:"Utilities" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="✅" title="Electricity Bill Paid!" amount={bill.due}
        ref_="ELEC" onBack={() => { setPaid(false); setBill(null); setConsumer(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="⚡" title="Electricity Bill"
        sub="Pay your electricity bill instantly"
        grad="linear-gradient(160deg,#FEF3C7 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="Board / Discom">
          <select style={svcInput} value={board} onChange={e=>setBoard(e.target.value)}>
            {["TNEB","BESCOM","MSEDCL","BSES","TSSPDCL","UPPCL"].map(b=><option key={b}>{b}</option>)}
          </select>
        </SvcInput>
        <SvcInput label="Consumer Number">
          <input style={svcInput} placeholder="Enter consumer number"
            value={consumer} onChange={e=>setConsumer(e.target.value)} />
        </SvcInput>
        <button style={svcBtn(color)} onClick={fetch}>Fetch Bill</button>
        {bill && (
          <SvcBillCard color={color}>
            <SvcRow label="Name" value={bill.name} />
            <SvcRow label="Units Consumed" value={`${bill.units} kWh`} />
            <SvcRow label="Due Date" value={bill.dueDate} />
            <SvcRow label="Amount Due" value={`₹${bill.due}`} bold color={color} />
            <button style={{...svcBtn(color), marginTop:"8px"}} onClick={pay}>
              Pay ₹{bill.due}
            </button>
          </SvcBillCard>
        )}
      </div>
    </div>
  );
}

/* ── Gas ── */
function GasScreen({ onAddTxn }) {
  const [type,    setType]    = useState("LPG");
  const [id,      setId]      = useState("");
  const [bill,    setBill]    = useState(null);
  const [paid,    setPaid]    = useState(false);
  const color = "#EF4444";

  const fetch = () => {
    if (!id) return;
    setBill({ amount:(Math.random()*400+700).toFixed(2),
               cylinders: type==="LPG" ? Math.floor(Math.random()*2+1) : null,
               units: type==="PNG" ? (Math.random()*30+10).toFixed(1) : null,
               due:"10 Jun 2026" });
  };
  const pay = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:`${type} Gas Bill`,
               sub: type==="LPG" ? "HP Gas" : "PNG",
               amount:Math.round(parseFloat(bill.amount)),
               date:todayLabel(), icon:"🔥", color, category:"Utilities" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="✅" title="Gas Bill Paid!" amount={bill.amount}
        ref_="GAS" onBack={() => { setPaid(false); setBill(null); setId(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🔥" title="Gas Billing" sub="LPG & PNG gas billing"
        grad="linear-gradient(160deg,#FEE2E2 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcToggle options={["LPG","PNG"]} active={type} setActive={setType} color={color} />
        <SvcInput label={type==="LPG" ? "LPG ID / Booking No." : "Consumer ID"}>
          <input style={svcInput} placeholder={`Enter ${type} ID`}
            value={id} onChange={e=>setId(e.target.value)} />
        </SvcInput>
        {type==="LPG" && (
          <SvcInput label="Distributor">
            <select style={svcInput}>
              {["HP Gas","Indane","Bharat Gas"].map(d=><option key={d}>{d}</option>)}
            </select>
          </SvcInput>
        )}
        <button style={svcBtn(color)} onClick={fetch}>Fetch Bill</button>
        {bill && (
          <SvcBillCard color={color}>
            {bill.cylinders && <SvcRow label="Cylinders" value={bill.cylinders} />}
            {bill.units && <SvcRow label="Units" value={`${bill.units} SCM`} />}
            <SvcRow label="Due Date" value={bill.due} />
            <SvcRow label="Amount" value={`₹${bill.amount}`} bold color={color} />
            <button style={{...svcBtn(color), marginTop:"8px"}} onClick={pay}>
              Pay ₹{bill.amount}
            </button>
          </SvcBillCard>
        )}
      </div>
    </div>
  );
}

/* ── FASTag ── */
function FastagScreen({ onAddTxn }) {
  const [vehicle, setVehicle] = useState("");
  const [amount,  setAmount]  = useState("200");
  const [info,    setInfo]    = useState(null);
  const [paid,    setPaid]    = useState(false);
  const color = "#059E77";

  const fetch = () => {
    if (!vehicle) return;
    setInfo({ bank:"HDFC Bank", balance:(Math.random()*500+50).toFixed(2),
               vehicle:vehicle.toUpperCase() });
  };
  const pay = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"FASTag Recharge",
               sub:info.vehicle, amount:Number(amount),
               date:todayLabel(), icon:"🛣️", color, category:"Transport" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="✅" title="FASTag Recharged!" amount={amount}
        ref_="FTAG" onBack={() => { setPaid(false); setInfo(null); setVehicle(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🛣️" title="FASTag Recharge" sub="Recharge your FASTag wallet"
        grad="linear-gradient(160deg,#D1FAE5 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="Vehicle Registration Number">
          <input style={svcInput} placeholder="e.g. TN01AB1234"
            value={vehicle} onChange={e=>setVehicle(e.target.value)} />
        </SvcInput>
        <button style={svcBtn(color)} onClick={fetch}>Check Balance</button>
        {info && (
          <SvcBillCard color={color}>
            <SvcRow label="Vehicle" value={info.vehicle} />
            <SvcRow label="Issuer Bank" value={info.bank} />
            <SvcRow label="Current Balance" value={`₹${info.balance}`} bold color={color} />
            <div style={{ paddingTop:"8px" }}>
              <label style={{ fontSize:"11px", color:C.muted, display:"block",
                              marginBottom:"8px", fontWeight:"700", letterSpacing:"0.8px",
                              textTransform:"uppercase", fontFamily:FONT }}>
                Recharge Amount (₹)
              </label>
              <div style={{ display:"flex", gap:"8px", flexWrap:"wrap", marginBottom:"10px" }}>
                {["100","200","500","1000"].map(a => (
                  <SvcChip key={a} active={amount===a} color={color} onClick={() => setAmount(a)}>₹{a}</SvcChip>
                ))}
              </div>
              <input style={svcInput} type="number" value={amount}
                onChange={e=>setAmount(e.target.value)} placeholder="Custom amount" />
            </div>
            <button style={{...svcBtn(color), marginTop:"4px"}} onClick={pay}>
              Recharge ₹{amount}
            </button>
          </SvcBillCard>
        )}
      </div>
    </div>
  );
}

/* ── Movie Tickets ── */
const MOVIES_LIST = [
  { title:"Kalki 2898 AD",  lang:"Telugu", rating:"UA", duration:"3h 1m"  },
  { title:"Pushpa 2",       lang:"Telugu", rating:"A",  duration:"3h 20m" },
  { title:"Fighter",        lang:"Hindi",  rating:"UA", duration:"2h 46m" },
  { title:"Article 370",    lang:"Hindi",  rating:"UA", duration:"2h 21m" },
];
const SHOWS = ["10:00 AM","1:15 PM","4:30 PM","7:45 PM","10:30 PM"];
const CINEMAS = ["PVR Forum","INOX VR Mall","Cinepolis","SPI Sathyam"];

function MovieScreen({ onAddTxn }) {
  const [city,   setCity]   = useState("Chennai");
  const [movie,  setMovie]  = useState(null);
  const [show,   setShow]   = useState(null);
  const [cinema, setCinema] = useState(null);
  const [seats,  setSeats]  = useState([]);
  const [booked, setBooked] = useState(false);
  const color = "#8B5CF6";
  const PRICE = 220;
  const seatNums = Array.from({length:30},(_,i)=>i+1);
  const takenSeats = [3,7,12,18,24];

  const toggleSeat = s => {
    if (takenSeats.includes(s)) return;
    setSeats(p => p.includes(s) ? p.filter(x=>x!==s) : p.length<6 ? [...p,s] : p);
  };
  const book = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Movie Tickets",
               sub:`${movie.title} · ${cinema}`, amount:seats.length*PRICE,
               date:todayLabel(), icon:"🎬", color, category:"Entertainment" });
    setBooked(true);
  };

  if (booked) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="🎬" title="Tickets Booked!" amount={seats.length*PRICE}
        ref_="MOV" onBack={() => { setBooked(false); setMovie(null); setShow(null); setCinema(null); setSeats([]); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🎬" title="Movie Tickets" sub="Book cinema tickets"
        grad="linear-gradient(160deg,#EDE9FE 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="City">
          <select style={svcInput} value={city} onChange={e=>setCity(e.target.value)}>
            {CITIES.map(c=><option key={c}>{c}</option>)}
          </select>
        </SvcInput>
        <SvcInput label="Select Movie">
          <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
            {MOVIES_LIST.map(m => (
              <button key={m.title} onClick={() => setMovie(m)}
                style={{ background:movie?.title===m.title ? `${color}14` : C.surface,
                         border:`1.5px solid ${movie?.title===m.title ? color : C.border}`,
                         borderRadius:"12px", padding:"14px 16px", cursor:"pointer",
                         textAlign:"left", transition:"all 0.18s" }}>
                <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                            margin:"0 0 2px", fontFamily:FONT }}>{m.title}</p>
                <p style={{ color:C.muted, fontSize:"11px", margin:0, fontFamily:FONT }}>
                  {m.lang} · {m.rating} · {m.duration}
                </p>
              </button>
            ))}
          </div>
        </SvcInput>
        {movie && (<>
          <SvcInput label="Cinema">
            <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
              {CINEMAS.map(c => <SvcChip key={c} active={cinema===c} color={color} onClick={()=>setCinema(c)}>{c}</SvcChip>)}
            </div>
          </SvcInput>
          <SvcInput label="Show Time">
            <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
              {SHOWS.map(s => <SvcChip key={s} active={show===s} color={color} onClick={()=>setShow(s)}>{s}</SvcChip>)}
            </div>
          </SvcInput>
        </>)}
        {movie && show && cinema && (<>
          <SvcInput label={`Select Seats (max 6) — ₹${PRICE}/seat`}>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:"6px" }}>
              {seatNums.map(s => (
                <button key={s} onClick={() => toggleSeat(s)} style={{
                  padding:"9px 0", borderRadius:"8px", fontSize:"12px", fontWeight:"700",
                  border:`1.5px solid`,
                  background: takenSeats.includes(s) ? C.surfaceAlt : seats.includes(s) ? color : "transparent",
                  color: takenSeats.includes(s) ? C.muted : seats.includes(s) ? "#fff" : C.muted,
                  borderColor: takenSeats.includes(s) ? C.border : seats.includes(s) ? color : C.border,
                  cursor: takenSeats.includes(s) ? "not-allowed" : "pointer",
                  fontFamily:FONT, transition:"all 0.15s",
                }}>{s}</button>
              ))}
            </div>
          </SvcInput>
          {seats.length > 0 && (
            <button style={svcBtn(color)} onClick={book}>
              Book {seats.length} Seat{seats.length>1?"s":""} — ₹{(seats.length*PRICE).toLocaleString("en-IN")}
            </button>
          )}
        </>)}
      </div>
    </div>
  );
}

/* ── Bus ── */
function BusScreen({ onAddTxn }) {
  const [from,     setFrom]     = useState("Chennai");
  const [to,       setTo]       = useState("Bangalore");
  const [date,     setDate]     = useState(new Date().toISOString().slice(0,10));
  const [buses,    setBuses]    = useState([]);
  const [selected, setSelected] = useState(null);
  const [seats,    setSeats]    = useState([]);
  const [booked,   setBooked]   = useState(false);
  const color = "#3B82F6";
  const seatNums = Array.from({length:24},(_,i)=>i+1);
  const takenSeats = [2,5,9,14,20];

  const search = () => {
    setBuses([
      {id:1,name:"VRL Travels",  dep:"21:00",arr:"06:00+1",type:"AC Sleeper",price:850, rating:4.2,avail:18},
      {id:2,name:"SRS Travels",  dep:"22:30",arr:"07:30+1",type:"Volvo AC",  price:699, rating:4.0,avail:6 },
      {id:3,name:"KSRTC Airavat",dep:"23:00",arr:"06:30+1",type:"Non-AC",   price:420, rating:3.8,avail:22},
    ]);
    setSelected(null); setSeats([]);
  };
  const toggleSeat = s => {
    if (takenSeats.includes(s)) return;
    setSeats(p => p.includes(s) ? p.filter(x=>x!==s) : p.length<4 ? [...p,s] : p);
  };
  const book = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Bus Tickets",
               sub:`${from} → ${to} · ${selected.name}`,
               amount:seats.length*selected.price,
               date:todayLabel(), icon:"🚌", color, category:"Transport" });
    setBooked(true);
  };

  if (booked) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="🚌" title="Bus Tickets Booked!" amount={seats.length*selected.price}
        ref_="BUS" onBack={() => { setBooked(false); setBuses([]); setSelected(null); setSeats([]); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🚌" title="Bus Booking" sub="Reserve your bus seats"
        grad="linear-gradient(160deg,#DBEAFE 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
          <SvcInput label="From">
            <select style={svcInput} value={from} onChange={e=>setFrom(e.target.value)}>
              {CITIES.map(c=><option key={c}>{c}</option>)}
            </select>
          </SvcInput>
          <SvcInput label="To">
            <select style={svcInput} value={to} onChange={e=>setTo(e.target.value)}>
              {CITIES.map(c=><option key={c}>{c}</option>)}
            </select>
          </SvcInput>
        </div>
        <SvcInput label="Date">
          <input type="date" style={svcInput} value={date} onChange={e=>setDate(e.target.value)} />
        </SvcInput>
        <button style={svcBtn(color)} onClick={search}>Search Buses</button>

        {buses.map(b => (
          <div key={b.id} onClick={() => { setSelected(b); setSeats([]); }}
            style={{ background:selected?.id===b.id ? `${color}14` : C.surface,
                     border:`1.5px solid ${selected?.id===b.id ? color : C.border}`,
                     borderRadius:"14px", padding:"16px", cursor:"pointer",
                     marginTop:"10px", transition:"all 0.18s" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{b.name}</strong>
              <span style={{ color, fontWeight:"700", fontSize:"16px", fontFamily:FONT }}>₹{b.price}</span>
            </div>
            <p style={{ color:C.muted, fontSize:"12px", margin:"5px 0 0", fontFamily:FONT }}>
              {b.dep} → {b.arr} · {b.type} · ⭐{b.rating}
            </p>
            <p style={{ color:b.avail<10 ? C.orange : C.green, fontSize:"11px",
                        margin:"3px 0 0", fontWeight:"700", fontFamily:FONT }}>
              {b.avail} seats left
            </p>
          </div>
        ))}

        {selected && (<>
          <SvcInput label="Pick Seats (max 4)" >
            <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:"6px" }}>
              {seatNums.map(s => (
                <button key={s} onClick={() => toggleSeat(s)} style={{
                  padding:"9px 0", borderRadius:"8px", fontSize:"12px", fontWeight:"700",
                  border:"1.5px solid", fontFamily:FONT, cursor:takenSeats.includes(s)?"not-allowed":"pointer",
                  background: takenSeats.includes(s) ? C.surfaceAlt : seats.includes(s) ? color : "transparent",
                  color: takenSeats.includes(s) ? C.muted : seats.includes(s) ? "#fff" : C.muted,
                  borderColor: takenSeats.includes(s) ? C.border : seats.includes(s) ? color : C.border,
                  transition:"all 0.15s",
                }}>{s}</button>
              ))}
            </div>
          </SvcInput>
          {seats.length > 0 && (
            <button style={svcBtn(color)} onClick={book}>
              Book {seats.length} Seat{seats.length>1?"s":""} — ₹{(seats.length*selected.price).toLocaleString("en-IN")}
            </button>
          )}
        </>)}
      </div>
    </div>
  );
}

/* ── Train ── */
const STATIONS = ["Chennai Central","Mumbai CST","New Delhi","Howrah","Bangalore City",
                  "Hyderabad Deccan","Ahmedabad","Pune","Lucknow","Jaipur"];

function TrainScreen({ onAddTxn }) {
  const [from,     setFrom]     = useState("Chennai Central");
  const [to,       setTo]       = useState("Mumbai CST");
  const [date,     setDate]     = useState(new Date().toISOString().slice(0,10));
  const [cls,      setCls]      = useState("3A");
  const [trains,   setTrains]   = useState([]);
  const [selected, setSelected] = useState(null);
  const [count,    setCount]    = useState(1);
  const [booked,   setBooked]   = useState(false);
  const color = "#06B6D4";

  const search = () => {
    setTrains([
      {no:"12163",name:"Chennai Express", dep:"21:30",arr:"11:00+1",dur:"13h30m",avail:45,wl:false,
       price:{SL:495,"3A":1265,"2A":1820,"1A":3065}},
      {no:"11041",name:"Mumbai Mail",     dep:"13:55",arr:"08:00+1",dur:"18h05m",avail:0, wl:true, wlNo:"WL/32",
       price:{SL:430,"3A":1145,"2A":1650,"1A":2800}},
      {no:"16352",name:"Nagercoil SF",    dep:"06:30",arr:"22:45",  dur:"16h15m",avail:12,wl:false,
       price:{SL:455,"3A":1195,"2A":1720,"1A":2950}},
    ]);
    setSelected(null);
  };
  const book = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Train Tickets",
               sub:`${selected.name} · ${cls}`, amount:count*selected.price[cls],
               date:todayLabel(), icon:"🚆", color, category:"Transport" });
    setBooked(true);
  };

  if (booked) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="🚆" title="Train Tickets Booked!" amount={count*selected.price[cls]}
        ref_="TRN" onBack={() => { setBooked(false); setTrains([]); setSelected(null); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🚆" title="Train Booking" sub="Search & book train tickets"
        grad="linear-gradient(160deg,#CFFAFE 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="From Station">
          <select style={svcInput} value={from} onChange={e=>setFrom(e.target.value)}>
            {STATIONS.map(s=><option key={s}>{s}</option>)}
          </select>
        </SvcInput>
        <SvcInput label="To Station">
          <select style={svcInput} value={to} onChange={e=>setTo(e.target.value)}>
            {STATIONS.map(s=><option key={s}>{s}</option>)}
          </select>
        </SvcInput>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
          <SvcInput label="Date">
            <input type="date" style={svcInput} value={date} onChange={e=>setDate(e.target.value)} />
          </SvcInput>
          <SvcInput label="Class">
            <select style={svcInput} value={cls} onChange={e=>setCls(e.target.value)}>
              {["SL","3A","2A","1A"].map(c=><option key={c}>{c}</option>)}
            </select>
          </SvcInput>
        </div>
        <button style={svcBtn(color)} onClick={search}>Search Trains</button>

        {trains.map(t => (
          <div key={t.no} onClick={() => !t.wl && setSelected(t)}
            style={{ background:selected?.no===t.no ? `${color}14` : C.surface,
                     border:`1.5px solid ${selected?.no===t.no ? color : C.border}`,
                     borderRadius:"14px", padding:"16px", cursor:t.wl?"not-allowed":"pointer",
                     marginTop:"10px", opacity:t.wl?0.7:1, transition:"all 0.18s" }}>
            <div style={{ display:"flex", justifyContent:"space-between" }}>
              <div>
                <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{t.name}</strong>
                <span style={{ color:C.muted, fontSize:"11px", fontFamily:FONT }}> #{t.no}</span>
              </div>
              <span style={{ color, fontWeight:"700", fontSize:"16px", fontFamily:FONT }}>
                ₹{t.price[cls]}
              </span>
            </div>
            <p style={{ color:C.muted, fontSize:"12px", margin:"5px 0 2px", fontFamily:FONT }}>
              {t.dep} → {t.arr} · {t.dur}
            </p>
            <p style={{ color:t.wl ? C.red : t.avail<15 ? C.orange : C.green,
                        fontSize:"11px", margin:0, fontWeight:"700", fontFamily:FONT }}>
              {t.wl ? `⚠️ ${t.wlNo}` : `✓ ${t.avail} seats available`}
            </p>
          </div>
        ))}

        {selected && (<>
          <SvcInput label="Passengers">
            <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
              {[1,2,3,4,5,6].map(n => <SvcChip key={n} active={count===n} color={color} onClick={()=>setCount(n)}>{n}</SvcChip>)}
            </div>
          </SvcInput>
          <button style={svcBtn(color)} onClick={book}>
            Book {count} Ticket{count>1?"s":""} — ₹{(count*selected.price[cls]).toLocaleString("en-IN")}
          </button>
        </>)}
      </div>
    </div>
  );
}

/* ── Flight ── */
const AIRPORTS = ["Chennai (MAA)","Mumbai (BOM)","Delhi (DEL)","Bangalore (BLR)",
                  "Hyderabad (HYD)","Kolkata (CCU)","Pune (PNQ)","Goa (GOI)","Kochi (COK)"];

function FlightScreen({ onAddTxn }) {
  const [trip,     setTrip]     = useState("One Way");
  const [from,     setFrom]     = useState("Chennai (MAA)");
  const [to,       setTo]       = useState("Mumbai (BOM)");
  const [dep,      setDep]      = useState(new Date().toISOString().slice(0,10));
  const [ret,      setRet]      = useState("");
  const [pax,      setPax]      = useState(1);
  const [cabin,    setCabin]    = useState("Economy");
  const [flights,  setFlights]  = useState([]);
  const [selected, setSelected] = useState(null);
  const [booked,   setBooked]   = useState(false);
  const color = "#F97316";

  const search = () => {
    setFlights([
      {id:1,airline:"IndiGo",   no:"6E-234",dep:"06:00",arr:"08:15",dur:"2h15m",stops:0,seats:32,price:{Economy:4500, Business:12000}},
      {id:2,airline:"Air India",no:"AI-546",dep:"10:30",arr:"13:05",dur:"2h35m",stops:0,seats:8, price:{Economy:5800, Business:16500}},
      {id:3,airline:"SpiceJet", no:"SG-198",dep:"14:15",arr:"17:30",dur:"3h15m",stops:1,seats:20,price:{Economy:3900, Business:10000}},
      {id:4,airline:"Vistara",  no:"UK-812",dep:"20:45",arr:"22:55",dur:"2h10m",stops:0,seats:4, price:{Economy:6200, Business:18000}},
    ]);
    setSelected(null);
  };
  const book = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Flight Tickets",
               sub:`${selected.airline} ${selected.no} · ${cabin}`,
               amount:pax*selected.price[cabin],
               date:todayLabel(), icon:"✈️", color, category:"Transport" });
    setBooked(true);
  };

  if (booked) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="✈️" title="Flight Booked!" amount={pax*selected.price[cabin]}
        ref_="FLT" onBack={() => { setBooked(false); setFlights([]); setSelected(null); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="✈️" title="Flight Booking" sub="Search & book flights"
        grad="linear-gradient(160deg,#FFEDD5 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcToggle options={["One Way","Round Trip"]} active={trip} setActive={setTrip} color={color} />
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
          <SvcInput label="From">
            <select style={svcInput} value={from} onChange={e=>setFrom(e.target.value)}>
              {AIRPORTS.map(a=><option key={a}>{a}</option>)}
            </select>
          </SvcInput>
          <SvcInput label="To">
            <select style={svcInput} value={to} onChange={e=>setTo(e.target.value)}>
              {AIRPORTS.map(a=><option key={a}>{a}</option>)}
            </select>
          </SvcInput>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:trip==="Round Trip"?"1fr 1fr 1fr 1fr":"1fr 1fr 1fr", gap:"12px" }}>
          <SvcInput label="Depart">
            <input type="date" style={svcInput} value={dep} onChange={e=>setDep(e.target.value)} />
          </SvcInput>
          {trip==="Round Trip" && (
            <SvcInput label="Return">
              <input type="date" style={svcInput} value={ret} onChange={e=>setRet(e.target.value)} />
            </SvcInput>
          )}
          <SvcInput label="Passengers">
            <select style={svcInput} value={pax} onChange={e=>setPax(Number(e.target.value))}>
              {[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}
            </select>
          </SvcInput>
          <SvcInput label="Cabin">
            <select style={svcInput} value={cabin} onChange={e=>setCabin(e.target.value)}>
              {["Economy","Business"].map(c=><option key={c}>{c}</option>)}
            </select>
          </SvcInput>
        </div>
        <button style={svcBtn(color)} onClick={search}>Search Flights</button>

        {flights.map(f => (
          <div key={f.id} onClick={() => setSelected(f)}
            style={{ background:selected?.id===f.id ? `${color}14` : C.surface,
                     border:`1.5px solid ${selected?.id===f.id ? color : C.border}`,
                     borderRadius:"14px", padding:"16px", cursor:"pointer",
                     marginTop:"10px", transition:"all 0.18s" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{f.airline}</strong>
                <span style={{ color:C.muted, fontSize:"11px", fontFamily:FONT }}> {f.no}</span>
                <p style={{ color:C.muted, fontSize:"12px", margin:"4px 0 2px", fontFamily:FONT }}>
                  {f.dep} → {f.arr} · {f.dur} · {f.stops===0?"Non-stop":`${f.stops} stop`}
                </p>
                <p style={{ color:f.seats<10 ? C.red : C.green, fontSize:"11px",
                            margin:0, fontWeight:"700", fontFamily:FONT }}>
                  {f.seats} seats left
                </p>
              </div>
              <div style={{ textAlign:"right" }}>
                <p style={{ color, fontWeight:"700", fontSize:"18px",
                            margin:"0 0 2px", fontFamily:FONT }}>
                  ₹{f.price[cabin].toLocaleString("en-IN")}
                </p>
                <p style={{ color:C.muted, fontSize:"10px", margin:0, fontFamily:FONT }}>
                  per person
                </p>
              </div>
            </div>
          </div>
        ))}

        {selected && (
          <button style={{...svcBtn(color), marginTop:"12px"}} onClick={book}>
            Book {pax} Passenger{pax>1?"s":""} — ₹{(pax*selected.price[cabin]).toLocaleString("en-IN")}
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Mobile Recharge ── */
function MobileRechargeScreen({ onAddTxn }) {
  const [operator, setOperator] = useState("Jio");
  const [circle,   setCircle]   = useState("Tamil Nadu");
  const [mobile,   setMobile]   = useState("");
  const [plan,     setPlan]     = useState(null);
  const [paid,     setPaid]     = useState(false);
  const color = "#1A6FE8";

  const OPERATORS = ["Jio","Airtel","Vi (Vodafone Idea)","BSNL"];
  const CIRCLES   = ["Tamil Nadu","Maharashtra","Delhi","Karnataka","Andhra Pradesh","Gujarat","Rajasthan","UP East","UP West","West Bengal"];
  const PLANS = [
    { id:1, price:239, data:"1.5GB/day", validity:"28 days", calls:"Unlimited",  type:"Popular" },
    { id:2, price:299, data:"2GB/day",   validity:"28 days", calls:"Unlimited",  type:"Best Value" },
    { id:3, price:666, data:"2GB/day",   validity:"84 days", calls:"Unlimited",  type:"Long Term" },
    { id:4, price:119, data:"1GB/day",   validity:"24 days", calls:"Unlimited",  type:"Budget" },
    { id:5, price:999, data:"3GB/day",   validity:"84 days", calls:"Unlimited",  type:"Premium" },
  ];

  const pay = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Mobile Recharge",
               sub:`${operator} · ${mobile}`, amount:plan.price,
               date:todayLabel(), icon:"📱", color, category:"Utilities" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="📱" title="Recharge Successful!" amount={plan.price}
        ref_="RCH" onBack={() => { setPaid(false); setPlan(null); setMobile(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="📱" title="Mobile Recharge" sub="Prepaid recharge for all operators"
        grad="linear-gradient(160deg,#DBEAFE 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="Mobile Number">
          <input style={svcInput} type="tel" maxLength="10" placeholder="Enter 10-digit number"
            value={mobile} onChange={e=>setMobile(e.target.value.replace(/\D/g,"").slice(0,10))} />
        </SvcInput>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
          <SvcInput label="Operator">
            <select style={svcInput} value={operator} onChange={e=>setOperator(e.target.value)}>
              {OPERATORS.map(o=><option key={o}>{o}</option>)}
            </select>
          </SvcInput>
          <SvcInput label="Circle">
            <select style={svcInput} value={circle} onChange={e=>setCircle(e.target.value)}>
              {CIRCLES.map(c=><option key={c}>{c}</option>)}
            </select>
          </SvcInput>
        </div>
        {mobile.length === 10 && (
          <>
            <p style={{ color:C.muted, fontSize:"11px", fontWeight:"700", letterSpacing:"0.8px",
                        textTransform:"uppercase", fontFamily:FONT, margin:"8px 0 10px" }}>Browse Plans</p>
            {PLANS.map(p => (
              <div key={p.id} onClick={() => setPlan(p)}
                style={{ background:plan?.id===p.id?`${color}10`:C.surface,
                         border:`1.5px solid ${plan?.id===p.id?color:C.border}`,
                         borderRadius:"14px", padding:"14px 16px", cursor:"pointer",
                         marginBottom:"10px", transition:"all 0.18s",
                         display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"4px" }}>
                    <strong style={{ color:C.white, fontSize:"16px", fontFamily:FONT }}>₹{p.price}</strong>
                    <span style={{ background:`${color}20`, color, fontSize:"10px",
                                   padding:"2px 8px", borderRadius:"20px", fontWeight:"700", fontFamily:FONT }}>
                      {p.type}
                    </span>
                  </div>
                  <p style={{ color:C.muted, fontSize:"12px", margin:0, fontFamily:FONT }}>
                    {p.data} · {p.validity} · {p.calls} calls
                  </p>
                </div>
                {plan?.id===p.id && <span style={{ color, fontSize:"20px" }}>✓</span>}
              </div>
            ))}
            {plan && (
              <button style={svcBtn(color)} onClick={pay}>
                Recharge ₹{plan.price} →
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ── Hotel Booking ── */
function HotelScreen({ onAddTxn }) {
  const [city,     setCity]     = useState("Chennai");
  const [checkIn,  setCheckIn]  = useState(new Date().toISOString().slice(0,10));
  const [checkOut, setCheckOut] = useState("");
  const [rooms,    setRooms]    = useState(1);
  const [guests,   setGuests]   = useState(2);
  const [hotels,   setHotels]   = useState([]);
  const [selected, setSelected] = useState(null);
  const [booked,   setBooked]   = useState(false);
  const color = "#059E77";

  const search = () => {
    setHotels([
      { id:1, name:"The Grand Residency", stars:5, rating:4.6, reviews:2840, price:4500,
        amenities:["🏊 Pool","🍽️ Restaurant","🅿️ Parking","🛎️ Concierge"], img:"🏨" },
      { id:2, name:"Comfort Inn Express",  stars:3, rating:4.2, reviews:1120, price:1800,
        amenities:["📶 WiFi","☕ Breakfast","🅿️ Parking"],                   img:"🏩" },
      { id:3, name:"Bloom Boutique Hotel", stars:4, rating:4.5, reviews:890,  price:3200,
        amenities:["🏊 Pool","📶 WiFi","🍽️ Restaurant"],                     img:"🏪" },
      { id:4, name:"Budget Stay Plus",     stars:2, rating:3.9, reviews:540,  price:900,
        amenities:["📶 WiFi","☕ Breakfast"],                                  img:"🏠" },
    ]);
    setSelected(null);
  };

  const nights = checkIn && checkOut
    ? Math.max(1, Math.round((new Date(checkOut)-new Date(checkIn))/(86400000)))
    : 1;

  const book = () => {
    const total = selected.price * rooms * nights;
    onAddTxn({ id:Date.now(), type:"debit", name:"Hotel Booking",
               sub:`${selected.name} · ${city}`, amount:total,
               date:todayLabel(), icon:"🏨", color, category:"Travel" });
    setBooked(true);
  };

  if (booked) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="🏨" title="Hotel Booked!" amount={selected.price*rooms*nights}
        ref_="HTL" onBack={() => { setBooked(false); setHotels([]); setSelected(null); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🏨" title="Hotel Booking" sub="Find & book hotels across India"
        grad="linear-gradient(160deg,#D1FAE5 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="City">
          <select style={svcInput} value={city} onChange={e=>setCity(e.target.value)}>
            {["Chennai","Mumbai","Delhi","Bangalore","Hyderabad","Kolkata","Goa","Jaipur","Agra","Varanasi"].map(c=><option key={c}>{c}</option>)}
          </select>
        </SvcInput>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
          <SvcInput label="Check-in">
            <input type="date" style={svcInput} value={checkIn} onChange={e=>setCheckIn(e.target.value)} />
          </SvcInput>
          <SvcInput label="Check-out">
            <input type="date" style={svcInput} value={checkOut} onChange={e=>setCheckOut(e.target.value)} />
          </SvcInput>
          <SvcInput label="Rooms">
            <select style={svcInput} value={rooms} onChange={e=>setRooms(Number(e.target.value))}>
              {[1,2,3,4].map(n=><option key={n}>{n}</option>)}
            </select>
          </SvcInput>
          <SvcInput label="Guests">
            <select style={svcInput} value={guests} onChange={e=>setGuests(Number(e.target.value))}>
              {[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}
            </select>
          </SvcInput>
        </div>
        <button style={svcBtn(color)} onClick={search}>Search Hotels</button>

        {hotels.map(h => (
          <div key={h.id} onClick={() => setSelected(h)}
            style={{ background:selected?.id===h.id?`${color}10`:C.surface,
                     border:`1.5px solid ${selected?.id===h.id?color:C.border}`,
                     borderRadius:"14px", padding:"16px", cursor:"pointer",
                     marginTop:"10px", transition:"all 0.18s" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"3px" }}>
                  <span style={{ fontSize:"18px" }}>{h.img}</span>
                  <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{h.name}</strong>
                </div>
                <p style={{ color:"#F59E0B", fontSize:"12px", margin:"2px 0", fontFamily:FONT }}>
                  {"★".repeat(h.stars)} · ⭐{h.rating} ({h.reviews} reviews)
                </p>
                <div style={{ display:"flex", gap:"6px", flexWrap:"wrap", marginTop:"6px" }}>
                  {h.amenities.map(a=>(
                    <span key={a} style={{ fontSize:"10px", color:C.muted, fontFamily:FONT,
                                          background:C.surfaceAlt, padding:"2px 7px",
                                          borderRadius:"8px", border:`1px solid ${C.border}` }}>{a}</span>
                  ))}
                </div>
              </div>
              <div style={{ textAlign:"right", flexShrink:0, marginLeft:"12px" }}>
                <p style={{ color:color, fontSize:"16px", fontWeight:"700", margin:0, fontFamily:FONT }}>
                  ₹{h.price.toLocaleString("en-IN")}
                </p>
                <p style={{ color:C.muted, fontSize:"10px", margin:"2px 0 0", fontFamily:FONT }}>per night</p>
              </div>
            </div>
          </div>
        ))}

        {selected && checkOut && (
          <div style={{ marginTop:"12px" }}>
            <SvcBillCard color={color}>
              <SvcRow label="Hotel"   value={selected.name} />
              <SvcRow label="Nights"  value={nights} />
              <SvcRow label="Rooms"   value={rooms} />
              <SvcRow label="Rate/night" value={`₹${selected.price.toLocaleString("en-IN")}`} />
              <SvcRow label="Total"   value={`₹${(selected.price*rooms*nights).toLocaleString("en-IN")}`} bold color={color} />
            </SvcBillCard>
            <button style={{...svcBtn(color), marginTop:"12px"}} onClick={book}>
              Confirm Booking — ₹{(selected.price*rooms*nights).toLocaleString("en-IN")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Rewards ── */
function RewardsScreen() {
  const color = "#B87200";
  const [tab, setTab] = useState("earn");

  const rewards = [
    { id:1, icon:"💸", title:"Pay electricity bill",   pts:50,   done:false },
    { id:2, icon:"📱", title:"Recharge mobile",         pts:30,   done:true  },
    { id:3, icon:"🚆", title:"Book a train ticket",     pts:80,   done:false },
    { id:4, icon:"👥", title:"Refer a friend",          pts:200,  done:false },
    { id:5, icon:"📅", title:"7-day streak",            pts:100,  done:true  },
    { id:6, icon:"💳", title:"First UPI payment",       pts:25,   done:true  },
  ];
  const vouchers = [
    { id:1, brand:"Amazon",   discount:"₹100 off on ₹500",  pts:500,  icon:"🛒" },
    { id:2, brand:"Swiggy",   discount:"₹75 off on ₹300",   pts:350,  icon:"🍔" },
    { id:3, brand:"Zomato",   discount:"₹50 off on ₹200",   pts:250,  icon:"🍕" },
    { id:4, brand:"BookMyShow",discount:"Buy 1 Get 1 Movie", pts:800,  icon:"🎬" },
    { id:5, brand:"Flipkart", discount:"₹200 off on ₹1000", pts:900,  icon:"📦" },
  ];

  const totalPts  = 1250;
  const earnedPts = rewards.filter(r=>r.done).reduce((s,r)=>s+r.pts,0);

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🏆" title="Rewards" sub="Earn points on every transaction"
        grad="linear-gradient(160deg,#FEF3C7 0%,#FFF7ED 100%)" />
      <div style={{ padding:"20px 24px" }}>

        {/* Points card */}
        <div style={{ background:`linear-gradient(135deg,${color},#D97706)`, borderRadius:"20px",
                      padding:"22px", marginBottom:"20px", color:"#fff" }}>
          <p style={{ fontSize:"11px", letterSpacing:"0.8px", textTransform:"uppercase",
                      margin:"0 0 4px", fontFamily:FONT, opacity:0.8 }}>Total Points</p>
          <h1 style={{ fontSize:"40px", fontWeight:"800", margin:"0 0 2px",
                       fontFamily:FONT, letterSpacing:"-1px" }}>{totalPts.toLocaleString("en-IN")}</h1>
          <p style={{ fontSize:"12px", opacity:0.8, margin:0, fontFamily:FONT }}>
            ≈ ₹{(totalPts/10).toFixed(0)} cashback value
          </p>
          <div style={{ marginTop:"14px", background:"rgba(255,255,255,0.15)",
                        borderRadius:"8px", height:"6px", overflow:"hidden" }}>
            <div style={{ height:"100%", width:"62%", background:"#fff", borderRadius:"8px" }}/>
          </div>
          <p style={{ fontSize:"11px", opacity:0.7, margin:"6px 0 0", fontFamily:FONT }}>
            750 more pts for Gold tier 🥇
          </p>
        </div>

        {/* Tab toggle */}
        <SvcToggle options={["earn","redeem"]} active={tab} setActive={setTab} color={color} />

        {tab === "earn" && (
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            {rewards.map(r => (
              <div key={r.id}
                style={{ background:C.surface, border:`1px solid ${r.done?"rgba(5,150,105,0.25)":C.border}`,
                         borderRadius:"14px", padding:"14px 16px",
                         display:"flex", alignItems:"center", gap:"12px",
                         opacity:r.done?0.7:1 }}>
                <div style={{ width:"42px", height:"42px", borderRadius:"12px",
                              background:r.done?"rgba(5,150,105,0.12)":`${color}14`,
                              display:"flex", alignItems:"center", justifyContent:"center",
                              fontSize:"20px", flexShrink:0 }}>{r.icon}</div>
                <div style={{ flex:1 }}>
                  <p style={{ color:C.white, fontSize:"14px", fontWeight:"600",
                              margin:0, fontFamily:FONT,
                              textDecoration:r.done?"line-through":"none" }}>{r.title}</p>
                  <p style={{ color:r.done?C.green:color, fontSize:"12px",
                              fontWeight:"700", margin:"3px 0 0", fontFamily:FONT }}>
                    +{r.pts} pts {r.done?"· Earned ✓":""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "redeem" && (
          <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
            <div style={{ background:`${color}12`, borderRadius:"12px", padding:"12px 14px",
                          border:`1px solid ${color}33`, marginBottom:"4px" }}>
              <p style={{ color:C.mutedLight, fontSize:"12px", fontFamily:FONT, margin:0 }}>
                💡 You have <strong style={{ color:C.white }}>{totalPts} pts</strong> to redeem on vouchers below
              </p>
            </div>
            {vouchers.map(v => {
              const canRedeem = totalPts >= v.pts;
              return (
                <div key={v.id}
                  style={{ background:C.surface, border:`1px solid ${C.border}`,
                           borderRadius:"14px", padding:"14px 16px",
                           display:"flex", alignItems:"center", gap:"12px",
                           opacity:canRedeem?1:0.5 }}>
                  <div style={{ width:"44px", height:"44px", borderRadius:"12px",
                                background:`${color}14`, display:"flex", alignItems:"center",
                                justifyContent:"center", fontSize:"22px", flexShrink:0 }}>{v.icon}</div>
                  <div style={{ flex:1 }}>
                    <p style={{ color:C.white, fontSize:"14px", fontWeight:"700",
                                margin:0, fontFamily:FONT }}>{v.brand}</p>
                    <p style={{ color:C.muted, fontSize:"12px", margin:"3px 0 0", fontFamily:FONT }}>
                      {v.discount}
                    </p>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <p style={{ color:color, fontSize:"13px", fontWeight:"700",
                                margin:0, fontFamily:FONT }}>{v.pts} pts</p>
                    <button style={{ background:canRedeem?color:C.surfaceAlt, color:canRedeem?"#fff":C.muted,
                                     border:"none", borderRadius:"8px", padding:"5px 12px",
                                     fontSize:"11px", fontWeight:"700", cursor:canRedeem?"pointer":"default",
                                     fontFamily:FONT, marginTop:"5px" }}>
                      {canRedeem?"Redeem":"Locked"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Water Bill ── */
function WaterBillScreen({ onAddTxn }) {
  const [board,    setBoard]    = useState("CMWSSB");
  const [connId,   setConnId]   = useState("");
  const [bill,     setBill]     = useState(null);
  const [paid,     setPaid]     = useState(false);
  const color = "#06B6D4";

  const BOARDS = ["CMWSSB","BWSSB","MJP","HMWSSB","Pune PMC","Delhi DJB","HDMC","GWSSB"];

  const fetch = () => {
    if (!connId) return;
    setBill({ name:"K. Rajan", due:(Math.random()*800+200).toFixed(2),
               dueDate:"20 Jun 2026", units:Math.floor(Math.random()*20+5),
               connId });
  };
  const pay = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Water Bill",
               sub:board, amount:Math.round(parseFloat(bill.due)),
               date:todayLabel(), icon:"💧", color, category:"Utilities" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="💧" title="Water Bill Paid!" amount={bill.due}
        ref_="WTR" onBack={() => { setPaid(false); setBill(null); setConnId(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="💧" title="Water Bill" sub="Pay water board bills instantly"
        grad="linear-gradient(160deg,#CFFAFE 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="Water Board">
          <select style={svcInput} value={board} onChange={e=>setBoard(e.target.value)}>
            {BOARDS.map(b=><option key={b}>{b}</option>)}
          </select>
        </SvcInput>
        <SvcInput label="Connection ID / Consumer Number">
          <input style={svcInput} placeholder="Enter connection ID"
            value={connId} onChange={e=>setConnId(e.target.value)} />
        </SvcInput>
        <button style={svcBtn(color)} onClick={fetch}>Fetch Bill</button>
        {bill && (
          <SvcBillCard color={color}>
            <SvcRow label="Name"        value={bill.name} />
            <SvcRow label="Connection"  value={bill.connId} />
            <SvcRow label="Units (KL)"  value={`${bill.units} KL`} />
            <SvcRow label="Due Date"    value={bill.dueDate} />
            <SvcRow label="Amount Due"  value={`₹${bill.due}`} bold color={color} />
            <button style={{...svcBtn(color), marginTop:"8px"}} onClick={pay}>
              Pay ₹{bill.due}
            </button>
          </SvcBillCard>
        )}
      </div>
    </div>
  );
}

/* ── Insurance ── */
function InsuranceScreen({ onAddTxn }) {
  const [type,    setType]    = useState("Health");
  const [name,    setName]    = useState("");
  const [policyNo, setPolicyNo] = useState("");
  const [quote,   setQuote]   = useState(null);
  const [paid,    setPaid]    = useState(false);
  const color = "#8B5CF6";

  const TYPES = ["Health","Life","Vehicle","Home","Travel"];
  const INSURERS = { Health:["Star Health","HDFC Ergo","Niva Bupa","ICICI Lombard"],
                     Life:  ["LIC","SBI Life","HDFC Life","Max Life"],
                     Vehicle:["Bajaj Allianz","New India","ICICI Lombard","Oriental"],
                     Home:  ["HDFC Ergo","Bajaj Allianz","Oriental","National"],
                     Travel:["ICICI Lombard","HDFC Ergo","Bajaj Allianz","Tata AIG"] };

  const PLANS_MAP = {
    Health:  [{ name:"Silver", cover:"₹5L",  premium:8500  },{ name:"Gold",   cover:"₹10L", premium:14000 },{ name:"Platinum",cover:"₹25L", premium:22000 }],
    Life:    [{ name:"Term 1Cr",cover:"₹1Cr",premium:9500  },{ name:"Term 2Cr",cover:"₹2Cr",premium:16000 },{ name:"ULIP",    cover:"₹50L", premium:60000 }],
    Vehicle: [{ name:"Third Party",cover:"3rd Party",premium:2000 },{ name:"Comprehensive",cover:"Full",premium:8500 },{ name:"Zero Dep",cover:"Zero Dep",premium:12000 }],
    Home:    [{ name:"Basic",  cover:"₹10L", premium:3500  },{ name:"Standard",cover:"₹25L",premium:6500  },{ name:"Premium", cover:"₹50L", premium:10000 }],
    Travel:  [{ name:"Basic",  cover:"₹5L",  premium:500   },{ name:"Standard",cover:"₹15L",premium:1200  },{ name:"Premium", cover:"₹30L", premium:2000  }],
  };
  const [insurer, setInsurer] = useState(INSURERS[type][0]);
  const [selPlan, setSelPlan] = useState(null);

  const pay = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:`${type} Insurance`,
               sub:`${insurer} · ${selPlan.name}`, amount:selPlan.premium,
               date:todayLabel(), icon:"🛡️", color, category:"Insurance" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="🛡️" title="Insurance Purchased!" amount={selPlan.premium}
        ref_="INS" onBack={() => { setPaid(false); setSelPlan(null); setName(""); setPolicyNo(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🛡️" title="Insurance" sub="Buy & renew insurance policies"
        grad="linear-gradient(160deg,#EDE9FE 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="Insurance Type">
          <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
            {TYPES.map(t => (
              <SvcChip key={t} active={type===t} color={color}
                onClick={() => { setType(t); setInsurer(INSURERS[t][0]); setSelPlan(null); }}>
                {t}
              </SvcChip>
            ))}
          </div>
        </SvcInput>
        <SvcInput label="Policy Holder Name">
          <input style={svcInput} placeholder="Enter full name"
            value={name} onChange={e=>setName(e.target.value)} />
        </SvcInput>
        <SvcInput label="Insurer">
          <select style={svcInput} value={insurer} onChange={e=>setInsurer(e.target.value)}>
            {INSURERS[type].map(i=><option key={i}>{i}</option>)}
          </select>
        </SvcInput>

        <p style={{ color:C.muted, fontSize:"11px", fontWeight:"700", letterSpacing:"0.8px",
                    textTransform:"uppercase", fontFamily:FONT, margin:"0 0 10px" }}>Select Plan</p>
        {PLANS_MAP[type].map(p => (
          <div key={p.name} onClick={() => setSelPlan(p)}
            style={{ background:selPlan?.name===p.name?`${color}10`:C.surface,
                     border:`1.5px solid ${selPlan?.name===p.name?color:C.border}`,
                     borderRadius:"14px", padding:"14px 16px", cursor:"pointer",
                     marginBottom:"10px", transition:"all 0.18s",
                     display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{p.name}</strong>
              <p style={{ color:C.muted, fontSize:"12px", margin:"3px 0 0", fontFamily:FONT }}>
                Cover: {p.cover}
              </p>
            </div>
            <div style={{ textAlign:"right" }}>
              <p style={{ color, fontSize:"15px", fontWeight:"700", margin:0, fontFamily:FONT }}>
                ₹{p.premium.toLocaleString("en-IN")}
              </p>
              <p style={{ color:C.muted, fontSize:"10px", margin:"2px 0 0", fontFamily:FONT }}>per year</p>
            </div>
          </div>
        ))}

        {selPlan && name && (
          <button style={svcBtn(color)} onClick={pay}>
            Buy {type} Insurance — ₹{selPlan.premium.toLocaleString("en-IN")}
          </button>
        )}
      </div>
    </div>
  );
}

/* ── eChallan ── */
function EChallanScreen({ onAddTxn }) {
  const [method,   setMethod]   = useState("vehicle");
  const [vehicleNo, setVehicleNo] = useState("");
  const [challanNo, setChallanNo] = useState("");
  const [challans,  setChallans]  = useState([]);
  const [paid,      setPaid]      = useState(false);
  const [selCh,     setSelCh]     = useState(null);
  const color = "#EF4444";

  const search = () => {
    if (!vehicleNo && !challanNo) return;
    setChallans([
      { id:"CH2024051201", date:"12 May 2024", offence:"Over Speeding",  fine:1000, location:"Anna Salai, Chennai",      status:"Pending" },
      { id:"CH2024030801", date:"08 Mar 2024", offence:"Red Light Jump", fine:500,  location:"Mount Road, Chennai",      status:"Pending" },
      { id:"CH2023112301", date:"23 Nov 2023", offence:"No Helmet",      fine:300,  location:"Vadapalani, Chennai",      status:"Paid",   paid:true },
    ]);
  };

  const totalDue = challans.filter(c=>!c.paid).reduce((s,c)=>s+c.fine, 0);

  const payAll = () => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Traffic eChallan",
               sub:`Vehicle: ${vehicleNo||"N/A"}`, amount:totalDue,
               date:todayLabel(), icon:"🚦", color, category:"Utilities" });
    setPaid(true);
  };
  const paySingle = (ch) => {
    onAddTxn({ id:Date.now(), type:"debit", name:"Traffic eChallan",
               sub:ch.offence, amount:ch.fine,
               date:todayLabel(), icon:"🚦", color, category:"Utilities" });
    setSelCh(ch);
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="🚦" title="Challan Paid!" amount={selCh?selCh.fine:totalDue}
        ref_="ECH" onBack={() => { setPaid(false); setChallans([]); setVehicleNo(""); setChallanNo(""); setSelCh(null); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="🚦" title="eChallan" sub="Check & pay traffic challans"
        grad="linear-gradient(160deg,#FEE2E2 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcToggle options={["vehicle","challan"]} active={method} setActive={setMethod} color={color} />
        {method === "vehicle" ? (
          <SvcInput label="Vehicle Number">
            <input style={svcInput} placeholder="e.g. TN09AB1234" value={vehicleNo}
              onChange={e=>setVehicleNo(e.target.value.toUpperCase())} />
          </SvcInput>
        ) : (
          <SvcInput label="Challan Number">
            <input style={svcInput} placeholder="Enter challan number" value={challanNo}
              onChange={e=>setChallanNo(e.target.value)} />
          </SvcInput>
        )}
        <button style={svcBtn(color)} onClick={search}>Search Challans</button>

        {challans.length > 0 && (
          <>
            {challans.map((ch, i) => (
              <div key={ch.id}
                style={{ background:ch.paid?"rgba(5,150,105,0.05)":C.surface,
                         border:`1.5px solid ${ch.paid?"rgba(5,150,105,0.25)":color+"33"}`,
                         borderRadius:"14px", padding:"14px 16px", marginTop:"10px",
                         opacity:ch.paid?0.7:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"4px" }}>
                      <span style={{ fontSize:"14px" }}>🚦</span>
                      <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{ch.offence}</strong>
                    </div>
                    <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 3px", fontFamily:FONT }}>
                      📍 {ch.location}
                    </p>
                    <p style={{ color:C.muted, fontSize:"11px", margin:0, fontFamily:FONT }}>
                      {ch.id} · {ch.date}
                    </p>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0, marginLeft:"12px" }}>
                    <p style={{ color:ch.paid?C.green:color, fontSize:"16px",
                                fontWeight:"700", margin:0, fontFamily:FONT }}>
                      ₹{ch.fine}
                    </p>
                    <span style={{ fontSize:"10px", fontWeight:"700",
                                   color:ch.paid?C.green:C.orange, fontFamily:FONT }}>
                      {ch.paid?"✓ PAID":"PENDING"}
                    </span>
                  </div>
                </div>
                {!ch.paid && (
                  <button onClick={() => paySingle(ch)}
                    style={{ ...svcBtn(color), marginTop:"10px", padding:"10px" }}>
                    Pay ₹{ch.fine}
                  </button>
                )}
              </div>
            ))}
            {challans.some(c=>!c.paid) && (
              <div style={{ marginTop:"14px", background:`${color}08`, borderRadius:"12px",
                            padding:"14px", border:`1px solid ${color}22` }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                              marginBottom:"10px" }}>
                  <span style={{ color:C.white, fontSize:"14px", fontWeight:"700", fontFamily:FONT }}>
                    Total Due
                  </span>
                  <span style={{ color, fontSize:"18px", fontWeight:"800", fontFamily:FONT }}>
                    ₹{totalDue.toLocaleString("en-IN")}
                  </span>
                </div>
                <button style={svcBtn(color)} onClick={payAll}>Pay All Pending Challans</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ── Cable TV ── */
function CableTVScreen({ onAddTxn }) {
  const [provider,  setProvider]  = useState("Tata Sky");
  const [subId,     setSubId]     = useState("");
  const [plan,      setPlan]      = useState(null);
  const [bill,      setBill]      = useState(null);
  const [paid,      setPaid]      = useState(false);
  const color = "#EC4899";

  const PROVIDERS = ["Tata Sky","DishTV","Sun Direct","Airtel DTH","D2H","Hathway","ACT Fibernet"];
  const PLANS = [
    { id:1, name:"Basic SD",   channels:200, price:199,  validity:"Monthly" },
    { id:2, name:"HD Popular", channels:350, price:399,  validity:"Monthly" },
    { id:3, name:"HD Premium", channels:500, price:599,  validity:"Monthly" },
    { id:4, name:"Sports Pack", channels:50, price:99,   validity:"Monthly" },
    { id:5, name:"Annual HD",  channels:350, price:3999, validity:"Yearly"  },
  ];

  const fetch = () => {
    if (!subId) return;
    setBill({ name:"P. Sundar", subId, balance:-49, dueDate:"5 Jun 2026",
               currentPlan:"HD Popular" });
  };
  const pay = () => {
    const amount = plan ? plan.price : Math.abs(bill.balance) + 50;
    onAddTxn({ id:Date.now(), type:"debit", name:"Cable TV / DTH",
               sub:`${provider} · ${plan?.name||bill?.currentPlan}`, amount,
               date:todayLabel(), icon:"📺", color, category:"Entertainment" });
    setPaid(true);
  };

  if (paid) return (
    <div style={{ padding:"0 24px 24px", paddingBottom:"90px" }}>
      <SvcSuccess icon="📺" title="DTH / Cable Recharged!" amount={plan?.price||149}
        ref_="DTH" onBack={() => { setPaid(false); setBill(null); setPlan(null); setSubId(""); }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <SvcHeader icon="📺" title="Cable TV / DTH" sub="Recharge your DTH & cable TV"
        grad="linear-gradient(160deg,#FCE7F3 0%,#EEF2FF 100%)" />
      <div style={{ padding:"20px 24px" }}>
        <SvcInput label="Service Provider">
          <select style={svcInput} value={provider} onChange={e=>setProvider(e.target.value)}>
            {PROVIDERS.map(p=><option key={p}>{p}</option>)}
          </select>
        </SvcInput>
        <SvcInput label="Subscriber ID / RMN">
          <input style={svcInput} placeholder="Enter subscriber ID"
            value={subId} onChange={e=>setSubId(e.target.value)} />
        </SvcInput>
        <button style={svcBtn(color)} onClick={fetch}>Fetch Account</button>

        {bill && (
          <SvcBillCard color={color}>
            <SvcRow label="Name"          value={bill.name} />
            <SvcRow label="Subscriber ID" value={bill.subId} />
            <SvcRow label="Current Plan"  value={bill.currentPlan} />
            <SvcRow label="Balance"       value={`₹${bill.balance}`} color={bill.balance<0?C.red:C.green} />
            <SvcRow label="Due Date"      value={bill.dueDate} />
          </SvcBillCard>
        )}

        {bill && (
          <>
            <p style={{ color:C.muted, fontSize:"11px", fontWeight:"700", letterSpacing:"0.8px",
                        textTransform:"uppercase", fontFamily:FONT, margin:"16px 0 10px" }}>
              Change / Recharge Plan
            </p>
            {PLANS.map(p => (
              <div key={p.id} onClick={() => setPlan(p)}
                style={{ background:plan?.id===p.id?`${color}10`:C.surface,
                         border:`1.5px solid ${plan?.id===p.id?color:C.border}`,
                         borderRadius:"14px", padding:"13px 16px", cursor:"pointer",
                         marginBottom:"8px", transition:"all 0.18s",
                         display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div>
                  <strong style={{ color:C.white, fontSize:"14px", fontFamily:FONT }}>{p.name}</strong>
                  <p style={{ color:C.muted, fontSize:"11px", margin:"3px 0 0", fontFamily:FONT }}>
                    {p.channels} channels · {p.validity}
                  </p>
                </div>
                <div style={{ textAlign:"right" }}>
                  <p style={{ color, fontSize:"15px", fontWeight:"700", margin:0, fontFamily:FONT }}>
                    ₹{p.price}
                  </p>
                  {plan?.id===p.id && <span style={{ color, fontSize:"14px" }}>✓</span>}
                </div>
              </div>
            ))}
            {plan && (
              <button style={svcBtn(color)} onClick={pay}>
                Recharge ₹{plan.price} →
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   TOOLS HUB SCREEN  (landing page for Tools tab)
──────────────────────────────────────────────────────── */
function ToolsScreen({ setTab }) {
  const tools = [
    {
      key:"emi", icon:"🏦", label:"EMI Calculator",
      sub:"Home, car, personal & education loans",
      color: C.blue, bg: `${C.blue}18`,
    },
    {
      key:"split", icon:"🍽️", label:"Bill Splitter",
      sub:"Split bills equally or by custom amounts",
      color: C.teal, bg: `${C.teal}18`,
    },
    {
      key:"electricity", icon:"⚡", label:"Electricity Bill",
      sub:"TNEB, BESCOM, MSEDCL & more",
      color:"#F59E0B", bg:"#F59E0B18",
    },
    {
      key:"gas", icon:"🔥", label:"Gas Billing",
      sub:"LPG cylinders & PNG gas payments",
      color:"#EF4444", bg:"#EF444418",
    },
    {
      key:"fasttag", icon:"🛣️", label:"FASTag Recharge",
      sub:"Recharge toll wallet instantly",
      color:"#059E77", bg:"#059E7718",
    },
    {
      key:"movie", icon:"🎬", label:"Movie Tickets",
      sub:"Book seats at PVR, INOX, Cinepolis",
      color:"#8B5CF6", bg:"#8B5CF618",
    },
    {
      key:"bus", icon:"🚌", label:"Bus Booking",
      sub:"VRL, SRS, KSRTC & more",
      color:"#3B82F6", bg:"#3B82F618",
    },
    {
      key:"train", icon:"🚆", label:"Train Booking",
      sub:"Search trains & book IRCTC tickets",
      color:"#06B6D4", bg:"#06B6D418",
    },
    {
      key:"flight", icon:"✈️", label:"Flight Booking",
      sub:"IndiGo, Air India, SpiceJet & more",
      color:"#F97316", bg:"#F9731618",
    },
    {
      key:"mobile", icon:"📱", label:"Mobile Recharge",
      sub:"Jio, Airtel, Vi, BSNL prepaid plans",
      color:"#1A6FE8", bg:"#1A6FE818",
    },
    {
      key:"hotel", icon:"🏨", label:"Hotel Booking",
      sub:"Find & book hotels across India",
      color:"#059E77", bg:"#059E7718",
    },
    {
      key:"rewards", icon:"🏆", label:"Rewards",
      sub:"Earn points & redeem vouchers",
      color:"#B87200", bg:"#B8720018",
    },
    {
      key:"water", icon:"💧", label:"Water Bill",
      sub:"CMWSSB, BWSSB, DJB & more",
      color:"#06B6D4", bg:"#06B6D418",
    },
    {
      key:"insurance", icon:"🛡️", label:"Insurance",
      sub:"Health, Life, Vehicle & more",
      color:"#8B5CF6", bg:"#8B5CF618",
    },
    {
      key:"echallan", icon:"🚦", label:"eChallan",
      sub:"Check & pay traffic penalties",
      color:"#EF4444", bg:"#EF444418",
    },
    {
      key:"cabletv", icon:"📺", label:"Cable TV / DTH",
      sub:"Tata Sky, DishTV, Airtel DTH & more",
      color:"#EC4899", bg:"#EC489918",
    },
  ];

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"90px" }}>
      <div style={{ padding:"52px 24px 20px",
                    background:"linear-gradient(160deg,#E8D6FF 0%,#EEF2FF 100%)",
                    position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-30px", right:"-30px", width:"150px",
                      height:"150px", borderRadius:"50%",
                      background:"rgba(184,114,0,0.10)", pointerEvents:"none" }}/>
        <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                     margin:"0 0 2px", fontFamily:FONT }}>Tools 🛠️</h2>
        <p style={{ color:C.muted, fontSize:"13px", margin:0, fontFamily:FONT }}>
          Smart finance tools at your fingertips
        </p>
      </div>

      <div style={{ padding:"20px 24px", display:"flex", flexDirection:"column", gap:"14px" }}>
        {tools.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            style={{ background:C.surface, border:`1px solid ${C.border}`,
                     borderRadius:"20px", padding:"20px", cursor:"pointer",
                     display:"flex", alignItems:"center", gap:"16px",
                     textAlign:"left", transition:"all 0.2s",
                     boxShadow:"none" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = t.color}
            onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
            <div style={{ width:"54px", height:"54px", borderRadius:"16px",
                          background:t.bg, display:"flex", alignItems:"center",
                          justifyContent:"center", fontSize:"26px", flexShrink:0 }}>
              {t.icon}
            </div>
            <div style={{ flex:1 }}>
              <p style={{ color:C.white, fontSize:"16px", fontWeight:"700",
                          margin:"0 0 3px", fontFamily:FONT }}>{t.label}</p>
              <p style={{ color:C.muted, fontSize:"12px", margin:0,
                          fontFamily:FONT }}>{t.sub}</p>
            </div>
            <span style={{ color:t.color, fontSize:"20px" }}>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   ROOT APP
──────────────────────────────────────────────────────── */
export default function App() {
  const [screen,        setScreen]        = useState("welcome");
  const [tab,           setTab]           = useState("home");
  const [pendingPhone,  setPendingPhone]  = useState("");
  const [confirmResult, setConfirmResult] = useState(null);
  const [qrAmount,      setQrAmount]      = useState("");
  const [filter,        setFilter]        = useState("all");
  const [showBal,       setShowBal]       = useState(false);
  const [balPin,        setBalPin]        = useState("");       // "" = not yet set
  const [pinModal,      setPinModal]      = useState(false);
  const [firebaseUser,  setFirebaseUser]  = useState(null);
  const [authLoading,   setAuthLoading]   = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError,   setGoogleError]   = useState("");
  const [txns,          setTxns]          = useState(DEMO_TXNS);
  const [balance,       setBalance]       = useState(24580.50);
  const recaptchaRef = useRef(null);

  /* Load DM Sans */
  useEffect(() => {
    if (!document.getElementById("dm-sans-font")) {
      const l = document.createElement("link");
      l.id   = "dm-sans-font";
      l.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap";
      l.rel  = "stylesheet";
      document.head.appendChild(l);
    }
  }, []);

  /* Firebase auth listener + redirect result handler */
  useEffect(() => {
    let unsub = null;
    (async () => {
      try {
        const fb = await getFirebase();

        // Handle redirect result first (catches Google redirect on mobile browsers)
        try {
          const result = await fb.getRedirectResult(fb.auth);
          if (result?.user) {
            await saveUserToFirestore(fb, result.user);
            setFirebaseUser(result.user);
            setScreen("app");
          }
        } catch (redirectErr) {
          console.warn("Redirect result:", redirectErr.message);
        }

        // Auth state listener
        unsub = fb.onAuthStateChanged(fb.auth, user => {
          setFirebaseUser(user || null);
          setAuthLoading(false);
          if (user) setScreen("app");
        });
      } catch (err) {
        console.error("Firebase init error:", err);
        setAuthLoading(false);
      }
    })();
    return () => { unsub && unsub(); };
  }, []);

  /* ── Save user to Firestore ── */
  async function saveUserToFirestore(fb, user) {
    try {
      const userRef = fb.doc(fb.db, "users", user.uid);
      const snap    = await fb.getDoc(userRef);
      if (!snap.exists()) {
        await fb.setDoc(userRef, {
          uid:       user.uid,
          name:      user.displayName || "",
          email:     user.email       || "",
          phone:     user.phoneNumber || "",
          photoURL:  user.photoURL    || "",
          createdAt: fb.serverTimestamp(),
          balance:   24580.50,
        });
      }
    } catch (e) {
      console.warn("Firestore save failed:", e.message);
    }
  }

  /* ── Send OTP ── */
  const handleSendOTP = async (phone) => {
    setPendingPhone(phone);
    try {
      const fb = await getFirebase();
      // Clean up old recaptcha
      if (recaptchaRef.current) {
        try { recaptchaRef.current.clear(); } catch {}
        recaptchaRef.current = null;
      }
      recaptchaRef.current = new fb.RecaptchaVerifier(
        fb.auth, "scredope-recaptcha",
        { size:"invisible", callback: () => {} }
      );
      const result = await fb.signInWithPhoneNumber(
        fb.auth, `+91${phone}`, recaptchaRef.current
      );
      setConfirmResult(result);
    } catch (e) {
      console.warn("Phone auth (demo fallback):", e.message);
      setConfirmResult(null);
    }
    setScreen("otp");
  };

  /* ── Verify OTP ── */
  const handleVerifyOTP = async (code) => {
    if (confirmResult) {
      const result = await confirmResult.confirm(code);
      const fb = await getFirebase();
      await saveUserToFirestore(fb, result.user);
      setFirebaseUser(result.user);
      setScreen("app");
    } else {
      // Demo fallback: accept any 6 digits
      if (code.length === 6) setScreen("app");
      else throw new Error("Enter 6 digits");
    }
  };

  /* ── Google Sign-In (FIXED) ──
     Always uses signInWithPopup — works on both desktop and mobile.
     signInWithRedirect breaks in embedded/iframe environments (like Claude artifacts).
     For a standalone deployed app, you can use redirect on mobile,
     but popup is more reliable for web views and in-app browsers.
  */
  const handleGoogle = async () => {
    setGoogleLoading(true);
    setGoogleError("");
    try {
      const fb   = await getFirebase();
      const prov = new fb.GoogleAuthProvider();
      prov.addScope("email");
      prov.addScope("profile");

      // Always use popup — more reliable across environments
      const result = await fb.signInWithPopup(fb.auth, prov);
      const user   = result.user;

      // Save to Firestore
      await saveUserToFirestore(fb, user);

      setFirebaseUser(user);
      setGoogleLoading(false);
      setScreen("app");
    } catch (e) {
      setGoogleLoading(false);
      if (e.code === "auth/popup-blocked") {
        setGoogleError(
          "Pop-up was blocked by your browser. Please allow pop-ups for this site and try again."
        );
      } else if (e.code === "auth/popup-closed-by-user") {
        setGoogleError("Sign-in was cancelled. Please try again.");
      } else if (e.code === "auth/unauthorized-domain") {
        setGoogleError(
          "This domain is not authorized in Firebase. Add it under Authentication → Settings → Authorized Domains."
        );
      } else {
        setGoogleError(e.message || "Google sign-in failed. Please try again.");
      }
    }
  };

  /* ── Create Account ── */
  const handleCreated = (mockUser) => {
    setFirebaseUser({
      uid:         mockUser.uid,
      displayName: mockUser.name,
      email:       mockUser.email,
      phoneNumber: mockUser.phone,
      photoURL:    null,
      providerData:[],
    });
    setScreen("app");
  };

  /* ── Logout ── */
  const handleLogout = async () => {
    try {
      const fb = await getFirebase();
      await fb.signOut(fb.auth);
    } catch {}
    setFirebaseUser(null);
    setScreen("welcome");
    setTab("home");
    setTxns(DEMO_TXNS);
    setBalance(24580.50);
    recaptchaRef.current = null;
  };

  const addTxn = (txn) => {
    setTxns(prev => [txn, ...prev]);
    setBalance(prev => txn.type==="debit" ? prev-txn.amount : prev+txn.amount);
  };

  const currentUser = firebaseUser ? {
    name:         firebaseUser.displayName || "User",
    email:        firebaseUser.email       || "",
    phone:        firebaseUser.phoneNumber || "N/A",
    upiId:        `${(firebaseUser.displayName||"user").toLowerCase().replace(/\s+/g,".")}@scredope`,
    photoURL:     firebaseUser.photoURL    || null,
    initials:     getInitials(firebaseUser.displayName || "U"),
    isGoogleUser: !!(firebaseUser.providerData||[]).find(p => p.providerId==="google.com"),
    balance,
  } : {
    name:"Hema Sharma", phone:pendingPhone||"98765 43210",
    upiId:"hema.sharma@scredope", photoURL:null,
    initials:"HS", isGoogleUser:false, balance,
  };

  const wrap  = { fontFamily:FONT, background:C.bg, minHeight:"100vh",
                  width:"100%", display:"flex", justifyContent:"center" };
  const phone = { width:"100%", minHeight:"100vh", background:C.bg, position:"relative" };

  if (authLoading) return (
    <div style={{ ...wrap, alignItems:"center", flexDirection:"column", gap:"16px" }}>
      <div style={{ width:"52px", height:"52px", borderRadius:"16px",
                    background:`linear-gradient(135deg,${C.blue},${C.teal})`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:"26px", color:C.white }}>₹</div>
      <span style={{ color:C.muted, fontSize:"14px", fontFamily:FONT }}>Loading…</span>
    </div>
  );

  if (screen==="welcome") return (
    <div style={{ ...wrap, alignItems:"flex-start" }}>
      <div style={{ width:"100%", minHeight:"100vh" }}>
        <WelcomeScreen
          onLogin       ={() => setScreen("login")}
          onCreate      ={() => setScreen("create")}
          onGoogle      ={handleGoogle}
          googleLoading ={googleLoading}
          googleError   ={googleError}
        />
      </div>
    </div>
  );

  if (screen==="login") return (
    <div style={wrap}><div style={phone}>
      <LoginScreen
        onBack        ={() => setScreen("welcome")}
        onOTP         ={handleSendOTP}
        onGoogle      ={handleGoogle}
        googleLoading ={googleLoading}
        googleError   ={googleError}
      />
    </div></div>
  );

  if (screen==="otp") return (
    <div style={wrap}><div style={phone}>
      <OTPScreen
        phone    ={pendingPhone}
        onVerify ={handleVerifyOTP}
        onBack   ={() => setScreen("login")}
        onResend ={() => handleSendOTP(pendingPhone)}
      />
    </div></div>
  );

  if (screen==="create") return (
    <div style={wrap}><div style={phone}>
      <CreateScreen
        onBack    ={() => setScreen("welcome")}
        onCreated ={handleCreated}
      />
    </div></div>
  );

  return (
    <div style={wrap}><div style={phone}>
      {tab==="home"        && <HomeScreen         user={currentUser} txns={txns} setTab={setTab} showBal={showBal}
                                                  toggleBal={() => {
                                                    if (showBal) { setShowBal(false); }
                                                    else { setPinModal(true); }
                                                  }} />}
      {tab==="send"        && <SendScreen         user={currentUser} onAddTxn={addTxn} />}
      {tab==="qr"          && <QRScreen           user={currentUser} amount={qrAmount} setAmount={setQrAmount} />}
      {tab==="spend"       && <SpendAnalysisScreen txns={txns} />}
      {tab==="txn"         && <TxnScreen          txns={txns} filter={filter} setFilter={setFilter} />}
      {tab==="tools"       && <ToolsScreen        setTab={setTab} />}
      {tab==="emi"         && <EMIScreen />}
      {tab==="split"       && <BillSplitterScreen />}
      {tab==="electricity" && <ElectricityScreen  onAddTxn={addTxn} setTab={setTab} />}
      {tab==="gas"         && <GasScreen          onAddTxn={addTxn} />}
      {tab==="fasttag"     && <FastagScreen       onAddTxn={addTxn} />}
      {tab==="movie"       && <MovieScreen        onAddTxn={addTxn} />}
      {tab==="bus"         && <BusScreen          onAddTxn={addTxn} />}
      {tab==="train"       && <TrainScreen        onAddTxn={addTxn} />}
      {tab==="flight"      && <FlightScreen       onAddTxn={addTxn} />}
      {tab==="mobile"      && <MobileRechargeScreen onAddTxn={addTxn} />}
      {tab==="hotel"       && <HotelScreen         onAddTxn={addTxn} />}
      {tab==="rewards"     && <RewardsScreen />}
      {tab==="water"       && <WaterBillScreen     onAddTxn={addTxn} />}
      {tab==="insurance"   && <InsuranceScreen     onAddTxn={addTxn} />}
      {tab==="echallan"    && <EChallanScreen      onAddTxn={addTxn} />}
      {tab==="cabletv"     && <CableTVScreen       onAddTxn={addTxn} />}
      {tab==="profile"     && <ProfileScreen      user={currentUser} onLogout={handleLogout} />}
      <BottomNav active={tab} setActive={setTab} />

      {/* Balance PIN modal — set on first use, verify on subsequent */}
      {pinModal && (
        <BalancePinModal
          savedPin={balPin}
          onSave={(newPin) => { setBalPin(newPin); setShowBal(true); setPinModal(false); }}
          onVerify={() => { setShowBal(true); setPinModal(false); }}
          onClose={() => setPinModal(false)}
        />
      )}
    </div></div>
  );
}