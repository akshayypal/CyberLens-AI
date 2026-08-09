import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, HelpCircle, Shield } from 'lucide-react';

export default function Hero() {
  const [url, setUrl] = useState('');
  const navigate = useNavigate();

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (url) {
      // In a real app we might pass the URL to the app state
      navigate('/app');
    }
  };

  return (
    <section className="relative pt-40 pb-20 px-4 min-h-[85vh] flex flex-col items-center justify-center text-center">
      {/* Background radial gradient subtle highlight */}
      <div 
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(119, 242, 193, 0.05) 0%, transparent 60%)',
          filter: 'blur(40px)',
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
        {/* Overline */}
        <h2 className="text-[#77f2c1] text-xs font-bold uppercase tracking-[0.2em] mb-8">
          AI-Powered Security Auditing
        </h2>

        {/* Headline */}
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-semibold text-white tracking-tight leading-[1.1] mb-8">
          Enterprise-grade scans.<br />
          Developer-friendly results.
        </h1>

        {/* Subheadline */}
        <p className="text-white/70 text-lg md:text-xl max-w-2xl mb-12 leading-relaxed">
          Uncover vulnerabilities, misconfigurations, and weak SSL policies in seconds.<br />
          Get AI-generated explanations and concrete fixes, not just raw logs.
        </p>

        {/* Search Bar */}
        <form 
          onSubmit={handleScan}
          className="w-full max-w-3xl flex flex-col sm:flex-row items-center gap-4 bg-transparent"
        >
          <div className="relative flex-1 w-full group">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter a public URL or domain..."
              className="w-full h-14 bg-[#112a27] border border-white/10 rounded-full pl-6 pr-12 text-white placeholder-white/40 outline-none focus:border-[#77f2c1]/50 focus:ring-1 focus:ring-[#77f2c1]/50 transition-all text-base"
              required
            />
            <button 
              type="button" 
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
              title="Help"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
          
          <button
            type="submit"
            className="h-14 px-8 bg-[#77f2c1] hover:bg-[#5cebae] text-[#041c19] rounded-full font-bold text-base flex items-center gap-3 transition-colors shrink-0"
          >
            Scan now
            <div className="bg-[#041c19] rounded-full p-1.5 flex items-center justify-center">
              <ArrowRight className="w-3 h-3 text-white" strokeWidth={3} />
            </div>
          </button>
        </form>

        {/* Footer logos */}
        <div className="mt-28 flex flex-col md:flex-row items-center justify-center gap-6 opacity-70">
          <p className="text-white/60 text-sm font-medium">
            Powered by industry-standard tools and models:
          </p>
          <div className="flex items-center gap-6">
            
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-white" fill="currentColor" />
              <span className="text-white font-bold tracking-tight">OWASP ZAP</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded border-2 border-white flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-sm" />
              </div>
              <span className="text-white font-bold tracking-tight">SSL Labs</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-white font-bold tracking-tight">OpenAI</span>
            </div>
            
            <span className="text-white/60 font-medium text-sm">+ Custom Analytics</span>
          </div>
        </div>
      </div>
    </section>
  );
}
