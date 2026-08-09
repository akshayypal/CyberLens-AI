import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Shield, ShieldAlert, Loader2, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [url, setUrl] = useState('');
  const [activeScan, setActiveScan] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await axios.post('/api/scans', { url, active: activeScan });
      navigate(`/app/scans/${res.data.id}`);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError("Domain is not verified for active scanning. Go to 'Domains' to verify.");
      } else {
        setError(err.response?.data?.message || err.response?.data?.error || 'Failed to submit scan. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-12 flex flex-col items-center">
      <div className="mb-12 text-center">
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 mb-6">
          Website Security <span className="text-blue-600">Reimagined</span>
        </h1>
        <p className="text-xl text-slate-600 mb-8 max-w-2xl">
          Instantly audit your website's vulnerabilities, SSL configuration, security headers, and cookie practices. 
          Powered by OWASP ZAP and AI-driven explanations.
        </p>
      </div>

      <div className="w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 p-8">
        <form onSubmit={handleScanSubmit} className="flex flex-col gap-6">
          <div className="relative">
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full text-lg px-6 py-4 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
            />
            <button
              type="submit"
              disabled={isSubmitting || !url}
              className="absolute right-2 top-2 bottom-2 px-8 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center min-w-[120px]"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Start Scan'}
            </button>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div>
              <h3 className="font-medium text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600" /> Active Scan Mode
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Enables intrusive attacks. Requires domain ownership verification.
              </p>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={activeScan}
                onChange={(e) => {
                  if (e.target.checked && !isAuthenticated) {
                    navigate('/login');
                  } else {
                    setActiveScan(e.target.checked);
                  }
                }}
              />
              <div className="w-14 h-7 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {!isAuthenticated && activeScan && (
            <div className="p-4 bg-amber-50 text-amber-800 rounded-lg text-sm border border-amber-200 flex items-start gap-2">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
              <p>You must be logged in to run active scans. <Link to="/login" className="font-semibold underline">Log in here</Link>.</p>
            </div>
          )}
          
          {isAuthenticated && activeScan && (
             <div className="p-4 bg-blue-50 text-blue-800 rounded-lg text-sm border border-blue-200 flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                  <p>Make sure you have verified ownership of the domain you are scanning in the <Link to="/app/domains" className="font-semibold underline">Domains tab</Link> before starting.</p>
                </div>
             </div>
          )}
          
          {error && (
            <div className="p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 border border-red-200">
              <ShieldAlert className="w-5 h-5 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {!activeScan && (
            <p className="text-sm text-slate-500 px-2 flex items-start gap-2">
              <Globe className="w-4 h-4 mt-0.5 text-slate-400 flex-shrink-0" />
              <span>
                With active mode off, only <strong>passive checks</strong> (Headers, Cookies, SSL, Passive Spidering) will be performed.
              </span>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
