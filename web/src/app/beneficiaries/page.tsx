import type { Metadata } from 'next';
import Link from 'next/link';
import { BeneficiaryItem, focusRing } from '@/components/ui';
import { availableBeneficiaries, beneficiaryCounts, closedBeneficiaries } from '@/lib/data';
import { getBranding } from '@/lib/branding';
import { siteUrl } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding();
  const description = 'قائمة مبادرات دعم الزواج المتاحة والمغلقة، مع نسبة التقدّم والمواعيد بالهجري والميلادي.';

  return {
    title: `المبادرات — ${branding.name}`,
    description,
    alternates: { canonical: `${siteUrl()}/beneficiaries` },
    openGraph: { title: `المبادرات — ${branding.name}`, description, url: `${siteUrl()}/beneficiaries` },
  };
}

export default async function BeneficiariesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const activeTab = tab === 'closed' ? 'closed' : 'available';
  const [counts, beneficiaries] = await Promise.all([
    beneficiaryCounts(),
    activeTab === 'closed' ? closedBeneficiaries() : availableBeneficiaries(),
  ]);

  const tabs = [
    { key: 'available', label: 'المتاحة', href: '/beneficiaries', count: counts.available },
    { key: 'closed', label: 'المغلقة', href: '/beneficiaries?tab=closed', count: counts.closed },
  ] as const;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-ink">المبادرات</h1>

      <nav aria-label="حالة المبادرات" className="mt-6 inline-flex gap-1 rounded-full border border-line bg-surface p-1">
        {tabs.map((item) => {
          const isActive = item.key === activeTab;

          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${focusRing} ${
                isActive ? 'bg-pri text-pri-ink' : 'text-ink hover:text-pri'
              }`}
            >
              {item.label}
              <span dir="ltr" className="text-xs opacity-80">({item.count})</span>
            </Link>
          );
        })}
      </nav>

      <div id="beneficiaries-panel" className="mt-6">
        {beneficiaries.length === 0 ? (
          <p className="rounded-[14px] border border-line bg-surface p-6 text-center text-muted">
            {activeTab === 'closed' ? 'لا توجد مبادرات مغلقة.' : 'لا توجد مبادرات متاحة حاليًا.'}
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {beneficiaries.map((beneficiary) => (
              <BeneficiaryItem key={beneficiary.id} beneficiary={beneficiary} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
