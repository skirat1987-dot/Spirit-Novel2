import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { PenSquare, Sparkles, Loader2, BookOpen, Plus } from "lucide-react";
import { toast } from "sonner";

const GENRES = ["Fantasy","Cultivation","Sci-Fi","Romance","Mystery","Urban"];

export default function WriterHall() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [myNovels, setMyNovels] = useState([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title:"", synopsis:"", genre:"Fantasy", cover_url:"" });
  const [activeNovel, setActiveNovel] = useState(null);
  const [chapter, setChapter] = useState({ title:"", content:"" });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState("grammar");
  const [aiOut, setAiOut] = useState("");

  useEffect(()=>{
    if (!user) { nav("/auth"); return; }
    if (user.role !== "admin" && !user.is_writer) { nav("/writer/apply"); return; }
    api.get("/novels").then(({data})=> setMyNovels(data.filter(n=>n.author_id===user.id)));
  },[user]);

  const createNovel = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/novels", form);
      toast.success("Novel created");
      setMyNovels([data, ...myNovels]); setCreating(false);
      setForm({ title:"", synopsis:"", genre:"Fantasy", cover_url:"" });
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const addChapter = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/novels/${activeNovel.id}/chapters`, chapter);
      toast.success("Chapter published");
      setChapter({ title:"", content:"" });
    } catch (e) { toast.error("Failed"); }
  };

  const runAi = async () => {
    if (!chapter.content.trim()) return toast.error("Write something first");
    setAiLoading(true); setAiOut("");
    try {
      const { data } = await api.post("/ai/assist", { text: chapter.content, mode: aiMode });
      setAiOut(data.result);
    } catch (e) { toast.error(e.response?.data?.detail || "AI error"); }
    setAiLoading(false);
  };

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex items-end justify-between mb-10">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">🖋️ Writer Hall</div>
          <h1 className="text-5xl font-[Cormorant_Garamond] mt-2">Forge your saga</h1>
          <div className="text-gray-400 mt-2 text-sm">Writer level: <span className="text-[#D4AF37]">{user.writer_level||0}</span> · Stats: {user.stats?.views} views · {user.stats?.likes} likes · {user.stats?.followers} followers</div>
        </div>
        <button onClick={()=>setCreating(!creating)} className="sn-btn-gold inline-flex items-center gap-2" data-testid="new-novel-btn">
          <Plus className="w-4 h-4"/> New Novel
        </button>
      </div>

      {creating && (
        <form onSubmit={createNovel} className="sn-glass rounded-2xl p-6 mb-10 grid md:grid-cols-2 gap-4" data-testid="new-novel-form">
          <input className="sn-input md:col-span-2" placeholder="Title" required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
          <select className="sn-input" value={form.genre} onChange={e=>setForm({...form,genre:e.target.value})}>
            {GENRES.map(g=><option key={g}>{g}</option>)}
          </select>
          <input className="sn-input" placeholder="Cover URL (optional)" value={form.cover_url} onChange={e=>setForm({...form,cover_url:e.target.value})}/>
          <textarea className="sn-input md:col-span-2" rows="4" placeholder="Synopsis" required value={form.synopsis} onChange={e=>setForm({...form,synopsis:e.target.value})}/>
          <button className="sn-btn-gold md:col-span-2" data-testid="create-novel-submit">Create</button>
        </form>
      )}

      <div className="grid md:grid-cols-3 gap-6 mb-10">
        {myNovels.map(n => (
          <div key={n.id} className={`sn-card p-4 cursor-pointer ${activeNovel?.id===n.id?'!border-[#D4AF37]':''}`} onClick={()=>setActiveNovel(n)} data-testid={`my-novel-${n.id}`}>
            <div className="aspect-video rounded-lg overflow-hidden mb-3"><img src={n.cover_url} className="w-full h-full object-cover"/></div>
            <h4 className="font-semibold">{n.title}</h4>
            <div className="text-xs text-gray-400 mt-1">{n.chapter_count} chapters · {n.views} views</div>
          </div>
        ))}
        {myNovels.length===0 && <div className="text-gray-500 md:col-span-3 text-center py-10">No novels yet. Create your first saga above.</div>}
      </div>

      {activeNovel && (
        <div className="sn-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-[Cormorant_Garamond]">Add chapter to <span className="text-[#D4AF37]">{activeNovel.title}</span></h3>
            <Link to={`/novel/${activeNovel.id}`} className="text-sm text-[#D4AF37]">View novel →</Link>
          </div>
          <form onSubmit={addChapter} className="space-y-4">
            <input className="sn-input" placeholder="Chapter title" required value={chapter.title} onChange={e=>setChapter({...chapter,title:e.target.value})} data-testid="chapter-title"/>
            <textarea className="sn-input mono" rows="14" placeholder="Write your chapter here..." required value={chapter.content} onChange={e=>setChapter({...chapter,content:e.target.value})} data-testid="chapter-content"/>
            <div className="flex flex-wrap items-center gap-3">
              <select className="sn-input !w-auto" value={aiMode} onChange={e=>setAiMode(e.target.value)} data-testid="ai-mode">
                <option value="grammar">Polish grammar</option>
                <option value="plot">Suggest plot</option>
                <option value="continue">Continue ~200w</option>
                <option value="summary">Summarize</option>
              </select>
              <button type="button" onClick={runAi} className="sn-btn-ghost inline-flex items-center gap-2" data-testid="ai-assist-btn">
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4 text-[#D4AF37]"/>}
                AI Assist
              </button>
              <button className="sn-btn-gold ml-auto" data-testid="publish-chapter">Publish chapter</button>
            </div>
          </form>
          {aiOut && (
            <div className="mt-6 sn-glass rounded-xl p-4" data-testid="ai-output">
              <div className="text-xs uppercase tracking-widest text-[#D4AF37] mb-2 inline-flex items-center gap-1"><Sparkles className="w-3 h-3"/> AI suggestion</div>
              <pre className="whitespace-pre-wrap text-sm text-gray-200 font-[Outfit]">{aiOut}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
