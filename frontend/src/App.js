import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Library from "./pages/Library";
import NovelDetail from "./pages/NovelDetail";
import Reader from "./pages/Reader";
import WriterHall from "./pages/WriterHall";
import WriterApply from "./pages/WriterApply";
import Community from "./pages/Community";
import Guilds from "./pages/Guilds";
import Wallet from "./pages/Wallet";
import Admin from "./pages/Admin";
import Dashboard from "./pages/Dashboard";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Navbar />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/library" element={<Library />} />
            <Route path="/novel/:id" element={<NovelDetail />} />
            <Route path="/read/:id" element={<Reader />} />
            <Route path="/writer" element={<WriterHall />} />
            <Route path="/writer/apply" element={<WriterApply />} />
            <Route path="/community" element={<Community />} />
            <Route path="/guilds" element={<Guilds />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
          <Toaster theme="dark" position="top-right" richColors />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
