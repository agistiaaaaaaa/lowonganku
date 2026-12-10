import { LayoutDashboard, LogOut, UserRound, Building2 } from 'lucide-react';
import { Dropdown } from '../ui/Dropdown';
import { Avatar } from '../ui/Avatar';
import { homeFor, useAuth } from '../../features/auth/AuthContext';

export function UserMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const isSeeker = user.role === 'PENCARI';
  return (
    <Dropdown
      label="Menu akun"
      trigger={
        <span className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 transition hover:border-pine-300">
          <Avatar name={user.name ?? user.email} size="sm" />
          <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{user.name ?? user.email}</span>
        </span>
      }
      items={[
        { type: 'label', label: user.name ?? user.email, sublabel: `${isSeeker ? 'Pencari kerja' : 'Perusahaan'} · ${user.email}` },
        { type: 'divider' },
        { type: 'link', label: 'Dashboard', to: homeFor(user.role), icon: <LayoutDashboard className="size-4" /> },
        isSeeker
          ? { type: 'link', label: 'Profil saya', to: '/pencari/profil', icon: <UserRound className="size-4" /> }
          : { type: 'link', label: 'Profil perusahaan', to: '/perusahaan/profil', icon: <Building2 className="size-4" /> },
        { type: 'divider' },
        { type: 'action', label: 'Keluar', onSelect: () => logout('manual'), icon: <LogOut className="size-4" />, danger: true },
      ]}
    />
  );
}
