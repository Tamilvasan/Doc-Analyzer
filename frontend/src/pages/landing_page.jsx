import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Brain, Sparkles, Scale, CheckCircle2, ChevronRight, Activity, Cpu } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-500 selection:bg-brand-500/30">
      
      {/* Decorative Blur Ambient Glows */}
      <div className="ambient-glow top-[-10%] left-[-5%] w-[600px] h-[600px] bg-brand-500" />
      <div className="ambient-glow bottom-[-10%] right-[-5%] w-[700px] h-[700px] bg-royal-500" />

      {/* Futuristic Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(99,102,241,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(99,102,241,0.015)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/40 dark:border-slate-800/40 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl transition-all duration-300 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-brand-600 via-brand-500 to-royal-500 text-white shadow-lg shadow-brand-500/15">
              <Scale size={18} />
            </div>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-brand-600 via-royal-500 to-accent-500 bg-clip-text text-transparent">
              LexiGuard AI
            </span>
          </div>

          <nav className="flex items-center gap-6">
            <Link to="/login" className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="px-4.5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-brand-600 via-brand-500 to-royal-600 hover:brightness-105 rounded-xl shadow-md active:scale-95 transition-all duration-200">
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-24 md:py-36 px-6">
        <div className="max-w-5xl mx-auto text-center space-y-8 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-500/20 bg-brand-500/5 dark:bg-brand-500/10 text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 shadow-sm shadow-brand-500/5">
            <Sparkles size={12} className="animate-spin-slow text-brand-500" />
            Next-Gen AI Legal Contract Analyzer
          </div>
          
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
            Simplify Legal Complexity with <br />
            <span className="bg-gradient-to-r from-brand-500 via-royal-500 to-accent-500 bg-clip-text text-transparent">
              Cognitive AI Reasoning
            </span>
          </h1>
          
          <p className="max-w-2xl mx-auto text-base text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
            Upload NDAs, lease agreements, and service contracts. Identify hidden liabilities, extract key clauses, simplify complex terminology, and chat with your documents using advanced FAISS RAG technology.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
            <Link to="/register" className="w-full sm:w-auto px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-brand-600 to-royal-600 rounded-xl hover:brightness-105 shadow-xl shadow-brand-600/15 flex items-center justify-center gap-2 group transition-all active:scale-[0.98]">
              Analyze Your First Document 
              <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <a href="#features" className="w-full sm:w-auto px-8 py-3.5 text-xs font-bold uppercase tracking-wider border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 hover:bg-slate-100/60 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm">
              Explore Features
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="py-24 px-6 max-w-7xl mx-auto border-t border-slate-200/40 dark:border-slate-800/40 relative">
        
        {/* Decorative Grid Spot */}
        <div className="absolute top-[20%] left-[50%] -translate-x-1/2 w-[350px] h-[350px] rounded-full bg-royal-500/5 blur-[80px] pointer-events-none" />

        <div className="text-center space-y-3 mb-20">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Comprehensive Legal AI Features
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto">
            Everything you need to audit, review, and query contract files instantly.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 relative z-10">
          {/* Card 1 */}
          <div className="glass-premium p-8 rounded-2xl card-hover-glow flex flex-col gap-4">
            <div className="p-3 w-11 h-11 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shadow-inner">
              <Shield size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Risk Auditing</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Detect liability exposures, payment risks, indemnity clauses, and termination notice rules with severity scores.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-premium p-8 rounded-2xl card-hover-glow flex flex-col gap-4">
            <div className="p-3 w-11 h-11 rounded-xl bg-royal-500/10 text-royal-600 dark:text-royal-400 flex items-center justify-center shadow-inner">
              <Brain size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Semantic Chatbot</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Ask questions directly about document guidelines and receive context-bounded answers backed by FAISS vector indexes.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-premium p-8 rounded-2xl card-hover-glow flex flex-col gap-4">
            <div className="p-3 w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-inner">
              <Sparkles size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Clause Explainer</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Converts heavy legal terminology into simple, direct, layperson-friendly terms to facilitate instant comprehension.
            </p>
          </div>

          {/* Card 4 */}
          <div className="glass-premium p-8 rounded-2xl card-hover-glow flex flex-col gap-4">
            <div className="p-3 w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner">
              <Cpu size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Multi-LLM Integration</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Supports local models (Ollama, Gemma, Llama) alongside high-speed Gemini and Groq API endpoints.
            </p>
          </div>

          {/* Card 5 */}
          <div className="glass-premium p-8 rounded-2xl card-hover-glow flex flex-col gap-4">
            <div className="p-3 w-11 h-11 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shadow-inner">
              <Activity size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Export PDF Reports</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Generate structured, visually designed executive summary reports containing all audits and findings.
            </p>
          </div>

          {/* Card 6 */}
          <div className="glass-premium p-8 rounded-2xl card-hover-glow flex flex-col gap-4">
            <div className="p-3 w-11 h-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-500 flex items-center justify-center shadow-inner">
              <CheckCircle2 size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Admin Management</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Includes comprehensive admin dashboards for user management, system activity auditing, and volume analytics.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/40 dark:border-slate-900/40 bg-white/40 dark:bg-slate-950/40 backdrop-blur-md py-12 transition-colors duration-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-to-tr from-brand-600 to-royal-600 text-white">
              <Scale size={16} />
            </div>
            <span className="font-extrabold text-sm text-slate-800 dark:text-slate-200 tracking-tight">LexiGuard AI</span>
          </div>
          <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500">
            &copy; {new Date().getFullYear()} LexiGuard AI. Portfolio Demonstration. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
