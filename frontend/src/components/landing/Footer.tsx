import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Scanner', to: '/app' },
      { label: 'Scan History', to: '/app/history' },
      { label: 'How it works', href: '#how-it-works' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Blog', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '#' },
      { label: 'Terms of Service', href: '#' },
      { label: 'Security', href: '#' },
    ],
  },
];

export default function Footer() {
  const scrollTo = (id: string) => {
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer
      className="pt-16 pb-8 bg-[#062420] border-t border-white/5"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-white" />
              <span className="text-white font-medium text-lg">
                CyberLens
              </span>
            </Link>
            <p className="text-white/40 text-sm leading-relaxed max-w-[200px]">
              Website security scanning, explained by AI.
            </p>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-white/50 text-xs font-semibold uppercase tracking-widest mb-4">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {'to' in link ? (
                      <Link
                        to={link.to!}
                        className="text-white/50 hover:text-[#77f2c1] text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <button
                        onClick={() => link.href?.startsWith('#') ? scrollTo(link.href) : undefined}
                        className="text-white/50 hover:text-[#77f2c1] text-sm transition-colors text-left"
                      >
                        {link.label}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/30 text-sm">
            © {new Date().getFullYear()} CyberLens AI. All rights reserved.
          </p>
          <p className="text-white/30 text-xs">
            Built with OWASP ZAP · SSL Labs · Gemini AI
          </p>
        </div>
      </div>
    </footer>
  );
}
