import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../api/client';
import { ROLE_HOME } from '../../utils/formatters';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      const from = location.state?.from;
      const roleHome = ROLE_HOME[user.role] || '/';
      if (from && from.startsWith(roleHome)) {
        navigate(from, { replace: true });
      } else {
        navigate(roleHome, { replace: true });
      }
    } catch (err) {
      setServerError(getApiError(err, 'Invalid email or password.'));
    }
  };

  return (
    <PublicLayout hideFooter>
      <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
        <div className="hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-cyanaccent">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure JWT authentication
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight">
              Welcome back to ServeEase.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              Sign in to manage your home service bookings, accept job requests, or oversee marketplace approvals.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-xs text-slate-300 space-y-1.5">
            <p className="font-semibold text-white">Local development seed accounts (dev only):</p>
            <p>Customer: <code className="text-cyanaccent">ananya@serveease.example</code> / Customer@12345</p>
            <p>Provider: <code className="text-cyanaccent">arjun@serveease.example</code> / Provider@12345</p>
            <p>Admin: <code className="text-cyanaccent">admin@serveease.example</code> / Admin@12345</p>
          </div>
        </div>

        <div className="flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">
            <h2 className="text-2xl font-bold text-navy">Sign in to your account</h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Don’t have an account?{' '}
              <Link to="/register" className="font-semibold text-brand hover:underline">
                Create one
              </Link>
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-navy">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="input-field py-3"
                  placeholder="you@example.com"
                />
                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-navy">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                  className="input-field py-3"
                  placeholder="Enter your password"
                />
                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
              </div>

              {serverError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              )}

              <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3 mt-2">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
                  </>
                ) : (
                  <>
                    Sign in <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
