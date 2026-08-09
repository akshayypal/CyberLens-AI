import { useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Globe, ShieldCheck, BarChart2, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { getReducedMotion } from '../../lib/smoothScroll';

const steps = [
  {
    num: '01',
    icon: <Globe className="w-7 h-7 text-[#77f2c1]" />,
    title: 'Submit a URL',
    body: 'Paste any public URL into the scanner. No account or setup required for passive checks. We immediately queue your scan and start gathering data.',
    detail: 'Headers, cookies, and SSL are checked on all URLs without any domain verification.',
  },
  {
    num: '02',
    icon: <ShieldCheck className="w-7 h-7 text-[#77f2c1]" />,
    title: 'Verify ownership (optional)',
    body: 'Create an account and add a small HTML meta tag to your site\'s <head> to prove you own the domain. This unlocks our active ZAP attack simulations.',
    detail: 'Active intrusive scanning is never run on unverified domains. This is a hard constraint.',
    note: true,
  },
  {
    num: '03',
    icon: <BarChart2 className="w-7 h-7 text-[#77f2c1]" />,
    title: 'Get your score + AI findings',
    body: 'Within minutes, your results page shows a 0–100 security score broken down by category, AI-explained findings sorted by severity, OWASP mappings, and actionable fix suggestions.',
    detail: 'Scan results are stored — run the same URL again later to see your score trend.',
  },
];

export default function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getReducedMotion()) return;
    const ctx = gsap.context(() => {
      // Pin the section and scrub the cards fading in sequentially
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: '+=1000',
          pin: true,
          scrub: 1,
        }
      });
      
      // Set initial state
      gsap.set('.step-card', { opacity: 0.2, y: 20 });
      gsap.set('.connecting-line-active', { scaleX: 0, transformOrigin: 'left center' });
      gsap.set('.connecting-arrow', { opacity: 0 });
      
      // Animate each step
      tl.to('.step-card-0', { opacity: 1, y: 0, duration: 1 })
        .to('.connecting-line-active', { scaleX: 0.5, duration: 1 }, "-=0.5")
        .to('.connecting-arrow-0', { opacity: 1, duration: 0.2 }, "-=0.2")
        .to('.step-card-1', { opacity: 1, y: 0, duration: 1 })
        .to('.connecting-line-active', { scaleX: 1, duration: 1 }, "-=0.5")
        .to('.connecting-arrow-1', { opacity: 1, duration: 0.2 }, "-=0.2")
        .to('.step-card-2', { opacity: 1, y: 0, duration: 1 });
        
    }, sectionRef);
    
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="py-24 bg-[#041c19] min-h-screen flex flex-col justify-center"
    >
      <div ref={containerRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center mb-16">
          <p className="text-[#77f2c1] text-sm font-semibold uppercase tracking-widest mb-4">How it works</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white">
            From URL to actionable results<br />
            <span className="text-white/50">in three steps.</span>
          </h2>
        </div>

        {/* Step cards + connecting line */}
        <div className="relative mt-8">
          {/* Connecting line (desktop only) */}
          <div
            className="hidden lg:block absolute top-12 left-[calc(16.6%+2rem)] right-[calc(16.6%+2rem)] h-px"
            style={{ background: 'rgba(119,242,193,0.1)' }}
          />
          {/* Active connecting line */}
          <div
            className="connecting-line-active hidden lg:block absolute top-12 left-[calc(16.6%+2rem)] right-[calc(16.6%+2rem)] h-px"
            style={{ background: 'linear-gradient(90deg, #77f2c1, #77f2c1)' }}
          />
          <div className="hidden lg:flex absolute top-8 left-[calc(16.6%+2rem)] right-[calc(16.6%+2rem)] justify-between pointer-events-none">
            {[0, 1].map((i) => (
              <ArrowRight key={i} className={`connecting-arrow connecting-arrow-${i} w-5 h-5 text-[#77f2c1] -translate-y-1`} />
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {steps.map((step, index) => (
              <div
                key={step.num}
                className={`step-card step-card-${index} bg-[#112a27] hover:bg-[#153632] transition-colors rounded-2xl p-7 flex flex-col gap-4 relative border border-white/5 shadow-sm`}
              >
                {/* Number badge */}
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-[#77f2c1] bg-[#77f2c1]/10 border border-[#77f2c1]/20"
                  >
                    {step.num}
                  </div>
                  <div className="p-2 rounded-lg bg-white/5">{step.icon}</div>
                </div>

                <h3 className="text-white font-medium text-xl">{step.title}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{step.body}</p>

                {/* Detail chip */}
                <div
                  className="mt-2 p-3 rounded-xl text-xs leading-relaxed"
                  style={{
                    background: step.note ? 'rgba(119, 242, 193, 0.06)' : 'rgba(255,255,255,0.04)',
                    border: step.note ? '1px solid rgba(119, 242, 193, 0.2)' : '1px solid rgba(255,255,255,0.08)',
                    color: step.note ? 'rgba(119, 242, 193, 0.8)' : 'rgba(255,255,255,0.4)',
                  }}
                >
                  {step.note && '🔒 '}{step.detail}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-14 text-center">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 bg-[#77f2c1] hover:bg-[#5cebae] transition-colors text-[#041c19] font-bold px-8 py-4 rounded-full text-base"
          >
            Start your first scan →
          </Link>
        </div>
      </div>
    </section>
  );
}
