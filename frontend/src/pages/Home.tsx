import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Shield, ShieldAlert, Loader2, Globe, Activity, ShieldCheck, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTopbar } from '../context/TopbarContext';

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { setTopbarAction } = useTopbar();
  
  const [url, setUrl] = useState('');
  const [activeScan, setActiveScan] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Metrics state
  const [recentScans, setRecentScans] = useState<any[]>([]);
  const [totalScans, setTotalScans] = useState<number>(0);
  const [averageScore, setAverageScore] = useState<number>(0);
  const [domainsVerified, setDomainsVerified] = useState<number>(0);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true);

  useEffect(() => {
    setTopbarAction(null);
  }, [setTopbarAction]);

  useEffect(() => {
    const fetchMetrics = async () => {
      setIsLoadingMetrics(true);
      try {
        const [scansRes, domainsRes] = await Promise.allSettled([
          axios.get('/api/scans/history?page=0&size=50'),
          isAuthenticated ? axios.get('/api/domains') : Promise.resolve({ data: [] })
        ]);

        if (scansRes.status === 'fulfilled') {
          const data = scansRes.value.data;
          setTotalScans(data.totalElements || 0);
          setRecentScans((data.content || []).slice(0, 3));
          
          const completedScans = (data.content || []).filter((s: any) => s.overallScore !== null);
          if (completedScans.length > 0) {
            const sum = completedScans.reduce((acc: number, s: any) => acc + s.overallScore, 0);
            setAverageScore(Math.round(sum / completedScans.length));
          }
        }

        if (domainsRes.status === 'fulfilled') {
          const verified = (domainsRes.value.data || []).filter((d: any) => d.verifiedAt !== null);
          setDomainsVerified(verified.length);
        }
      } catch (err) {
        console.error("Failed to fetch metrics", err);
      } finally {
        setIsLoadingMetrics(false);
      }
    };

    fetchMetrics();
  }, [isAuthenticated]);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let submitUrl = url.trim();
    if (!submitUrl) return;

    if (!submitUrl.includes('.') && submitUrl !== 'localhost' && !submitUrl.includes('localhost:')) {
      setError("Please enter a valid URL or domain (e.g., google.com).");
      return;
    }

    if (!/^https?:\/\//i.test(submitUrl)) {
      submitUrl = 'https://' + submitUrl;
    }
    
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await axios.post('/api/scans', { url: submitUrl, active: activeScan });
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

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><ShieldCheck className="w-3 h-3"/> Completed</span>;
      case 'FAILED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20"><XCircle className="w-3 h-3"/> Failed</span>;
      case 'RUNNING':
      case 'QUEUED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"><Activity className="w-3 h-3"/> {status === 'RUNNING' ? 'Running' : 'Queued'}</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/5 text-slate-300 border border-white/10">{status}</span>;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      
      {/* Scan Card */}
      <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-8 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-32 -right-32 w-64 h-64 bg-[#00b396]/10 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-[#00ffd5]/10 rounded-full blur-[100px] pointer-events-none"></div>

        <div className="relative z-10">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-3">
              Start a <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00ffd5] to-[#00b396]">New Scan</span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Audit your website's vulnerabilities, SSL, headers, and cookies. Powered by OWASP ZAP and AI.
            </p>
          </div>

          <form onSubmit={handleScanSubmit} className="flex flex-col gap-6 max-w-3xl mx-auto">
            <div className="relative">
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full text-lg px-6 py-4 rounded-xl bg-[#02080a]/50 border border-white/10 text-white focus:border-[#00b396] focus:ring-1 focus:ring-[#00b396] transition-all outline-none placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={isSubmitting || !url}
                className="absolute right-2 top-2 bottom-2 px-8 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center min-w-[120px] shadow-[0_0_20px_rgba(34,211,238,0.2)]"
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Start Scan'}
              </button>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl border border-white/5 bg-white/[0.02]">
              <div>
                <h3 className="font-medium text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#00b396]" /> Active Scan Mode
                </h3>
                <p className="text-sm text-slate-400 mt-1">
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
                <div className="w-14 h-7 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-[#00ffd5] peer-checked:to-[#00b396]"></div>
              </label>
            </div>

            {!isAuthenticated && activeScan && (
              <div className="p-4 bg-amber-500/10 text-amber-200 rounded-xl text-sm border border-amber-500/20 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-400 mt-0.5" />
                <p>You must be logged in to run active scans. <Link to="/login" className="font-semibold text-amber-400 hover:underline">Log in here</Link>.</p>
              </div>
            )}
            
            {isAuthenticated && activeScan && (
               <div className="p-4 bg-[#00ffd5]/10 text-blue-200 rounded-xl text-sm border border-[#00ffd5]/20 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0 text-[#00ffd5] mt-0.5" />
                  <p>Make sure you have verified ownership of the domain you are scanning in the <Link to="/app/domains" className="font-semibold text-[#00ffd5] hover:underline">Domains tab</Link> before starting.</p>
               </div>
            )}
            
            {error && (
              <div className="p-4 bg-red-500/10 text-red-200 rounded-xl flex items-center gap-3 border border-red-500/20">
                <ShieldAlert className="w-5 h-5 flex-shrink-0 text-red-400" />
                <p>{error}</p>
              </div>
            )}

            {!activeScan && (
              <p className="text-sm text-slate-500 px-2 flex items-start gap-2">
                <Globe className="w-4 h-4 mt-0.5 text-slate-500 flex-shrink-0" />
                <span>
                  With active mode off, only <strong>passive checks</strong> (Headers, Cookies, SSL, Passive Spidering) will be performed.
                </span>
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Metrics Row */}
      {isAuthenticated && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col items-center justify-center text-center">
             <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-2">Total Scans</h3>
             <div className="text-4xl font-bold text-white">
               {isLoadingMetrics ? <Loader2 className="w-8 h-8 animate-spin text-slate-600" /> : totalScans}
             </div>
          </div>
          <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col items-center justify-center text-center">
             <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-2">Verified Domains</h3>
             <div className="text-4xl font-bold text-white">
               {isLoadingMetrics ? <Loader2 className="w-8 h-8 animate-spin text-slate-600" /> : domainsVerified}
             </div>
          </div>
          <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col items-center justify-center text-center">
             <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-2">Avg. Security Score</h3>
             <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#00ffd5] to-[#00b396]">
               {isLoadingMetrics ? <Loader2 className="w-8 h-8 animate-spin text-slate-600" /> : `${averageScore}/100`}
             </div>
          </div>
        </div>
      )}

      {/* Recent Scans Strip */}
      {isAuthenticated && recentScans.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">Recent Scans</h3>
            <Link to="/app/history" className="text-sm text-[#00b396] hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recentScans.map(scan => (
              <Link 
                key={scan.id} 
                to={`/app/scans/${scan.id}`}
                className="block bg-[rgba(255,255,255,0.02)] hover:bg-[rgba(255,255,255,0.04)] backdrop-blur-[20px] rounded-xl border border-white/5 p-4 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 truncate">
                    <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
                      <Globe className="w-5 h-5 text-slate-300" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-white font-medium truncate">{scan.url}</h4>
                      <p className="text-sm text-slate-500">{new Date(scan.submittedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 sm:ml-auto">
                    <StatusBadge status={scan.status} />
                    {scan.overallScore !== null ? (
                      <div className="text-lg font-bold text-white text-right min-w-[60px]">
                        {scan.overallScore}
                      </div>
                    ) : (
                      <div className="text-lg font-bold text-slate-500 text-right min-w-[60px]">-</div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
