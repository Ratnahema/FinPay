import { C, FONT } from "../../constants";

export default function LoginScreen({ phone, setPhone, onSend }) {
  const ready = phone.length >= 10;

  return (
    <div style={{ padding:"60px 28px 40px", minHeight:"100vh", display:"flex",
                  flexDirection:"column", position:"relative", overflow:"hidden" }}>
      {/* Decorative blobs */}
      <div style={{ position:"absolute", top:"-80px", right:"-60px", width:"220px",
                    height:"220px", borderRadius:"50%",
                    background:"rgba(124,58,237,0.18)", pointerEvents:"none" }} />
      <div style={{ position:"absolute", top:"120px", right:"-20px", width:"90px",
                    height:"90px", borderRadius:"50%",
                    background:"rgba(6,214,160,0.12)", pointerEvents:"none" }} />
      <div style={{ position:"absolute", bottom:"120px", left:"-40px", width:"140px",
                    height:"140px", borderRadius:"50%",
                    background:"rgba(255,107,44,0.08)", pointerEvents:"none" }} />

      <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center" }}>
        {/* Logo */}
        <div style={{ marginBottom:"52px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"6px" }}>
            <div style={{ width:"52px", height:"52px", borderRadius:"16px",
                          background:`linear-gradient(135deg, ${C.purple}, ${C.teal})`,
                          display:"flex", alignItems:"center", justifyContent:"center",
                          fontSize:"26px", fontWeight:"700", color:C.white }}>
              ₹
            </div>
            <span style={{ fontSize:"30px", fontWeight:"700", color:C.white,
                           letterSpacing:"-0.5px", fontFamily:FONT }}>FinPay</span>
          </div>
          <p style={{ color:C.muted, fontSize:"13px", margin:0, fontFamily:FONT }}>
            India's smartest payment app
          </p>
        </div>

        <h1 style={{ fontSize:"27px", fontWeight:"700", color:C.white, margin:"0 0 6px",
                     lineHeight:"1.3", fontFamily:FONT }}>Welcome back! 👋</h1>
        <p style={{ color:C.muted, fontSize:"14px", margin:"0 0 32px", fontFamily:FONT }}>
          Enter your phone number to continue
        </p>

        {/* Phone Input */}
        <div style={{ marginBottom:"18px" }}>
          <label style={{ fontSize:"11px", color:C.muted, display:"block", marginBottom:"8px",
                          fontWeight:"600", letterSpacing:"0.8px", textTransform:"uppercase",
                          fontFamily:FONT }}>Mobile Number</label>
          <div style={{ display:"flex", alignItems:"center", background:C.surface,
                        border:`1.5px solid ${ready ? C.purple : C.border}`,
                        borderRadius:"14px", overflow:"hidden", transition:"border 0.2s" }}>
            <div style={{ padding:"16px 14px", borderRight:`1px solid ${C.border}`,
                          color:C.mutedLight, fontSize:"15px", fontWeight:"600",
                          fontFamily:FONT, whiteSpace:"nowrap" }}>+91</div>
            <input
              type="tel" maxLength="10" value={phone}
              onChange={e => setPhone(e.target.value.replace(/\D/g,"").slice(0,10))}
              placeholder="98765 43210"
              style={{ flex:1, background:"transparent", border:"none", outline:"none",
                       padding:"16px", color:C.white, fontSize:"16px", fontFamily:FONT }}
            />
            {ready && <span style={{ paddingRight:"16px", fontSize:"18px" }}>✅</span>}
          </div>
        </div>

        <button onClick={onSend} disabled={!ready}
          style={{ width:"100%", padding:"17px", borderRadius:"14px", border:"none",
                   background: ready
                     ? `linear-gradient(135deg, ${C.purple} 0%, #9F5FF0 100%)`
                     : C.surface,
                   color: ready ? C.white : C.muted,
                   fontSize:"16px", fontWeight:"700", cursor: ready ? "pointer" : "default",
                   fontFamily:FONT, letterSpacing:"0.3px", transition:"all 0.2s",
                   boxShadow: ready ? "0 8px 24px rgba(124,58,237,0.4)" : "none" }}>
          Get OTP →
        </button>
        

        <p style={{ textAlign:"center", color:C.muted, fontSize:"12px",
                    marginTop:"22px", fontFamily:FONT }}>
          By continuing, you agree to our{" "}
          <span style={{ color:C.purpleLight }}>Terms</span> &{" "}
          <span style={{ color:C.purpleLight }}>Privacy Policy</span>
        </p>
      </div>

      {/* Trust badges */}
      <div style={{ textAlign:"center", paddingTop:"16px" }}>
        <p style={{ fontSize:"11px", color:C.muted, marginBottom:"8px", fontFamily:FONT }}>
          Secured by
        </p>
        <div style={{ display:"flex", justifyContent:"center", gap:"8px", flexWrap:"wrap" }}>
          {["🔒 256-bit SSL","🏦 RBI Licensed","✅ NPCI Certified"].map(b => (
            <span key={b} style={{ fontSize:"10px", color:C.muted, background:C.surface,
                                   padding:"4px 10px", borderRadius:"6px",
                                   border:`1px solid ${C.border}`, fontFamily:FONT }}>
              {b}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}