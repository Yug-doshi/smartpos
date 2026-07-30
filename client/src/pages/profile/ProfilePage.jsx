import { FiBriefcase, FiMail, FiPhone, FiShield } from 'react-icons/fi';

import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { formatRole } from '../../lib/formatters';

export default function ProfilePage() {
  const { user } = useAuth();

  const details = [
    { icon: FiMail, label: 'Email', value: user?.email || '--' },
    { icon: FiPhone, label: 'Phone', value: user?.phone || '--' },
    { icon: FiBriefcase, label: 'Role', value: formatRole(user?.role) || '--' },
    { icon: FiShield, label: 'Status', value: user?.isActive ? 'Active' : 'Inactive' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        subtitle="Your current access profile and account details for Smart Cloud POS."
      />

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="card p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-primary text-2xl font-semibold text-white">
              {(user?.name || 'U')
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-surface-900 dark:text-white">
                {user?.name || 'User'}
              </h2>
              <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
                Signed in to the retail operations workspace
              </p>
              <div className="mt-3">
                <Badge variant="info">{formatRole(user?.role)}</Badge>
              </div>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
            Account details
          </h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {details.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-2xl border border-surface-200 p-4 dark:border-surface-700"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface-100 text-surface-500 dark:bg-surface-800 dark:text-surface-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm text-surface-500 dark:text-surface-400">{label}</p>
                    <p className="font-medium text-surface-900 dark:text-white">{value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
