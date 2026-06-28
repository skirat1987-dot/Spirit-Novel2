import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Trophy, Coins, Plus, Users, Target } from "lucide-react";
import { toast } from "sonner";

export default function Guilds() {
  const { user, refresh } = useAuth();
  const [guilds, setGuilds] = useState([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name:"", description:"" });
  const [active, setActive] = useState(null);
  const [pool, setPool] = useState({ amount:50, title:"Weekly champion reward" });
  const [quest, setQuest] = useState({ title:"", description:"", reward_sc:10 });

  const load = async () => { const { data } = await api.get("/guilds"); setGuilds(data); };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/guilds", form);
      toast.success("Guild forged!");
      setCreating(false); setForm({ name:"", description:"" });
      refresh(); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };
  const join = async (g) => { await api.post(`/guilds/${g.id}/join`); toast.success(`Joined ${g.name}`); load(); };
  const addPool = async () => {
    try { await api.post(`/guilds/${active.id}/prize-pool`, pool); toast.success("Prize pool added"); refresh(); load(); }
    catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };
  const addQuest = async () => {
    try { await api.post(`/guilds/${active.id}/quest`, quest); toast.success("Quest added"); load(); }
    catch (e) { toast.error("Failed"); }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex items-end justify-between mb-10">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">⚔️ Guilds</div>
          <h1 className="text-5xl font-[Cormorant_Garamond] mt-2">Forge your guild</h1>
          <div className="text-gray-400 mt-2 text-sm">Costs 500 Spirit Coins to create. Owners issue quests & prize pools.</div>
        </div>
        {user && <button onClick={()=>setCreating(!creating)} className="sn-btn-gold inline-flex items-center gap-2" data-testid="new-guild-btn"><Plus className="w-4 h-4"/> New Guild (500 SC)</button>}
      </div>

      {creating && (
        <form onSubmit={create} className="sn-glass rounded-2xl p-6 mb-8 space-y-4" data-testid="new-guild-form">
          <input className="sn-input" placeholder="Guild name" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
          <textarea className="sn-input" rows="3" placeholder="Mission, vibe, focus..." required value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
          <button className="sn-btn-gold">Forge guild (500 SC)</button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {guilds.map(g => (
          <div key={g.id} className={`sn-card p-6 ${active?.id===g.id?'!border-[#D4AF37]':''}`} data-testid={`guild-${g.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-[Cormorant_Garamond]">{g.name}</h3>
                <div className="text-xs text-gray-500 mt-1">Owner: {g.owner_name}</div>
              </div>
              <Trophy className="w-6 h-6 text-[#D4AF37]"/>
            </div>
            <p className="text-gray-300 mt-3 text-sm">{g.description}</p>
            <div className="flex items-center gap-4 mt-4 text-xs text-gray-400">
              <span className="flex items-center gap-1"><Users className="w-3 h-3"/> {g.members.length}</span>
              <span className="flex items-center gap-1"><Coins className="w-3 h-3 text-[#D4AF37]"/> {g.treasury} treasury</span>
              <span className="flex items-center gap-1"><Target className="w-3 h-3"/> {g.quests?.length||0} quests</span>
            </div>
            <div className="mt-4 flex gap-2">
              {user && !g.members.includes(user.id) && <button onClick={()=>join(g)} className="sn-btn-ghost text-sm" data-testid={`join-${g.id}`}>Join</button>}
              <button onClick={()=>setActive(g)} className="sn-btn-ghost text-sm">Manage</button>
            </div>
            {active?.id === g.id && (
              <div className="mt-5 pt-5 border-t border-white/5 space-y-4">
                {g.prize_pools?.length > 0 && (
                  <div><div className="text-xs uppercase tracking-widest text-[#D4AF37] mb-1">Prize pools</div>
                    {g.prize_pools.map(p=><div key={p.id} className="text-sm text-gray-300 flex justify-between"><span>{p.title}</span><span className="text-[#D4AF37]">{p.amount} SC</span></div>)}
                  </div>
                )}
                {g.quests?.length > 0 && (
                  <div><div className="text-xs uppercase tracking-widest text-[#10B981] mb-1">Quests</div>
                    {g.quests.map(q=><div key={q.id} className="text-sm text-gray-300 flex justify-between"><span>{q.title}</span><span className="text-[#D4AF37]">{q.reward_sc} SC</span></div>)}
                  </div>
                )}
                {user?.id === g.owner_id && (
                  <div className="space-y-3 pt-2 border-t border-white/5">
                    <div className="text-xs uppercase tracking-widest text-gray-400">Add prize pool</div>
                    <div className="flex gap-2">
                      <input className="sn-input flex-1" placeholder="Title" value={pool.title} onChange={e=>setPool({...pool,title:e.target.value})}/>
                      <input className="sn-input w-24" type="number" value={pool.amount} onChange={e=>setPool({...pool,amount:+e.target.value})}/>
                      <button onClick={addPool} className="sn-btn-gold !py-2 !px-4">Add</button>
                    </div>
                    <div className="text-xs uppercase tracking-widest text-gray-400">Add quest</div>
                    <div className="flex gap-2">
                      <input className="sn-input flex-1" placeholder="Quest title" value={quest.title} onChange={e=>setQuest({...quest,title:e.target.value})}/>
                      <input className="sn-input w-24" type="number" value={quest.reward_sc} onChange={e=>setQuest({...quest,reward_sc:+e.target.value})}/>
                      <button onClick={addQuest} className="sn-btn-gold !py-2 !px-4">Add</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {guilds.length === 0 && <div className="text-gray-500 col-span-2 text-center py-16">No guilds yet. Be the founder!</div>}
      </div>
    </div>
  );
}
