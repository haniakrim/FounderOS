import {
  createBrandDealAction,
  createCampaignAction,
  createContentItemAction,
  createSocialAccountAction,
} from "@/lib/actions";
import {
  listCompanyBrandDeals,
  listCompanyCampaigns,
  listCompanyContentItems,
  listCompanySocialAccounts,
} from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

export default function SocialPage() {
  const session = requireWorkspaceSession("/social");
  const accounts = listCompanySocialAccounts(session);
  const campaigns = listCompanyCampaigns(session);
  const brandDeals = listCompanyBrandDeals(session);
  const contentItems = listCompanyContentItems(session);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/social"
      title="Growth, campaigns & studio"
      subtitle="Social channels, launch campaigns, sponsor deals, Content Lab drafts, and AdPilot creative angles."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="accounts-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="accounts-heading" className="text-lg font-semibold text-text">
            Social accounts
          </h2>
          {accounts.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No channels added" hint="Track your publishing handles below." />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {accounts.map((acc) => (
                <li
                  key={acc.id}
                  className="flex items-center justify-between rounded-md border border-border bg-bg p-3 text-sm"
                >
                  <span className="font-medium text-text">
                    {acc.platform} · <span className="text-muted">{acc.handle}</span>
                  </span>
                  <StatusBadge
                    variant={acc.status === "connected" ? "running" : "neutral"}
                    label={acc.status === "connected" ? "Connected" : "Not configured"}
                  />
                </li>
              ))}
            </ul>
          )}
          <form action={createSocialAccountAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              id="soc-platform"
              name="platform"
              type="text"
              label="Platform"
              required
              placeholder="X / LinkedIn"
            />
            <Input
              id="soc-handle"
              name="handle"
              type="text"
              label="Handle"
              required
              placeholder="@yourcompany"
            />
            <div className="flex items-end">
              <Button type="submit" variant="quiet" size="md" className="w-full">
                Add handle
              </Button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="campaigns-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="campaigns-heading" className="text-lg font-semibold text-text">
            Campaigns & AdPilot angles
          </h2>
          {campaigns.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No campaigns yet" hint="Plan your next launch or ad test below." />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {campaigns.map((cmp) => (
                <li
                  key={cmp.id}
                  className="flex items-center justify-between rounded-md border border-border bg-bg p-3 text-sm"
                >
                  <span className="font-medium text-text">
                    {cmp.name} · <span className="text-muted">{cmp.channel}</span>
                  </span>
                  <StatusBadge variant="running" label={cmp.status} />
                </li>
              ))}
            </ul>
          )}
          <form action={createCampaignAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              id="cmp-name"
              name="name"
              type="text"
              label="Campaign"
              required
              placeholder="Q1 Founder Case Studies"
            />
            <Input
              id="cmp-channel"
              name="channel"
              type="text"
              label="Channel"
              required
              placeholder="Newsletter / Paid"
            />
            <div className="flex items-end">
              <Button type="submit" variant="quiet" size="md" className="w-full">
                Add campaign
              </Button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="brand-deals-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="brand-deals-heading" className="text-lg font-semibold text-text">
            Brand deals & sponsorships
          </h2>
          {brandDeals.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No sponsor deals" hint="Log inbound sponsorships and partner offers." />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {brandDeals.map((bd) => (
                <li
                  key={bd.id}
                  className="flex items-center justify-between rounded-md border border-border bg-bg p-3 text-sm"
                >
                  <span className="font-medium text-text">
                    {bd.brand} ·{" "}
                    <span className="text-accent">
                      ${(bd.valueCents / 100).toLocaleString("en-US")}
                    </span>
                  </span>
                  <StatusBadge variant="pending" label={bd.stage} />
                </li>
              ))}
            </ul>
          )}
          <form action={createBrandDealAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              id="bd-brand"
              name="brand"
              type="text"
              label="Partner brand"
              required
              placeholder="Linearity Studio"
            />
            <Input
              id="bd-value"
              name="valueDollars"
              type="number"
              label="Value (USD)"
              placeholder="2000"
            />
            <div className="flex items-end">
              <Button type="submit" variant="quiet" size="md" className="w-full">
                Add deal
              </Button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="content-lab-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="content-lab-heading" className="text-lg font-semibold text-text">
            Content Lab drafts & scripts
          </h2>
          {contentItems.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No drafts in Content Lab" hint="Stage posts, video scripts, and ad hooks." />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {contentItems.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 rounded-md border border-border bg-bg p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-text">{item.title}</span>
                    <StatusBadge variant="neutral" label={`${item.kind} · ${item.status}`} />
                  </div>
                  {item.body && <p className="text-xs text-muted">{item.body}</p>}
                </li>
              ))}
            </ul>
          )}
          <form action={createContentItemAction} className="mt-4 flex flex-col gap-3">
            <Input
              id="cnt-title"
              name="title"
              type="text"
              label="Draft or ad script title"
              required
              placeholder="Why flat workspace pricing beats 5-seat CRM bundles"
            />
            <Input
              id="cnt-body"
              name="body"
              type="text"
              label="Hook or outline"
              placeholder="Opening hook + 3 proof points"
            />
            <div>
              <Button type="submit" variant="primary" size="md">
                Save draft
              </Button>
            </div>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
