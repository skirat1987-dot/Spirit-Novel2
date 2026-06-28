import React, { useEffect, useState } from "react";
import api, { loadRazorpay } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Coins, ArrowUpRight, ArrowDownLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

const PRESETS_INR_BY_LEVEL = {
  1: [75, 150, 300, 750],
  2: [71, 142, 284, 710],
  3: [67, 134, 268, 670],
  4: [63, 126, 252, 630],
  5: [60, 120, 240, 600],
};

export default function Wallet() {
  const { user, refresh } = useAuth();
  const [econ, setEcon] = useState(null);
  const [amount, setAmount] = useState(75);
  const [loading, setLoading] = useState(false);
  const [tx, setTx] = useState([]);
  const [cashout, setCashout] = useState({ sc_amount: 200, upi_or_account: "" });

  useEffect(() => {
    api.get("/economy/config").then(({data}) => setEcon(data));
    if (user) api.get("/wallet/transactions").then(({data})=>setTx(data));
  }, [user]);

  if (!user || !econ) return <div className="p-12 text-center text-gray-500">Loading...</div>;

  const lvl = econ.reader_levels.find(r=>r.level === (user.reader_level||1));
  const coinsForInr = Math.round((amount / lvl.rate_inr_per_100) * 100);

  const purchase = async () => {
    setLoading(true);
    try {
      const { data } = await api.post("/payments/create-order", { amount_inr: amount });
      if (data.mock) {
        // simulate verify
        await api.post("/payments/verify", {
          razorpay_order_id: data.order_id, razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: "mock", coins: data.coins,
        });
        toast.success(`Added ${data.coins} SC (mock)`); refresh();
      } else {
        await loadRazorpay();
        const rz = new window.Razorpay({
          key: data.key_id, amount: data.amount, currency: "INR",
          name: "Spirit Novel Academy", description: `${data.coins} Spirit Coins`,
          order_id: data.order_id,
          prefill: { email: user.email, name: user.display_name },
          theme: { color: "#D4AF37" },
          handler: async (resp) => {
            try {
              await api.post("/payments/verify", {
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
                coins: data.coins,
              });
              toast.success(`Manifested ${data.coins} Spirit Coins!`);
              refresh();
              const { data: t } = await api.get("/wallet/transactions"); setTx(t);
            } catch (e) { toast.error("Verification failed"); }
          },
          modal: { ondismiss: () => toast("Payment cancelled") }
        });
        rz.open();
      }
    } catch (e) { toast.error(e.response?.data?.detail || "Payment failed"); }
    setLoading(false);
  };

  const doCashout = async () => {
    try {
      await api.post("/payments/cashout", cashout);
      toast.success(`Cashout requested · ₹${(cashout.sc_amount*econ.cashout_rate_inr_per_sc).toFixed(2)}`);
      refresh();
      const { data: t } = await api.get("/wallet/transactions"); setTx(t);
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">♛ Tower of Honor</div>
      <h1 className="text-5xl font-[Cormorant_Garamond] mt-2 mb-8">Spirit Coin Exchange</h1>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1 sn-glass rounded-2xl p-6">
          <div className="text-xs uppercase tracking-widest text-gray-400">Balance</div>
          <div className="text-5xl font-[Cormorant_Garamond] text-[#D4AF37] mt-2 inline-flex items-center gap-2" data-testid="wallet-balance">
            <Coins className="w-8 h-8"/> {user.spirit_coins?.toLocaleString()}
          </div>
          <div className="text-sm text-gray-400 mt-4">Reader level <span className="text-[#D4AF37]">{lvl.level} · {lvl.name}</span></div>
          <div className="text-xs text-gray-500 mt-1">Rate: ₹{lvl.rate_inr_per_100} for 100 SC ({lvl.bonus_pct}% bonus)</div>
        </div>

        <div className="md:col-span-2 sn-card p-6">
          <h3 className="text-2xl font-[Cormorant_Garamond] mb-1">Purchase Spirit Coins</h3>
          <div className="text-sm text-gray-400 mb-5">Secure Razorpay checkout · INR</div>
          <div className="flex flex-wrap gap-2 mb-4">
            {(PRESETS_INR_BY_LEVEL[lvl.level] || PRESETS_INR_BY_LEVEL[1]).map(p =>
              <button key={p} onClick={()=>setAmount(p)} data-testid={`preset-${p}`}
                className={`px-4 py-2 rounded-full text-sm ${amount===p?'bg-[#D4AF37] text-black':'sn-btn-ghost'}`}>₹{p}</button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <input type="number" min="75" className="sn-input flex-1" value={amount} onChange={e=>setAmount(+e.target.value)} data-testid="wallet-amount"/>
            <div className="text-right">
              <div className="text-xs text-gray-400">You'll manifest</div>
              <div className="text-2xl font-[Cormorant_Garamond] text-[#D4AF37]" data-testid="wallet-coins">{coinsForInr} SC</div>
            </div>
          </div>
          <button onClick={purchase} disabled={loading} className="sn-btn-gold w-full mt-5 inline-flex justify-center items-center gap-2" data-testid="wallet-purchase">
            {loading && <Loader2 className="w-4 h-4 animate-spin"/>}
            <ArrowDownLeft className="w-4 h-4"/> Buy Spirit Coins (₹{amount})
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div className="sn-card p-6">
          <h3 className="text-2xl font-[Cormorant_Garamond] mb-1">Writer Cashout</h3>
          <div className="text-sm text-gray-400 mb-5">Rate: ₹{econ.cashout_rate_inr_per_sc} per SC · Min 200 SC</div>
          <input className="sn-input mb-3" type="number" placeholder="SC amount" value={cashout.sc_amount} onChange={e=>setCashout({...cashout, sc_amount:+e.target.value})} data-testid="cashout-amount"/>
          <input className="sn-input mb-3" placeholder="UPI ID or bank account" value={cashout.upi_or_account} onChange={e=>setCashout({...cashout, upi_or_account:e.target.value})} data-testid="cashout-account"/>
          <div className="text-sm text-gray-400 mb-3">Receive: <span className="text-[#10B981]">₹{(cashout.sc_amount * econ.cashout_rate_inr_per_sc).toFixed(2)}</span></div>
          <button onClick={doCashout} className="sn-btn-ghost w-full inline-flex justify-center items-center gap-2" data-testid="cashout-btn">
            <ArrowUpRight className="w-4 h-4"/> Request Cashout
          </button>
        </div>
        <div className="sn-card p-6">
          <h3 className="text-2xl font-[Cormorant_Garamond] mb-4">Recent transactions</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {tx.map(t => (
              <div key={t.id} className="flex justify-between text-sm border-b border-white/5 pb-2">
                <div>
                  <div className="capitalize">{t.type.replace('_',' ')}</div>
                  <div className="text-xs text-gray-500">{new Date(t.ts).toLocaleString()}</div>
                </div>
                <div className={t.sc>0?"text-[#10B981]":"text-[#D4AF37]"}>{t.sc>0?'+':''}{t.sc} SC</div>
              </div>
            ))}
            {tx.length === 0 && <div className="text-gray-500 text-sm">No transactions yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
