import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { MessageCircle, GraduationCap, Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";

const TYPES = [
  { id: "discussion", label: "Discussion", icon: MessageCircle },
  { id: "teaching", label: "Teaching Session", icon: GraduationCap },
  { id: "editor_post", label: "Editor Post", icon: Megaphone },
];

export default function Community() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState("discussion");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title:"", body:"", type:"discussion" });

  const load = async () => { const { data } = await api.get("/posts", { params: { type: tab } }); setPosts(data); };
  useEffect(() => { load(); }, [tab]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/posts", { ...form, type: tab });
      toast.success("Posted"); setCreating(false); setForm({ title:"", body:"", type:"discussion" }); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">👥 Community Hall</div>
      <h1 className="text-5xl font-[Cormorant_Garamond] mt-2 mb-8">The gathering grounds</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        {TYPES.map(t => (
          <button key={t.id} onClick={()=>setTab(t.id)} data-testid={`tab-${t.id}`}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm ${tab===t.id?'bg-[#D4AF37] text-black':'sn-btn-ghost'}`}>
            <t.icon className="w-4 h-4"/> {t.label}
          </button>
        ))}
        {user && (tab !== "editor_post" || user.role==="admin") && (
          <button onClick={()=>setCreating(!creating)} className="ml-auto sn-btn-gold inline-flex items-center gap-2" data-testid="new-post-btn"><Plus className="w-4 h-4"/> New</button>
        )}
      </div>

      {creating && (
        <form onSubmit={submit} className="sn-glass rounded-2xl p-6 mb-6 space-y-4" data-testid="new-post-form">
          <input className="sn-input" placeholder="Title" required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
          <textarea className="sn-input" rows="6" placeholder="What's on your mind?" required value={form.body} onChange={e=>setForm({...form,body:e.target.value})}/>
          <button className="sn-btn-gold">Publish</button>
        </form>
      )}

      <div className="space-y-4">
        {posts.map(p => (
          <div key={p.id} className="sn-card p-6" data-testid={`post-${p.id}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-[Cormorant_Garamond]">{p.title}</h3>
                <div className="text-xs text-gray-500 mt-1">by {p.author_name} · {new Date(p.created_at).toLocaleDateString()}</div>
              </div>
              <span className="text-xs text-[#D4AF37] uppercase tracking-widest">{p.type.replace('_',' ')}</span>
            </div>
            <p className="text-gray-300 mt-3 whitespace-pre-wrap">{p.body}</p>
            <div className="text-xs text-gray-500 mt-3">{p.comments?.length || 0} comments</div>
          </div>
        ))}
        {posts.length === 0 && <div className="text-center text-gray-500 py-16">No posts here yet.</div>}
      </div>
    </div>
  );
}
