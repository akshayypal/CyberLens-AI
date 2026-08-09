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
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.problem-item', {
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 80%',
        },
        y: 40,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out'
      });
      
      gsap.from('.problem-header', {
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
        },
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out'
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="problem"
      ref={containerRef}
      className="py-24 bg-[#041c19]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {painPoints.map((p) => (
            <div
              key={p.headline}
              className="problem-item bg-[#112a27] hover:bg-[#153632] transition-colors rounded-2xl p-6 flex flex-col gap-4 border border-white/5 shadow-sm"
            >
              <div className="p-3 rounded-xl w-fit bg-[#77f2c1]/10 border border-[#77f2c1]/20">
                {p.icon}
              </div>
              <h3 className="text-white font-medium text-base leading-snug">{p.headline}</h3>
              <p className="text-white/60 text-sm leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
