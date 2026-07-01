import { C, FONT, TXNS } from "../../constants";
import TxnRow from "../TxnRow";

export default function HomeScreen({ user, setTab, showBal, toggleBal }) {
  const quickActions = [
    { icon:"↑",  label:"Send",     color:C.purple, tab:"qr"  },
    { icon:"↓",  label:"Receive",  color:C.teal,   tab:"qr"  },
    { icon:"🧾", label:"Pay Bills",color:C.gold,   tab:"txn" },
    { icon:"📊", label:"History",  color:C.orange, tab:"txn" },
  ];

  return (
    <div style={{ minHeight:"100vh", paddingBottom:"80px" }}>
      {/* Header gradient */}
      <div style={{ padding:"52px 24px 22px",
                    background:"linear-gradient(160deg, #1A0A3E 0%, #0A1828 100%)",
                    position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-20px", right:"-30px", width:"140px",
                      height:"140px", borderRadius:"50%",
                      background:"rgba(124,58,237,0.2)", pointerEvents:"none" }} />
        <div style={{ position:"absolute", bottom:"-40px", left:"40px", width:"100px",
                      height:"100px", borderRadius:"50%",
                      background:"rgba(6,214,160,0.1)", pointerEvents:"none" }} />

        {/* Greeting row */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                      marginBottom:"22px", position:"relative" }}>
          <div>
            <p style={{ color:C.muted, fontSize:"13px", margin:0, fontFamily:FONT }}>
              Good morning 🌅
            </p>
            <h2 style={{ color:C.white, fontSize:"20px", fontWeight:"700",
                         margin:"4px 0 0", fontFamily:FONT }}>{user.name}</h2>
          </div>
          <button onClick={() => setTab("profile")}
            style={{ width:"46px", height:"46px", borderRadius:"50%", border:"none",
                     background:`linear-gradient(135deg, ${C.purple}, ${C.teal})`,
                     display:"flex", alignItems:"center", justifyContent:"center",
                     fontSize:"16px", fontWeight:"700", color:C.white,
                     cursor:"pointer", fontFamily:FONT }}>
            {user.initials}
          </button>
        </div>

        {/* Balance card */}
        <div style={{ background:"rgba(255,255,255,0.05)", borderRadius:"20px",
                      padding:"20px", border:"1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start",
                        marginBottom:"14px" }}>
            <div>
              <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 6px",
                          letterSpacing:"0.8px", textTransform:"uppercase", fontFamily:FONT }}>
                Total Balance
              </p>
              <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                <h1 style={{ color:C.white, fontSize:"30px", fontWeight:"700",
                             margin:0, letterSpacing:"-1px", fontFamily:FONT }}>
                  {showBal
                    ? `₹${user.balance.toLocaleString("en-IN",{minimumFractionDigits:2})}`
                    : "₹ ••••••"}
                </h1>
                <button onClick={toggleBal}
                  style={{ background:"none", border:"none", cursor:"pointer",
                           color:C.muted, fontSize:"16px", padding:0 }}>
                  {showBal ? "👁" : "🙈"}
                </button>
              </div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ background:"rgba(16,185,129,0.15)",
                            border:"1px solid rgba(16,185,129,0.3)",
                            borderRadius:"8px", padding:"4px 10px" }}>
                <span style={{ color:C.green, fontSize:"12px", fontWeight:"700",
                               fontFamily:FONT }}>↑ 12.4%</span>
              </div>
              <p style={{ color:C.muted, fontSize:"10px", margin:"4px 0 0",
                          fontFamily:FONT }}>vs last month</p>
            </div>
          </div>
          <div style={{ display:"flex", gap:"20px", borderTop:`1px solid rgba(255,255,255,0.08)`,
                        paddingTop:"14px" }}>
            <div>
              <p style={{ color:C.muted, fontSize:"10px", margin:"0 0 2px", fontFamily:FONT }}>UPI ID</p>
              <p style={{ color:C.teal, fontSize:"12px", fontWeight:"600",
                          margin:0, fontFamily:FONT }}>{user.upiId}</p>
            </div>
            <div style={{ borderLeft:`1px solid ${C.border}`, paddingLeft:"20px" }}>
              <p style={{ color:C.muted, fontSize:"10px", margin:"0 0 2px", fontFamily:FONT }}>This month</p>
              <p style={{ color:C.orange, fontSize:"12px", fontWeight:"600",
                          margin:0, fontFamily:FONT }}>₹8,420 spent</p>
            </div>
            <div style={{ borderLeft:`1px solid ${C.border}`, paddingLeft:"20px" }}>
              <p style={{ color:C.muted, fontSize:"10px", margin:"0 0 2px", fontFamily:FONT }}>Savings</p>
              <p style={{ color:C.green, fontSize:"12px", fontWeight:"600",
                          margin:0, fontFamily:FONT }}>₹4,200</p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding:"20px 24px" }}>
        {/* Quick Actions */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)",
                      gap:"10px", marginBottom:"22px" }}>
          {quickActions.map(a => (
            <button key={a.label} onClick={() => setTab(a.tab)}
              style={{ background:C.surface, border:`1px solid ${C.border}`,
                       borderRadius:"16px", padding:"14px 6px",
                       display:"flex", flexDirection:"column", alignItems:"center", gap:"8px",
                       cursor:"pointer", fontFamily:FONT, transition:"all 0.15s" }}>
              <div style={{ width:"40px", height:"40px", borderRadius:"12px",
                            background:`${a.color}20`, display:"flex",
                            alignItems:"center", justifyContent:"center",
                            fontSize:"18px", color:a.color, fontWeight:"700" }}>
                {a.icon}
              </div>
              <span style={{ color:C.mutedLight, fontSize:"11px",
                             fontWeight:"500", fontFamily:FONT }}>{a.label}</span>
            </button>
          ))}
        </div>

        {/* Offers strip */}
        <div style={{ background:`linear-gradient(135deg, ${C.purple}22, ${C.teal}15)`,
                      borderRadius:"14px", padding:"14px 16px",
                      border:`1px solid ${C.purple}30`, marginBottom:"24px",
                      display:"flex", alignItems:"center", gap:"12px", cursor:"pointer" }}>
          <span style={{ fontSize:"22px" }}>🎁</span>
          <div style={{ flex:1 }}>
            <p style={{ color:C.white, fontSize:"13px", fontWeight:"700",
                        margin:0, fontFamily:FONT }}>Earn ₹50 Cashback!</p>
            <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0",
                        fontFamily:FONT }}>Pay your electricity bill today</p>
          </div>
          <span style={{ color:C.teal, fontSize:"20px" }}>›</span>
        </div>

        {/* Stats row */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px",
                      marginBottom:"24px" }}>
          <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                        border:"1px solid rgba(16,185,129,0.2)" }}>
            <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 6px", fontFamily:FONT }}>💰 Income</p>
            <p style={{ color:C.green, fontSize:"17px", fontWeight:"700",
                        margin:0, fontFamily:FONT }}>+₹47,000</p>
            <p style={{ color:C.muted, fontSize:"10px", margin:"3px 0 0", fontFamily:FONT }}>May 2025</p>
          </div>
          <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                        border:"1px solid rgba(255,107,44,0.2)" }}>
            <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 6px", fontFamily:FONT }}>💸 Expenses</p>
            <p style={{ color:C.orange, fontSize:"17px", fontWeight:"700",
                        margin:0, fontFamily:FONT }}>-₹8,420</p>
            <p style={{ color:C.muted, fontSize:"10px", margin:"3px 0 0", fontFamily:FONT }}>May 2025</p>
          </div>
        </div>

        {/* Recent Transactions */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                      marginBottom:"12px" }}>
          <h3 style={{ color:C.white, fontSize:"16px", fontWeight:"700",
                       margin:0, fontFamily:FONT }}>Recent Transactions</h3>
          <button onClick={() => setTab("txn")}
            style={{ background:"none", border:"none", color:C.purpleLight,
                     fontSize:"13px", cursor:"pointer", fontFamily:FONT, fontWeight:"600" }}>
            See all →
          </button>
        </div>
        {TXNS.slice(0,4).map(t => <TxnRow key={t.id} t={t} />)}
      </div>
    </div>
  );
}