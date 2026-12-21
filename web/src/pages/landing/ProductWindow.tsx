import { ChangeValue } from '../../components/ChangeBits';
import { Badge } from '../../components/ui';

/**
 * A high-fidelity, static rendering of the real comparison screen (same components, same
 * sample data), framed as an app window. Decorative: screen readers get one sentence instead.
 */
export function ProductWindow() {
  return (
    <figure className="product-window overflow-hidden rounded-[10px] border border-[#cfd6d2] bg-surface">
      <figcaption className="sr-only">
        The review screen: Cedar Heights version 1 compared with version 2, three changes found, each with quotes from both documents.
      </figcaption>
      <div aria-hidden className="flex h-9 items-center gap-3 border-b border-line bg-[#eef1ef] px-4 text-[12px] text-muted">
        <span className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#d5dbd8]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#d5dbd8]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#d5dbd8]" />
        </span>
        <span className="mx-auto truncate rounded-[4px] bg-surface px-3 py-0.5">Project Change Desk – Alpha</span>
        <span className="hidden w-[54px] sm:block" />
      </div>

      <div aria-hidden className="grid text-[13px] md:grid-cols-[188px_minmax(0,1fr)]">
        <aside className="hidden border-r border-line bg-surface md:block">
          <div className="flex items-center gap-2 border-b border-line px-3.5 py-3">
            <span className="grid h-7 w-7 place-items-center rounded-[4px] bg-[#1f4e79] text-[11px] font-semibold text-white">AL</span>
            <span className="leading-tight">
              <span className="block font-semibold">Alpha</span>
              <span className="block text-[11px] text-muted">Project Change Desk</span>
            </span>
          </div>
          <ul className="space-y-0.5 p-2 text-[12.5px]">
            {[
              ['Overview', 0, false],
              ['Projects', 0, false],
              ['Review queue', 1, true],
              ['Approved changes', 0, false],
              ['Alerts', 2, false],
            ].map(([label, count, active]) => (
              <li
                key={label as string}
                className={`flex items-center justify-between rounded-[4px] px-2.5 py-1.5 ${active ? 'bg-paper font-medium text-ink shadow-[inset_2px_0_0_#1f4e79]' : 'text-muted'}`}
              >
                {label}
                {count ? <span className="rounded-[3px] bg-[#1f4e79] px-1.5 text-[10.5px] font-semibold leading-[17px] text-white">{count}</span> : null}
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 bg-paper p-4 md:p-5">
          <p className="text-[11.5px] text-muted">Projects / Cedar Heights</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <p className="text-[16px] font-semibold">Version 1 to version 2</p>
            <span className="flex gap-1.5">
              <Badge tone="approved">Analysed</Badge>
              <Badge tone="pending">1 awaiting decision</Badge>
            </span>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="space-y-2.5">
              <div className="rounded-[6px] border border-[#1f4e79]/35 bg-surface p-3.5 shadow-[0_0_0_3px_rgba(31,78,121,0.07)]">
                <div className="flex items-start justify-between gap-2">
                  <span>
                    <span className="block font-medium">Entrance facade</span>
                    <ChangeValue oldValue="limestone" newValue="terracotta" />
                  </span>
                  <Badge tone="neutral">Stated in brief</Badge>
                </div>
                <dl className="mt-3 grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[12px]">
                  <dt className="text-muted">Affects</dt>
                  <dd>Design, Marketing, Sales</dd>
                  <dt className="text-muted">Suggested</dt>
                  <dd>Update brochure renders and the sales deck.</dd>
                  <dt className="text-muted">Evidence</dt>
                  <dd>
                    <Badge tone="approved">Found in both versions</Badge>
                  </dd>
                </dl>
                <div className="mt-3 rounded-[4px] border border-line bg-surface px-2.5 py-2 text-[12px] text-muted">Comment for the record (optional)</div>
                <div className="mt-2.5 flex justify-end gap-1.5">
                  <span className="inline-flex h-7 items-center rounded-[4px] border border-rejected/50 px-2.5 text-[12px] font-medium text-rejected">Reject</span>
                  <span className="pw-approve inline-flex h-7 items-center rounded-[4px] bg-approved px-3 text-[12px] font-medium text-white">Approve</span>
                </div>
              </div>
              {[
                ['Clubhouse area', '1,200 sqm', '1,350 sqm'],
                ['Sales gallery opening', '15 March 2027', '22 March 2027'],
              ].map(([f, o, n]) => (
                <div key={f} className="flex items-start justify-between gap-2 rounded-[6px] border border-line bg-surface px-3.5 py-3">
                  <span>
                    <span className="block font-medium">{f}</span>
                    <ChangeValue oldValue={o} newValue={n} />
                  </span>
                  <Badge tone="approved">Approved</Badge>
                </div>
              ))}
            </div>

            <div className="hidden gap-2.5 sm:grid sm:grid-cols-2 lg:grid-cols-1">
              {[
                { label: 'Version 1, approved', quote: 'Entrance facade: limestone.', tone: 'old' },
                { label: 'Version 2, in review', quote: 'Entrance facade: terracotta.', tone: 'new' },
              ].map((d) => (
                <div key={d.label} className="rounded-[6px] border border-line bg-surface">
                  <p className="border-b border-line px-3 py-2 text-[11.5px] font-medium text-muted">{d.label}</p>
                  <p className="px-3 py-2.5 text-[12px] leading-6">
                    Project: Cedar Heights (fictional).{' '}
                    <mark className={d.tone === 'old' ? 'quote-old' : 'quote-new'}>{d.quote}</mark> Clubhouse area: {d.tone === 'old' ? '1,200' : '1,350'} sqm. Sales
                    gallery opening: {d.tone === 'old' ? '15' : '22'} March 2027.
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
