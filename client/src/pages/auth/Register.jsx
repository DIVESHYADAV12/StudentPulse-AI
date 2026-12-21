import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input } from '../../components/ui';
import { BrandMark } from '../../components/common/BrandLogo';
import { Mail, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';

export const Register = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await register(email, fullName, password);
      navigate('/profile');
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas flex items-center justify-center p-4 sm:p-6">
      <Card padding="p-6 sm:p-8" className="max-w-md w-full shadow-premium">
        <div className="text-center mb-7">
          <div className="flex justify-center mb-4">
            <BrandMark size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-ink-primary tracking-tight">
            Create Student Account
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Start your journey toward becoming career-ready
          </p>
        </div>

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
            label="Full Name"
            icon={User}
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
          />

          <Input
            label="University Email"
            icon={Mail}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@university.edu"
          />

          <Input
            label="Password (min. 6 characters)"
            icon={Lock}
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
            {loading ? 'Creating Account...' : 'Get Started Free'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="text-center mt-6 pt-5 border-t border-line text-xs text-ink-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-forest-800 hover:underline">
            Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
};
