import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, PenSquare, Users, Coins, ChevronRight, Sparkles, Star, Shield } from "lucide-react";

const HERO_IMG = "https://images.unsplash.com/photo-1519791883288-dc8bd696e667?auto=format&fit=crop&w=1920&q=70";
const LIB = "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1200&q=70";
const WR = "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=70";
const CH = "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=1200&q=70";
const TH = "https://images.unsplash.com/photo-1518709268805-4e9042af2176?auto=format&fit=crop&w=1200&q=70";

const pillars = [
  { img: LIB, tag: "Tome Vault", title: "Grand Library", desc: "Thousands of magical stories across genres. Unlock chapters with Spirit Coins or read free first-chapters.", to: "/library" },
  { img: WR, tag: "9 Mastery Tiers", title: "Writer Hall", desc: "Forge worlds with the AI-assisted scribe. Earn 10%–50% revenue share as you ascend from Student to Saint.", to: "/writer" },
  { img: CH, tag: "Guild System", title: "Community Hall", desc: "Editor posts, mentor teaching sessions, and reader discussions. The academy is alive.", to: "/community" },
  { img: TH, tag: "Secret Vault", title: "Spirit Coin Exchange", desc: "Purchase Spirit Coins in INR (Razorpay) and cash out writer earnings to your account.", to: "/wallet" },
];

export default function Landing() {
  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="academy" className="w-full h-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070A13]/40 via-[#070A13]/70 to-[#070A13]" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 pt-24 pb-32 md:pt-32 md:pb-44">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full sn-glass text-xs uppercase tracking-[0.2em] text-[#D4AF37]" data-testid="hero-tag">
              <Sparkles className="w-3.5 h-3.5"/> The Magical Academy of Storytelling
            </div>
            <h1 className="mt-6 text-5xl md:text-7xl font-[Cormorant_Garamond] leading-[0.95] tracking-tighter">
              Read. Write. <span className="text-[#D4AF37]">Ascend.</span>
            </h1>
            <p className="mt-6 text-lg text-gray-300 max-w-2xl leading-relaxed">
              Embark on a mythical journey. Read thousands of web novels, draft your saga, and earn Spirit Coins inside
              the floating Spirit-Novel Academy.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/library" className="sn-btn-gold inline-flex items-center gap-2" data-testid="hero-read-now">
                <BookOpen className="w-4 h-4"/> Enter Library
              </Link>
              <Link to="/auth" className="sn-btn-ghost inline-flex items-center gap-2" data-testid="hero-join">
                Join the Academy <ChevronRight className="w-4 h-4"/>
              </Link>
            </div>
            <div className="mt-12 flex items-center gap-8 text-sm text-gray-400">
              <div className="flex items-center gap-2"><Star className="w-4 h-4 text-[#D4AF37]"/> 9 Writer Tiers</div>
              <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-[#10B981]"/> Razorpay-secured</div>
              <div className="flex items-center gap-2"><Coins className="w-4 h-4 text-[#D4AF37]"/> Spirit Coin Economy</div>
            </div>
          </div>
        </div>
      </section>

      {/* PILLARS */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">Spirit Novel Provides</div>
            <h2 className="mt-2 text-4xl md:text-5xl font-[Cormorant_Garamond] tracking-tight">Four pillars of the academy</h2>
          </div>
          <p className="text-gray-400 max-w-md">A unified world for readers, writers, mentors and guilds — bound by one secure currency.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {pillars.map((p, i) => (
            <Link to={p.to} key={p.title}
              data-testid={`pillar-${p.title.toLowerCase().replace(/ /g,'-')}`}
              className={`sn-card overflow-hidden group ${i===0?'md:col-span-7 md:row-span-2':'md:col-span-5'}`}>
              <div className={`relative ${i===0?'h-72 md:h-96':'h-56'} overflow-hidden`}>
                <img src={p.img} alt={p.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"/>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0F1A] via-[#0A0F1A]/30 to-transparent"/>
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs uppercase tracking-widest sn-glass text-[#D4AF37]">{p.tag}</span>
              </div>
              <div className="p-6">
                <h3 className="text-2xl">{p.title}</h3>
                <p className="text-gray-400 mt-2 text-sm leading-relaxed">{p.desc}</p>
                <div className="mt-4 text-sm text-[#D4AF37] inline-flex items-center gap-1">Enter <ChevronRight className="w-4 h-4"/></div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Tiers showcase */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="sn-card p-8">
            <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">📖 Readers · 5 levels</div>
            <h3 className="text-3xl mt-2 mb-4">Spirit Coin Bonuses</h3>
            <p className="text-gray-400 text-sm mb-6">From Beginner to Scholar — log reading minutes and unlock better exchange rates.</p>
            <div className="space-y-3">
              {["Beginner","Apprentice","Adept","Sage","Scholar"].map((r,i)=>(
                <div key={r} className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Lvl {i+1} · {r}</span>
                  <span className="text-[#D4AF37] mono">+{[0,5,12,19,25][i]}% bonus</span>
                </div>
              ))}
            </div>
          </div>
          <div className="sn-card p-8">
            <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">🖋️ Writers · 9 levels</div>
            <h3 className="text-3xl mt-2 mb-4">Revenue Share Ladder</h3>
            <p className="text-gray-400 text-sm mb-6">Earn from 10% as a Student to legendary 50% as a Saint.</p>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
              {[["Student",10],["Novice",15],["Apprentice",20],["Journeyman",25],["Expert",30],["Master",35],["Grandmaster",40],["Ancestral",45],["Saint",50]].map(([n,p],i)=>(
                <div key={n} className="flex items-center gap-3">
                  <span className="w-6 text-gray-500 mono text-xs">{i+1}</span>
                  <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                    <div className="h-full" style={{width:`${(p/50)*100}%`, background:'linear-gradient(90deg,#10B981,#D4AF37)'}}/>
                  </div>
                  <span className="text-sm w-24 text-right">{n} · <span className="text-[#D4AF37] mono">{p}%</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/5 py-10 text-center text-gray-500 text-sm">
        © {new Date().getFullYear()} Spirit Novel Academy · Made with magic & moonlight
      </footer>
    </div>
  );
}
