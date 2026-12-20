import {
  Bell,
  CalendarDays,
  History,
  LayoutGrid,
  Search,
  Settings,
  Star,
  Wrench,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';

const CUSTOMER_NAV = [
  { to: '/customer', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/customer/browse', label: 'Browse services', icon: Wrench },
  { to: '/customer/providers', label: 'Search providers', icon: Search },
  { to: '/customer/bookings', label: 'My bookings', icon: CalendarDays },
  { to: '/customer/history', label: 'Booking history', icon: History },
  { to: '/customer/reviews', label: 'Reviews', icon: Star },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell },
  { to: '/customer/settings', label: 'Profile settings', icon: Settings },
];

export function CustomerLayout({ title, children }) {
  return (
    <DashboardLayout
      title={title}
      navItems={CUSTOMER_NAV}
      notificationRoute="/customer/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
