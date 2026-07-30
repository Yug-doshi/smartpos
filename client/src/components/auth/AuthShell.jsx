import { FiActivity, FiCloudLightning, FiShield, FiTrendingUp } from 'react-icons/fi';

const featureItems = [
  { icon: FiTrendingUp, label: 'Live sales visibility' },
  { icon: FiShield, label: 'Role-based secure access' },
  { icon: FiCloudLightning, label: 'Cloud-ready operations' },
  { icon: FiActivity, label: 'AI-assisted decisions' },
];

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-surface-950 text-white lg:flex">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.35),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.18),transparent_30%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(15,23,42,0.7),rgba(30,41,59,0.92))]" />
          <div className="relative z-10 flex h-full flex-col justify-between px-14 py-12 xl:px-20">
            <div>
              <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary-500 text-white">
                  <FiCloudLightning className="h-5 w-5" />
                </span>
                Smart Cloud POS
              </div>

              <div className="mt-16 max-w-xl">
                <p className="text-sm uppercase tracking-[0.3em] text-primary-200/80">
                  Retail Intelligence
                </p>
                <h1 className="mt-4 text-5xl font-bold leading-tight">
                  One command center for billing, stock, staff, and analytics.
                </h1>
                <p className="mt-6 text-lg leading-8 text-surface-300">
                  Designed for modern retail teams who need fast counters, accurate inventory,
                  GST-ready reporting, and practical AI insights in one workflow.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {featureItems.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                >
                  <Icon className="h-5 w-5 text-primary-200" />
                  <p className="mt-3 text-sm text-surface-200">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14 xl:px-20">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="inline-flex items-center gap-3 rounded-full border border-surface-200 bg-white px-4 py-2 text-sm text-surface-700 shadow-soft dark:border-surface-700 dark:bg-surface-900 dark:text-surface-200">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary-500 text-white">
                  <FiCloudLightning className="h-5 w-5" />
                </span>
                Smart Cloud POS
              </div>
            </div>

            <div className="mb-8">
              <h1 className="text-3xl font-bold text-surface-900 dark:text-white">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-surface-500 dark:text-surface-400">
                {subtitle}
              </p>
            </div>

            <div className="rounded-[28px] border border-surface-200 bg-white p-7 shadow-soft dark:border-surface-700 dark:bg-surface-900">
              {children}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
