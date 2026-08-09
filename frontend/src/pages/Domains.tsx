import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Plus, ExternalLink, RefreshCw } from 'lucide-react';

interface Domain {
  domain: string;
  verificationToken: string;
  verifiedAt: string | null;
}

const Domains: React.FC = () => {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [newDomain, setNewDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { isAuthenticated } = useAuth();

  const fetchDomains = async () => {
    try {
      const res = await axios.get('/api/domains');
      setDomains(res.data);
    } catch (err) {
      console.error('Failed to fetch domains', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchDomains();
    }
  }, [isAuthenticated]);

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // clean up domain
    let host = newDomain;
    try {
      if (!host.startsWith('http')) {
        host = 'https://' + host;
      }
      const url = new URL(host);
      host = url.hostname;
      if (host.startsWith('www.')) host = host.substring(4);
    } catch {
      setError('Invalid domain format');
      setLoading(false);
      return;
    }

    try {
      await axios.post('/api/domains/verify', { domain: host });
      setNewDomain('');
      fetchDomains();
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Failed to add domain');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (domain: string) => {
    try {
      await axios.post(`/api/domains/verify/${domain}/check`);
      fetchDomains();
    } catch (err) {
      alert('Verification failed. Make sure the meta tag is present on the homepage.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-slate-900 mb-2">Authentication Required</h3>
        <p className="text-slate-500">Please log in to manage your domains.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">My Domains</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Add New Domain</h2>
        <form onSubmit={handleAddDomain} className="flex gap-4">
          <input
            type="text"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="example.com"
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Plus size={18} />
            {loading ? 'Adding...' : 'Add Domain'}
          </button>
        </form>
        {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50">
          <h2 className="font-semibold text-slate-800">Verified & Pending Domains</h2>
        </div>
        <div className="divide-y divide-slate-200">
          {domains.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No domains added yet. Add a domain to enable active vulnerability scanning.
            </div>
          ) : (
            domains.map((d) => (
              <div key={d.domain} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-slate-900 text-lg">{d.domain}</span>
                    {d.verifiedAt ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <ShieldCheck size={14} /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                        Pending
                      </span>
                    )}
                  </div>
                  {!d.verifiedAt && (
                    <div className="text-sm text-slate-600 mt-2">
                      <p className="mb-2">Add this meta tag to the <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">&lt;head&gt;</code> of your homepage:</p>
                      <div className="bg-slate-50 border border-slate-200 rounded p-2 text-xs font-mono select-all overflow-x-auto">
                        {`<meta name="cyberlens-verification" content="${d.verificationToken}">`}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-3">
                  <a href={`http://${d.domain}`} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-blue-600 p-2 transition-colors">
                    <ExternalLink size={20} />
                  </a>
                  {!d.verifiedAt && (
                    <button
                      onClick={() => handleVerify(d.domain)}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors"
                    >
                      <RefreshCw size={16} /> Check Verification
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Domains;
