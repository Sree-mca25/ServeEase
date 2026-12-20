import {
  AlertTriangle,
  Bell,
  CalendarDays,
  FolderKanban,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/providers', label: 'Providers', icon: Store },
  { to: '/admin/approvals', label: 'Provider approvals', icon: ShieldCheck },
  { to: '/admin/categories', label: 'Service categories', icon: FolderKanban },
  { to: '/admin/services', label: 'Services', icon: Wrench },
  { to: '/admin/bookings', label: 'All bookings', icon: CalendarDays },
  { to: '/admin/complaints', label: 'Complaints', icon: AlertTriangle },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({ title, children }) {
  return (
    <DashboardLayout
      title={title}
      navItems={ADMIN_NAV}
      notificationRoute="/admin/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
