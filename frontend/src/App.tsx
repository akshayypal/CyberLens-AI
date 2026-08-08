import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import History from './pages/History';
import Results from './pages/Results';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="bg-slate-900 text-white p-4 sticky top-0 z-50 shadow-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <a href="/" className="text-xl font-bold flex items-center gap-2">
              <span className="text-blue-400">Cyber</span>Lens AI
            </a>
            <nav className="flex gap-6">
              <a href="/" className="hover:text-blue-400 transition-colors">New Scan</a>
              <a href="/history" className="hover:text-blue-400 transition-colors">History</a>
            </nav>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/history" element={<History />} />
            <Route path="/scan/:id" element={<Results />} />
          </Routes>
        </main>

        <footer className="bg-slate-900 text-slate-400 text-center p-6 text-sm">
          &copy; {new Date().getFullYear()} CyberLens AI. All rights reserved.
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
