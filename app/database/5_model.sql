set local search_path = thermos, pg_catalog;
set local datestyle = 'ISO, DMY';

-- A job reference can have zero, one or several visit records.
create table job_references(job_ref text primary key);
insert into job_references select ref from (
 select job_ref ref from visits union select parent_job_ref from visits union select parent_job_ref from dispatch
 union select job_ref from parts_used union select job_ref from warranty_claims union select job_ref from invoices
 union select job_ref from quotes) refs where ref is not null;
