import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import { ShieldAlert, ShieldCheck, Info, Loader2, ChevronDown, ChevronUp, AlertTriangle, Download, Search, Filter, CheckCircle2, Globe, Lock } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../context/AuthContext';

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
  const [scan, setScan] = useState<Scan | null>(null);
  const [score, setScore] = useState<ScoreResponse | null>(null);
  const [groupedFindings, setGroupedFindings] = useState<GroupedFinding[]>([]);
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const { isAuthenticated } = useAuth();

  const tiers = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'] as const;

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverities, setSelectedSeverities] = useState<Set<string>>(new Set(tiers));
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED' | 'IGNORED'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [showLowerTiers, setShowLowerTiers] = useState(false);

  // Poll for scan status
  useEffect(() => {
    let intervalId: any;

    const fetchScanData = async () => {
      try {
        const scanRes = await axios.get(`/api/scans/${id}`);
        setScan(scanRes.data);

        if (scanRes.data.status === 'COMPLETED' || scanRes.data.status === 'FAILED') {
          clearInterval(intervalId);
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
        }
      } catch (err: any) {
        clearInterval(intervalId);
        setError('Failed to load scan data. ' + err.message);
        setLoading(false);
      }
    };

    fetchScanData();
    intervalId = setInterval(fetchScanData, 3000);

    return () => clearInterval(intervalId);
  }, [id]);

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

  const downloadCSV = async () => {
    try {
      const res = await axios.get(`/api/scans/${id}/findings`);
      const rawFindings = res.data;
      const header = ["Source", "Category", "Severity", "Detail", "Explanation", "Remediation"];
      const rows = rawFindings.map((f: any) => [
        f.source, 
        f.category, 
        f.severity, 
        `"${(f.rawDetail || '').replace(/"/g, '""')}"`, 
        `"${(f.aiExplanation || '').replace(/"/g, '""')}"`, 
        `"${(f.remediation || '').replace(/"/g, '""')}"`
      ]);
      const csv = [header.join(","), ...rows.map((r: any) => r.join(","))].join("\n");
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

        // Ensure newStatus exists in counts
        if (!newCounts.find(item => item.name === newStatus)) {
           newCounts.push({ name: newStatus, value: findingCount });
        }

        return { ...prev, statusCounts: newCounts };
      });

      await axios.patch(`/api/scans/${id}/findings/status`, { signature, status: newStatus });
    } catch (err) {
      console.error('Failed to update status', err);
      // Revert on failure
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
      <div className="bg-red-50 text-red-700 p-6 rounded-2xl flex items-center gap-3">
        <ShieldAlert className="w-8 h-8" />
        <div>
          <h2 className="text-xl font-bold">Error Loading Scan</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (loading || !scan || (scan.status !== 'COMPLETED' && scan.status !== 'FAILED')) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 flex flex-col items-center justify-center text-center">
        <div className="relative">
          <div className="w-24 h-24 border-4 border-slate-100 rounded-full"></div>
          <div className="w-24 h-24 border-4 border-blue-600 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
          <ShieldAlert className="w-10 h-10 text-blue-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mt-6">
          {scan?.status === 'RUNNING' ? 'Scan in Progress' : 'Scan Queued'}
        </h2>
        <p className="text-slate-500 mt-2 max-w-md">
          CyberLens AI is currently auditing <span className="font-semibold">{scan?.url || 'the website'}</span>. 
          This may take a minute or two.
        </p>
      </div>
    );
  }

  if (scan.status === 'FAILED') {
    return (
      <div className="bg-red-50 text-red-700 p-6 rounded-2xl flex items-center gap-3">
        <ShieldAlert className="w-8 h-8" />
        <div>
          <h2 className="text-xl font-bold">Scan Failed</h2>
          <p>The security scan encountered a fatal error and could not complete.</p>
        </div>
      </div>
    );
  }

  const chartData = score ? [
    { name: 'Vulnerability (40)', id: 'Vulnerability', score: score.vulnerabilityScore, max: 40 },
    { name: 'SSL (25)', id: 'SSL', score: score.sslScore, max: 25 },
    { name: 'Headers (20)', id: 'Headers', score: score.headerScore, max: 20 },
    { name: 'Cookies (15)', id: 'Cookies', score: score.cookieScore, max: 15 },
  ] : [];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-600 text-white border-red-700';
      case 'HIGH': return 'bg-orange-500 text-white border-orange-600';
      case 'MEDIUM': return 'bg-amber-400 text-amber-900 border-amber-500';
      case 'LOW': return 'bg-blue-400 text-white border-blue-500';
      case 'INFO': return 'bg-slate-300 text-slate-800 border-slate-400';
      default: return 'bg-slate-200 text-slate-800';
    }
  };

  const getScoreColor = (total: number) => {
    if (total >= 90) return 'text-emerald-500';
    if (total >= 75) return 'text-blue-500';
    if (total >= 50) return 'text-amber-500';
    return 'text-red-500';
  };

  const toggleSeverity = (sev: string) => {
    const next = new Set(selectedSeverities);
    if (next.has(sev)) next.delete(sev);
    else next.add(sev);
    setSelectedSeverities(next);
  };

  // Filter findings
  const filteredFindings = groupedFindings.filter(f => {
    if (!selectedSeverities.has(f.severity)) return false;
    if (categoryFilter && f.category !== categoryFilter) return false;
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

  // Group by severity for display
  const findingsBySeverity = {
    CRITICAL: filteredFindings.filter(f => f.severity === 'CRITICAL'),
    HIGH: filteredFindings.filter(f => f.severity === 'HIGH'),
    MEDIUM: filteredFindings.filter(f => f.severity === 'MEDIUM'),
    LOW: filteredFindings.filter(f => f.severity === 'LOW'),
    INFO: filteredFindings.filter(f => f.severity === 'INFO'),
  };

  // Find the highest severity tier present
  const highestTierPresent = tiers.find(t => findingsBySeverity[t].length > 0);
  
  const lowerTiersFindingsCount = tiers
    .filter(t => t !== highestTierPresent)
    .reduce((sum, t) => sum + findingsBySeverity[t].length, 0);

  const getSeverityHex = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return '#dc2626';
      case 'HIGH': return '#f97316';
      case 'MEDIUM': return '#fbbf24';
      case 'LOW': return '#60a5fa';
      case 'INFO': return '#cbd5e1';
      default: return '#e2e8f0';
    }
  };

  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.isCurrent) {
      return (
        <circle cx={cx} cy={cy} r={6} stroke="#3b82f6" strokeWidth={2} fill="#fff" />
      );
    }
    return <circle cx={cx} cy={cy} r={4} stroke="#94a3b8" strokeWidth={1} fill="#f8fafc" />;
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Summary Charts Section */}
      {summary && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Score Trend</h3>
            <div className="w-full h-64 flex items-center justify-center">
              {history.length < 2 ? (
                <p className="text-sm text-slate-500 text-center max-w-[200px]">
                  no trend data yet - run another scan to see how your score changes over time
                </p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={formattedHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{fill: '#64748b', fontSize: 12}} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{fill: '#64748b', fontSize: 12}} axisLine={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                      labelStyle={{color: '#64748b', marginBottom: '4px'}}
                      formatter={(val: number) => [`${val}/100`, 'Score']}
                    />
                    <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} dot={<CustomDot />} activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col items-center">
            <h3 className="text-lg font-bold text-slate-800 mb-4 self-start">Severity Distribution</h3>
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
                  >
                    {summary.severityCounts.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={getSeverityHex(entry.name)} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                    itemStyle={{color: '#0f172a', fontWeight: 600}}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
            <h3 className="text-lg font-bold text-slate-800 mb-4">OWASP Top 10 Categories</h3>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.owaspCategoryCounts} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={180} tick={{fill: '#475569', fontSize: 12}} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{fill: '#f1f5f9'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Overview Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          
          <div className="p-8 flex flex-col items-center justify-center text-center bg-slate-50/50">
            <h2 className="text-lg font-semibold text-slate-500 mb-2 uppercase tracking-wide">Overall Score</h2>
            <div className="flex items-baseline gap-2">
              <span className={clsx("text-8xl font-black tracking-tighter", score ? getScoreColor(score.totalScore) : 'text-slate-400')}>
                {score?.letterGrade || '?'}
              </span>
              <div className="flex flex-col items-start gap-1">
                <span className="text-4xl font-bold text-slate-400">
                  {score?.totalScore || 0}<span className="text-2xl">/100</span>
                </span>
                {delta !== null && (
                  <div className={clsx(
                    "text-sm font-bold flex items-center justify-center px-2 py-1 rounded-full border",
                    delta > 0 ? "bg-green-50 text-green-700 border-green-200" : 
                    delta < 0 ? "bg-red-50 text-red-700 border-red-200" : 
                    "bg-slate-100 text-slate-600 border-slate-200"
                  )}>
                    {delta > 0 ? `+${delta}` : delta} since last scan
                  </div>
                )}
              </div>
            </div>
            <p className="mt-4 font-medium text-slate-600 break-all">{scan.url}</p>
            {isAuthenticated && (
              <button
                onClick={toggleVisibility}
                disabled={togglingVisibility}
                className="mt-4 flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                {togglingVisibility ? <Loader2 size={16} className="animate-spin" /> : (scan.public ? <Globe size={16} className="text-green-600" /> : <Lock size={16} className="text-amber-600" />)}
                {scan.public ? 'Public Scan (Click to make Private)' : 'Private Scan (Click to make Public)'}
              </button>
            )}
          </div>

          <div className="p-8 col-span-2 flex flex-col">
            {scan.executiveSummary && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> AI Executive Summary
                </h3>
                <p className="text-blue-800 text-sm">{scan.executiveSummary}</p>
              </div>
            )}
            
            <h3 className="text-lg font-bold text-slate-800 mb-2">Score Breakdown</h3>
            <p className="text-sm text-slate-500 mb-4">Click on a category below to filter findings.</p>
            <div className="flex-1 min-h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                  <XAxis type="number" domain={[0, 40]} hide />
                  <YAxis dataKey="name" type="category" width={140} tick={{fill: '#475569', fontSize: 13, fontWeight: 500}} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{fill: '#f1f5f9'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Bar 
                    dataKey="score" 
                    radius={[0, 4, 4, 0]} 
                    barSize={32}
                    onClick={(data) => {
                      if (data && data.payload) {
                        setCategoryFilter(categoryFilter === data.payload.id ? null : data.payload.id);
                        document.getElementById('findings-section')?.scrollIntoView({ behavior: 'smooth' });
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
        </div>
      </div>

      {/* Findings Section */}
      <div id="findings-section" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="text-blue-600" />
              Security Findings ({groupedFindings.length} groups)
            </h2>
            {summary?.statusCounts && (
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full w-fit">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>
                  {summary.statusCounts.find((s: any) => s.name === 'RESOLVED')?.value || 0} of {summary.statusCounts.reduce((sum: any, item: any) => sum + item.value, 0)} findings resolved
                </span>
              </div>
            )}
          </div>
          
          <button 
            onClick={downloadCSV}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download full report
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-4 items-center shadow-sm">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search findings or URLs..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
          
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-slate-500 flex items-center gap-1">
              <Filter className="w-4 h-4" /> Severities:
            </span>
            {tiers.map(sev => (
              <button 
                key={sev}
                onClick={() => toggleSeverity(sev)}
                className={clsx(
                  "px-3 py-1 rounded-md text-xs font-bold transition-all border",
                  selectedSeverities.has(sev) 
                    ? getSeverityColor(sev) 
                    : "bg-white text-slate-400 border-slate-200 hover:bg-slate-50"
                )}
              >
                {sev}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap border-l border-slate-200 pl-4 ml-2">
             <span className="text-sm font-medium text-slate-500">Status:</span>
             <select 
               value={statusFilter}
               onChange={(e) => setStatusFilter(e.target.value as any)}
               className="text-sm border border-slate-200 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
             >
               <option value="ALL">All Statuses</option>
               <option value="OPEN">Open</option>
               <option value="RESOLVED">Resolved</option>
               <option value="IGNORED">Ignored</option>
             </select>
          </div>
          
          {categoryFilter && (
            <div className="flex items-center gap-2">
               <span className="text-sm font-medium text-slate-500">Category:</span>
               <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-md text-xs font-bold flex items-center gap-1 border border-blue-200">
                 {categoryFilter}
                 <button onClick={() => setCategoryFilter(null)} className="hover:text-blue-900 ml-1">×</button>
               </span>
            </div>
          )}
        </div>

        {/* List of findings */}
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
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-colors border border-slate-200 flex items-center gap-2"
            >
              <ChevronDown className="w-5 h-5" />
              Show {lowerTiersFindingsCount} lower-severity finding groups
            </button>
          </div>
        )}
        
        {filteredFindings.length === 0 && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-8 rounded-2xl text-center mt-8">
            <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
            <h3 className="text-xl font-bold">Incredible! No findings match.</h3>
            <p className="text-emerald-700 mt-2">Adjust your filters or celebrate a secure application.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function GroupedFindingCard({ finding, handleStatusChange }: { finding: GroupedFinding, handleStatusChange: any }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={clsx(
      "rounded-xl border shadow-sm overflow-hidden",
      finding.status === 'RESOLVED' ? "bg-green-50/30 border-green-200" :
      finding.status === 'IGNORED' ? "bg-slate-50 border-slate-200 opacity-75" :
      "bg-white border-slate-200"
    )}>
      <div 
        className="p-5 cursor-pointer flex items-start gap-4 hover:bg-slate-50/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              {finding.source}
            </span>
            <h4 className="text-lg font-bold text-slate-900">{finding.category}</h4>
            {finding.owaspCategory && finding.owaspCategory !== 'Unmapped' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 ml-2">
                {finding.owaspCategory}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="px-2 py-1 bg-slate-100 rounded-md font-medium text-slate-700 border border-slate-200">
              Affects {finding.count} {finding.count === 1 ? 'instance' : 'instances'}
            </span>
            {finding.aiExplanation ? (
               <span className="flex items-center gap-1 text-emerald-600">
                 <ShieldCheck className="w-4 h-4" /> AI Analyzed
               </span>
            ) : (
               <span className="flex items-center gap-1 text-amber-600">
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
                 "text-xs font-bold px-2 py-1 rounded-md border focus:outline-none focus:ring-2",
                 finding.status === 'OPEN' ? "bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-500" :
                 finding.status === 'RESOLVED' ? "bg-green-50 text-green-700 border-green-200 focus:ring-green-500" :
                 "bg-slate-100 text-slate-600 border-slate-200 focus:ring-slate-500"
               )}
             >
               <option value="OPEN">OPEN</option>
               <option value="RESOLVED">RESOLVED</option>
               <option value="IGNORED">IGNORED</option>
             </select>
           </div>
           <button className="text-slate-400 hover:text-slate-600">
             {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
           </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100">
          {/* AI Info */}
          <div className="p-5 bg-slate-50/50 grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-slate-100">
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" /> AI Explanation
              </h5>
              <div className="prose prose-sm text-slate-700">
                {finding.aiExplanation ? (
                  <p>{finding.aiExplanation}</p>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-medium">Generating AI explanation...</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" /> Remediation
              </h5>
              <div className="prose prose-sm text-slate-700">
                {finding.remediation ? (
                  <p>{finding.remediation}</p>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm font-medium">Generating remediation steps...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Instances List */}
          <div className="p-5">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1">
              <Info className="w-4 h-4" /> Affected Instances ({finding.instances.length})
            </h5>
            <div className="bg-slate-900 rounded-lg overflow-hidden border border-slate-800">
              <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-800 custom-scrollbar">
                {finding.instances.map((inst, idx) => (
                  <div key={inst.id} className="p-3 text-sm font-mono text-slate-300 flex items-start gap-3 hover:bg-slate-800/50 transition-colors">
                    <span className="text-slate-600 select-none min-w-[24px]">{idx + 1}.</span>
                    <span className="break-all">{inst.rawDetail}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
