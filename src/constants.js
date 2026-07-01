// ─── Design Tokens ───────────────────────────────────────────────────────────
export const C = {
  bg:          "#070714",
  surface:     "#10102B",
  surfaceAlt:  "#181840",
  border:      "rgba(255,255,255,0.07)",
  purple:      "#7C3AED",
  purpleLight: "#A78BFA",
  purpleFaint: "rgba(124,58,237,0.15)",
  teal:        "#06D6A0",
  tealFaint:   "rgba(6,214,160,0.12)",
  orange:      "#FF6B2C",
  gold:        "#F59E0B",
  red:         "#EF4444",
  green:       "#10B981",
  white:       "#FFFFFF",
  muted:       "#7777AA",
  mutedLight:  "#AAAACC",
};

export const FONT = "'Poppins', sans-serif";

// ─── Mock Data ────────────────────────────────────────────────────────────────
export const USER = {
  name: "Hema Sharma",
  phone: "98765 43210",
  upiId: "hema.sharma@finpay",
  balance: 24580.50,
  initials: "HS",
};

export const TXNS = [
  { id:1,  type:"credit", name:"Salary Credit",    sub:"HDFC Bank",      amount:45000, date:"25 May", icon:"🏦", color:C.green  },
  { id:2,  type:"debit",  name:"Swiggy",            sub:"Food Delivery",  amount:340,   date:"24 May", icon:"🍔", color:C.orange },
  { id:3,  type:"debit",  name:"Reliance Jio",      sub:"Recharge",       amount:299,   date:"23 May", icon:"📱", color:C.purple },
  { id:4,  type:"credit", name:"Refund",             sub:"Amazon",         amount:850,   date:"22 May", icon:"🛒", color:C.teal   },
  { id:5,  type:"debit",  name:"Uber",               sub:"Cab Booking",    amount:180,   date:"21 May", icon:"🚗", color:C.gold   },
  { id:6,  type:"debit",  name:"Netflix",            sub:"Subscription",   amount:649,   date:"20 May", icon:"🎬", color:C.red    },
  { id:7,  type:"credit", name:"Rohit Kumar",        sub:"UPI Transfer",   amount:2000,  date:"19 May", icon:"👤", color:C.green  },
  { id:8,  type:"debit",  name:"Electricity Bill",   sub:"TSSPDCL",        amount:1240,  date:"18 May", icon:"⚡", color:C.gold   },
  { id:9,  type:"debit",  name:"Zomato",             sub:"Food Delivery",  amount:520,   date:"17 May", icon:"🍕", color:C.orange },
  { id:10, type:"credit", name:"Cashback",           sub:"FinPay Reward",  amount:150,   date:"16 May", icon:"💰", color:C.teal   },
];