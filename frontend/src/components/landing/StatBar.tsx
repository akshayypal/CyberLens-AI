import { useRef, useEffect } from 'react';
import { Layers, Brain, BarChart2 } from 'lucide-react';
import gsap from 'gsap';
import { getReducedMotion } from '../../lib/smoothScroll';

const stats = [
  {
    icon: <Layers className="w-5 h-5 text-[#77f2c1]" />,
    text: '3 industry scanners in one',
    sub: 'ZAP · SSL Labs · Header audit',
  },
  {
    icon: <Brain className="w-5 h-5 text-[#77f2c1]" />,
    text: 'AI-explained findings',
    sub: 'Not raw logs — plain English',
  },
  {
    icon: <BarChart2 className="w-5 h-5 text-[#77f2c1]" />,
    text: 'OWASP Top 10 mapped',
    sub: 'Automatically, every scan',
  },
];

export default function StatBar() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.stat-item', {
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
        },
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out'
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative z-10 py-6 bg-[#062420]"
    >
      <div
        className="absolute inset-0 border-t border-b border-white/5"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((s) => (
            <div
              key={s.text}
              className="stat-item bg-[#112a27] hover:bg-[#153632] transition-colors rounded-xl px-5 py-4 flex items-center gap-4 border border-white/5 shadow-sm"
            >
              <div className="p-2.5 rounded-lg bg-[#77f2c1]/10 flex-shrink-0">
                {s.icon}
              </div>
              <div>
                <p className="text-white font-medium text-sm">{s.text}</p>
                <p className="text-white/60 text-xs mt-0.5">{s.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
