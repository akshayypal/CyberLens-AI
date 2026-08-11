import { useRef, useEffect } from 'react';
import { AlertTriangle, FileX, Clock, Eye } from 'lucide-react';
import gsap from 'gsap';
import { getReducedMotion } from '../../lib/smoothScroll';

const painPoints = [
  {
    icon: <FileX className="w-8 h-8 text-[#77f2c1]" />,
    headline: 'Raw scanner output is unreadable',
    body: "Traditional security tools dump hundreds of log lines, CVE identifiers, and CVSS scores at you. Making sense of it requires significant expertise most teams don't have.",
  },
  {
    icon: <AlertTriangle className="w-8 h-8 text-[#77f2c1]" />,
    headline: 'Critical issues get buried in noise',
    body: "When every finding looks the same, it's easy to miss what actually matters. Low-severity warnings crowd out the vulnerabilities that attackers actually exploit.",
  },
  {
    icon: <Clock className="w-8 h-8 text-[#77f2c1]" />,
    headline: 'No way to track improvement over time',
    body: "Running a scan and getting a one-off report doesn't tell you if you're getting better or worse. Security needs to be treated as a continuous process, not a snapshot.",
  },
  {
    icon: <Eye className="w-8 h-8 text-[#77f2c1]" />,
    headline: 'Coverage gaps across tool silos',
    body: "SSL tools don't check headers. Header checkers don't scan for injections. Running three separate tools, then manually correlating results, wastes time and misses the full picture.",
  },
];

export default function ProblemSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getReducedMotion()) return;
    const ctx = gsap.context(() => {
      // Pin the section and scrub the cards stacking
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: `+=${painPoints.length * 100}%`,
          pin: true,
          scrub: 1,
        }
      });

      // Set initial states
      painPoints.forEach((_, i) => {
        if (i === 0) return; // First card is visible
        gsap.set(`.problem-item-${i}`, { y: '100%', opacity: 0 });
      });

      // Animate stacking
      painPoints.forEach((_, i) => {
        if (i === 0) return;
        
        // Slide up the current card
        tl.to(`.problem-item-${i}`, {
          y: i * 20, // Small vertical offset for stacking effect
          opacity: 1,
          duration: 1,
          ease: 'none'
        }, i);

        // Scale down and dim the previous cards
        for (let j = 0; j < i; j++) {
           tl.to(`.problem-item-${j}`, {
             scale: 1 - (i - j) * 0.05,
             opacity: 1 - (i - j) * 0.2,
             duration: 1,
             ease: 'none'
           }, i);
        }
      });
      
      // Animate header separately (just once at the top)
      gsap.from('.problem-header', {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 85%',
        },
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
      });
    }, sectionRef);
    
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="problem"
      ref={sectionRef}
      className="py-24 bg-[#041c19] min-h-screen flex flex-col justify-center overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="problem-header text-center mb-16">
          <p className="text-[#77f2c1] text-sm font-semibold uppercase tracking-widest mb-4">The problem</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white leading-tight">
            Security reports are broken.<br />
            <span className="text-white/50">They always have been.</span>
          </h2>
          <p className="mt-5 text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
            Existing tools were built for security professionals — not developers who need to ship, or non-technical stakeholders who need to understand risk.
          </p>
        </div>

        <div ref={containerRef} className="relative w-full max-w-2xl mx-auto h-[400px] mt-12 perspective-1000">
          {painPoints.map((p, i) => (
            <div
              key={p.headline}
              className={`problem-item problem-item-${i} absolute inset-x-0 top-0 bg-[#112a27] rounded-3xl p-8 md:p-10 flex flex-col gap-6 border border-white/5 shadow-2xl origin-top transform-gpu`}
            >
              <div className="p-4 rounded-2xl w-fit bg-[#77f2c1]/10 border border-[#77f2c1]/20">
                {p.icon}
              </div>
              <h3 className="text-white font-semibold text-2xl leading-snug">{p.headline}</h3>
              <p className="text-white/60 text-base leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
