import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { BookOpen, PenSquare, Users, Coins, Trophy, ShieldCheck, LogOut, Sparkles } from "lucide-react";

const nav = [
  { to: "/library", label: "Library", icon: BookOpen },
  { to: "/writer", label: "Writer Hall", icon: PenSquare },
  { to: "/community", label: "Community", icon: Users },
  { to: "/guilds", label: "Guilds", icon: Trophy },
  { to: "/wallet", label: "Wallet", icon: Coins },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav2 = useNavigate();
  const loc = useLocation();
  return (
    <header className="sticky top-0 z-50 sn-glass">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
          <Sparkles className="w-6 h-6 text-[#D4AF37]" />
          <span className="font-[Cormorant_Garamond] text-2xl tracking-tight">Spirit Novel</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = loc.pathname.startsWith(to);
            return (
              <Link key={to} to={to} data-testid={`nav-${label.toLowerCase().replace(' ','-')}`}
                className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm transition ${active ? 'bg-white/10 text-[#D4AF37]' : 'text-gray-300 hover:text-white hover:bg-white/5'}`}>
                <Icon className="w-4 h-4" /> {label}
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link to="/admin" data-testid="nav-admin" className="flex items-center gap-2 px-3 py-2 rounded-full text-sm text-[#10B981] hover:bg-white/5">
              <ShieldCheck className="w-4 h-4" /> Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/wallet" className="flex items-center gap-1.5 text-sm text-[#D4AF37]" data-testid="nav-coin-balance">
                <Coins className="w-4 h-4" /> {user.spirit_coins?.toLocaleString()}
              </Link>
              <Link to="/dashboard" className="text-sm hidden sm:block" data-testid="nav-user">{user.display_name}</Link>
              <button onClick={()=>{logout(); nav2("/");}} className="sn-btn-ghost !py-2 !px-3" data-testid="nav-logout"><LogOut className="w-4 h-4"/></button>
            </>
          ) : (
            <>
              <Link to="/auth" className="sn-btn-ghost" data-testid="nav-login">Enter Academy</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
