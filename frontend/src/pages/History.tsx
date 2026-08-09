import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, Clock, ChevronLeft, ChevronRight, Activity, XCircle } from 'lucide-react';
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

  useEffect(() => {
    fetchScans(page);
  }, [page]);

  const fetchScans = async (pageNum: number) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/scans?page=${pageNum}&size=10`);
      setScans(res.data.content);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.error('Failed to fetch scans', err);
    } finally {
      setLoading(false);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800"><ShieldCheck className="w-3 h-3"/> Completed</span>;
      case 'FAILED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800"><XCircle className="w-3 h-3"/> Failed</span>;
      case 'RUNNING':
      case 'QUEUED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 animate-pulse"><Activity className="w-3 h-3"/> {status === 'RUNNING' ? 'Running' : 'Queued'}</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Scan History</h2>
          <p className="text-slate-500 mt-1">Review your past security audits</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs">
            <tr>
              <th className="px-6 py-4">URL</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Score</th>
              <th className="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  Loading scans...
                </td>
              </tr>
            ) : scans.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  No scans found.
                </td>
              </tr>
            ) : (
              scans.map((scan) => (
                <tr key={scan.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-900 truncate max-w-[300px]">
                    {scan.url}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {new Date(scan.submittedAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {scan.domainVerified ? (
                      <span className="text-emerald-600 font-medium text-xs border border-emerald-200 bg-emerald-50 px-2 py-0.5 rounded">Active</span>
                    ) : (
                      <span className="text-slate-500 font-medium text-xs border border-slate-200 bg-slate-100 px-2 py-0.5 rounded">Passive</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={scan.status} />
                  </td>
                  <td className="px-6 py-4">
                    {scan.overallScore !== null ? (
                      <span className={clsx("font-bold", 
                        scan.overallScore >= 90 ? "text-emerald-600" :
                        scan.overallScore >= 75 ? "text-blue-600" :
                        scan.overallScore >= 50 ? "text-amber-500" : "text-red-600"
                      )}>
                        {scan.overallScore}/100
                      </span>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link 
                      to={`/app/scans/${scan.id}`}
                      className="text-blue-600 font-medium hover:text-blue-800 hover:underline"
                    >
                      View Report
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium text-slate-600">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
