import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Shield, LayoutDashboard, History, Globe, LogOut, Menu, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTopbar } from '../../context/TopbarContext';
import clsx from 'clsx';
import { motion } from 'motion/react';
import { getReducedMotion } from '../../lib/smoothScroll';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, logout } = useAuth();
  const user = { email: 'user@example.com' };
  const location = useLocation();
  const { topbarAction } = useTopbar();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { name: 'New Scan', path: '/app', icon: LayoutDashboard, exact: true },
    { name: 'History', path: '/app/history', icon: History, exact: false, requiresAuth: true },
    { name: 'Domains', path: '/app/domains', icon: Globe, exact: false, requiresAuth: true },
  ];

  const getPageTitle = () => {
    if (location.pathname === '/app') return 'New Scan';
    if (location.pathname === '/app/history') return 'Scan History';
    if (location.pathname === '/app/domains') return 'My Domains';
    if (location.pathname.startsWith('/app/scans/')) return 'Scan Results';
    return 'Dashboard';
  };

  const getInitials = (email?: string) => {
    if (!email) return 'U';
    return email.charAt(0).toUpperCase();
  };

  const NavContent = () => (
    <>
      <Link to="/" className="flex items-center gap-3 px-6 py-6 border-b border-white/5 hover:bg-white/5 transition-colors">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00ffd5] to-[#00b396] flex items-center justify-center flex-shrink-0">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <span className={clsx("font-bold text-lg tracking-tight text-white truncate", isCollapsed ? "md:hidden" : "md:hidden lg:block")}>
          Cyber<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00ffd5] to-[#00b396]">Lens</span>
        </span>
      </Link>

      <nav className="flex-1 py-6 flex flex-col gap-2 px-3">
        {navItems.map((item) => {
          if (item.requiresAuth && !isAuthenticated) return null;
          
          const isActive = item.exact 
            ? location.pathname === item.path
            : location.pathname.startsWith(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                "flex items-center gap-3 px-3 py-3 rounded-xl transition-all group relative overflow-hidden",
                isActive 
                  ? "bg-white/10 text-white border-l-2 border-[#00b396] rounded-l-none"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
              title={item.name}
            >
              <item.icon className={clsx(
                "w-5 h-5 flex-shrink-0 transition-colors",
                isActive ? "text-[#00b396]" : "group-hover:text-white"
              )} />
              <span className={clsx("font-medium truncate", isCollapsed ? "md:hidden" : "md:hidden lg:block")}>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/5">
        {isAuthenticated ? (
          <div className="flex items-center justify-between bg-white/5 rounded-xl p-3 border border-white/5 md:justify-center lg:justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#1e293b] border border-white/10 flex items-center justify-center flex-shrink-0 text-white font-bold text-xs">
                {getInitials(user?.email)}
              </div>
              <span className={clsx("text-sm font-medium text-slate-300 truncate", isCollapsed ? "md:hidden" : "md:hidden lg:block")}>
                {user?.email?.split('@')[0]}
              </span>
            </div>
            <button 
              onClick={logout}
              title="Log out"
              className={clsx("text-slate-400 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-red-400/10", isCollapsed ? "md:hidden" : "md:hidden lg:block")}
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button 
              onClick={logout}
              title="Log out"
              className={clsx("text-slate-400 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-red-400/10", isCollapsed ? "hidden md:block" : "hidden md:block lg:hidden")}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Link to="/login" className={clsx("w-full text-center py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors", isCollapsed ? "md:hidden" : "md:hidden lg:block")}>
              Log in
            </Link>
            <Link to="/login" title="Log in" className={clsx("w-full justify-center py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors", isCollapsed ? "hidden md:flex" : "hidden md:flex lg:hidden")}>
              <LogOut className="w-5 h-5 rotate-180" />
            </Link>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#051114] text-slate-200 flex overflow-hidden">
      
      {/* Desktop/Tablet Sidebar */}
      <motion.aside
        layout
        transition={{ duration: getReducedMotion() ? 0 : 0.2, ease: "linear" }}
        className={clsx(
          "hidden md:flex flex-col bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] border-r border-white/5 flex-shrink-0 h-screen sticky top-0 z-40 relative overflow-hidden",
          isCollapsed ? "w-[72px]" : "w-[72px] lg:w-[260px]"
        )}
      >
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex absolute -right-3 top-8 w-6 h-6 bg-[#1e293b] border border-white/10 rounded-full items-center justify-center text-slate-400 hover:text-white transition-colors z-50 hover:bg-[#334155]"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4 ml-0.5" /> : <ChevronLeft className="w-4 h-4 mr-0.5" />}
        </button>
        <NavContent />
      </motion.aside>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-[#051114]/80 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
          <aside className="w-[280px] bg-[#051114] h-full flex flex-col border-r border-white/5 relative z-10 shadow-2xl transform transition-transform">
             <div className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer" onClick={() => setIsMobileMenuOpen(false)}>
               <X className="w-6 h-6" />
             </div>
             <NavContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] border-b border-white/5 h-16 flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden text-slate-400 hover:text-white p-2 -ml-2 rounded-lg hover:bg-white/5 transition-colors"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold text-white tracking-tight">{getPageTitle()}</h1>
          </div>
          
          {/* Topbar Action Slot */}
          <div className="flex items-center gap-3">
            {topbarAction}
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

