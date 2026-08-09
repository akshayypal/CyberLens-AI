import { Link } from 'react-router-dom';
import { Globe, ShieldCheck, BarChart2, ArrowRight } from 'lucide-react';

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
  return (
    <section
      id="how-it-works"
      className="py-24 bg-[#041c19]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <p className="text-[#77f2c1] text-sm font-semibold uppercase tracking-widest mb-4">How it works</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white">
            From URL to actionable results<br />
            <span className="text-white/50">in three steps.</span>
          </h2>
        </div>

        {/* Step cards + connecting line */}
        <div className="relative">
          {/* Connecting line (desktop only) */}
          <div
            className="hidden lg:block absolute top-12 left-[calc(16.6%+2rem)] right-[calc(16.6%+2rem)] h-px"
            style={{ background: 'linear-gradient(90deg, rgba(119,242,193,0.3), rgba(119,242,193,0.1))' }}
          />
          <div className="hidden lg:flex absolute top-8 left-[calc(16.6%+2rem)] right-[calc(16.6%+2rem)] justify-between pointer-events-none">
            {[0, 1].map((i) => (
              <ArrowRight key={i} className="w-5 h-5 text-[#77f2c1]/40 -translate-y-1" />
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div
                key={step.num}
                className="bg-[#112a27] hover:bg-[#153632] transition-colors rounded-2xl p-7 flex flex-col gap-4 relative border border-white/5 shadow-sm"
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
