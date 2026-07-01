import { C, FONT } from "../../constants";

export default function ProfileScreen({ user, onLogout }) {
  const settings = [
    { icon:"🔒", label:"Privacy & Security",   sub:"Password, 2FA, biometric"  },
    { icon:"🏦", label:"Linked Bank Accounts", sub:"2 accounts connected"       },
    { icon:"💳", label:"Cards",                sub:"Debit & credit cards"       },
    { icon:"🔔", label:"Notifications",        sub:"Payments, offers, alerts"   },
    { icon:"🎨", label:"Appearance",           sub:"Dark mode · Poppins font"   },
    { icon:"❓", label:"Help & Support",       sub:"FAQs, live chat"            },
    { icon:"⭐", label:"Rate FinPay",           sub:"Share your feedback"        },
  ];

  return (
    <div style={{ padding:"52px 24px 20px", minHeight:"100vh", paddingBottom:"80px" }}>
      {/* Profile card */}
      <div style={{ background:`linear-gradient(135deg, ${C.purple}28, ${C.teal}18)`,
                    borderRadius:"22px", padding:"22px", border:`1px solid ${C.border}`,
                    marginBottom:"22px", display:"flex", alignItems:"center", gap:"16px" }}>
        <div style={{ width:"66px", height:"66px", borderRadius:"50%", flexShrink:0,
                      background:`linear-gradient(135deg, ${C.purple}, ${C.teal})`,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:"22px", fontWeight:"700", color:C.white, fontFamily:FONT }}>
          {user.initials}
        </div>
        <div style={{ flex:1 }}>
          <h3 style={{ color:C.white, fontSize:"18px", fontWeight:"700",
                       margin:"0 0 3px", fontFamily:FONT }}>{user.name}</h3>
          <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 8px",
                      fontFamily:FONT }}>+91 {user.phone}</p>
          <div style={{ display:"flex", gap:"6px", flexWrap:"wrap" }}>
            <span style={{ background:"rgba(16,185,129,0.15)", borderRadius:"6px",
                           padding:"2px 8px", fontSize:"10px", color:C.green,
                           fontWeight:"700", fontFamily:FONT }}>✓ KYC Verified</span>
            <span style={{ background:C.purpleFaint, borderRadius:"6px",
                           padding:"2px 8px", fontSize:"10px", color:C.purpleLight,
                           fontWeight:"700", fontFamily:FONT }}>👑 Premium</span>
          </div>
        </div>
      </div>

      {/* UPI ID card */}
      <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                    border:`1px solid ${C.border}`, marginBottom:"18px",
                    display:"flex", alignItems:"center", gap:"12px" }}>
        <span style={{ fontSize:"22px" }}>⚡</span>
        <div style={{ flex:1 }}>
          <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 2px", fontFamily:FONT }}>UPI ID</p>
          <p style={{ color:C.teal, fontSize:"14px", fontWeight:"700",
                      margin:0, fontFamily:FONT }}>{user.upiId}</p>
        </div>
        <button onClick={() => navigator.clipboard?.writeText(user.upiId)}
          style={{ background:C.surfaceAlt, border:`1px solid ${C.border}`,
                   borderRadius:"8px", padding:"6px 12px", color:C.mutedLight,
                   fontSize:"12px", cursor:"pointer", fontFamily:FONT, fontWeight:"600" }}>
          Copy
        </button>
      </div>

      {/* Settings list */}
      <div style={{ background:C.surface, borderRadius:"18px", border:`1px solid ${C.border}`,
                    overflow:"hidden", marginBottom:"16px" }}>
        {settings.map((s, i) => (
          <div key={s.label}
            style={{ display:"flex", alignItems:"center", gap:"14px",
                     padding:"15px 16px", cursor:"pointer",
                     borderBottom: i < settings.length - 1
                       ? `1px solid ${C.border}` : "none",
                     transition:"background 0.15s" }}>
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

      <button onClick={onLogout}
        style={{ width:"100%", padding:"15px", borderRadius:"14px",
                 border:"1px solid rgba(239,68,68,0.4)",
                 background:"rgba(239,68,68,0.08)", color:C.red,
                 fontSize:"15px", fontWeight:"700", cursor:"pointer",
                 fontFamily:FONT, transition:"all 0.2s", marginBottom:"16px" }}>
        🚪 Logout
      </button>

      <p style={{ textAlign:"center", color:C.muted, fontSize:"11px", fontFamily:FONT }}>
        FinPay v1.0.0 · Built in India 🇮🇳 · Powered by Razorpay
      </p>
    </div>
  );
}