import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { ShieldAlert, ShieldCheck, Info, Loader2, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';

interface Scan {
  id: string;
  url: string;
  status: string;
  submittedAt: string;
  completedAt: string | null;
  overallScore: number | null;
}

interface ScoreResponse {
  vulnerabilityScore: number;
  sslScore: number;
  headerScore: number;
  cookieScore: number;
  totalScore: number;
  letterGrade: string;
}

interface Finding {
  id: string;
  source: string;
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  rawDetail: string;
  aiExplanation: string | null;
  remediation: string | null;
}

export default function Results() {
  const { id } = useParams();
  const [scan, setScan] = useState<Scan | null>(null);
  const [score, setScore] = useState<ScoreResponse | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            const [scoreRes, findingsRes] = await Promise.all([
              axios.get(`/api/scans/${id}/score`),
              axios.get(`/api/scans/${id}/findings`)
            ]);
            // If score is 202 accepted, it might still be computing, but usually it's ready if status is COMPLETED
            if (scoreRes.status === 200) setScore(scoreRes.data);
            if (findingsRes.status === 200) setFindings(findingsRes.data);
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
    { name: 'Vulnerability (40)', score: score.vulnerabilityScore, max: 40 },
    { name: 'SSL (25)', score: score.sslScore, max: 25 },
    { name: 'Headers (20)', score: score.headerScore, max: 20 },
    { name: 'Cookies (15)', score: score.cookieScore, max: 15 },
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

  const findingsBySeverity = {
    CRITICAL: findings.filter(f => f.severity === 'CRITICAL'),
    HIGH: findings.filter(f => f.severity === 'HIGH'),
    MEDIUM: findings.filter(f => f.severity === 'MEDIUM'),
    LOW: findings.filter(f => f.severity === 'LOW'),
    INFO: findings.filter(f => f.severity === 'INFO'),
  };

  return (
    <div className="space-y-8">
      {/* Overview Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          
          <div className="p-8 flex flex-col items-center justify-center text-center bg-slate-50/50">
            <h2 className="text-lg font-semibold text-slate-500 mb-2 uppercase tracking-wide">Overall Score</h2>
            <div className="flex items-baseline gap-2">
              <span className={clsx("text-8xl font-black tracking-tighter", score ? getScoreColor(score.totalScore) : 'text-slate-400')}>
                {score?.letterGrade || '?'}
              </span>
              <span className="text-4xl font-bold text-slate-400">
                {score?.totalScore || 0}<span className="text-2xl">/100</span>
              </span>
            </div>
            <p className="mt-4 font-medium text-slate-600 break-all">{scan.url}</p>
          </div>

          <div className="p-8 col-span-2">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Score Breakdown</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                  <XAxis type="number" domain={[0, 40]} hide />
                  <YAxis dataKey="name" type="category" width={140} tick={{fill: '#475569', fontSize: 13, fontWeight: 500}} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{fill: '#f1f5f9'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={32}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={
                        (entry.score / entry.max) >= 0.8 ? '#10b981' : 
                        (entry.score / entry.max) >= 0.5 ? '#f59e0b' : '#ef4444'
                      } />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Findings Section */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="text-blue-600" />
          Security Findings ({findings.length})
        </h2>

        {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'].map((sev) => {
          const list = findingsBySeverity[sev as keyof typeof findingsBySeverity];
          if (list.length === 0) return null;

          return (
            <div key={sev} className="space-y-4">
              <h3 className={clsx(
                "text-sm font-bold uppercase tracking-wider py-1 px-3 inline-block rounded-md",
                getSeverityColor(sev)
              )}>
                {sev} ({list.length})
              </h3>
              
              <div className="grid grid-cols-1 gap-4">
                {list.map(finding => (
                  <FindingCard key={finding.id} finding={finding} />
                ))}
              </div>
            </div>
          );
        })}
        
        {findings.length === 0 && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-8 rounded-2xl text-center">
            <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
            <h3 className="text-xl font-bold">Incredible! No findings.</h3>
            <p className="text-emerald-700 mt-2">Your application looks highly secure according to our automated checks.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FindingCard({ finding }: { finding: Finding }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <div 
        className="p-5 cursor-pointer flex items-start gap-4"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              {finding.source}
            </span>
            <h4 className="text-lg font-bold text-slate-900">{finding.category}</h4>
          </div>
          <p className="text-slate-600 text-sm line-clamp-1">{finding.rawDetail}</p>
        </div>
        <button className="text-slate-400 hover:text-slate-600 mt-1">
          {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 p-5 bg-slate-50/50 space-y-6">
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
              <Info className="w-4 h-4" /> Raw Detail
            </h5>
            <div className="bg-slate-100 p-3 rounded-lg text-sm text-slate-700 font-mono overflow-x-auto">
              {finding.rawDetail}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
        </div>
      )}
    </div>
  );
}
