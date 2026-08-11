import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { ShieldAlert, ShieldCheck, Info, Loader2, ChevronDown, ChevronUp, AlertTriangle, Download, Search, Filter, CheckCircle2, Globe, Lock, RefreshCw, BarChart2, Activity } from 'lucide-react';
import clsx from 'clsx';
import { motion, AnimatePresence, useSpring, useTransform } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useTopbar } from '../context/TopbarContext';

interface Scan {
  id: string;
  url: string;
  domain?: string;
  status: string;
  submittedAt: string;
  completedAt: string | null;
  overallScore: number | null;
  executiveSummary: string | null;
  public: boolean;
  active?: boolean;
  progress?: Record<string, string>;
}

interface ScoreResponse {
  vulnerabilityScore: number;
  sslScore: number;
  headerScore: number;
  cookieScore: number;
  totalScore: number;
  letterGrade: string;
}

interface FindingInstance {
  id: string;
  rawDetail: string;
  location: string;
}

interface ScanSummary {
  severityCounts: { name: string; value: number }[];
  owaspCategoryCounts: { name: string; value: number }[];
  statusCounts: { name: string; value: number }[];
}

interface GroupedFinding {
  signature: string;
  category: string;
  owaspCategory: string;
  source: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  status: 'OPEN' | 'RESOLVED' | 'IGNORED';
  aiExplanation: string | null;
  remediation: string | null;
  count: number;
  instances: FindingInstance[];
}

export default function Results() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scan, setScan] = useState<Scan | null>(null);
  const [score, setScore] = useState<ScoreResponse | null>(null);
  const [groupedFindings, setGroupedFindings] = useState<GroupedFinding[]>([]);
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [isRescanning, setIsRescanning] = useState(false);
  
  const { isAuthenticated } = useAuth();
  const { setTopbarAction } = useTopbar();

  // Scrollspy state
  const [activeSection, setActiveSection] = useState('overview');

  const tiers = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'] as const;

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverities, setSelectedSeverities] = useState<Set<string>>(new Set(tiers));
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED' | 'IGNORED'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [showLowerTiers, setShowLowerTiers] = useState(false);

  const animatedScore = useSpring(0, { bounce: 0, duration: 800 });
  
  useEffect(() => {
    if (score?.totalScore) {
      animatedScore.set(score.totalScore);
    }
  }, [score?.totalScore, animatedScore]);

  const displayScore = useTransform(animatedScore, (latest) => Math.round(latest));

  // Poll for scan status
  useEffect(() => {
    let intervalId: any;
    let eventSource: EventSource | null = null;

    const fetchScanData = async () => {
      try {
        const scanRes = await axios.get(`/api/scans/${id}`);
        setScan(scanRes.data);

        if (scanRes.data.status === 'COMPLETED' || scanRes.data.status === 'FAILED') {
          if (intervalId) clearInterval(intervalId);
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          setLoading(false);
          
          if (scanRes.data.status === 'COMPLETED') {
            const domain = scanRes.data.domain;
            const requests = [
              axios.get(`/api/scans/${id}/score`),
              axios.get(`/api/scans/${id}/findings/grouped`),
              axios.get(`/api/scans/${id}/findings/summary`)
            ];
            if (domain) {
              requests.push(axios.get(`/api/domains/${domain}/history`));
            }
            
            const results = await Promise.all(requests);
            
            if (results[0].status === 200) setScore(results[0].data);
            if (results[1].status === 200) setGroupedFindings(results[1].data);
            if (results[2].status === 200) {
              setSummary({
                severityCounts: results[2].data.severityCounts || [],
                owaspCategoryCounts: results[2].data.owaspCategoryCounts || [],
                statusCounts: results[2].data.statusCounts || []
              });
            }
            if (results[3] && results[3].status === 200) setHistory(results[3].data || []);
          }
        } else if (scanRes.data.status === 'RUNNING' && !eventSource) {
          // Initialize SSE for live progress updates
          eventSource = new EventSource(`/api/scans/${id}/stream`);
          eventSource.addEventListener('PROGRESS', (event) => {
            try {
              const data = JSON.parse(event.data);
              setScan(prev => prev ? { ...prev, progress: data } : prev);
            } catch(e) {}
          });
          eventSource.addEventListener('COMPLETED', () => {
            // Re-fetch to trigger final completion flow
            fetchScanData();
          });
          eventSource.onerror = () => {
            // Fallback to polling if SSE fails
            eventSource?.close();
            eventSource = null;
          };
        }
      } catch (err: any) {
        if (intervalId) clearInterval(intervalId);
        if (eventSource) {
            eventSource.close();
            eventSource = null;
        }
        setError('Failed to load scan data. ' + err.message + ' URL: ' + err.config?.url);
        setLoading(false);
      }
    };

    fetchScanData();
    intervalId = setInterval(fetchScanData, 3000);

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (eventSource) eventSource.close();
    };
  }, [id]);

  useEffect(() => {
    setTopbarAction(null);
    return () => setTopbarAction(null);
  }, [setTopbarAction]);

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['overview', 'findings', 'trend'];
      let current = 'overview';
      
      // Account for sticky header offset
      const offset = 200; 

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= offset) {
            current = section;
          }
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const topbarHeight = 120; // appshell topbar + subnav
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: elementPosition - topbarHeight,
        behavior: 'smooth'
      });
    }
  };

  const handleRescan = async () => {
    if (!scan) return;
    setIsRescanning(true);
    try {
      // Create a new scan with same parameters
      // Attempt to infer if active was used (fallback to false if undefined)
      const res = await axios.post('/api/scans', { url: scan.url, active: scan.active || false });
      navigate(`/app/scans/${res.data.id}`);
    } catch (err) {
      alert("Failed to initiate rescan");
    } finally {
      setIsRescanning(false);
    }
  };

  const toggleVisibility = async () => {
    if (!scan) return;
    setTogglingVisibility(true);
    try {
      await axios.patch(`/api/scans/${id}/visibility`, { isPublic: !scan.public });
      setScan({ ...scan, public: !scan.public });
    } catch (err: any) {
      if (err.response?.status === 403) {
        alert("Only the scan owner can change its visibility.");
      } else {
        alert("Failed to update visibility.");
      }
    } finally {
      setTogglingVisibility(false);
    }
  };

  const downloadCSV = () => {
    try {
      const header = ["Source", "Category", "Severity", "Explanation", "Remediation", "Locations Count", "Affected Locations"];
      const rows = groupedFindings.map((f: any) => {
        const locations = f.instances.map((i: any) => i.location).join("; ");
        return [
          f.source, 
          f.category, 
          f.severity, 
          `"${(f.aiExplanation || '').replace(/"/g, '""')}"`, 
          `"${(f.remediation || '').replace(/"/g, '""')}"`,
          f.count,
          `"${locations.replace(/"/g, '""')}"`
        ];
      });
      
      const metadata = [
        `URL:, ${scan?.url}`,
        `Scan Date:, ${scan?.submittedAt ? new Date(scan.submittedAt).toLocaleDateString() : 'N/A'}`,
        `Overall Score:, ${score?.totalScore ?? 'N/A'}`,
        '',
        header.join(",")
      ];
      
      const csv = [...metadata, ...rows.map((r: any) => r.join(","))].join("\n");
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scan-report-${id}.csv`;
      a.click();
    } catch (e) {
      alert('Failed to download CSV');
    }
  };

  const downloadPDF = async () => {
    try {
      const response = await axios.get(`/api/scans/${id}/report/pdf`, {
        responseType: 'blob', // Important for downloading binary data
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scan-report-${id}.pdf`;
      a.click();
    } catch (error) {
      alert('Failed to download PDF report');
    }
  };

  const delta = useMemo(() => {
    if (!history || history.length < 2 || !score) return null;
    const currentIndex = history.findIndex(h => h.scanId === id);
    if (currentIndex > 0) {
      const prevScan = history[currentIndex - 1];
      return score.totalScore - prevScan.overallScore;
    }
    return null;
  }, [history, id, score]);

  const handleStatusChange = async (signature: string, newStatus: 'OPEN' | 'RESOLVED' | 'IGNORED') => {
    const previousGrouped = [...groupedFindings];
    const previousSummary = summary ? JSON.parse(JSON.stringify(summary)) : null;

    try {
      // Optimistic update
      setGroupedFindings(prev => prev.map(f => {
        if (f.signature === signature) {
          return { ...f, status: newStatus };
        }
        return f;
      }));

      // Update summary counts optimistically
      setSummary(prev => {
        if (!prev || !prev.statusCounts) return prev;
        
        const oldStatus = groupedFindings.find(f => f.signature === signature)?.status;
        if (!oldStatus || oldStatus === newStatus) return prev;

        const findingCount = groupedFindings.find(f => f.signature === signature)?.count || 0;

        const newCounts = prev.statusCounts.map(item => {
          if (item.name === oldStatus) return { ...item, value: item.value - findingCount };
          if (item.name === newStatus) return { ...item, value: item.value + findingCount };
          return item;
        });

        if (!newCounts.find(item => item.name === newStatus)) {
           newCounts.push({ name: newStatus, value: findingCount });
        }

        return { ...prev, statusCounts: newCounts };
      });

      await axios.patch(`/api/scans/${id}/findings/status`, { signature, status: newStatus });
    } catch (err) {
      console.error('Failed to update status', err);
      setGroupedFindings(previousGrouped);
      if (previousSummary) setSummary(previousSummary);
      alert('Failed to update finding status. Please try again.');
    }
  };

  const formattedHistory = useMemo(() => {
    return history.map((h, i) => ({
       name: `Scan ${i + 1}`,
       date: new Date(h.submittedAt).toLocaleDateString(),
       score: h.overallScore,
       isCurrent: h.scanId === id
    }));
  }, [history, id]);

  if (error) {
    return (
      <div className="bg-red-500/10 text-red-200 p-6 rounded-2xl flex items-center gap-4 border border-red-500/20">
        <ShieldAlert className="w-8 h-8 text-red-400" />
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Error Loading Scan</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (loading || !scan || (scan.status !== 'COMPLETED' && scan.status !== 'FAILED')) {
    const isRunning = scan?.status === 'RUNNING';
    const progress = scan?.progress || {};

    const renderStage = (label: string, status: string | undefined) => {
      let icon = <div className="w-5 h-5 rounded-full border-2 border-slate-600"></div>;
      let textClass = "text-slate-400";
      
      if (status === 'done') {
        icon = <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
        textClass = "text-emerald-400 font-medium";
      } else if (status === 'in-progress') {
        icon = <Loader2 className="w-5 h-5 text-[#00b396] animate-spin" />;
        textClass = "text-[#00b396] font-medium";
      }

      return (
        <div className="flex items-center gap-3">
          {icon}
          <span className={textClass}>{label}</span>
        </div>
      );
    };

    return (
      <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-12 flex flex-col items-center justify-center text-center mt-8 max-w-2xl mx-auto">
        {!isRunning ? (
          <div className="relative mb-6">
            <div className="w-20 h-20 border-4 border-white/5 rounded-full"></div>
            <div className="w-20 h-20 border-4 border-[#00b396] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
          </div>
        ) : (
          <div className="w-full bg-[#051114] border border-white/10 rounded-xl p-6 mb-8 text-left space-y-4 shadow-xl">
            <h3 className="text-white font-bold mb-2 flex items-center gap-2 border-b border-white/10 pb-4">
              <Activity className="w-5 h-5 text-[#00ffd5]" /> Scan Progression
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderStage('Header & Cookie Audit', progress['headers'])}
              {renderStage('SSL/TLS Verification', progress['ssl'])}
              {renderStage('ZAP Spidering (Discovery)', progress['zapSpider'])}
              {renderStage('ZAP Active Scan', progress['zapActive'])}
              {renderStage('AI Explanation Gen', progress['explanations'])}
            </div>
          </div>
        )}
        
        <h2 className="text-2xl font-bold text-white mb-2">
          {isRunning ? 'Scan in Progress' : 'Scan Queued'}
        </h2>
        <p className="text-slate-400 max-w-md mx-auto">
          CyberLens AI is currently auditing <span className="font-semibold text-white">{scan?.url || 'the website'}</span>. 
          {isRunning ? ' Live updates are being streamed to your browser.' : ' Waiting for an available worker.'}
        </p>
      </div>
    );
  }

  if (scan.status === 'FAILED') {
    return (
      <div className="bg-red-500/10 text-red-200 p-6 rounded-2xl flex items-center gap-4 border border-red-500/20">
        <ShieldAlert className="w-8 h-8 text-red-400" />
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Scan Failed</h2>
          <p>The security scan encountered a fatal error and could not complete.</p>
        </div>
      </div>
    );
  }

  const chartData = score ? [
    { name: 'Vulnerability (40)', id: 'ZAP', score: score.vulnerabilityScore, max: 40 },
    { name: 'SSL (25)', id: 'SSL', score: score.sslScore, max: 25 },
    { name: 'Headers (20)', id: 'HEADER', score: score.headerScore, max: 20 },
    { name: 'Cookies (15)', id: 'COOKIE', score: score.cookieScore, max: 15 },
  ] : [];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-500 text-white border-red-600 shadow-[0_0_15px_rgba(239,68,68,0.3)]';
      case 'HIGH': return 'bg-orange-500 text-white border-orange-600 shadow-[0_0_15px_rgba(249,115,22,0.3)]';
      case 'MEDIUM': return 'bg-amber-400 text-amber-950 border-amber-500 shadow-[0_0_15px_rgba(251,191,36,0.3)]';
      case 'LOW': return 'bg-blue-400 text-white border-blue-500 shadow-[0_0_15px_rgba(96,165,250,0.3)]';
      case 'INFO': return 'bg-slate-300 text-slate-900 border-slate-400';
      default: return 'bg-white/10 text-white';
    }
  };

  const getSeverityHex = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return '#ef4444';
      case 'HIGH': return '#f97316';
      case 'MEDIUM': return '#fbbf24';
      case 'LOW': return '#60a5fa';
      case 'INFO': return '#cbd5e1';
      default: return '#334155';
    }
  };

  const getScoreColor = (total: number) => {
    if (total >= 90) return 'text-emerald-400';
    if (total >= 75) return 'text-[#00b396]';
    if (total >= 50) return 'text-amber-400';
    return 'text-red-400';
  };

  const toggleSeverity = (sev: string) => {
    const next = new Set(selectedSeverities);
    if (next.has(sev)) next.delete(sev);
    else next.add(sev);
    setSelectedSeverities(next);
  };

  const filteredFindings = groupedFindings.filter(f => {
    if (!selectedSeverities.has(f.severity)) return false;
    if (categoryFilter && f.source !== categoryFilter) return false;
    if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!f.category.toLowerCase().includes(q) && 
          !f.instances.some(inst => inst.rawDetail.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });

  const findingsBySeverity = {
    CRITICAL: filteredFindings.filter(f => f.severity === 'CRITICAL'),
    HIGH: filteredFindings.filter(f => f.severity === 'HIGH'),
    MEDIUM: filteredFindings.filter(f => f.severity === 'MEDIUM'),
    LOW: filteredFindings.filter(f => f.severity === 'LOW'),
    INFO: filteredFindings.filter(f => f.severity === 'INFO'),
  };

  const highestTierPresent = tiers.find(t => findingsBySeverity[t].length > 0);
  const lowerTiersFindingsCount = tiers
    .filter(t => t !== highestTierPresent)
    .reduce((sum, t) => sum + findingsBySeverity[t].length, 0);

  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.isCurrent) {
      return <circle cx={cx} cy={cy} r={6} stroke="#00b396" strokeWidth={2} fill="#051114" />;
    }
    return <circle cx={cx} cy={cy} r={4} stroke="#475569" strokeWidth={1} fill="#051114" />;
  };

  return (
    <div className="pb-24">
      {/* Header Row */}
      <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="flex-shrink-0 relative">
             {/* Score Ring */}
             <svg className="w-20 h-20 transform -rotate-90">
               <circle cx="40" cy="40" r="36" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-white/10" />
               <motion.circle 
                 cx="40" 
                 cy="40" 
                 r="36" 
                 stroke="currentColor" 
                 strokeWidth="6" 
                 fill="transparent" 
                 strokeDasharray={226}
                 initial={{ strokeDashoffset: 226 }}
                 animate={{ strokeDashoffset: 226 - (226 * (score?.totalScore || 0)) / 100 }}
                 transition={{ duration: 0.8, ease: "easeOut" }}
                 className={getScoreColor(score?.totalScore || 0)} 
                 strokeLinecap="round"
               />
             </svg>
             <div className="absolute inset-0 flex items-center justify-center flex-col">
                <motion.span className={clsx("text-2xl font-black", getScoreColor(score?.totalScore || 0))}>
                  {displayScore}
                </motion.span>
             </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white truncate max-w-md">{scan.url}</h1>
            <div className="flex items-center gap-4 mt-2">
              <span className="text-slate-400 text-sm">{new Date(scan.submittedAt).toLocaleString()}</span>
              {delta !== null && (
                <span className={clsx(
                  "text-xs font-bold px-2 py-0.5 rounded-full border",
                  delta > 0 ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : 
                  delta < 0 ? "bg-red-500/10 text-red-400 border-red-500/20" : 
                  "bg-white/5 text-slate-400 border-white/10"
                )}>
                  {delta > 0 ? `+${delta}` : delta}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              onClick={toggleVisibility}
              disabled={togglingVisibility}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
            >
              {togglingVisibility ? <Loader2 size={16} className="animate-spin" /> : (scan.public ? <Globe size={16} className="text-emerald-400" /> : <Lock size={16} className="text-amber-400" />)}
              {scan.public ? 'Public' : 'Private'}
            </button>
          )}
          <button
            onClick={handleRescan}
            disabled={isRescanning}
            className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)]"
          >
            {isRescanning ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Rescan
          </button>
        </div>
      </div>

      {/* Sticky Sub-nav */}
      <div className="sticky top-[64px] z-20 bg-[#051114]/90 backdrop-blur-md py-4 border-b border-white/5 mb-8 -mx-4 px-4 sm:-mx-8 sm:px-8">
        <div className="flex gap-2 relative">
          {['overview', 'findings'].map((tab) => (
            <button 
              key={tab}
              onClick={() => scrollToSection(tab)}
              className={clsx("relative px-4 py-1.5 rounded-full text-sm font-medium transition-colors", activeSection === tab ? "text-white" : "text-slate-400 hover:text-white hover:bg-white/5")}
            >
              {activeSection === tab && (
                <motion.div
                  layoutId="activeSubNavTab"
                  className="absolute inset-0 bg-white/10 rounded-full"
                  transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                />
              )}
              <span className="relative z-10 capitalize">{tab}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-12">
        {/* OVERVIEW SECTION */}
        <section id="overview" className="scroll-mt-32 space-y-6">
          <div className="flex items-center gap-2 mb-4">
             <BarChart2 className="text-[#00b396]" />
             <h2 className="text-xl font-bold text-white">Overview</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col">
              {scan.executiveSummary && (
                <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                  <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> AI Executive Summary
                  </h3>
                  <p className="text-blue-100/80 text-sm leading-relaxed">{scan.executiveSummary}</p>
                </div>
              )}
              
              <h3 className="text-lg font-bold text-white mb-2">Score Breakdown</h3>
              <p className="text-sm text-slate-400 mb-6">Click on a category below to filter findings.</p>
              <div className="flex-1 min-h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                    <XAxis type="number" domain={[0, 40]} hide />
                    <YAxis dataKey="name" type="category" width={140} tick={{fill: '#94a3b8', fontSize: 13, fontWeight: 500}} axisLine={false} tickLine={false} />
                    <Tooltip 
                      cursor={{fill: 'rgba(255,255,255,0.05)'}}
                      contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#fff'}}
                    />
                    <Bar 
                      dataKey="score" 
                      radius={[0, 4, 4, 0]} 
                      barSize={32}
                      onClick={(data) => {
                        if (data && data.payload) {
                          setCategoryFilter(categoryFilter === data.payload.id ? null : data.payload.id);
                          scrollToSection('findings');
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={
                          (entry.score / entry.max) >= 0.8 ? '#10b981' : 
                          (entry.score / entry.max) >= 0.5 ? '#f59e0b' : '#ef4444'
                        } 
                        opacity={categoryFilter && categoryFilter !== entry.id ? 0.3 : 1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {summary && (
              <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col items-center">
                <h3 className="text-lg font-bold text-white mb-4 self-start">Severity Distribution</h3>
                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.severityCounts}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        stroke="none"
                      >
                        {summary.severityCounts.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={getSeverityHex(entry.name)} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#fff'}}
                        itemStyle={{fontWeight: 600}}
                      />
                      <Legend verticalAlign="bottom" height={36} wrapperStyle={{color: '#94a3b8'}}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* FINDINGS SECTION */}
        <section id="findings" className="scroll-mt-32 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-white/5 pt-8">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <ShieldAlert className="text-[#00b396]" />
                Security Findings ({groupedFindings.length} groups)
              </h2>
              {summary?.statusCounts && (
                <div className="flex items-center gap-2 text-sm font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full w-fit">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {summary.statusCounts.find((s: any) => s.name === 'RESOLVED')?.value || 0} of {summary.statusCounts.reduce((sum: any, item: any) => sum + item.value, 0)} findings resolved
                  </span>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={downloadCSV}
                className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 text-slate-300 text-sm font-medium rounded-lg hover:bg-white/10 transition-colors"
                title="Export raw CSV"
              >
                <Download className="w-4 h-4" />
                CSV
              </button>
              <button 
                onClick={downloadPDF}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white text-sm font-medium rounded-lg hover:opacity-90 transition-colors shadow-[0_0_15px_rgba(34,211,238,0.2)]"
              >
                <Download className="w-4 h-4" />
                PDF Report
              </button>
            </div>
          </div>

          <div className="bg-[rgba(255,255,255,0.02)] p-4 rounded-xl border border-white/5 flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search findings..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#02080a] border border-white/10 rounded-lg focus:outline-none focus:border-[#00b396] text-sm text-white placeholder:text-slate-500"
              />
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-slate-400 flex items-center gap-1">
                <Filter className="w-4 h-4" /> Severities:
              </span>
              {tiers.map(sev => (
                <button 
                  key={sev}
                  onClick={() => toggleSeverity(sev)}
                  className={clsx(
                    "px-3 py-1.5 rounded-md text-xs font-bold transition-all border",
                    selectedSeverities.has(sev) 
                      ? getSeverityColor(sev) 
                      : "bg-[#02080a] text-slate-500 border-white/10 hover:bg-white/5"
                  )}
                >
                  {sev}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap border-l border-white/10 pl-4 ml-2">
               <span className="text-sm font-medium text-slate-400">Status:</span>
               <select 
                 value={statusFilter}
                 onChange={(e) => setStatusFilter(e.target.value as any)}
                 className="text-sm bg-[#02080a] text-white border border-white/10 rounded-md px-2 py-1.5 focus:outline-none focus:border-[#00b396]"
               >
                 <option value="ALL">All Statuses</option>
                 <option value="OPEN">Open</option>
                 <option value="RESOLVED">Resolved</option>
                 <option value="IGNORED">Ignored</option>
               </select>
            </div>
            
            {categoryFilter && (
              <div className="flex items-center gap-2">
                 <span className="text-sm font-medium text-slate-400">Source:</span>
                 <span className="px-3 py-1.5 bg-[#00ffd5]/20 text-[#00ffd5] rounded-md text-xs font-bold flex items-center gap-1 border border-[#00ffd5]/30">
                   {categoryFilter === 'ZAP' ? 'Vulnerability' : categoryFilter === 'HEADER' ? 'Headers' : categoryFilter === 'COOKIE' ? 'Cookies' : 'SSL'}
                   <button onClick={() => setCategoryFilter(null)} className="hover:text-white ml-1">×</button>
                 </span>
              </div>
            )}
          </div>

          <div className="space-y-8">
            {tiers.map((sev) => {
              const list = findingsBySeverity[sev];
              if (list.length === 0) return null;
              
              const isHighest = sev === highestTierPresent;
              const isVisible = isHighest || showLowerTiers || searchQuery || categoryFilter;

              if (!isVisible) return null;

              return (
                <div key={sev} className="space-y-4 pt-2">
                  <h3 className={clsx(
                    "text-sm font-bold uppercase tracking-wider py-1 px-3 inline-block rounded-md",
                    getSeverityColor(sev)
                  )}>
                    {sev} ({list.length} groups)
                  </h3>
                  
                  <div className="grid grid-cols-1 gap-4">
                    {list.map(finding => (
                      <GroupedFindingCard key={finding.signature} finding={finding} handleStatusChange={handleStatusChange} />
                    ))}
                  </div>
                </div>
              );
            })}
            
            {!showLowerTiers && lowerTiersFindingsCount > 0 && !searchQuery && !categoryFilter && (
              <div className="flex justify-center pt-4">
                <button 
                  onClick={() => setShowLowerTiers(true)}
                  className="px-6 py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-medium rounded-lg transition-colors border border-white/10 flex items-center gap-2"
                >
                  <ChevronDown className="w-5 h-5" />
                  Show {lowerTiersFindingsCount} lower-severity finding groups
                </button>
              </div>
            )}
            
            {filteredFindings.length === 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 p-8 rounded-2xl text-center mt-8">
                <ShieldCheck className="w-12 h-12 mx-auto text-emerald-400 mb-3" />
                <h3 className="text-xl font-bold">Incredible! No findings match.</h3>
                <p className="text-emerald-400/80 mt-2">Adjust your filters or celebrate a secure application.</p>
              </div>
            )}
          </div>
        </section>

        {/* TREND SECTION */}
        <section id="trend" className="scroll-mt-32 space-y-6">
           <div className="flex items-center gap-2 mb-4 border-t border-white/5 pt-8">
             <Activity className="text-[#00b396]" />
             <h2 className="text-xl font-bold text-white">Trend & Analysis</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {summary && (
              <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col">
                <h3 className="text-lg font-bold text-white mb-4">OWASP Top 10 Categories</h3>
                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.owaspCategoryCounts} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" width={180} tick={{fill: '#94a3b8', fontSize: 12}} axisLine={false} tickLine={false} />
                      <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.05)'}}
                        contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#fff'}}
                      />
                      <Bar dataKey="value" fill="#00b396" radius={[0, 4, 4, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-6 flex flex-col">
              <h3 className="text-lg font-bold text-white mb-4">Score Trend</h3>
              <div className="w-full h-64 flex items-center justify-center">
                {history.length < 2 ? (
                  <p className="text-sm text-slate-500 text-center max-w-[200px]">
                    no trend data yet - run another scan to see how your score changes over time
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={formattedHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" tick={{fill: '#94a3b8', fontSize: 12}} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{fill: '#94a3b8', fontSize: 12}} axisLine={false} tickLine={false} />
                      <Tooltip 
                        contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#fff'}}
                        labelStyle={{color: '#94a3b8', marginBottom: '4px'}}
                        formatter={(val: any) => [`${val}/100`, 'Score']}
                      />
                      <Line type="monotone" dataKey="score" stroke="#00ffd5" strokeWidth={3} dot={<CustomDot />} activeDot={{ r: 8, fill: '#00b396', stroke: 'none' }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

function GroupedFindingCard({ finding, handleStatusChange }: { finding: GroupedFinding, handleStatusChange: any }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div layout className={clsx(
      "rounded-xl border backdrop-blur-[20px] overflow-hidden transition-all",
      finding.status === 'RESOLVED' ? "bg-emerald-900/10 border-emerald-500/20" :
      finding.status === 'IGNORED' ? "bg-white/5 border-white/5 opacity-75" :
      "bg-[rgba(255,255,255,0.02)] border-white/10 hover:border-white/20"
    )}>
      <div 
        className="p-5 cursor-pointer flex items-start gap-4"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-white/10 text-white border border-white/10">
              {finding.source}
            </span>
            <h4 className={clsx("text-lg font-bold", finding.status === 'RESOLVED' || finding.status === 'IGNORED' ? "text-slate-400 line-through decoration-slate-500/50" : "text-white")}>
              {finding.category}
            </h4>
            {finding.owaspCategory && finding.owaspCategory !== 'Unmapped' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#00ffd5]/20 text-[#00ffd5] border border-[#00ffd5]/30 ml-2">
                {finding.owaspCategory}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <span className="px-2 py-1 bg-white/5 rounded-md font-medium text-slate-300 border border-white/5">
              Affects {finding.count} {finding.count === 1 ? 'instance' : 'instances'}
            </span>
            {finding.aiExplanation ? (
               <span className="flex items-center gap-1 text-[#00b396]">
                 <ShieldCheck className="w-4 h-4" /> AI Analyzed
               </span>
            ) : (
               <span className="flex items-center gap-1 text-amber-400">
                 <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
               </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
           <div onClick={(e) => e.stopPropagation()}>
             <select
               value={finding.status}
               onChange={(e) => handleStatusChange(finding.signature, e.target.value as any)}
               className={clsx(
                 "text-xs font-bold px-3 py-1.5 rounded-md border focus:outline-none transition-colors cursor-pointer",
                 finding.status === 'OPEN' ? "bg-amber-500/10 text-amber-400 border-amber-500/30" :
                 finding.status === 'RESOLVED' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" :
                 "bg-white/5 text-slate-300 border-white/10"
               )}
             >
               <option value="OPEN" className="bg-[#051114]">OPEN</option>
               <option value="RESOLVED" className="bg-[#051114]">RESOLVED</option>
               <option value="IGNORED" className="bg-[#051114]">IGNORED</option>
             </select>
           </div>
           <button className="text-slate-500 hover:text-white transition-colors p-1">
             {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
           </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="border-t border-white/5 bg-black/20 overflow-hidden"
        >
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-white/5">
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-[#00b396] mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" /> AI Explanation
              </h5>
              <div className="prose prose-sm prose-invert text-slate-300 leading-relaxed">
                {finding.aiExplanation ? (
                  <p>{finding.aiExplanation}</p>
                ) : (
                  <div className="flex items-center gap-2 text-amber-400 bg-amber-500/10 p-3 rounded-lg border border-amber-500/20">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-medium">Generating AI explanation...</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Remediation
              </h5>
              <div className="prose prose-sm prose-invert text-slate-300 leading-relaxed">
                {finding.remediation ? (
                  <p>{finding.remediation}</p>
                ) : (
                  <div className="flex items-center gap-2 text-amber-400 bg-amber-500/10 p-3 rounded-lg border border-amber-500/20">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-medium">Generating remediation steps...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-6">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <Info className="w-4 h-4" /> Affected Instances ({finding.instances.length})
            </h5>
            <div className="bg-[#02080a]/80 rounded-xl overflow-hidden border border-white/5">
              <div className="max-h-[300px] overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                {finding.instances.map((inst, idx) => (
                  <div key={inst.id} className="p-4 text-sm font-mono text-slate-300 flex items-start gap-3 hover:bg-white/5 transition-colors">
                    <span className="text-slate-600 select-none min-w-[24px] mt-0.5">{idx + 1}.</span>
                    <span className="break-all whitespace-pre-wrap">{inst.location}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}

