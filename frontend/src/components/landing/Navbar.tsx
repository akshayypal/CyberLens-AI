import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, X, Menu } from 'lucide-react';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const navLinks = [
    { label: 'Product', href: '#how-it-works' },
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
  ];

  const scrollTo = (id: string) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    setMobileOpen(false);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'glass-surface shadow-glass border-b border-white/10'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-accent-gradient flex items-center justify-center shadow-glow-blue">
                <Shield className="w-4.5 h-4.5 text-white" size={18} />
              </div>
              <span className="text-white font-bold text-lg tracking-tight">
                Cyber<span className="text-gradient">Lens</span> AI
              </span>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <button
                  key={link.label}
                  onClick={() => scrollTo(link.href)}
                  className="text-white/70 hover:text-white text-sm font-medium transition-colors duration-200"
                >
                  {link.label}
                </button>
              ))}
            </nav>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-3">
              <Link
                to="/login"
                className="text-white/80 hover:text-white text-sm font-medium transition-colors duration-200 px-4 py-2"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="btn-gradient text-white text-sm font-semibold px-5 py-2.5 rounded-lg"
              >
                Sign up
              </Link>
            </div>

            {/* Hamburger (mobile) */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 text-white/80 hover:text-white transition-colors"
              aria-label="Toggle menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Overlay */}
      <div
        className={`fixed inset-0 z-[60] transition-all duration-300 md:hidden ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          background: 'rgba(11, 17, 32, 0.97)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
      >
        <div className="flex flex-col h-full px-6 pt-6 pb-12">
          {/* Header row */}
          <div className="flex items-center justify-between mb-12">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-accent-gradient flex items-center justify-center">
                <Shield className="w-4.5 h-4.5 text-white" size={18} />
              </div>
              <span className="text-white font-bold text-lg">
                Cyber<span className="text-gradient">Lens</span> AI
              </span>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 text-white/70 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Nav links */}
          <nav className="flex flex-col gap-2 flex-1">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollTo(link.href)}
                className="text-left text-white/80 hover:text-white text-2xl font-semibold py-3 border-b border-white/10 transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Mobile CTAs */}
          <div className="flex flex-col gap-3 mt-auto">
            <Link
              to="/login"
              className="w-full text-center py-3.5 text-white/80 border border-white/20 rounded-xl font-semibold text-lg hover:border-white/40 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="btn-gradient w-full text-center py-3.5 text-white rounded-xl font-bold text-lg"
            >
              Sign up free
            </Link>
            <Link
              to="/app"
              className="w-full text-center py-3.5 text-accent-cyan font-semibold text-base"
            >
              → Go to scanner
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
