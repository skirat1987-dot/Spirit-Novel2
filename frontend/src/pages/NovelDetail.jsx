import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Heart, UserPlus, BookOpen, Lock, Coins } from "lucide-react";
import { toast } from "sonner";

export default function NovelDetail() {
  const { id } = useParams();
  const [n, setN] = useState(null);
  const { user, refresh } = useAuth();
  const nav = useNavigate();

  const load = async () => { const { data } = await api.get(`/novels/${id}`); setN(data); };
  useEffect(() => { load(); }, [id]);

  const like = async () => { if(!user) return nav('/auth'); await api.post(`/novels/${id}/like`); load(); };
  const follow = async () => { if(!user) return nav('/auth'); await api.post(`/novels/${id}/follow`); load(); };

  if (!n) return <div className="p-12 text-center text-gray-500">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden sn-card">
            <img src={n.cover_url} alt={n.title} className="w-full h-full object-cover"/>
          </div>
        </div>
        <div className="md:col-span-2">
          <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">{n.genre}</div>
          <h1 className="text-5xl font-[Cormorant_Garamond] mt-2 leading-none">{n.title}</h1>
          <div className="text-gray-400 mt-2">by <span className="text-[#D4AF37]">{n.author_name}</span></div>
          <p className="text-gray-300 mt-6 leading-relaxed">{n.synopsis}</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <button onClick={like} className="sn-btn-ghost inline-flex items-center gap-2" data-testid="novel-like">
              <Heart className="w-4 h-4"/> {n.likes} Likes
            </button>
            <button onClick={follow} className="sn-btn-ghost inline-flex items-center gap-2" data-testid="novel-follow">
              <UserPlus className="w-4 h-4"/> {n.followers} Followers
            </button>
            <div className="text-sm text-gray-400 flex items-center gap-2 ml-auto">
              <BookOpen className="w-4 h-4"/> {n.chapter_count} chapters · {n.views} views
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-3xl font-[Cormorant_Garamond] mt-12 mb-4">Chapters</h2>
      <div className="space-y-2">
        {n.chapters?.map(c => (
          <Link key={c.id} to={`/read/${c.id}`} className="sn-card p-4 flex items-center gap-3 hover:!translate-y-0" data-testid={`chapter-${c.idx}`}>
            <span className="mono text-gray-500 w-12">#{c.idx.toString().padStart(2,'0')}</span>
            <span className="flex-1">{c.title}</span>
            {c.idx === 1 ? (
              <span className="text-xs text-[#10B981]">Free</span>
            ) : (
              <span className="text-xs text-[#D4AF37] inline-flex items-center gap-1"><Coins className="w-3 h-3"/> {c.price_sc}</span>
            )}
          </Link>
        ))}
        {(!n.chapters || n.chapters.length === 0) && <div className="text-gray-500 text-sm">No chapters yet.</div>}
      </div>
    </div>
  );
}
