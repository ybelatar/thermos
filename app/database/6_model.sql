set local search_path = thermos, pg_catalog;
set local datestyle = 'ISO, DMY';

do $$
declare t text; k record;
begin
 for t in select tablename from pg_tables where schemaname='thermos' loop
  execute format('alter table thermos.%I enable row level security',t);
  if t not in ('sources','records','branches','job_references') then
   execute format('alter table thermos.%I alter source set not null, alter row_no set not null,
    add foreign key(source,row_no) references thermos.records(source,row_no)',t);
   if t in ('visits','shifts','parts_used','warehouse_stock','vehicle_stock','calls','documents') then
    execute format('alter table thermos.%I add primary key(source,row_no)',t);
   else
    execute format('alter table thermos.%I add unique(source,row_no)',t);
   end if;
  end if;
 end loop;
 for k in select table_name,column_name,target from information_schema.columns join
 (values ('branch','branches'),('manager_id','employees'),('employee_id','employees'),
 ('author_id','employees'),('agent_id','employees'),('salesperson_id','employees'),('technician_id','employees'),
 ('customer_id','customers'),('equipment_id','equipment'),('contract_id','contracts'),('part_id','parts'),
 ('job_ref','job_references'),('parent_job_ref','job_references'),('reply_to','team_messages'))
 as links(col,target) on column_name=col where table_schema='thermos' and
 (table_name<>target or col in ('manager_id','reply_to')) loop
  execute format('alter table thermos.%I add foreign key(%I) references thermos.%I',k.table_name,k.column_name,k.target);
  execute format('create index on thermos.%I(%I)',k.table_name,k.column_name);
 end loop;
end $$;

create view job_matches with (security_invoker=true) as
 select j.job_ref,count(v.row_no) visit_count from job_references j left join visits v using(job_ref) group by 1;
create view technician_candidates with (security_invoker=true) as
 select v.source,v.row_no,v.job_ref,v.technician_ref,
 array_agg(e.employee_id order by e.employee_id) filter(where e.employee_id is not null) candidates,
 count(e.employee_id) candidate_count from visits v left join employees e on e.initials=v.technician_ref
 and e.branch=v.branch and e.skill_level is not null where v.source='interventions_lyon' group by v.source,v.row_no;
create view inventory with (security_invoker=true) as
 select part_id,'Gennevilliers'::text branch,gennevilliers quantity,reorder_threshold from warehouse_stock
 union all select part_id,'Vénissieux',venissieux,reorder_threshold from warehouse_stock;
create view customer_review with (security_invoker=true) as
 select siret,array_agg(customer_id order by customer_id) customer_ids from customers
 where siret is not null group by siret having count(*)>1;
revoke all on all tables in schema thermos from public,anon,authenticated;
revoke all on all functions in schema thermos from public,anon,authenticated;
