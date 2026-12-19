# Brévane: what stops the company from making a profit

Source: about 85 analysis scripts run on the full data room (export of 1 Dec 2026, covering Dec 2024 to Nov 2026). Script outputs are in `analysis/out/`.
Amounts are € excluding VAT, per year, unless marked otherwise. "Claimed" means what staff said in the Kaoly interviews.
Confidence: **H** = counted directly from the data · **M** = depends on a stated assumption · **L** = rough order of magnitude.

---

## A. Contracts and customer base (recurring revenue that leaks away)

### A1. Contracts that need an explicit renewal expire because nobody sends the offer (H)
- Contracts signed since 2023 end unless the customer signs a renewal offer, which the single contract manager has to send by hand.
- Churn is **about 50% for these contracts against about 8% for auto-renewing ones**. It stays at 47–52% whether the customer chased Brévane 0 times or 6 or more, and with or without complaints. Satisfaction isn't the cause: the offer simply never goes out.
- 223 contracts lapsed, worth €306k of annual contract value; €238k of contract value ended in the last 12 months alone.
- 85–90% of those customers keep calling for repairs out of contract. Brévane's margin on them drops from **€966 to €438 per customer per year**.
- AI daily task: track every expiry date, send the renewal offer at 60 and 30 days, and follow up automatically.

### A2. Customers with repeat breakdowns and no contract are never offered one (H, deduplicated)
- 1,488 Paris customers and 479 Lyon customers had **3 or more breakdowns in the last 12 months with no contract**. Paris ones paid €1,599 each on average.
- **620 Paris customers paid more for repairs than a Confort contract would have cost them.** The field sales rep said, "Those are my best prospects and I don't see them."
- Contracts are profitable: margin is 49% on Essentiel, 48% on Confort and 65% on Premium, with almost no loss-making contracts. Contracts are also invoiced up front, which brings cash in.
- AI daily task: rank these prospects every day and draft a personalised offer that shows the customer what they would have saved.

### A3. Equipment replacements flagged by technicians never become quotes (H)
- 354 preventive-visit reports said "old cabinet, plan a replacement (quote?)". **336 of them got no replacement quote within 90 days** (307 customers).
- At the median replacement quote of €9.2k and 36% acceptance, that is **about €0.5M a year of lost sales** (M).
- AI daily task: read each report as it arrives, turn the flag into a quote request and pre-fill the quote.

### A4. Legally required leak inspections nobody sells, and inspections overdue on contracts (H)
- Machines above 5 t CO2-equivalent need a leak inspection at least once a year, by law.
- **3,789 such machines have no contract** (3,164 in Paris, 625 in Lyon). At €135–145 per inspection that is a €0.5M a year market. A realistic 30% uptake gives about €160k (M).
- 274 machines under contract are overdue for inspection, by a median of 120 days. That is a compliance risk with the regulator, and Brévane committed to doing these.
- Refrigerant charge is missing for 37.6% of Lyon machines against 5.9% in Paris. The quality manager said "a third", which the data confirms.

### A5. Preventive visits promised in contracts are not delivered (H)
- 20–30% of contracts got fewer preventive visits than promised. Those contracts carry about €480k of annual fees across both sites.
- Summer peaks squeeze preventive visits out (July and August: 57–73% of technicians present, 3–4 visits per day).
- 400 preventive visits and leak inspections a year go to the same customer within 45 days on separate trips, instead of being done together.

### A6. Quotes go out slowly, and slow quotes lose deals (H)
- Median time from request to quote is 6 days, **flat for 2 years**. The Sales Director said "2 days before, now a week"; it was never 2 days.
- Acceptance falls with delay: replacement quotes are accepted **50% of the time within 2 days against 30–32% after 10 days**. Smaller quotes follow the same pattern.
- AI daily task: draft standard replacement quotes, which follow a fixed pattern: the appliance, its current equivalent, installation, and removal of the old one.

---

## B. Billing and cash (money already earned and not collected)

### B1. Work done in Lyon that is never invoiced (H)
- **About 8% of billable Lyon jobs are never invoiced**: 708 jobs worth €147k over 2 years, about €70–75k a year. On top of that, parts used but missing from Lyon invoices come to about €55k a year.
- The cause is paper job sheets. They take a median 8 days to be typed in, and invoices go out a median 16 days after the job. Any report not invoiced within 6 weeks is never invoiced, by company rule.
- **Paris shows the fix works.** Before the field app, Paris lost about €230k a year to this. After the app, it is about €27k a year and invoices go out in 2 days. The Lyon app rollout was blocked over €8.4k a year of licences.
- The CEO said "I'm sure we bill everything we do". The data says no.

### B2. Lyon bills contract customers for work their contract covers (H)
- 853 Lyon invoices over 2 years, €128k too much. In the last 12 months: 435 invoices, about €65k. Paris has 237 such invoices.
- This creates disputes and reversals that take finance's time. Overbilled customers did not churn more, so the cost is workload and trust rather than lost customers.
- Root cause: Lyon can't see the contracts, which are managed in Paris.

### B3. Unpaid invoices: small debts are never chased, and the problem is not the chains (H)
- 3,515 invoices got **zero reminders and were paid an average of 50 days late**.
- Paris independents owe €2.45M, with €1.33M overdue and **€527k more than 180 days overdue**. Chains owe only €302k, with nothing past 180 days. The CFO said "the chains are financing us"; the data says it's the independents.
- Lyon has €421k overdue, €188k of it past 180 days.
- One-off cash opportunity: bring in a meaningful share of the €1.9M overdue (M). One collections person covers both sites.
- AI daily task: send reminder sequences on every invoice, whatever its size.

### B4. Manufacturer warranty credits are missed, but the amount is small (H)
- Eligible claims were worth €65k over 2 years; 79 of 281 were claimed. **About €20k a year is missed.** €5.7k is still claimable today, with deadlines in Dec 2026 and Jan 2027.
- Brands with a web portal get claimed (Polarys 50%). Brands that need a PDF form don't (Inoxa 9%, Glacéo 26%).
- The CFO "suspects a lot on the table": it's real but minor.

### B5. Revenue with no customer attached (H)
- 961 Paris invoices worth €623k have no customer reference. 122 customer accounts are duplicates: 64 inside the Paris CRM and 58 Paris copies of Lyon customers.
- This blocks any receivables view by customer, which the court administrator has asked for.

---

## C. Field operations (capacity burned on repeat trips)

### C1. First-visit fix rate is 69%, not 80–90% (H)
- **68.9% of breakdowns are fixed on the first visit**, and 65.9% of urgent (P1) ones. Staff claimed 80% (Ops Director) and 9 in 10 (Paris dispatcher).
- 24.5% fail because a part is missing.
- About **5,700 return visits a year** (4,313 in Paris, 1,392 in Lyon), each taking about 48 minutes of travel plus 57 minutes on site. That is roughly 10,000 technician hours, or about 6 full-time technicians (M).
- Return travel is never billed: about €350k a year of travel fees given away on out-of-contract return visits (M; this is pricing policy, not a billing error).

### C2. The 2019 van kit no longer matches the breakdowns (H)
- Parts from the kit account for only **34% of parts used**. The most-used parts outside the kit are controllers, solenoid valves, pumps and compressors.
- 15 of the 36 kit parts were needed 10 times or fewer in 2 years. That stock is worth €55k across the vans.
- Simulation: a 50-part kit avoids **about 1,600 return visits a year** (41% of missing-part cases). Stock costs about €217k net (more than €10k, so it needs the court administrator's approval), and dropping old parts frees €72k.
- The warehouse answers technicians' Teams questions in a median of **4.5 hours**. There are 672 messages saying "still no X in the van".

### C3. "Lyon is more profitable and has half the return visits" is not supported (H/M)
- Return-visit share is the same at both sites: 22% in Lyon against 21% in Paris.
- Lyon does **1.6 visits per technician-day against 2.2 in Paris**, and earns €66k of service revenue per technician against €104k in Paris.
- Once head-office costs are shared out, payroll is 56.7% of revenue in Lyon against 46.6% in Paris (M).

### C4. Juniors fail 3–4 times more often than seniors, and know-how sits with a few people (H)
- Unresolved rate on the same type of fault: juniors 8–12%, seniors 1–4%.
- 10 seniors handle 30% of the jobs where someone has to come back and rescue a failed repair. 10 technicians have more than 25 years of tenure.
- AI daily task: a repair assistant for juniors, built from 54,000 past repair reports.

### C5. Dispatch is planned by eye (H)
- In the planned week of 1–5 Dec, 14 technicians are double-booked on urgent jobs, while 14–22 working technicians a day have no visit at all. 43 jobs are waiting for parts.

---

## D. Customer service and internal coordination (the workload behind the refused hires)

### D1. "When is the technician coming?" calls (H)
- **About 42% of answered support calls are customers chasing an arrival time**: 28% are tagged that way and 14% more come from customers with an open job. That is about 15,000 calls a year.
- Each one also costs a call back to the dispatcher. Together that is roughly 0.7–1 full-time person (M), which is the support desk hire the court refused.
- AI daily task: send customers a proactive arrival-time text.

### D2. Missed calls (H)
- 13,795 calls were missed over 2 years. On **Mondays from 8 to 10, 32% are missed**, which matches the claim.
- About 850 a year are never followed by any contact or job. At €214 per job that is about €180k of lost repairs (M). Another 69 emails say the customer went to a competitor.
- 491 breakdown emails never became a job.

### D3. Requests are typed again by hand and call reasons go untagged (H)
- 20% of requests come in by email or WhatsApp and are retyped. 4,092 missed calls and many answered ones have no reason recorded.
- The dispatch channel on Teams waits a median 60 minutes for a technician to say they're available.

---

## E. Data and systems (the root of everything above)
- 47% of Lyon job sheets describe the machine in free text instead of using its ID. 2,906 Paris return visits aren't linked to the original visit. Technician initials in Lyon are not unique.
- Six systems hold the data (Sellsy, Sage, EBP, the field app, Aircall, the equipment file), with no shared customer, machine or contract key.
- This is why nobody could see A1–A4, B1–B3 or C2 until now.

---

## Ranking by annual impact (avoiding double counting)

| # | Issue | €/yr (profit) | One-off cash | Conf. |
|---|---|---:|---:|:-:|
| A3 | Replacement flags never quoted | ~€150k margin (on ~€0.5M sales) | | M |
| A2 | Repeat-breakdown customers not offered a contract | €150–300k margin, plus cash up front | ~€300k prepaid | M |
| A1 | Contracts lapsing with no renewal offer | ~€120–150k margin | | H |
| C1/C2 | Return visits and outdated van kit | 1,600 trips ≈ 1.7 full-time technicians freed (~€150k of billable capacity) | −€217k stock | M |
| A4 | Unsold leak inspections, overdue inspections | ~€160k revenue | | M |
| B1 | Lyon work never invoiced or under-invoiced | ~€125k | | H |
| D2 | Missed calls that become lost jobs | ~€100–180k revenue | | M |
| A6 | Slow quotes | part of A3 (higher acceptance) | | M |
| B3 | Unpaid invoices nobody chases | | €0.5–1M+ | M |
| B2 | Lyon overbilling contract customers | ~€65k of disputes (workload) | | H |
| D1 | Arrival-time calls | ~1 full-time person | | M |
| B4 | Missed warranty credits | ~€20k | €5.7k now | H |

Total recurring opportunity is about **€1.0–1.4M a year**, which is in line with the court's ~€1M target.
