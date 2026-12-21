import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input } from '../../components/ui';
import { BrandMark } from '../../components/common/BrandLogo';
import { Mail, Lock, ArrowRight, AlertCircle, Zap } from 'lucide-react';

export const Login = () => {
  const demoEnabled = import.meta.env.VITE_ENABLE_DEMO_LOGIN !== 'false';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setLoading(true);
    try {
      await login(loginEmail, loginPassword);
      navigate('/dashboard');
    } catch (err) {
      console.error('Login error:', err);
      const msg =
        err.response?.data?.detail ||
        (err.code === 'ERR_NETWORK'
          ? 'Cannot connect to server. Ensure backend is running on port 8005.'
          : 'Failed to login. Please verify your email and password.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  const handleOneClickDemo = () => {
    setEmail('student@university.edu');
    setPassword('password123');
    performLogin('student@university.edu', 'password123');
  };

  return (
    <div className="min-h-screen bg-surface-canvas flex items-center justify-center p-4 sm:p-6">
      <Card padding="p-6 sm:p-8" className="max-w-md w-full shadow-premium">
        <div className="text-center mb-7">
          <div className="flex justify-center mb-4">
            <BrandMark size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-ink-primary tracking-tight">Welcome Back</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Sign in to your Career Readiness command center
          </p>
        </div>

        {/* One-Click Demo Banner */}
        {demoEnabled && (<div className="mb-6 p-4 rounded-control bg-forest-50 border border-forest-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-forest-950 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 fill-forest-700 text-forest-700" aria-hidden="true" /> Demo Account
            </p>
            <p className="text-[11px] text-forest-900 mt-0.5">student@university.edu</p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleOneClickDemo}
            loading={loading}
            className="w-full sm:w-auto"
          >
            {loading ? 'Signing in...' : 'Sign In as Demo'}
          </Button>
        </div>)}

        {error && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-control bg-rose-50 border border-rose-200 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-700 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold text-rose-800 leading-relaxed">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            icon={Mail}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@university.edu"
          />

          <Input
            label="Password"
            icon={Lock}
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
            {loading ? 'Authenticating...' : 'Sign In to StudentPulse'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="text-center mt-6 pt-5 border-t border-line text-xs text-ink-secondary">
          Don&apos;t have an account yet?{' '}
          <Link to="/register" className="font-bold text-forest-800 hover:underline">
            Create account
          </Link>
        </div>
      </Card>
    </div>
  );
};
