set local search_path = thermos, pg_catalog;
set local datestyle = 'ISO, DMY';

create table invoices as
select source,row_no,nullif(cells->>0,'') invoice_id,'Gennevilliers'::text branch,nullif(cells->>1,'')::date issued_on,
 nullif(cells->>2,'') customer_id,nullif(cells->>3,'') customer_label,nullif(cells->>4,'') kind,nullif(cells->>5,'') job_ref,
 nullif(cells->>6,'') contract_id,amount(nullif(cells->>7,'')) net,amount(nullif(cells->>8,'')) vat,amount(nullif(cells->>9,'')) gross,
 nullif(cells->>10,'')::date due_on,nullif(cells->>11,'')::date paid_on,nullif(cells->>12,'')::integer reminders
 from records where source='factures_idf_sage'
union all select source,row_no,nullif(cells->>0,''),'Vénissieux',nullif(cells->>1,'')::date,nullif(cells->>2,''),null,
 lower(nullif(cells->>3,'')),nullif(cells->>4,''),null,amount(nullif(cells->>5,'')),amount(nullif(cells->>6,''))-amount(nullif(cells->>5,'')),
 amount(nullif(cells->>6,'')),nullif(cells->>7,'')::date,nullif(cells->>8,'')::date,nullif(cells->>9,'')::integer
 from records where source='factures_lyon_ebp';
alter table invoices add primary key(invoice_id);
create index on invoices(due_on) where paid_on is null;
create table parts_used as select source,row_no,nullif(cells->>0,'') job_ref,nullif(cells->>1,'') part_id,
 amount(nullif(cells->>2,'')) quantity,nullif(cells->>3,'') origin from records where source='pieces_utilisees';
create table warranty_claims as select source,row_no,nullif(cells->>0,'') claim_id,nullif(cells->>1,'') job_ref,
 nullif(cells->>2,'') equipment_id,nullif(cells->>3,'') manufacturer,nullif(cells->>4,'') part_id,nullif(cells->>5,'')::date filed_on,
 amount(nullif(cells->>6,'')) claimed_net,nullif(cells->>7,'') status,amount(nullif(cells->>8,'')) credit_net,nullif(cells->>9,'') author_id
 from records where source='garanties_constructeur';
alter table warranty_claims add primary key(claim_id);
create table warehouse_stock as select source,row_no,nullif(cells->>0,'') part_id,nullif(cells->>1,'')::integer gennevilliers,
 nullif(cells->>2,'')::integer venissieux,nullif(cells->>3,'')::integer reorder_threshold from records where source='stock_magasins';
create table vehicle_stock as select source,row_no,nullif(cells->>0,'') technician_id,nullif(cells->>1,'') part_id,
 nullif(cells->>2,'')::integer quantity,nullif(cells->>3,'')::integer target from records where source='stock_vehicules';
