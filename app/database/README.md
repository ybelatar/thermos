# Thermos company database

The private PostgreSQL schema `thermos` holds the Brévane data-room snapshot. Use the Supabase SQL Editor as the project owner. No browser role has access. The offline prototype still uses its existing local snapshot.

## Working with the data

Use `customers`, `contracts`, `equipment`, `quotes` and `invoices` for customer history. Join by customer_id, never by SIRET. An invoice can have only a recorded customer_label. Amounts are EUR, net excludes VAT, and Lyon VAT is gross less net. For a historical balance use issued_on and paid_on relative to the reporting date.

Use `employees`, `shifts`, `visits` and `dispatch` for service operations. Times are local wall times. Lyon provides visit dates without start times. Planned jobs stay separate from actual visits. Lyon technician and sales initials remain in technician_ref and sales_ref. The technician_candidates view suggests employees by branch, skill level present and initials, without assigning anyone. An origin starting DV is a quote reference.

Use `parts`, `parts_used`, `inventory` (by branch), `warehouse_stock` (original grain), `vehicle_stock` and `warranty_claims` for materials. Calls, emails and team_messages retain their own identifiers or source positions. Email attachments are filenames only. Documents share document_key across translations.

Every imported row has a (source,row_no) key into records. Row numbers start at one after the header. sources.fields gives the ordered keys for records.cells. Keep source records intact for audit. Preserve negative durations, blank references and repeated IDs until review. Never join invoice amounts directly to repeated visits. Use job_matches to check cardinality first.

```sql
select * from thermos.customer_review order by siret;
select * from thermos.job_matches where visit_count <> 1;
select * from thermos.technician_candidates where candidate_count <> 1;
select d.planned_on, d.slot_start, c.name, d.technician_id, s.status, d.notes
from thermos.dispatch d
left join thermos.customers c using (customer_id)
left join thermos.shifts s on s.employee_id=d.technician_id and s.shift_date=d.planned_on
order by 1,2;
```

## Reproduce in an empty schema

1. Apply source.sql once. Run `python3 extract.py /path/to/empty/output` from this folder. Keep the output outside the repository.
2. Execute generated SQL files in numeric order. The manifest (000) is single-use. Subsequent batches are retryable for this same snapshot only.
3. Run verify.sql for the supplied snapshot. Expect 78 files, 321507 rows and null mismatches. It compares ordered JSON arrays using PostgreSQL jsonb text serialization and MD5. File SHA-256 values are recorded separately.
4. Apply 1_model.sql through 6_model.sql in order, each in its own transaction so SET LOCAL applies. Run reconcile.sql. Both exception counts must be zero.

This is a one-time import. Future snapshots need versioned source keys and a refresh plan. Derived audit outputs and frontend assets are outside the data room.
