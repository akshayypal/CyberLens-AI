import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Shield, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const navLinks = [
    { label: 'The Problem', href: '#problem' },
    { label: 'Features', href: '#benefits' },
    { label: 'How it works', href: '#how-it-works' },
  ];

  const scrollTo = (id: string) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    setMobileOpen(false);
  };

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 px-4 transition-all duration-300 ${scrolled ? 'pt-4' : 'pt-6'}`}>
        <div className={`max-w-[1200px] mx-auto rounded-full px-6 py-3.5 flex items-center justify-between border transition-all duration-300 ${scrolled
            ? 'bg-[#112a27]/60 backdrop-blur-lg border-[#77f2c1]/20 shadow-lg'
            : 'bg-[#112a27] border-white/5'
          }`}>
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-white" />
            <span className="text-white font-medium tracking-tight text-sm">
              CyberLens
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollTo(link.href)}
                className="flex items-center gap-1.5 text-white/80 hover:text-[#77f2c1] text-sm font-medium transition-colors duration-200"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/app"
                className="bg-white text-[#041c19] hover:bg-white/90 text-sm font-semibold px-5 py-2 rounded-full transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-white hover:text-[#77f2c1] text-sm font-semibold px-4 py-2 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="bg-white text-[#041c19] hover:bg-white/90 text-sm font-semibold px-5 py-2 rounded-full transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

          {/* Hamburger (mobile) */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-1 text-white/80 hover:text-white transition-colors"
            aria-label="Toggle menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Full-Screen Overlay */}
      <div
        className={`fixed inset-0 z-[60] transition-all duration-300 md:hidden ${mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        style={{
          background: 'rgba(4, 28, 25, 0.97)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
      >
        <div className="flex flex-col h-full px-6 pt-6 pb-12">
          {/* Header row */}
          <div className="flex items-center justify-between mb-12">
            <Link to="/" className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-white" />
              <span className="text-white font-medium text-lg">
                CyberLens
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
            {isAuthenticated ? (
              <Link
                to="/app"
                className="w-full text-center py-3.5 bg-white text-[#041c19] rounded-full font-bold text-lg"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="w-full text-center py-3.5 border border-white/20 text-white rounded-full font-bold text-lg transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="w-full text-center py-3.5 bg-white text-[#041c19] rounded-full font-bold text-lg transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
