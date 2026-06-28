import React from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Coins, Eye, Heart, Users, BookOpen } from "lucide-react";

const READER_NAMES = ["Beginner","Apprentice","Adept","Sage","Scholar"];
const WRITER_NAMES = ["—","Student","Novice","Apprentice","Journeyman","Expert","Master","Grandmaster","Ancestral","Saint"];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) { nav("/auth"); return null; }
  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <h1 className="text-5xl font-[Cormorant_Garamond] mb-2">Welcome, <span className="text-[#D4AF37]">{user.display_name}</span></h1>
      <div className="text-gray-400 text-sm mb-8">{user.email}</div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="sn-card p-6">
          <div className="text-xs uppercase tracking-widest text-[#10B981]">Reader Rank</div>
          <div className="text-4xl font-[Cormorant_Garamond] mt-2">{READER_NAMES[(user.reader_level||1)-1]}</div>
          <div className="text-sm text-gray-400">Level {user.reader_level} · {user.stats?.reads||0} chapters read</div>
        </div>
        <div className="sn-card p-6">
          <div className="text-xs uppercase tracking-widest text-[#10B981]">Writer Rank</div>
          <div className="text-4xl font-[Cormorant_Garamond] mt-2">{WRITER_NAMES[user.writer_level||0]}</div>
          <div className="text-sm text-gray-400">Level {user.writer_level||0}{user.is_writer?'':' · Not yet a writer'}</div>
        </div>
        <div className="sn-card p-6 md:col-span-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><div className="text-xs text-gray-400">Spirit Coins</div><div className="text-2xl text-[#D4AF37] inline-flex gap-1 items-center"><Coins className="w-5 h-5"/>{user.spirit_coins}</div></div>
            <div><div className="text-xs text-gray-400">Views</div><div className="text-2xl inline-flex gap-1 items-center"><Eye className="w-5 h-5"/>{user.stats?.views||0}</div></div>
            <div><div className="text-xs text-gray-400">Likes</div><div className="text-2xl inline-flex gap-1 items-center"><Heart className="w-5 h-5"/>{user.stats?.likes||0}</div></div>
            <div><div className="text-xs text-gray-400">Followers</div><div className="text-2xl inline-flex gap-1 items-center"><Users className="w-5 h-5"/>{user.stats?.followers||0}</div></div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex gap-3">
        <button onClick={()=>nav('/library')} className="sn-btn-gold inline-flex items-center gap-2"><BookOpen className="w-4 h-4"/> Read novels</button>
        <button onClick={()=>nav('/writer')} className="sn-btn-ghost">Writer hall</button>
        <button onClick={()=>{logout(); nav('/');}} className="sn-btn-ghost ml-auto">Logout</button>
      </div>
    </div>
  );
}
