import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Shield, ShieldAlert, CheckCircle2, Loader2, ChevronDown, ChevronUp } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Verification State
  const [showVerification, setShowVerification] = useState(false);
  const [verifyDomain, setVerifyDomain] = useState('');
  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await axios.post('/api/scans', { url });
      navigate(`/app/scans/${res.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit scan. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGetToken = async () => {
    if (!verifyDomain) return;
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const res = await axios.post('/api/verify', { domain: verifyDomain });
      setVerifyToken(res.data.token);
    } catch (err: any) {
      setVerifyError('Failed to get verification token.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!verifyDomain || !verifyToken) return;
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const res = await axios.post(`/api/verify/${verifyDomain}/check`);
      if (res.data.verified) {
        setVerifySuccess(true);
      } else {
        setVerifyError('Verification tag not found. Make sure it is added to the <head> of your site.');
      }
    } catch (err: any) {
      setVerifyError('Error checking verification status.');
    } finally {
      setIsVerifying(false);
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

      <div className="w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
        <div className="p-8">
          <form onSubmit={handleScanSubmit} className="flex flex-col gap-4">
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
            
            {error && (
              <div className="p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {!verifySuccess && (
              <p className="text-sm text-slate-500 mt-2 px-2 flex items-start gap-2">
                <Shield className="w-4 h-4 mt-0.5 text-amber-500 flex-shrink-0" />
                <span>
                  Without verification, only <strong>passive checks</strong> (Headers, Cookies, SSL, Passive Spidering) will be performed. Active attacks are disabled to prevent unauthorized intrusion.
                </span>
              </p>
            )}
          </form>
        </div>

        {/* Verification Section */}
        <div className="border-t border-slate-100 bg-slate-50">
          <button 
            onClick={() => setShowVerification(!showVerification)}
            className="w-full px-8 py-4 flex items-center justify-between text-slate-700 font-medium hover:bg-slate-100 transition-colors"
          >
            <span>Want a full active scan? Verify ownership</span>
            {showVerification ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
          
          {showVerification && (
            <div className="px-8 pb-8 pt-2 animate-in fade-in slide-in-from-top-2">
              {verifySuccess ? (
                <div className="bg-emerald-50 text-emerald-800 p-6 rounded-xl border border-emerald-200 flex flex-col items-center text-center gap-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                  <h3 className="text-xl font-semibold">Domain Verified!</h3>
                  <p>You can now run full intrusive active scans on <strong>{verifyDomain}</strong>.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Step 1: Enter your domain</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="example.com"
                        value={verifyDomain}
                        onChange={(e) => setVerifyDomain(e.target.value)}
                        className="flex-1 px-4 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                      <button 
                        onClick={handleGetToken}
                        disabled={!verifyDomain || isVerifying}
                        className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 disabled:opacity-50 font-medium"
                      >
                        Get Token
                      </button>
                    </div>
                  </div>

                  {verifyToken && (
                    <div className="animate-in fade-in">
                      <label className="block text-sm font-medium text-slate-700 mb-2">Step 2: Add this meta tag to your site's &lt;head&gt;</label>
                      <code className="block w-full p-4 bg-slate-800 text-green-400 rounded-lg text-sm overflow-x-auto">
                        &lt;meta name="cyberlens-verification" content="{verifyToken}"&gt;
                      </code>

                      <div className="mt-6">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Step 3: Verify</label>
                        <button 
                          onClick={handleCheckVerification}
                          disabled={isVerifying}
                          className="w-full py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors flex justify-center items-center gap-2"
                        >
                          {isVerifying && <Loader2 className="w-4 h-4 animate-spin" />}
                          Check Verification
                        </button>
                      </div>
                    </div>
                  )}

                  {verifyError && (
                    <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
                      {verifyError}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
