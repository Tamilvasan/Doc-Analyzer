import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth_context';
import { LayoutDashboard, Shield, LogOut, Sun, Moon, Scale, TestTube } from 'lucide-react';

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    const root = window.document.body;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    ...(isAdmin ? [{ name: 'Admin Panel', path: '/admin', icon: Shield }] : []),
  ];

  return (
    <aside className="w-64 shrink-0 bg-white/90 dark:bg-slate-900/90 border-r border-slate-200/50 dark:border-slate-800/50 flex flex-col justify-between h-screen sticky top-0 backdrop-blur-xl transition-all duration-500 z-20">
      
      {/* Upper Section */}
      <div className="flex flex-col flex-1 p-6">
        {/* Brand Logo */}
        <div className="flex items-center gap-2.5 mb-10 px-2 group cursor-pointer" onClick={() => navigate('/dashboard')}>
          <div className="p-2.5 rounded-xl bg-gradient-to-tr from-brand-600 via-brand-500 to-accent-500 text-white shadow-lg shadow-brand-500/20 group-hover:scale-105 active:scale-95 transition-all duration-300">
            <Scale size={18} />
          </div>
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-brand-600 via-royal-500 to-accent-500 bg-clip-text text-transparent group-hover:brightness-110 transition-all duration-300">
            LexiGuard AI
          </span>
        </div>

        {/* Navigation Routes */}
        <nav className="space-y-2 flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-500/10 to-royal-500/10 text-brand-600 dark:text-brand-400 shadow-sm border-l-[3px] border-brand-500 pl-3.5 font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/30 hover:text-slate-900 dark:hover:text-slate-200 hover:translate-x-0.5'
                }`}
              >
                <Icon size={16} className={`transition-transform duration-300 ${isActive ? 'scale-110 text-brand-500' : ''}`} />
                {item.name}
              </Link>
            );
          })}

          {/* Gradio sandbox Link */}
          <a
            href="http://localhost:8000/testing-panel"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/30 hover:text-slate-900 dark:hover:text-slate-200 hover:translate-x-0.5 transition-all duration-300"
          >
            <TestTube size={16} />
            AI Sandbox
          </a>
        </nav>
      </div>

      {/* Lower Section (User & Settings) */}
      <div className="p-6 border-t border-slate-200/50 dark:border-slate-800/50 space-y-5 bg-slate-50/50 dark:bg-slate-900/30">
        
        {/* Dark/Light mode toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800/60 shadow-sm active:scale-[0.98] transition-all duration-200"
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? (
              <Sun size={14} className="text-amber-500 animate-spin-slow" />
            ) : (
              <Moon size={14} className="text-indigo-400" />
            )}
            {theme === 'light' ? 'Light Mode' : 'Dark Mode'}
          </span>
          <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500">Toggle</span>
        </button>

        {/* User Card */}
        {user && (
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-3 min-w-0">
              {/* Profile Avatar with running gradient border */}
              <div className="relative group shrink-0">
                <div className="absolute -inset-0.5 bg-gradient-to-tr from-brand-500 to-accent-500 rounded-full blur-[1px] opacity-75 group-hover:opacity-100 transition duration-300"></div>
                <div className="relative w-9 h-9 rounded-full bg-slate-900 dark:bg-slate-950 text-white font-extrabold text-xs flex items-center justify-center uppercase border border-slate-800">
                  {user.username.charAt(0)}
                </div>
              </div>
              
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-none">
                  {user.username}
                </p>
                <span className={`inline-block text-[8px] font-bold px-1.5 py-0.5 rounded-md mt-1 leading-none uppercase tracking-wider ${
                  user.role === 'admin' 
                    ? 'bg-red-500/10 text-red-500 border border-red-500/20' 
                    : 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/10'
                }`}>
                  {user.role}
                </span>
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-500 transition-colors p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              title="Logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
