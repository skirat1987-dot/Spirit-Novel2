import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Lock, Coins, Minus, Plus, Sun, Moon } from "lucide-react";
import { toast } from "sonner";

export default function Reader() {
  const { id } = useParams();
  const [ch, setCh] = useState(null);
  const [fontSize, setFontSize] = useState(18);
  const [theme, setTheme] = useState("dark"); // dark | sepia
  const { user, refresh } = useAuth();
  const nav = useNavigate();

  const load = async () => {
    try { const { data } = await api.get(`/chapters/${id}`); setCh(data); }
    catch { nav('/auth'); }
  };
  useEffect(() => { if(user) load(); else nav('/auth'); }, [id, user]);

  const unlock = async () => {
    try {
      const { data } = await api.post(`/chapters/${id}/unlock`);
      setCh(data); refresh();
      toast.success("Chapter unlocked!");
    } catch (e) { toast.error(e.response?.data?.detail || "Cannot unlock"); }
  };

  if (!ch) return <div className="p-12 text-center text-gray-500">Loading...</div>;

  const bg = theme === "sepia" ? "#F5EFE0" : "#0E121C";
  const fg = theme === "sepia" ? "#3A2F22" : "#E5E7EB";

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="sn-glass rounded-full px-4 py-2 flex items-center gap-3 mb-6 sticky top-20 z-10 w-fit mx-auto" data-testid="reader-toolbar">
        <span className="text-xs uppercase tracking-widest text-gray-400">Font</span>
        <button onClick={()=>setFontSize(Math.max(14,fontSize-2))} className="p-1" data-testid="font-down"><Minus className="w-4 h-4"/></button>
        <span className="mono text-sm w-6 text-center">{fontSize}</span>
        <button onClick={()=>setFontSize(Math.min(28,fontSize+2))} className="p-1" data-testid="font-up"><Plus className="w-4 h-4"/></button>
        <div className="w-px h-4 bg-white/10"/>
        <button onClick={()=>setTheme(theme==='dark'?'sepia':'dark')} data-testid="theme-toggle" className="p-1">
          {theme==='dark' ? <Sun className="w-4 h-4"/> : <Moon className="w-4 h-4"/>}
        </button>
      </div>

      <div className="rounded-2xl p-8 md:p-12 sn-card" style={{ background: bg, color: fg }}>
        <div className="text-xs uppercase tracking-[0.2em] opacity-60">Chapter {ch.idx}</div>
        <h1 className="text-4xl font-[Cormorant_Garamond] mt-2 mb-8" style={{color: fg}}>{ch.title}</h1>
        {ch.locked ? (
          <div className="text-center py-16">
            <Lock className="w-12 h-12 mx-auto text-[#D4AF37] mb-4"/>
            <div className="text-xl mb-2">Chapter sealed</div>
            <div className="opacity-70 mb-6">Unlock for {ch.price_sc} Spirit Coins</div>
            <button onClick={unlock} className="sn-btn-gold inline-flex items-center gap-2" data-testid="unlock-btn">
              <Coins className="w-4 h-4"/> Unlock for {ch.price_sc} SC
            </button>
            <div className="text-xs opacity-50 mt-3">Your balance: {user?.spirit_coins} SC</div>
          </div>
        ) : (
          <div className="whitespace-pre-wrap leading-relaxed" style={{ fontSize: `${fontSize}px`, lineHeight: 1.8 }} data-testid="chapter-content">
            {ch.content}
          </div>
        )}
      </div>
    </div>
  );
}
