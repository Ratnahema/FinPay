import { C, FONT } from "../../constants";

export default function OTPScreen({ phone, otp, onChange, onVerify, timer, onBack, onResend }) {
  const filled = otp.every(d => d !== "");

  return (
    <div style={{ padding:"60px 28px 40px", minHeight:"100vh", display:"flex",
                  flexDirection:"column", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:"-50px", left:"-50px", width:"180px",
                    height:"180px", borderRadius:"50%",
                    background:"rgba(6,214,160,0.08)", pointerEvents:"none" }} />

      <button onClick={onBack}
        style={{ background:"none", border:"none", color:C.muted, fontSize:"22px",
                 cursor:"pointer", alignSelf:"flex-start", padding:0, marginBottom:"32px",
                 fontFamily:FONT }}>
        ← Back
      </button>

      <h1 style={{ fontSize:"27px", fontWeight:"700", color:C.white, margin:"0 0 8px",
                   fontFamily:FONT }}>Verify OTP 🔐</h1>
      <p style={{ color:C.muted, fontSize:"14px", margin:"0 0 36px", fontFamily:FONT }}>
        Sent to <span style={{ color:C.teal, fontWeight:"600" }}>+91 {phone}</span>
      </p>

      {/* OTP boxes */}
      <div style={{ display:"flex", gap:"10px", marginBottom:"32px", justifyContent:"center" }}>
        {otp.map((digit, i) => (
          <input key={i} id={`otp-${i}`} type="text" inputMode="numeric"
            maxLength="1" value={digit}
            onChange={e => onChange(i, e.target.value)}
            onKeyDown={e => {
              if (e.key==="Backspace" && !digit && i > 0)
                document.getElementById(`otp-${i-1}`)?.focus();
            }}
            style={{ width:"48px", height:"58px", textAlign:"center", fontSize:"24px",
                     fontWeight:"700", background: digit ? C.purpleFaint : C.surface,
                     border:`2px solid ${digit ? C.purple : C.border}`,
                     borderRadius:"12px", color:C.white, outline:"none", fontFamily:FONT,
                     transition:"all 0.15s" }}
          />
        ))}
      </div>

      <button onClick={onVerify} disabled={!filled}
        style={{ width:"100%", padding:"17px", borderRadius:"14px", border:"none",
                 background: filled
                   ? `linear-gradient(135deg, ${C.teal} 0%, #04A87E 100%)`
                   : C.surface,
                 color: filled ? "#001A12" : C.muted,
                 fontSize:"16px", fontWeight:"700", cursor: filled ? "pointer" : "default",
                 fontFamily:FONT, transition:"all 0.2s",
                 boxShadow: filled ? "0 8px 24px rgba(6,214,160,0.35)" : "none" }}>
        Verify &amp; Continue ✓
      </button>

      <p style={{ textAlign:"center", marginTop:"22px", color:C.muted,
                  fontSize:"13px", fontFamily:FONT }}>
        {timer > 0
          ? `Resend OTP in 0:${String(timer).padStart(2,"0")}`
          : <span>Didn't get it?{" "}
              <button onClick={onResend}
                style={{ background:"none", border:"none", color:C.purpleLight,
                         cursor:"pointer", fontSize:"13px", fontWeight:"600",
                         fontFamily:FONT }}>Resend</button>
            </span>
        }
      </p>

      <div style={{ marginTop:"28px", background:C.surfaceAlt, borderRadius:"12px",
                    padding:"14px 16px", border:`1px solid ${C.border}` }}>
        <p style={{ color:C.muted, fontSize:"12px", margin:0, fontFamily:FONT }}>
          💡 Demo hint: enter any 6 digits or use{" "}
          <span style={{ color:C.teal, fontWeight:"700" }}>123456</span>
        </p>
      </div>
    </div>
  );
}