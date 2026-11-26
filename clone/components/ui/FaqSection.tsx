import { ChevronDown } from "lucide-react";

type Faq = { q: string; a: string };

const FAQS: Faq[] = [
  {
    q: "What does it cost to run the AI?",
    a: "You bring your own model keys. Connect your own provider account and they bill you directly — we charge no markup and take no share of your usage.",
  },
  {
    q: "Do I need to be technical to run this?",
    a: "No. You sign up and work point-and-click: pick an agent, describe its job, start it. By default each run proposes its actions in dry-run mode and waits for your approval before anything is sent.",
  },
  {
    q: "Is my data locked in?",
    a: "No. One click gives you a full JSON archive of the entire workspace, and every major table — people, deals, tasks, run history, finance — exports as relational CSV. Your records stay yours.",
  },
  {
    q: "What happens if an agent misfires?",
    a: "It cannot get far. Outbound actions sit behind approval gates, every run carries a step budget and a dollar cap you set, and each step lands in the audit log so you can trace and stop it.",
  },
  {
    q: "Can I self-host?",
    a: "Yes. This app ships as a deployable Node + SQLite server — one process, one database file you own, on any machine that runs Node.",
  },
  {
    q: "Is billing per seat?",
    a: "Never. Plans are flat for the whole workspace — Solo is free, Operator and Studio are one monthly price each — and you can cancel in one click from the Finance page.",
  },
];

export default function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-card"
    >
      <h2 id="faq-heading" className="text-lg font-semibold text-text">
        Questions buyers ask
      </h2>
      <div className="flex flex-col gap-3">
        {FAQS.map((item) => (
          <details
            key={item.q}
            className="group rounded-md border border-border bg-bg"
          >
            <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-text [text-wrap:balance] [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                size={16}
                aria-hidden="true"
                className="shrink-0 text-muted transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="break-words px-4 pb-4 text-sm text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
