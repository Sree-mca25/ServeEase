import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, Briefcase, Loader2, User } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../api/client';
import { BENGALURU_AREAS, ROLE_HOME } from '../../utils/formatters';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().trim().min(7, 'Enter a valid phone number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    businessName: z.string().optional(),
    primaryCategory: z.string().optional(),
    experienceYears: z.coerce.number().int().min(0).max(60).optional(),
    serviceArea: z.string().optional(),
    startingPrice: z.coerce.number().positive().optional().or(z.literal('')),
    bio: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'SERVICE_PROVIDER' ? 'SERVICE_PROVIDER' : 'CUSTOMER';
  const [role, setRole] = useState(initialRole);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      experienceYears: 2,
      serviceArea: 'Indiranagar',
      primaryCategory: 'Electrical',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        confirmPassword: values.confirmPassword,
        role,
      };
      if (role === 'SERVICE_PROVIDER') {
        payload.businessName = values.businessName?.trim() || `${values.name}'s Services`;
        payload.primaryCategory = values.primaryCategory || 'Electrical';
        payload.experienceYears = Number(values.experienceYears || 0);
        payload.serviceAreas = values.serviceArea ? [values.serviceArea] : ['Indiranagar'];
        payload.bio = values.bio?.trim() || undefined;
        if (values.startingPrice) payload.startingPrice = Number(values.startingPrice);
      }
      const user = await registerAccount(payload);
      navigate(ROLE_HOME[user.role] || '/', { replace: true });
    } catch (err) {
      setServerError(getApiError(err, 'Could not create account.'));
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="card p-6 sm:p-10">
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">Create your ServeEase account</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand hover:underline">
              Sign in
            </Link>
          </p>

          {/* Role Toggle (Admins cannot self-register) */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('CUSTOMER')}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                role === 'CUSTOMER'
                  ? 'border-brand bg-brand-light text-navy'
                  : 'border-surface-border bg-white text-ink-secondary hover:bg-surface-muted'
              }`}
            >
              <User className={`h-5 w-5 shrink-0 ${role === 'CUSTOMER' ? 'text-brand' : 'text-ink-muted'}`} />
              <div>
                <p className="text-sm font-semibold">Customer</p>
                <p className="text-xs text-ink-secondary">Book home services</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setRole('SERVICE_PROVIDER')}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                role === 'SERVICE_PROVIDER'
                  ? 'border-brand bg-brand-light text-navy'
                  : 'border-surface-border bg-white text-ink-secondary hover:bg-surface-muted'
              }`}
            >
              <Briefcase className={`h-5 w-5 shrink-0 ${role === 'SERVICE_PROVIDER' ? 'text-brand' : 'text-ink-muted'}`} />
              <div>
                <p className="text-sm font-semibold">Service Provider</p>
                <p className="text-xs text-ink-secondary">Offer your skills</p>
              </div>
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">Full name</label>
                <input type="text" {...register('name')} className="input-field" placeholder="Ananya Sharma" />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">Phone number</label>
                <input type="tel" {...register('phone')} className="input-field" placeholder="+91 98450 00000" />
                {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Email address</label>
              <input type="email" {...register('email')} className="input-field" placeholder="you@example.com" />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">Password</label>
                <input type="password" {...register('password')} className="input-field" placeholder="Min. 8 characters" />
                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">Confirm password</label>
                <input type="password" {...register('confirmPassword')} className="input-field" placeholder="Re-enter password" />
                {errors.confirmPassword && <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>}
              </div>
            </div>

            {role === 'SERVICE_PROVIDER' && (
              <div className="mt-4 rounded-2xl border border-surface-border bg-surface-bg p-5 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Provider onboarding details (Admin approval required)
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-navy">Business name</label>
                    <input type="text" {...register('businessName')} className="input-field" placeholder="e.g. Ravi Electricals" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-navy">Primary category</label>
                    <select {...register('primaryCategory')} className="input-field">
                      <option value="Electrical">Electrical</option>
                      <option value="Plumbing">Plumbing</option>
                      <option value="Home Cleaning">Home Cleaning</option>
                      <option value="Appliance Repair">Appliance Repair</option>
                      <option value="Painting">Painting</option>
                      <option value="Garden Care">Garden Care</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-navy">Service area</label>
                    <select {...register('serviceArea')} className="input-field">
                      {BENGALURU_AREAS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-navy">Experience (years)</label>
                    <input type="number" min="0" {...register('experienceYears')} className="input-field" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">Starting price (₹)</label>
                  <input type="number" min="1" {...register('startingPrice')} className="input-field" placeholder="399" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">Short description</label>
                  <textarea rows={3} {...register('bio')} className="input-field" placeholder="Tell customers about your expertise and reliability..." />
                </div>
                <p className="text-xs text-ink-secondary">
                  New provider accounts remain Pending until approved by an administrator.
                </p>
              </div>
            )}

            {serverError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3 mt-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
                </>
              ) : (
                <>
                  Create account <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
