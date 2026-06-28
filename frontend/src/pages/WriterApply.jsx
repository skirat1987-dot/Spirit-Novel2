import React, { useState, useEffect } from "react";
import api from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Upload, Loader2, Mail, FileText, ExternalLink, CheckCircle2, Clock, XCircle } from "lucide-react";
import { toast } from "sonner";

const ID_TYPES = [
  { id: "aadhaar", label: "Aadhaar Card" },
  { id: "pan", label: "PAN Card" },
  { id: "voter", label: "Voter ID" },
];

export default function WriterApply() {
  const { user, refresh } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ legal_name:"", mobile_no:"", id_type:"aadhaar", id_number:"", id_photo_b64:"", selfie_b64:"" });
  const [accepted, setAccepted] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [devCode, setDevCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [termsUrl, setTermsUrl] = useState("");
  const [myApp, setMyApp] = useState(null);

  useEffect(() => {
    if (!user) { nav("/auth"); return; }
    api.get("/terms").then(({data})=>setTermsUrl(data.pdf_url));
    api.get("/writer/my-application").then(({data})=>setMyApp(data));
  }, [user]);

  const onFile = (key) => (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (f.size > 2_000_000) return toast.error("Image must be under 2 MB");
    const r = new FileReader();
    r.onload = () => setForm(p => ({...p, [key]: r.result}));
    r.readAsDataURL(f);
  };

  const sendOtp = async () => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/send-otp", { email: user.email, purpose: "writer_kyc" });
      if (data.dev_code) setDevCode(data.dev_code);
      toast.success("OTP sent to your email");
      setOtpSent(true);
    } catch (e) { toast.error("Failed to send OTP"); }
    setLoading(false);
  };

  const verifyOtp = async () => {
    setLoading(true);
    try {
      await api.post("/auth/verify-otp", { email: user.email, code: otp, purpose: "writer_kyc" });
      setOtpVerified(true);
      toast.success("Email verified for KYC");
    } catch (e) { toast.error(e.response?.data?.detail || "Invalid code"); }
    setLoading(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!accepted) return toast.error("Accept the Terms & Conditions");
    if (!otpVerified) return toast.error("Verify your email OTP first");
    if (!form.id_photo_b64) return toast.error("Upload your ID proof image");
    setLoading(true);
    try {
      const { data } = await api.post("/writer/apply", { ...form, terms_accepted: true });
      toast.success("Application submitted — editor will review");
      setMyApp({ status: "pending", id: data.application_id });
      refresh();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
    setLoading(false);
  };

  if (!user) return null;

  // Already submitted view
  if (myApp && myApp.status && myApp.status !== "none") {
    const Icon = myApp.status === "approved" ? CheckCircle2 : myApp.status === "rejected" ? XCircle : Clock;
    const color = myApp.status === "approved" ? "#10B981" : myApp.status === "rejected" ? "#F87171" : "#D4AF37";
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <Icon className="w-16 h-16 mx-auto mb-4" style={{color}}/>
        <h1 className="text-4xl font-[Cormorant_Garamond] mb-2">Writer Application</h1>
        <div className="text-2xl uppercase tracking-widest" style={{color}}>{myApp.status}</div>
        {myApp.reason && <div className="text-sm text-gray-400 mt-4">Reason: {myApp.reason}</div>}
        {myApp.status === "approved" && <button onClick={()=>nav("/writer")} className="sn-btn-gold mt-8">Enter Writer Hall</button>}
        {myApp.status === "rejected" && (
          <button onClick={()=>setMyApp({status:"none"})} className="sn-btn-ghost mt-8">Re-apply</button>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <div className="text-xs uppercase tracking-[0.2em] text-[#10B981]">🖋️ Writer Hall · KYC</div>
      <h1 className="text-5xl font-[Cormorant_Garamond] mt-2 mb-2">Become a Scribe</h1>
      <p className="text-gray-400 mb-8 text-sm">Editor will review your ID proof and Terms acceptance before approval.</p>

      <form onSubmit={submit} className="sn-glass rounded-2xl p-8 space-y-6">
        <div className="grid md:grid-cols-2 gap-4">
          <input className="sn-input" required placeholder="Legal name (as on ID)" value={form.legal_name} onChange={e=>setForm({...form,legal_name:e.target.value})} data-testid="kyc-legal-name"/>
          <input className="sn-input" required placeholder="Mobile no. (10 digits)" value={form.mobile_no} onChange={e=>setForm({...form,mobile_no:e.target.value})} data-testid="kyc-mobile"/>
          <select className="sn-input" value={form.id_type} onChange={e=>setForm({...form,id_type:e.target.value})} data-testid="kyc-id-type">
            {ID_TYPES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <input className="sn-input" required placeholder="ID number" value={form.id_number} onChange={e=>setForm({...form,id_number:e.target.value})} data-testid="kyc-id-number"/>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <label className="sn-card p-4 cursor-pointer block">
            <div className="text-xs uppercase tracking-widest text-gray-400 mb-2">ID document photo *</div>
            {form.id_photo_b64 ? <img src={form.id_photo_b64} alt="id" className="w-full h-32 object-cover rounded-md"/> :
              <div className="h-32 flex items-center justify-center border border-dashed border-white/10 rounded-md text-gray-500 text-sm"><Upload className="w-5 h-5 mr-2"/> Tap to upload</div>}
            <input type="file" accept="image/*" className="hidden" onChange={onFile("id_photo_b64")} data-testid="kyc-id-photo"/>
          </label>
          <label className="sn-card p-4 cursor-pointer block">
            <div className="text-xs uppercase tracking-widest text-gray-400 mb-2">Selfie holding ID (optional)</div>
            {form.selfie_b64 ? <img src={form.selfie_b64} alt="selfie" className="w-full h-32 object-cover rounded-md"/> :
              <div className="h-32 flex items-center justify-center border border-dashed border-white/10 rounded-md text-gray-500 text-sm"><Upload className="w-5 h-5 mr-2"/> Tap to upload</div>}
            <input type="file" accept="image/*" className="hidden" onChange={onFile("selfie_b64")}/>
          </label>
        </div>

        {/* Email OTP */}
        <div className="border-t border-white/5 pt-6">
          <div className="text-xs uppercase tracking-widest text-gray-400 mb-3 inline-flex items-center gap-2"><Mail className="w-4 h-4"/> Email OTP verification</div>
          {!otpSent ? (
            <button type="button" onClick={sendOtp} disabled={loading} className="sn-btn-ghost inline-flex items-center gap-2" data-testid="kyc-send-otp">
              {loading && <Loader2 className="w-4 h-4 animate-spin"/>} Send OTP to {user.email}
            </button>
          ) : otpVerified ? (
            <div className="text-[#10B981] text-sm inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> Email verified</div>
          ) : (
            <div className="flex items-center gap-2">
              {devCode && <div className="text-xs text-amber-400">DEV OTP: {devCode}</div>}
              <input className="sn-input mono tracking-[0.4em] text-center w-40" maxLength="6" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))} placeholder="••••••" data-testid="kyc-otp"/>
              <button type="button" onClick={verifyOtp} disabled={otp.length!==6 || loading} className="sn-btn-gold" data-testid="kyc-verify-otp">Verify</button>
            </div>
          )}
        </div>

        {/* T&C */}
        <label className="flex items-start gap-3 text-sm text-gray-300 cursor-pointer border-t border-white/5 pt-6" data-testid="kyc-terms-checkbox">
          <input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1 w-4 h-4 accent-[#D4AF37]"/>
          <span>
            I confirm the details and ID are true, and I accept the{" "}
            <a href={termsUrl} target="_blank" rel="noopener noreferrer" className="text-[#D4AF37] inline-flex items-center gap-1 hover:underline">
              Spirit Novel Terms & Conditions <ExternalLink className="w-3 h-3"/>
            </a>.
          </span>
        </label>

        <button className="sn-btn-gold w-full inline-flex justify-center items-center gap-2" disabled={loading || !accepted || !otpVerified} data-testid="kyc-submit">
          {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <ShieldCheck className="w-4 h-4"/>}
          Submit application for editor review
        </button>
      </form>
    </div>
  );
}
