import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, Clock, ChevronLeft, ChevronRight, Activity, XCircle, Search, Filter, ShieldAlert, Globe } from 'lucide-react';
import { useTopbar } from '../context/TopbarContext';
import clsx from 'clsx';

interface Scan {
  id: string;
  url: string;
  status: string;
  submittedAt: string;
  completedAt: string | null;
  overallScore: number | null;
  domainVerified: boolean;
}

export default function History() {
  const [scans, setScans] = useState<Scan[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  
  const { setTopbarAction } = useTopbar();

  useEffect(() => {
    fetchScans(page);
  }, [page]);

  const fetchScans = async (pageNum: number) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/scans/history?page=${pageNum}&size=50`); // fetch more to allow better client-side filtering
      setScans(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err) {
      console.error('Failed to fetch scans', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTopbarAction(
      <div className="flex items-center gap-2">
        <div className="relative hidden sm:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search URL..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00b396] w-[180px] md:w-[250px] placeholder:text-slate-500"
          />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="pl-9 pr-8 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00b396] appearance-none"
          >
            <option value="ALL" className="bg-[#051114]">All Statuses</option>
            <option value="COMPLETED" className="bg-[#051114]">Completed</option>
            <option value="RUNNING" className="bg-[#051114]">Running</option>
            <option value="QUEUED" className="bg-[#051114]">Queued</option>
            <option value="FAILED" className="bg-[#051114]">Failed</option>
          </select>
        </div>
      </div>
    );
    return () => setTopbarAction(null);
  }, [searchQuery, statusFilter, setTopbarAction]);

  const filteredScans = useMemo(() => {
    return scans.filter(scan => {
      if (statusFilter !== 'ALL' && scan.status !== statusFilter) return false;
      if (searchQuery && !scan.url.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [scans, searchQuery, statusFilter]);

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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Activity className="w-8 h-8 text-[#00b396] animate-pulse mb-4" />
        <p className="text-slate-400 font-medium">Loading history...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Mobile search (since it's hidden in topbar on very small screens) */}
      <div className="sm:hidden mb-4 relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input 
          type="text" 
          placeholder="Search URL..." 
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] border border-white/5 rounded-lg text-sm text-white focus:outline-none focus:border-[#00b396] placeholder:text-slate-500"
        />
      </div>

      {scans.length === 0 ? (
        <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] border border-white/5 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
           <ShieldAlert className="w-16 h-16 text-slate-500 mb-4" />
           <h3 className="text-xl font-bold text-white mb-2">No scans found</h3>
           <p className="text-slate-400 max-w-md mb-6">You haven't run any security audits yet. Start your first scan to see the history here.</p>
           <Link to="/app" className="px-6 py-2 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white font-medium rounded-lg hover:opacity-90 transition-opacity">
             New Scan
           </Link>
        </div>
      ) : filteredScans.length === 0 ? (
        <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] border border-white/5 rounded-2xl p-12 text-center">
           <p className="text-slate-400">No scans match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredScans.map((scan) => (
            <Link 
              key={scan.id} 
              to={`/app/scans/${scan.id}`}
              className="block bg-[rgba(255,255,255,0.02)] hover:bg-[rgba(255,255,255,0.04)] backdrop-blur-[20px] rounded-xl border border-white/5 p-4 transition-colors group"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center flex-shrink-0 group-hover:border-white/10 transition-colors">
                    <Globe className="w-5 h-5 text-[#00b396]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-white font-medium truncate text-lg">{scan.url}</h4>
                    <div className="flex items-center gap-3 text-sm mt-1">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(scan.submittedAt).toLocaleDateString()}
                      </span>
                      {scan.domainVerified ? (
                        <span className="text-emerald-400 font-medium text-xs">Active</span>
                      ) : (
                        <span className="text-slate-500 font-medium text-xs">Passive</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-6 justify-between md:justify-end">
                  <StatusBadge status={scan.status} />
                  
                  {scan.overallScore !== null ? (
                    <div className="flex flex-col items-end min-w-[60px]">
                      <span className={clsx("text-2xl font-bold", 
                        scan.overallScore >= 90 ? "text-emerald-400" :
                        scan.overallScore >= 75 ? "text-blue-400" :
                        scan.overallScore >= 50 ? "text-amber-400" : "text-red-400"
                      )}>
                        {scan.overallScore}
                      </span>
                    </div>
                  ) : (
                    <div className="text-2xl font-bold text-slate-600 min-w-[60px] text-right">-</div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-4 py-2 rounded-lg border border-white/5 bg-[rgba(255,255,255,0.02)] text-white hover:bg-white/5 disabled:opacity-50 transition-colors flex items-center gap-2 text-sm"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm font-medium text-slate-400">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="px-4 py-2 rounded-lg border border-white/5 bg-[rgba(255,255,255,0.02)] text-white hover:bg-white/5 disabled:opacity-50 transition-colors flex items-center gap-2 text-sm"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
