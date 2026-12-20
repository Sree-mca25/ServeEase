import {
  Bell,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  LayoutGrid,
  Settings,
  Star,
  Wrench,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';

const PROVIDER_NAV = [
  { to: '/provider', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/provider/requests', label: 'Booking requests', icon: ClipboardList },
  { to: '/provider/services', label: 'My services', icon: Wrench },
  { to: '/provider/availability', label: 'Availability', icon: CalendarClock },
  { to: '/provider/active', label: 'Active jobs', icon: Briefcase },
  { to: '/provider/completed', label: 'Completed jobs', icon: CheckCircle2 },
  { to: '/provider/reviews', label: 'Reviews', icon: Star },
  { to: '/provider/notifications', label: 'Notifications', icon: Bell },
  { to: '/provider/settings', label: 'Profile settings', icon: Settings },
];

export function ProviderLayout({ title, children }) {
  return (
    <DashboardLayout
      title={title}
      navItems={PROVIDER_NAV}
      notificationRoute="/provider/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
