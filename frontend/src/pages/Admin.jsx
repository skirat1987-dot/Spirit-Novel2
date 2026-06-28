import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Users, BookOpen, Coins, Trophy } from "lucide-react";
import { toast } from "sonner";

export default function Admin() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [cashouts, setCashouts] = useState([]);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!user || user.role !== "admin") { nav("/"); return; }
    api.get("/admin/stats").then(({data})=>setStats(data));
    api.get("/admin/cashouts").then(({data})=>setCashouts(data));
    api.get("/admin/users").then(({data})=>setUsers(data));
  }, [user]);

  const approve = async (cid) => {
    await api.post(`/admin/cashouts/${cid}/approve`);
    toast.success("Cashout marked paid");
    const { data } = await api.get("/admin/cashouts"); setCashouts(data);
  };

  if (!user || user.role!=="admin") return null;
  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#10B981]">
        <ShieldCheck className="w-4 h-4"/> Owner Control Room
      </div>
      <h1 className="text-5xl font-[Cormorant_Garamond] mt-2 mb-8">Academy Master</h1>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { l:"Users", v:stats.users, icon: Users },
            { l:"Writers", v:stats.writers, icon: BookOpen },
            { l:"Novels", v:stats.novels, icon: BookOpen },
            { l:"Chapters", v:stats.chapters, icon: BookOpen },
            { l:"Guilds", v:stats.guilds, icon: Trophy },
            { l:"Posts", v:stats.posts, icon: Users },
            { l:"Paid Orders", v:stats.orders_paid, icon: Coins },
            { l:"Total ₹ Revenue", v:`₹${stats.total_inr||0}`, icon: Coins },
          ].map(c => (
            <div key={c.l} className="sn-card p-5" data-testid={`stat-${c.l.toLowerCase().replace(/ /g,'-')}`}>
              <c.icon className="w-5 h-5 text-[#D4AF37] mb-2"/>
              <div className="text-xs text-gray-400 uppercase tracking-widest">{c.l}</div>
              <div className="text-2xl mt-1">{c.v}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="sn-card p-6">
          <h3 className="text-2xl font-[Cormorant_Garamond] mb-4">Cashout requests</h3>
          <div className="space-y-3">
            {cashouts.map(c => (
              <div key={c.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-3" data-testid={`cashout-${c.id}`}>
                <div>
                  <div>{c.sc_amount} SC → ₹{c.inr}</div>
                  <div className="text-xs text-gray-500">{c.account} · {new Date(c.ts).toLocaleString()}</div>
                </div>
                {c.status === "pending" ? (
                  <button onClick={()=>approve(c.id)} className="sn-btn-gold !py-1.5 !px-3 text-xs">Mark paid</button>
                ) : <span className="text-[#10B981] text-xs">PAID</span>}
              </div>
            ))}
            {cashouts.length===0 && <div className="text-gray-500 text-sm">No cashouts.</div>}
          </div>
        </div>
        <div className="sn-card p-6">
          <h3 className="text-2xl font-[Cormorant_Garamond] mb-4">All users</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {users.map(u => (
              <div key={u.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-2">
                <div>
                  <div>{u.display_name} <span className="text-xs text-gray-500">({u.role})</span></div>
                  <div className="text-xs text-gray-500">{u.email}</div>
                </div>
                <div className="text-xs text-[#D4AF37]">{u.spirit_coins} SC</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
