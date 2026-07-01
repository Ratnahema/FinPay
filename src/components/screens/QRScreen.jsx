import { useState } from "react";
import { C, FONT } from "../../constants";

export default function QRScreen({ user, amount, setAmount }) {
  const [copied, setCopied] = useState(false);

  const qrData = `upi://pay?pa=${user.upiId}&pn=${encodeURIComponent(user.name)}${amount ? `&am=${amount}` : ""}&cu=INR`;
  const qrUrl  = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}&bgcolor=FFFFFF&color=7C3AED&margin=12&format=png`;

  const copyUPI = () => {
    navigator.clipboard?.writeText(user.upiId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div style={{ padding:"52px 24px 20px", minHeight:"100vh",
                  paddingBottom:"80px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:"-50px", right:"-50px", width:"160px",
                    height:"160px", borderRadius:"50%",
                    background:"rgba(6,214,160,0.1)", pointerEvents:"none" }} />

      <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                   margin:"0 0 4px", fontFamily:FONT }}>Receive Money 💳</h2>
      <p style={{ color:C.muted, fontSize:"13px", margin:"0 0 24px", fontFamily:FONT }}>
        Share your QR code or UPI ID
      </p>

      {/* QR Card */}
      <div style={{ background:C.surface, borderRadius:"24px", padding:"26px",
                    border:`1px solid ${C.border}`, textAlign:"center", marginBottom:"18px" }}>
        <div style={{ display:"inline-block", background:"#fff", borderRadius:"16px",
                      padding:"14px", marginBottom:"16px",
                      boxShadow:"0 4px 24px rgba(124,58,237,0.25)" }}>
          <img src={qrUrl} alt="UPI QR Code" width="180" height="180"
               style={{ display:"block", borderRadius:"8px" }} />
        </div>

        <h3 style={{ color:C.white, fontSize:"18px", fontWeight:"700",
                     margin:"0 0 10px", fontFamily:FONT }}>{user.name}</h3>

        {/* UPI ID pill */}
        <div style={{ display:"inline-flex", alignItems:"center", gap:"8px",
                      background:C.purpleFaint, borderRadius:"10px",
                      padding:"8px 16px", marginBottom:"16px", cursor:"pointer" }}
             onClick={copyUPI}>
          <span style={{ color:C.purpleLight, fontSize:"13px", fontWeight:"700",
                         fontFamily:FONT }}>@{user.upiId}</span>
          <span style={{ fontSize:"14px" }}>{copied ? "✅" : "📋"}</span>
        </div>

        {/* App logos */}
        <div>
          <p style={{ color:C.muted, fontSize:"10px", marginBottom:"8px", fontFamily:FONT }}>
            Works with
          </p>
          <div style={{ display:"flex", justifyContent:"center", gap:"8px", flexWrap:"wrap" }}>
            {["BHIM","PhonePe","GPay","Paytm","WhatsApp Pay"].map(b => (
              <span key={b}
                style={{ background:C.surfaceAlt, borderRadius:"6px", padding:"3px 10px",
                         fontSize:"10px", color:C.muted, fontWeight:"600",
                         border:`1px solid ${C.border}`, fontFamily:FONT }}>
                {b}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Amount input */}
      <div style={{ marginBottom:"16px" }}>
        <label style={{ fontSize:"11px", color:C.muted, display:"block",
                        marginBottom:"8px", fontWeight:"600", letterSpacing:"0.8px",
                        textTransform:"uppercase", fontFamily:FONT }}>
          Request Specific Amount (optional)
        </label>
        <div style={{ display:"flex", alignItems:"center", background:C.surface,
                      border:`1.5px solid ${amount ? C.purple : C.border}`,
                      borderRadius:"14px", overflow:"hidden", transition:"border 0.2s" }}>
          <div style={{ padding:"14px 16px", borderRight:`1px solid ${C.border}`,
                        color:C.mutedLight, fontSize:"20px", fontWeight:"700",
                        fontFamily:FONT }}>₹</div>
          <input type="number" min="1" value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            style={{ flex:1, background:"transparent", border:"none", outline:"none",
                     padding:"14px 16px", color:C.white, fontSize:"18px",
                     fontWeight:"700", fontFamily:FONT }} />
          {amount && (
            <button onClick={() => setAmount("")}
              style={{ background:"none", border:"none", color:C.muted,
                       cursor:"pointer", padding:"0 16px", fontSize:"18px" }}>✕</button>
          )}
        </div>
        {amount && (
          <p style={{ color:C.teal, fontSize:"12px", margin:"6px 0 0",
                      fontFamily:FONT, fontWeight:"600" }}>
            QR updated for ₹{Number(amount).toLocaleString("en-IN")}
          </p>
        )}
      </div>

      {/* Razorpay badge */}
      <div style={{ background:C.surfaceAlt, borderRadius:"14px", padding:"14px 16px",
                    border:`1px solid ${C.border}`,
                    display:"flex", alignItems:"center", gap:"12px" }}>
        <span style={{ fontSize:"22px" }}>⚡</span>
        <div style={{ flex:1 }}>
          <p style={{ color:C.white, fontSize:"13px", fontWeight:"700",
                      margin:0, fontFamily:FONT }}>Powered by Razorpay</p>
          <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0",
                      fontFamily:FONT }}>Test mode · No real transactions</p>
        </div>
        <div style={{ background:"rgba(16,185,129,0.15)",
                      border:"1px solid rgba(16,185,129,0.3)",
                      borderRadius:"6px", padding:"4px 10px" }}>
          <span style={{ color:C.green, fontSize:"11px", fontWeight:"700",
                         fontFamily:FONT }}>TEST MODE</span>
        </div>
      </div>
    </div>
  );
}