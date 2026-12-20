import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getApiError } from '../api/client';
import { ROLE_LABELS } from '../utils/formatters';

export function ProfileSettingsView() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const res = await api.patch('/auth/me', values);
      setUser(res.data?.data?.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getApiError(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-navy">Profile settings</h2>
      <p className="mt-1 text-sm text-ink-secondary">Manage your personal contact information.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Full name</label>
            <input type="text" {...register('name', { required: true, minLength: 2 })} className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Phone number</label>
            <input type="tel" {...register('phone')} className="input-field" placeholder="+91 98450 00000" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Email address</label>
            <input type="email" value={user?.email || ''} disabled className="input-field bg-surface-muted text-ink-secondary cursor-not-allowed" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Account role</label>
            <input type="text" value={ROLE_LABELS[user?.role] || user?.role || ''} disabled className="input-field bg-surface-muted text-ink-secondary cursor-not-allowed" />
          </div>
        </div>
        <div className="pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}
