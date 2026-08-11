import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, HelpCircle, Shield, Loader2 } from 'lucide-react';
import gsap from 'gsap';
import { getReducedMotion } from '../../lib/smoothScroll';

const HeroBackground = React.lazy(() => import('./HeroBackground'));

export default function Hero() {
  const [url, setUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isReduced = getReducedMotion();
    if (isReduced) return;

    const ctx = gsap.context(() => {
      // Elements with .gsap-animate-in
      gsap.from('.gsap-animate-in', {
        y: 40,
        opacity: 0,
        duration: 1,
        stagger: 0.15,
        ease: 'power3.out',
        delay: 0.2
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let submitUrl = url.trim();
    if (!submitUrl) return;

    if (!submitUrl.includes('.') && submitUrl !== 'localhost' && !submitUrl.includes('localhost:')) {
      setError("Please enter a valid URL or domain (e.g., google.com).");
      return;
    }

    if (!/^https?:\/\//i.test(submitUrl)) {
      submitUrl = 'https://' + submitUrl;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await axios.post('/api/scans', { url: submitUrl, active: false });
      navigate(`/app/scans/${res.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to submit scan. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative pt-40 pb-20 px-4 min-h-[85vh] flex flex-col items-center justify-center text-center">
      <Suspense fallback={null}>
        <HeroBackground />
      </Suspense>
      
      {/* Background radial gradient subtle highlight */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(119, 242, 193, 0.05) 0%, transparent 60%)',
          filter: 'blur(40px)',
        }}
      />

      <div ref={containerRef} className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
        {/* Overline */}
        <h2 className="gsap-animate-in text-[#77f2c1] text-xs font-bold uppercase tracking-[0.2em] mb-8">
          AI-Powered Security Auditing
        </h2>

        {/* Headline */}
        <h1 className="gsap-animate-in text-5xl md:text-6xl lg:text-7xl font-semibold text-white tracking-tight leading-[1.1] mb-8">
          Enterprise-grade scans.<br />
          Developer-friendly results.
        </h1>

        {/* Subheadline */}
        <p className="gsap-animate-in text-base md:text-lg text-slate-300 max-w-2xl mb-12 leading-relaxed">
          Submit any public URL. CyberLens automatically orchestrates ZAP, analyzes headers, audits cookies, and provides actionable AI remediation in seconds.
        </p>

        {/* Search Bar */}
        <form
          onSubmit={handleScan}
          className="gsap-animate-in w-full max-w-3xl flex flex-col items-center gap-4 bg-transparent"
        >
          <div className="w-full flex flex-col sm:flex-row items-center gap-4">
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
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors group/tooltip"
              >
                <HelpCircle className="w-4 h-4" />
                <div className="absolute right-0 bottom-full mb-3 w-72 bg-[#112a27] border border-[#77f2c1]/20 rounded-lg p-3 text-xs text-left text-white/80 opacity-0 group-hover/tooltip:opacity-100 transition-opacity shadow-xl z-50 pointer-events-none">
                  Submitting here starts a passive scan. For intrusive active scanning, please sign in and verify domain ownership.
                </div>
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-14 px-8 bg-[#77f2c1] hover:bg-[#5cebae] disabled:opacity-50 disabled:cursor-not-allowed text-[#041c19] rounded-full font-bold text-base flex items-center justify-center gap-3 transition-colors shrink-0 sm:w-auto w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  Scan now
                  <div className="bg-[#041c19] rounded-full p-1.5 flex items-center justify-center">
                    <ArrowRight className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                </>
              )}
            </button>
          </div>
          {error && (
            <div className="text-red-400 text-sm mt-2 font-medium bg-red-400/10 px-4 py-2 rounded border border-red-400/20">
              {error}
            </div>
          )}
        </form>

        {/* Footer logos */}
        <div className="gsap-animate-in mt-16 flex flex-col items-center gap-4 opacity-50">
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
              <span className="text-white font-bold tracking-tight">GeminiAI</span>
            </div>

            <span className="text-white/60 font-medium text-sm">+ Custom Analytics</span>
          </div>
        </div>
      </div>
    </section>
  );
}
