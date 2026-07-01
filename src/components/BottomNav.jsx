import { C, FONT } from "../constants";
export default function BottomNav({ active, setActive }) {
  const tabs = [
    { key:"home",    icon:"🏠", label:"Home"    },
    { key:"qr",      icon:"⬛", label:"Pay"     },
    { key:"txn",     icon:"📋", label:"History" },
    { key:"profile", icon:"👤", label:"Profile" },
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
          {t.key === "qr"
            ? <div style={{ width:"50px", height:"50px", borderRadius:"50%",
                            background:`linear-gradient(135deg, ${C.purple}, ${C.teal})`,
                            display:"flex", alignItems:"center", justifyContent:"center",
                            fontSize:"22px", marginTop:"-22px",
                            border:`3px solid ${C.bg}`,
                            boxShadow:"0 0 20px rgba(124,58,237,0.5)" }}>
                ⬛
              </div>
            : <span style={{ fontSize:"20px" }}>{t.icon}</span>
          }
          <span style={{ fontSize:"10px", fontWeight:"600",
                         color: active===t.key ? C.purpleLight : C.muted,
                         fontFamily:FONT }}>{t.label}</span>
        </button>
      ))}
    </div>
  );
}