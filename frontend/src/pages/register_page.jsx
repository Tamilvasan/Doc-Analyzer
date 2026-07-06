import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth_context';
import { Scale, User, Mail, Lock, AlertTriangle, Loader2 } from 'lucide-react';

export default function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // 1. Sign Up
      await register(username, email, password);
      // 2. Automatically Log In
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 overflow-hidden transition-colors duration-500">
      {/* Ambient Radial Background Glows */}
      <div className="ambient-glow top-[15%] left-[20%] w-[400px] h-[400px] bg-brand-500" />
      <div className="ambient-glow bottom-[15%] right-[20%] w-[450px] h-[450px] bg-royal-500" />

      {/* Decorative Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(99,102,241,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(99,102,241,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      <div className="w-full max-w-md glass-premium p-8 rounded-3xl relative z-10 animate-fade-in shadow-2xl border border-white/20 dark:border-white/[0.08]">
        {/* App Logo */}
        <div className="flex flex-col items-center gap-2 mb-8 text-center">
          <Link to="/" className="p-3 rounded-2xl bg-gradient-to-tr from-brand-600 via-brand-500 to-royal-500 text-white shadow-lg shadow-brand-500/20 hover:scale-105 active:scale-95 transition-all duration-300">
            <Scale size={28} />
          </Link>
          <h2 className="font-extrabold text-2xl tracking-tight text-slate-900 dark:text-white mt-4">
            Create Account
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Sign up to manage and audit legal files
          </p>
        </div>

        {/* Error Callout */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3 text-red-600 dark:text-red-400 text-xs animate-slide-up">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3.5 text-slate-400/80" size={16} />
              <input
                type="text"
                required
                placeholder="lex_expert"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="premium-input pl-11"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 text-slate-400/80" size={16} />
              <input
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="premium-input pl-11"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 text-slate-400/80" size={16} />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="premium-input pl-11"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 py-3 bg-gradient-to-r from-brand-600 to-royal-600 text-white rounded-xl font-bold text-xs uppercase tracking-wider hover:brightness-105 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-brand-500/15 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Creating Account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-extrabold text-brand-600 dark:text-brand-400 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
