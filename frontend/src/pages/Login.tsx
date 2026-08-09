import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setToast(true);
    setTimeout(() => setToast(false), 4000);
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden"
      style={{ background: '#0B1120' }}
    >
      {/* Background glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(59, 130, 246, 0.1) 0%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />

      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 mb-10">
        <div className="w-9 h-9 rounded-xl bg-accent-gradient flex items-center justify-center">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <span className="text-white font-bold text-xl">
          Cyber<span className="text-gradient">Lens</span> AI
        </span>
      </Link>

      {/* Card */}
      <div
        className="glass-surface rounded-2xl p-8 w-full max-w-md relative z-10"
        style={{ boxShadow: '0 0 60px rgba(59, 130, 246, 0.1), 0 4px 30px rgba(0,0,0,0.5)' }}
      >
        <h1 className="text-2xl font-black text-white mb-1">Welcome back</h1>
        <p className="text-white/50 text-sm mb-8">Sign in to your CyberLens account</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl text-white placeholder-white/25 text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/50"
              style={{
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.12)',
              }}
            />
          </div>

          <div>
            <label className="block text-white/60 text-xs font-semibold uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 pr-12 rounded-xl text-white placeholder-white/25 text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/50"
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-gradient w-full py-3.5 rounded-xl text-white font-bold text-sm mt-2"
          >
            Sign in
          </button>
        </form>

        <p className="text-center text-white/40 text-sm mt-6">
          Don't have an account?{' '}
          <Link to="/signup" className="text-accent-cyan hover:text-white transition-colors font-medium">
            Sign up
          </Link>
        </p>

        <div className="mt-6 pt-5 border-t border-white/10 text-center">
          <Link to="/app" className="text-white/30 hover:text-white/60 text-xs transition-colors">
            Continue without an account →
          </Link>
        </div>
      </div>

      {/* Coming soon toast */}
      <div
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 transition-all duration-300 z-50 ${
          toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div
          className="glass-surface rounded-xl px-6 py-3.5 flex items-center gap-3 shadow-glass"
          style={{ borderColor: 'rgba(34, 211, 238, 0.3)' }}
        >
          <span className="text-lg">🚧</span>
          <div>
            <p className="text-white font-semibold text-sm">Authentication coming soon</p>
            <p className="text-white/50 text-xs">Use the scanner without signing in for now.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
