import C from "../constants/colors";

const TXNS = [
  {
    id: 1,
    type: "credit",
    name: "Salary Credit",
    sub: "HDFC Bank",
    amount: 45000,
    date: "25 May",
    icon: "🏦",
    color: C.green,
  },

  {
    id: 2,
    type: "debit",
    name: "Swiggy",
    sub: "Food Delivery",
    amount: 340,
    date: "24 May",
    icon: "🍔",
    color: C.orange,
  },
];

export default TXNS;