import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Sparkles, Loader2, ShieldCheck, Mail, FileText, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import api from "../lib/api";

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("creds"); // creds → otp → done
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [devCode, setDevCode] = useState(null);
  const [termsUrl, setTermsUrl] = useState("");
  const { login, register } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    api.get("/terms").then(({data})=>setTermsUrl(data.pdf_url));
  }, []);

  const sendOtp = async () => {
    if (!accepted) return toast.error("Please accept the Terms & Conditions");
    if (!email || !password || !name) return toast.error("Fill all fields");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/send-otp", { email, purpose: "register" });
      if (data.dev_code) { setDevCode(data.dev_code); toast(`Dev mode: OTP is ${data.dev_code}`, { duration: 8000 }); }
      else toast.success(`Verification code sent to ${email}`);
      setStep("otp");
    } catch (e) { toast.error(e.response?.data?.detail || "Failed to send OTP"); }
    setLoading(false);
  };

  const verifyAndRegister = async () => {
    setLoading(true);
    try {
      await api.post("/auth/verify-otp", { email, code: otp, purpose: "register" });
      const u = await register(email, password, name);
      toast.success(`Welcome ${u.display_name}`);
      nav(u.role === "admin" ? "/admin" : "/library");
    } catch (e) { toast.error(e.response?.data?.detail || "Verification failed"); }
    setLoading(false);
  };

  const loginSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome ${u.display_name}`);
      nav(u.role === "admin" ? "/admin" : "/library");
    } catch (e) { toast.error(e.response?.data?.detail || "Invalid credentials"); }
    setLoading(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md sn-glass rounded-2xl p-8">
        <div className="flex items-center gap-2 text-[#D4AF37] mb-2 text-xs uppercase tracking-[0.2em]">
          <Sparkles className="w-4 h-4"/>
          {mode === "login" ? "Re-enter Academy" : step === "otp" ? "Verify your cipher" : "Register Scribe"}
        </div>
        <h1 className="text-4xl mb-6 font-[Cormorant_Garamond]">
          {mode === "login" ? "Log in" : step === "otp" ? "Email OTP" : "Create your scroll"}
        </h1>

        {mode === "login" ? (
          <form onSubmit={loginSubmit} className="space-y-4">
            <input type="email" className="sn-input" placeholder="Scribe Email" value={email} onChange={e=>setEmail(e.target.value)} required data-testid="auth-email"/>
            <input type="password" className="sn-input" placeholder="Security Cipher" value={password} onChange={e=>setPassword(e.target.value)} required data-testid="auth-password"/>
            <button className="sn-btn-gold w-full inline-flex justify-center items-center gap-2" disabled={loading} data-testid="auth-submit">
              {loading && <Loader2 className="w-4 h-4 animate-spin"/>} Enter Academy
            </button>
          </form>
        ) : step === "creds" ? (
          <div className="space-y-4">
            <input className="sn-input" placeholder="Display Name" value={name} onChange={e=>setName(e.target.value)} data-testid="auth-name"/>
            <input type="email" className="sn-input" placeholder="Scribe Email" value={email} onChange={e=>setEmail(e.target.value)} data-testid="auth-email"/>
            <input type="password" className="sn-input" placeholder="Security Cipher" value={password} onChange={e=>setPassword(e.target.value)} data-testid="auth-password"/>
            <label className="flex items-start gap-3 text-sm text-gray-300 cursor-pointer select-none" data-testid="terms-checkbox">
              <input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1 w-4 h-4 accent-[#D4AF37]"/>
              <span>
                I have read and agree to the{" "}
                <a href={termsUrl} target="_blank" rel="noopener noreferrer" className="text-[#D4AF37] hover:underline inline-flex items-center gap-1">
                  Spirit Novel Terms & Conditions <ExternalLink className="w-3 h-3"/>
                </a>.
              </span>
            </label>
            <button onClick={sendOtp} disabled={loading || !accepted} className="sn-btn-gold w-full inline-flex justify-center items-center gap-2" data-testid="send-otp">
              {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Mail className="w-4 h-4"/>} Send OTP
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-gray-400">We sent a 6-digit code to <span className="text-[#D4AF37]">{email}</span></div>
            {devCode && <div className="text-xs text-amber-400 sn-glass rounded-lg p-3">DEV/Fallback OTP: <span className="mono">{devCode}</span></div>}
            <input className="sn-input text-center text-2xl tracking-[0.5em] mono" maxLength="6" placeholder="• • • • • •" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))} data-testid="otp-input"/>
            <button onClick={verifyAndRegister} disabled={loading || otp.length !== 6} className="sn-btn-gold w-full inline-flex justify-center items-center gap-2" data-testid="verify-otp">
              {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <ShieldCheck className="w-4 h-4"/>} Verify & Enter
            </button>
            <button onClick={()=>setStep("creds")} className="text-xs text-gray-400 hover:text-white">← Edit details</button>
          </div>
        )}

        <div className="text-center text-sm text-gray-400 mt-6">
          {mode === "login" ? "New to the academy?" : "Already a scribe?"}{" "}
          <button onClick={()=>{setMode(mode==="login"?"register":"login"); setStep("creds");}} className="text-[#D4AF37] hover:underline" data-testid="auth-toggle">
            {mode === "login" ? "Register" : "Log in"}
          </button>
        </div>
      </div>
    </div>
  );
}
