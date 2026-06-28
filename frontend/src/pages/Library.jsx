import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { Link } from "react-router-dom";
import { Search, Eye, Heart, Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const GENRES = ["All","Fantasy","Cultivation","Sci-Fi","Romance","Mystery","Urban"];

export default function Library() {
  const [novels, setNovels] = useState([]);
  const [genre, setGenre] = useState("All");
  const [q, setQ] = useState("");
  const [rec, setRec] = useState(null);
  const [recLoading, setRecLoading] = useState(false);
  const { user } = useAuth();

  const load = async () => {
    const { data } = await api.get("/novels", { params: { genre: genre==="All"?undefined:genre, q: q || undefined } });
    setNovels(data);
  };
  useEffect(() => { load(); }, [genre]);

  const getRec = async () => {
    if (!user) return;
    setRecLoading(true);
    try { const { data } = await api.get("/ai/recommendations"); setRec(data); }
    catch (e) { console.error("AI recommendations failed:", e); }
    setRecLoading(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row md:items-end gap-4 mb-10">
        <div className="flex-1">
          <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">📖 Grand Library</div>
          <h1 className="text-5xl font-[Cormorant_Garamond] mt-2">The Tome Vault</h1>
        </div>
        <form onSubmit={e=>{e.preventDefault();load();}} className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
            <input className="sn-input !pl-9" placeholder="Search novels..." value={q} onChange={e=>setQ(e.target.value)} data-testid="library-search"/>
          </div>
          <button className="sn-btn-ghost" data-testid="library-search-btn">Search</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {GENRES.map(g => (
          <button key={g} onClick={()=>setGenre(g)} data-testid={`genre-${g}`}
            className={`px-4 py-1.5 rounded-full text-sm transition ${genre===g?'bg-[#D4AF37] text-black':'sn-btn-ghost'}`}>{g}</button>
        ))}
      </div>

      {user && (
        <div className="sn-glass rounded-2xl p-5 mb-8 flex items-start gap-4">
          <Sparkles className="w-5 h-5 text-[#D4AF37] mt-1"/>
          <div className="flex-1">
            <div className="font-semibold mb-1">AI Librarian Recommendations</div>
            {rec?.ai_note ? (
              <div className="text-sm text-gray-300 whitespace-pre-wrap">{rec.ai_note}</div>
            ) : (
              <div className="text-sm text-gray-400">Get personalized novel picks from the academy librarian.</div>
            )}
          </div>
          <button onClick={getRec} disabled={recLoading} className="sn-btn-gold" data-testid="ai-recommend-btn">
            {recLoading ? <Loader2 className="w-4 h-4 animate-spin"/> : "Ask Librarian"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {novels.map(n => (
          <Link key={n.id} to={`/novel/${n.id}`} className="sn-card overflow-hidden group" data-testid={`novel-${n.id}`}>
            <div className="aspect-[3/4] overflow-hidden bg-[#1A1F2D]">
              <img src={n.cover_url} alt={n.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"/>
            </div>
            <div className="p-4">
              <div className="text-xs text-[#10B981] uppercase tracking-widest mb-1">{n.genre}</div>
              <h3 className="text-xl font-[Cormorant_Garamond] leading-tight">{n.title}</h3>
              <div className="text-xs text-gray-500 mt-1">by {n.author_name}</div>
              <div className="mt-3 flex items-center gap-3 text-xs text-gray-400">
                <span className="flex items-center gap-1"><Eye className="w-3 h-3"/> {n.views}</span>
                <span className="flex items-center gap-1"><Heart className="w-3 h-3"/> {n.likes}</span>
                <span className="ml-auto text-[#D4AF37]">{n.chapter_count} ch</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {novels.length === 0 && <div className="text-center text-gray-500 py-20">No novels found. Be the first to write one!</div>}
    </div>
  );
}
