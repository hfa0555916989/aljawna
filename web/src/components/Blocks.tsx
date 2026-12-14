import Link from 'next/link';
import { type Block, METRIC_LABELS, MAX_INITIATIVE_CARDS } from '@/lib/blocks';
import { availableBeneficiaries, beneficiaryCounts, overallStats, recentTransfers } from '@/lib/data';
import { formatMoney, timeAgo } from '@/lib/format';
import { normalizeSaudiPhone } from '@/lib/phone';
import { cleanHtml, isExternal, isSafeLink } from '@/lib/sanitize';
import { uploadUrl } from '@/lib/site';
import { BeneficiaryItem, Section, focusRing, outlineButton } from './ui';

function Heading({ id, text }: { id: string; text?: string }) {
  return text ? <h2 id={id} className="text-xl font-bold text-ink">{text}</h2> : null;
}

function safeHref(url: string | undefined): string | null {
  return url && isSafeLink(url) ? url : null;
}

function ExternalAwareLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return isExternal(href) ? (
    <a href={href} rel="noopener noreferrer" className={className}>{children}</a>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

async function Hero({ block, isMain }: { block: Extract<Block, { type: 'hero' }>; isMain: boolean }) {
  const { data } = block;
  const counts = data.show_counters ? await beneficiaryCounts() : null;
  const buttons = (data.buttons ?? []).filter((button) => safeHref(button.url));
  const Title = isMain ? 'h1' : 'h2';

  return (
    <section className="hero-pattern text-hero-ink">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <Title className={isMain ? 'font-brand text-4xl font-bold sm:text-5xl' : 'font-brand text-3xl font-bold sm:text-4xl'}>{data.title}</Title>
        {data.lead && <p className="mt-4 max-w-2xl text-base leading-8 sm:text-lg">{data.lead}</p>}

        {counts && (
          <>
            <h2 className="sr-only">المبادرات</h2>
            <div className="mt-8 grid max-w-xl grid-cols-2 gap-3 sm:gap-4">
              {([
                ['/beneficiaries', 'available', counts.available, 'مبادرات متاحة'],
                ['/beneficiaries?tab=closed', 'closed', counts.closed, 'مبادرات مغلقة'],
              ] as const).map(([href, key, value, label]) => (
                <Link
                  key={key}
                  href={href}
                  className="flex flex-col rounded-[14px] border border-hero-ink/20 bg-hero-ink/5 p-4 hover:bg-hero-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-ink sm:p-5"
                >
                  <span className="text-4xl font-bold text-brass sm:text-5xl" dir="ltr" data-counter={key}>{value}</span>
                  <span className="mt-1 text-sm font-semibold sm:text-base">{label}</span>
                </Link>
              ))}
            </div>
          </>
        )}

        {buttons.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3">
            {buttons.map((button, index) => (
              <ExternalAwareLink
                key={index}
                href={button.url}
                className={`inline-flex min-h-11 items-center rounded-[10px] px-5 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-ink ${
                  button.style === 'primary' ? 'bg-hero-ink text-hero hover:opacity-90' : 'border border-hero-ink/40 text-hero-ink hover:bg-hero-ink/10'
                }`}
              >
                {button.label}
              </ExternalAwareLink>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

async function Initiatives({ block, blockId }: { block: Extract<Block, { type: 'initiatives' }>; blockId: string }) {
  const { data } = block;
  const heading = data.heading || 'المبادرات';

  if (data.mode === 'latest') {
    const transfers = await recentTransfers();

    return (
      <Section>
        <section aria-labelledby={`${blockId}-heading`} className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <h2 id={`${blockId}-heading`} className="text-xl font-bold text-ink">{heading}</h2>
          {transfers.length === 0 ? (
            <p className="mt-3 text-muted">لا توجد حوالات بعد.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {transfers.map((transfer) => (
                <li key={transfer.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3 text-sm last:border-b-0 last:pb-0">
                  <span className="text-ink">
                    <span className="font-semibold">{transfer.first_name}</span> حوّل{' '}
                    <span className="font-semibold" dir="ltr">{formatMoney(transfer.amount)}</span> لدعم{' '}
                    <span className="font-semibold">{transfer.beneficiary_name}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted">{timeAgo(transfer.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Section>
    );
  }

  const beneficiaries = await availableBeneficiaries(Math.max(1, Math.min(data.limit ?? 3, MAX_INITIATIVE_CARDS)));

  return (
    <Section>
      <section aria-labelledby={`${blockId}-heading`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id={`${blockId}-heading`} className="text-xl font-bold text-ink">{heading}</h2>
          <Link href="/beneficiaries" className={`inline-flex min-h-11 items-center text-sm font-semibold text-pri hover:underline ${focusRing}`}>كل المبادرات</Link>
        </div>
        {beneficiaries.length === 0 ? (
          <p className="mt-4 rounded-[14px] border border-line bg-surface p-6 text-center text-muted">لا توجد مبادرات متاحة حاليًا.</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {beneficiaries.map((beneficiary) => (
              <BeneficiaryItem key={beneficiary.id} beneficiary={beneficiary} headingLevel="h3" showRecommended={false} />
            ))}
          </ul>
        )}
      </section>
    </Section>
  );
}

async function Counters({ block, blockId }: { block: Extract<Block, { type: 'counters' }>; blockId: string }) {
  const [counts, overall] = await Promise.all([beneficiaryCounts(), overallStats()]);
  const values: Record<string, string | number> = {
    available: counts.available,
    closed: counts.closed,
    initiators: overall.initiators,
    receipts: overall.receipts,
    total: formatMoney(overall.total),
  };

  return (
    <Section>
      <section aria-labelledby={block.data.heading ? `${blockId}-heading` : undefined}>
        <Heading id={`${blockId}-heading`} text={block.data.heading} />
        <dl className={`grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 ${block.data.heading ? 'mt-4' : ''}`}>
          {block.data.metrics.filter((metric) => metric in METRIC_LABELS).map((metric) => (
            <div key={metric} className="flex flex-col-reverse rounded-[14px] border border-line bg-surface p-4 sm:p-5">
              <dt className="mt-1 text-sm font-semibold text-muted">{METRIC_LABELS[metric]}</dt>
              <dd className="text-3xl font-bold text-pri sm:text-4xl" dir="ltr" data-metric={metric}>{values[metric]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Section>
  );
}

function Contact({ block, blockId }: { block: Extract<Block, { type: 'contact' }>; blockId: string }) {
  const phone = normalizeSaudiPhone(block.data.phone);
  const telUrl = phone ? `tel:${phone}` : null;
  const whatsappUrl = phone ? `https://wa.me/${phone.replace(/^\+/, '')}` : null;

  return (
    <Section>
      <section aria-labelledby={block.data.heading ? `${blockId}-heading` : undefined} className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
        <Heading id={`${blockId}-heading`} text={block.data.heading} />
        {(telUrl || whatsappUrl) && (
          <div className={`flex flex-wrap gap-3 ${block.data.heading ? 'mt-4' : ''}`}>
            {telUrl && (
              <a href={telUrl} dir="ltr" className={`inline-flex min-h-11 items-center justify-center rounded-[10px] bg-pri px-5 text-base font-semibold text-pri-ink hover:opacity-90 ${focusRing}`}>
                اتصال
              </a>
            )}
            {whatsappUrl && (
              <a href={whatsappUrl} rel="noopener noreferrer" dir="ltr" className={`inline-flex min-h-11 items-center justify-center rounded-[10px] border border-pri px-5 text-base font-semibold text-pri hover:bg-brass-soft ${focusRing}`}>
                واتساب
              </a>
            )}
          </div>
        )}
      </section>
    </Section>
  );
}

export async function BlockRenderer({ blocks, title }: { blocks: Block[]; title?: string }) {
  const firstHero = blocks.findIndex((block) => block.type === 'hero');

  return (
    <div>
      {firstHero === -1 && title && (
        <Section>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        </Section>
      )}

      {blocks.map((block, index) => {
        const blockId = `block-${index}`;

        switch (block.type) {
          case 'hero':
            return <Hero key={index} block={block} isMain={index === firstHero} />;
          case 'initiatives':
            return <Initiatives key={index} block={block} blockId={blockId} />;
          case 'counters':
            return <Counters key={index} block={block} blockId={blockId} />;
          case 'contact':
            return <Contact key={index} block={block} blockId={blockId} />;
          case 'divider':
            return <Section key={index}><hr className="border-line" /></Section>;
          case 'rich_text':
            return (
              <Section key={index}>
                <section aria-labelledby={block.data.heading ? `${blockId}-heading` : undefined} className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
                  {block.data.heading && <h2 id={`${blockId}-heading`} className="mb-4 text-xl font-bold text-ink">{block.data.heading}</h2>}
                  <div className="page-prose" dangerouslySetInnerHTML={{ __html: cleanHtml(typeof block.data.body === 'string' ? block.data.body : '') }} />
                </section>
              </Section>
            );
          case 'image': {
            const path = block.data.path;

            if (!path || !/^[A-Za-z0-9]{40}\.(png|jpg)$/.test(path)) {
              return <Section key={index}>{null}</Section>;
            }

            return (
              <Section key={index}>
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={uploadUrl(path)} alt={block.data.alt} loading="lazy" className="w-full rounded-[14px] border border-line object-cover" />
                  {block.data.caption && <figcaption className="mt-2 text-center text-sm text-muted">{block.data.caption}</figcaption>}
                </figure>
              </Section>
            );
          }
          case 'cards':
            return (
              <Section key={index}>
                <section aria-labelledby={block.data.heading ? `${blockId}-heading` : undefined}>
                  <Heading id={`${blockId}-heading`} text={block.data.heading} />
                  <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${block.data.heading ? 'mt-4' : ''}`}>
                    {block.data.items.map((item, itemIndex) => {
                      const href = safeHref(item.link_url);

                      return (
                        <li key={itemIndex} className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface p-5">
                          <h3 className="text-base font-bold text-ink">{item.title}</h3>
                          {item.body && <p className="text-sm leading-6 text-muted">{item.body}</p>}
                          {href && (
                            <ExternalAwareLink href={href} className={`mt-auto ${outlineButton}`}>
                              {item.link_label || 'المزيد'}
                            </ExternalAwareLink>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </Section>
            );
          case 'steps':
            return (
              <Section key={index}>
                <section aria-labelledby={block.data.heading ? `${blockId}-heading` : undefined}>
                  <Heading id={`${blockId}-heading`} text={block.data.heading} />
                  <ol className={`grid gap-4 sm:grid-cols-3 ${block.data.heading ? 'mt-4' : ''}`}>
                    {block.data.items.map((step, stepIndex) => (
                      <li key={stepIndex} className="rounded-[14px] border border-line bg-surface p-5">
                        <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-full bg-brass-soft text-base font-bold text-ink">{stepIndex + 1}</span>
                        <h3 className="mt-3 text-base font-bold text-ink">{step.title}</h3>
                        {step.body && <p className="mt-1 text-sm leading-6 text-muted">{step.body}</p>}
                      </li>
                    ))}
                  </ol>
                </section>
              </Section>
            );
          case 'faq':
            return (
              <Section key={index}>
                <section aria-labelledby={block.data.heading ? `${blockId}-heading` : undefined} className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
                  {block.data.heading && <h2 id={`${blockId}-heading`} className="mb-2 text-xl font-bold text-ink">{block.data.heading}</h2>}
                  <div className="divide-y divide-line">
                    {block.data.items.map((item, itemIndex) => (
                      <details key={itemIndex} className="group py-1">
                        <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 font-semibold text-ink hover:text-pri ${focusRing}`}>
                          <span>{item.question}</span>
                          <span aria-hidden="true" className="shrink-0 text-xl leading-none text-brass transition-transform group-open:rotate-45">+</span>
                        </summary>
                        <p className="pb-3 text-sm leading-7 text-muted">{item.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              </Section>
            );
        }
      })}
    </div>
  );
}
