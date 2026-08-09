import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Landing from './components/landing/Landing';
import Home from './pages/Home';
import History from './pages/History';
import Results from './pages/Results';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Domains from './pages/Domains';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Shield, LayoutDashboard, History as HistoryIcon, Globe, LogOut } from 'lucide-react';

/** Inner nav bar used only within the /app/* section */
function AppNavbar() {
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();

  return (
    <header className="bg-navy-950 text-white sticky top-0 z-50 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent-gradient flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" size={16} />
          </div>
          <span className="font-bold text-base tracking-tight">
            Cyber<span className="text-gradient">Lens</span> AI
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            to="/app"
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              location.pathname === '/app'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            New Scan
          </Link>
          <Link
            to="/app/history"
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              location.pathname === '/app/history'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <HistoryIcon className="w-4 h-4" />
            History
          </Link>
          {isAuthenticated && (
            <Link
              to="/app/domains"
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/app/domains'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Globe className="w-4 h-4" />
              Domains
            </Link>
          )}
          {isAuthenticated ? (
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-400/10 transition-colors ml-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#00ffd5] text-[#051114] hover:bg-[#00b396] transition-colors ml-2"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

/** Shell that wraps all /app/* pages with the app navbar + main layout */
function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppNavbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <footer className="text-slate-400 text-center p-6 text-sm border-t border-slate-200">
        © {new Date().getFullYear()} CyberLens AI.{' '}
        <Link to="/" className="hover:text-slate-600 transition-colors">Back to home</Link>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public landing */}
          <Route path="/" element={<Landing />} />

          {/* Auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* App section — all wrapped in the AppShell */}
          <Route
            path="/app"
            element={
              <AppShell>
                <Home />
              </AppShell>
            }
          />
          <Route
            path="/app/history"
            element={
              <AppShell>
                <History />
              </AppShell>
            }
          />
          <Route
            path="/app/scans/:id"
            element={
              <AppShell>
                <Results />
              </AppShell>
            }
          />
          <Route
            path="/app/domains"
            element={
              <AppShell>
                <Domains />
              </AppShell>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
