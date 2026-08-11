import { useRef, useEffect } from 'react';
import { Search, MessageSquare, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { getReducedMotion } from '../../lib/smoothScroll';

const benefits = [
  {
    icon: <Search className="w-7 h-7" />,
    iconBg: 'bg-[#77f2c1]/10',
    iconBorder: 'border-[#77f2c1]/20',
    iconColor: 'text-[#77f2c1]',
    title: 'Detect',
    tagline: 'All your coverage, one scan',
    body: 'CyberLens runs OWASP ZAP active/passive scans, checks SSL certificate configuration against known weaknesses, audits all security response headers, and inspects every cookie for Secure, HttpOnly, and SameSite attributes — simultaneously.',
    chips: ['OWASP ZAP', 'SSL Labs grading', 'Header audit', 'Cookie analysis'],
  },
  {
    icon: <MessageSquare className="w-7 h-7" />,
    iconBg: 'bg-[#77f2c1]/10',
    iconBorder: 'border-[#77f2c1]/20',
    iconColor: 'text-[#77f2c1]',
    title: 'Understand',
    tagline: 'Plain English, not log noise',
    body: 'Every finding gets an AI-generated explanation written for developers — what the vulnerability is, why it matters, and a concrete fix you can implement today. No security background required to act on the results.',
    chips: ['AI explanation per finding', 'Concrete remediation steps', 'OWASP Top 10 mapping'],
  },
  {
    icon: <TrendingUp className="w-7 h-7" />,
    iconBg: 'bg-[#77f2c1]/10',
    iconBorder: 'border-[#77f2c1]/20',
    iconColor: 'text-[#77f2c1]',
    title: 'Track',
    tagline: 'Score trends across scans',
    body: 'Each completed scan contributes to your domain\'s security history. See how your score changes as you ship fixes — and catch regressions early before they become incidents. Mark findings as Resolved or Ignored to track your remediation backlog.',
    chips: ['Domain score history', 'Trend line chart', 'Remediation tracking'],
  },
];

export default function BenefitsGrid() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getReducedMotion() || window.innerWidth < 1024) return; // Only do horizontal scroll on desktop
    
    const ctx = gsap.context(() => {
      // Pin the section and scrub the horizontal movement
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: () => `+=${containerRef.current?.offsetWidth || 2000}`,
          pin: true,
          scrub: 1,
        }
      });
      
      // Calculate how far to scroll to the left
      tl.to(containerRef.current, {
        x: () => {
          if (!containerRef.current || !scrollWrapperRef.current) return 0;
          return -(containerRef.current.scrollWidth - scrollWrapperRef.current.clientWidth);
        },
        ease: 'none',
      });
      
      // Animate header and CTA independently of the horizontal scroll
      gsap.from('.benefits-header', {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 85%',
        },
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
      });

      gsap.from('.benefits-cta', {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 50%',
        },
        y: 20,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="benefits"
      ref={sectionRef}
      className="py-24 bg-[#062420] min-h-screen flex flex-col justify-center overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="benefits-header text-center mb-16">
          <p className="text-[#77f2c1] text-sm font-semibold uppercase tracking-widest mb-4">The solution</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white">
            One platform. Three outcomes.
          </h2>
          <p className="mt-5 text-white/50 text-lg max-w-2xl mx-auto">
            Built for the teams who need to fix security issues, not just the experts who find them.
          </p>
        </div>

        <div ref={scrollWrapperRef} className="w-full overflow-hidden mb-12">
          <div ref={containerRef} className="flex flex-col lg:flex-row gap-6 lg:w-max">
            {benefits.map((b) => (
              <div
                key={b.title}
                className="benefit-item bg-[#112a27] hover:bg-[#153632] transition-colors rounded-2xl p-8 flex flex-col gap-5 border border-white/5 shadow-sm lg:w-[450px]"
              >
              {/* Icon */}
              <div className={`w-14 h-14 rounded-2xl ${b.iconBg} border ${b.iconBorder} flex items-center justify-center ${b.iconColor}`}>
                {b.icon}
              </div>

              {/* Text */}
              <div>
                <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-1">{b.title}</p>
                <h3 className="text-white font-medium text-xl mb-3">{b.tagline}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{b.body}</p>
              </div>

              {/* Chips */}
              <div className="flex flex-wrap gap-2 mt-auto">
                {b.chips.map((chip) => (
                  <span
                    key={chip}
                    className="px-2.5 py-1 rounded-md text-xs font-medium text-[#77f2c1]/80 bg-[#77f2c1]/5 border border-[#77f2c1]/10"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

        {/* CTA */}
        <div className="benefits-cta mt-4 text-center">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 bg-[#77f2c1] hover:bg-[#5cebae] transition-colors text-[#041c19] font-bold px-8 py-4 rounded-full text-base"
          >
            Start your first scan →
          </Link>
          <p className="text-white/40 text-sm mt-3">
            Passive scans require no account. Sign up to verify domains and unlock active scanning.
          </p>
        </div>
      </div>
    </section>
  );
}
