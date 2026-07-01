import { C, FONT } from "../constants";

export default function TxnRow({ t }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"13px 0",
                  borderBottom:`1px solid ${C.border}` }}>
      <div style={{ width:"44px", height:"44px", borderRadius:"12px",
                    background:`${t.color}18`, display:"flex", alignItems:"center",
                    justifyContent:"center", fontSize:"20px", flexShrink:0 }}>
        {t.icon}
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ color:C.white, fontSize:"14px", fontWeight:"600", margin:0,
                    overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap",
                    fontFamily:FONT }}>{t.name}</p>
        <p style={{ color:C.muted, fontSize:"11px", margin:"2px 0 0",
                    fontFamily:FONT }}>{t.sub} · {t.date}</p>
      </div>
      <div style={{ textAlign:"right", flexShrink:0 }}>
        <p style={{ color: t.type==="credit" ? C.green : C.red,
                    fontSize:"15px", fontWeight:"700", margin:0, fontFamily:FONT }}>
          {t.type==="credit" ? "+" : "-"}₹{t.amount.toLocaleString("en-IN")}
        </p>
        <p style={{ color:C.muted, fontSize:"10px", margin:"2px 0 0",
                    textTransform:"capitalize", fontFamily:FONT }}>{t.type}</p>
      </div>
    </div>
  );
}