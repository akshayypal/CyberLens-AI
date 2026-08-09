import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Plus, ExternalLink, RefreshCw, X, Copy, Check, Globe, ShieldAlert } from 'lucide-react';
import { useTopbar } from '../context/TopbarContext';
import { motion, AnimatePresence } from 'motion/react';

interface Domain {
  domain: string;
  verificationToken: string;
  verifiedAt: string | null;
}

export default function Domains() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifyingDomain, setVerifyingDomain] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();
  const { setTopbarAction } = useTopbar();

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

  useEffect(() => {
    setTopbarAction(
      <button
        onClick={() => setIsModalOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity shadow-[0_0_15px_rgba(34,211,238,0.2)]"
      >
        <Plus className="w-4 h-4" />
        <span className="hidden sm:inline">Add Domain</span>
      </button>
    );
    return () => setTopbarAction(null);
  }, [setTopbarAction]);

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
      host = url.host;
      if (host.startsWith('www.')) host = host.substring(4);
    } catch {
      setError('Invalid domain format');
      setLoading(false);
      return;
    }

    try {
      await axios.post('/api/domains/verify', { domain: host });
      setNewDomain('');
      setIsModalOpen(false);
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
    setVerifyingDomain(domain);
    try {
      await axios.post(`/api/domains/verify/${domain}/check`);
      fetchDomains();
    } catch (err) {
      alert('Verification failed. Make sure the meta tag is present on the homepage.');
    } finally {
      setVerifyingDomain(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-16 flex flex-col items-center justify-center text-center mt-8">
        <ShieldAlert className="w-16 h-16 text-slate-500 mb-4" />
        <h3 className="text-xl font-bold text-white mb-2">Authentication Required</h3>
        <p className="text-slate-400 max-w-md">Please log in to manage your domains and enable active scanning.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {domains.length === 0 ? (
        <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 p-16 flex flex-col items-center justify-center text-center">
           <Globe className="w-16 h-16 text-slate-500 mb-4" />
           <h3 className="text-xl font-bold text-white mb-2">No domains added yet</h3>
           <p className="text-slate-400 max-w-md mb-6">Add a domain to verify ownership and unlock active vulnerability scanning.</p>
           <button 
             onClick={() => setIsModalOpen(true)}
             className="px-6 py-2 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white font-medium rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
           >
             <Plus className="w-5 h-5" /> Add your first domain
           </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {domains.map((d) => (
            <DomainCard 
              key={d.domain} 
              domain={d} 
              onVerify={() => handleVerify(d.domain)} 
              isVerifying={verifyingDomain === d.domain} 
            />
          ))}
        </div>
      )}

      {/* Modal Overlay */}
      <AnimatePresence>
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-[#051114]/80 backdrop-blur-sm" 
            onClick={() => setIsModalOpen(false)}
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            className="bg-[#02080a] border border-white/10 rounded-2xl w-full max-w-md relative z-10 shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Add New Domain</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddDomain} className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-400 mb-2">Domain Name or URL</label>
                <div className="relative">
                  <Globe className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="example.com"
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-[#00b396] transition-colors"
                    required
                  />
                </div>
                {error && <p className="text-red-400 mt-2 text-sm flex items-center gap-1"><ShieldAlert className="w-4 h-4" /> {error}</p>}
                <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                  You will need to be able to modify the HTML of the homepage to verify ownership before active scanning is permitted.
                </p>
              </div>
              
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !newDomain}
                  className="px-6 py-2 bg-gradient-to-r from-[#00ffd5] to-[#00b396] text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {loading ? 'Adding...' : 'Add Domain'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      </AnimatePresence>
    </div>
  );
}

function DomainCard({ domain, onVerify, isVerifying }: { domain: Domain, onVerify: () => void, isVerifying: boolean }) {
  const [copied, setCopied] = useState(false);
  const tag = `<meta name="cyberlens-verification" content="${domain.verificationToken}">`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(tag);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  return (
    <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[20px] rounded-2xl border border-white/5 overflow-hidden flex flex-col transition-all hover:border-white/10">
      <div className="p-6 border-b border-white/5">
        <div className="flex items-start justify-between gap-4 mb-2">
          <h3 className="text-lg font-bold text-white truncate" title={domain.domain}>{domain.domain}</h3>
          <a href={`http://${domain.domain}`} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-[#00b396] transition-colors p-1">
            <ExternalLink className="w-5 h-5" />
          </a>
        </div>
        
        {domain.verifiedAt ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-4 h-4" /> Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Pending Verification
          </span>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between gap-6">
        {domain.verifiedAt ? (
          <div className="flex flex-col justify-center h-full">
            <p className="text-sm text-slate-400">
              Verified on {new Date(domain.verifiedAt).toLocaleDateString()}
            </p>
            <p className="text-sm text-slate-500 mt-2">
              You can now run active ZAP scans against this domain.
            </p>
          </div>
        ) : (
          <div className="flex flex-col h-full gap-4">
            <div>
              <p className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wide">Action Required</p>
              <p className="text-sm text-slate-300 mb-3">Add this meta tag to the <code className="bg-white/10 px-1.5 py-0.5 rounded text-white font-mono">&lt;head&gt;</code> of your homepage:</p>
              
              <div className="relative group">
                <div className="bg-black/40 border border-white/10 rounded-lg p-3 pr-12 text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre custom-scrollbar">
                  {tag}
                </div>
                <button 
                  onClick={copyToClipboard}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md bg-white/10 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20"
                  title="Copy to clipboard"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
            
            <button
              onClick={onVerify}
              disabled={isVerifying}
              className="mt-auto w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isVerifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              {isVerifying ? 'Checking...' : 'Check Verification Now'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
