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
  const [apps, setApps] = useState([]);
  const [viewing, setViewing] = useState(null);

  const loadApps = async () => { const { data } = await api.get("/admin/writer-applications"); setApps(data); };

  useEffect(() => {
    if (!user || user.role !== "admin") { nav("/"); return; }
    api.get("/admin/stats").then(({data})=>setStats(data));
    api.get("/admin/cashouts").then(({data})=>setCashouts(data));
    api.get("/admin/users").then(({data})=>setUsers(data));
    loadApps();
  }, [user]);

  const approve = async (cid) => {
    await api.post(`/admin/cashouts/${cid}/approve`);
    toast.success("Cashout marked paid");
    const { data } = await api.get("/admin/cashouts"); setCashouts(data);
  };

  const approveWriter = async (aid) => {
    await api.post(`/admin/writer-applications/${aid}/approve`); toast.success("Writer approved"); setViewing(null); loadApps();
  };
  const rejectWriter = async (aid) => {
    const reason = prompt("Reason for rejection (optional):") || "";
    await api.post(`/admin/writer-applications/${aid}/reject`, { reason }); toast.success("Application rejected"); setViewing(null); loadApps();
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
          <h3 className="text-2xl font-[Cormorant_Garamond] mb-4">Writer applications</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {apps.map(a => (
              <div key={a.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-3" data-testid={`writer-app-${a.id}`}>
                <div>
                  <div className="font-medium">{a.legal_name} <span className="text-xs text-gray-500">({a.user_email})</span></div>
                  <div className="text-xs text-gray-500 uppercase">{a.id_type} · {a.id_number} · {a.mobile_no}</div>
                </div>
                <div className="flex items-center gap-2">
                  {a.status === "pending" ? (
                    <>
                      <button onClick={()=>setViewing(a)} className="sn-btn-ghost !py-1.5 !px-3 text-xs">View ID</button>
                      <button onClick={()=>approveWriter(a.id)} className="sn-btn-gold !py-1.5 !px-3 text-xs">Approve</button>
                      <button onClick={()=>rejectWriter(a.id)} className="sn-btn-ghost !py-1.5 !px-3 text-xs text-red-400">Reject</button>
                    </>
                  ) : (
                    <span className={`text-xs uppercase ${a.status==='approved'?'text-[#10B981]':'text-red-400'}`}>{a.status}</span>
                  )}
                </div>
              </div>
            ))}
            {apps.length === 0 && <div className="text-gray-500 text-sm">No writer applications.</div>}
          </div>
        </div>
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

      {viewing && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6" onClick={()=>setViewing(null)}>
          <div className="sn-glass rounded-2xl max-w-2xl w-full p-6" onClick={e=>e.stopPropagation()}>
            <h3 className="text-2xl font-[Cormorant_Garamond] mb-4">{viewing.legal_name} · {viewing.id_type.toUpperCase()}</h3>
            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <div><span className="text-gray-400">Email:</span> {viewing.user_email}</div>
              <div><span className="text-gray-400">Mobile:</span> {viewing.mobile_no}</div>
              <div><span className="text-gray-400">ID No:</span> <span className="mono">{viewing.id_number}</span></div>
              <div><span className="text-gray-400">T&C accepted:</span> {new Date(viewing.terms_accepted_at).toLocaleString()}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {viewing.id_photo_b64 && <img src={viewing.id_photo_b64} alt="id" className="rounded-md w-full"/>}
              {viewing.selfie_b64 && <img src={viewing.selfie_b64} alt="selfie" className="rounded-md w-full"/>}
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={()=>approveWriter(viewing.id)} className="sn-btn-gold flex-1">Approve</button>
              <button onClick={()=>rejectWriter(viewing.id)} className="sn-btn-ghost flex-1 text-red-400">Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
