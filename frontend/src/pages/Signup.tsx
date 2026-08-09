import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import AuthSplitLayout from '../components/auth/AuthSplitLayout';

const Signup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/auth/signup', { email, password });
      login(response.data.token);
      navigate('/');
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Signup failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout>
      <div className="w-full">
        <h2 className="text-[32px] font-medium text-black mb-10 tracking-tight">Create an account</h2>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-md mb-6 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-gray-700 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-md px-4 py-2.5 text-[15px] text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-300 focus:border-gray-300 transition-colors shadow-sm"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-gray-700 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-md px-4 py-2.5 text-[15px] text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-300 focus:border-gray-300 transition-colors shadow-sm"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-gray-700 mb-1.5">Confirm Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-md px-4 py-2.5 text-[15px] text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-300 focus:border-gray-300 transition-colors shadow-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#ebebeb] text-[#111111] font-medium py-3 rounded-md hover:bg-[#e0e0e0] transition-colors flex items-center justify-center gap-2 mt-2 disabled:opacity-70 mt-6"
          >
            {loading ? 'Signing up...' : 'Sign Up'}
          </button>
        </form>
        
        <div className="mt-12 text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="text-black font-semibold hover:underline">
            Log in
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
};

export default Signup;
