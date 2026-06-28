import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = mode === "login" ? await login(email, password) : await register(email, password, name);
      toast.success(`Welcome ${u.display_name}`);
      nav(u.role === "admin" ? "/admin" : "/library");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Something went wrong");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md sn-glass rounded-2xl p-8">
        <div className="flex items-center gap-2 text-[#D4AF37] mb-2 text-xs uppercase tracking-[0.2em]">
          <Sparkles className="w-4 h-4"/> {mode === "login" ? "Re-enter Academy" : "Register Scribe"}
        </div>
        <h1 className="text-4xl mb-6 font-[Cormorant_Garamond]">
          {mode === "login" ? "Log in" : "Create your scroll"}
        </h1>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <input className="sn-input" placeholder="Display Name (your scribe name)"
              value={name} onChange={e=>setName(e.target.value)} required data-testid="auth-name"/>
          )}
          <input type="email" className="sn-input" placeholder="Scribe Email"
            value={email} onChange={e=>setEmail(e.target.value)} required data-testid="auth-email"/>
          <input type="password" className="sn-input" placeholder="Security Cipher"
            value={password} onChange={e=>setPassword(e.target.value)} required data-testid="auth-password"/>
          <button className="sn-btn-gold w-full inline-flex justify-center items-center gap-2"
            disabled={loading} data-testid="auth-submit">
            {loading && <Loader2 className="w-4 h-4 animate-spin"/>}
            {mode === "login" ? "Enter Academy" : "Register & Enter"}
          </button>
        </form>
        <div className="text-center text-sm text-gray-400 mt-6">
          {mode === "login" ? "New to the academy?" : "Already a scribe?"}{" "}
          <button onClick={()=>setMode(mode==="login"?"register":"login")} className="text-[#D4AF37] hover:underline" data-testid="auth-toggle">
            {mode === "login" ? "Register" : "Log in"}
          </button>
        </div>
      </div>
    </div>
  );
}
