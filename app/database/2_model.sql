set local search_path = thermos, pg_catalog;
set local datestyle = 'ISO, DMY';

create table shifts as select source,row_no,nullif(cells->>0,'')::date shift_date,nullif(cells->>1,'') employee_id,
 nullif(cells->>2,'') status,coalesce(nullif(cells->>3,'')='oui',false) on_call from records where source='planning_techniciens';
create index on shifts(shift_date,employee_id);
create table visits as
select source,row_no,nullif(cells->>0,'') job_ref,'Gennevilliers'::text branch,nullif(cells->>1,'')::timestamp requested_at,
 nullif(cells->>2,'') channel,nullif(cells->>3,'') customer_id,null::text customer_label,nullif(cells->>4,'') equipment_id,
 null::text equipment_label,nullif(cells->>5,'') kind,nullif(cells->>6,'') priority,nullif(cells->>7,'') symptom,
 nullif(cells->>8,'') technician_ref,nullif(cells->>8,'') technician_id,nullif(cells->>9,'')::timestamp::date visit_date,
 nullif(cells->>9,'')::timestamp::time visit_time,nullif(cells->>10,'')::integer travel_minutes,nullif(cells->>11,'')::integer onsite_minutes,
 nullif(cells->>12,'') status,nullif(cells->>13,'') outcome,nullif(cells->>14,'') fault_code,nullif(cells->>15,'') notes,nullif(cells->>16,'') report,
 nullif(cells->>17,'') contract_id,case when nullif(cells->>18,'') like 'INT-%' then nullif(cells->>18,'') end parent_job_ref,
 case when nullif(cells->>18,'') like 'DV%' then nullif(cells->>18,'') end origin_quote_ref,
 nullif(cells->>19,'')::integer equipment_count,null::date entered_on from records where source='interventions_idf'
union all select source,row_no,nullif(cells->>0,''),'Vénissieux',nullif(cells->>1,'')::timestamp,lower(nullif(cells->>2,'')),nullif(cells->>3,''),
 nullif(cells->>4,''),null,nullif(cells->>5,''),case nullif(cells->>6,'') when 'DEP' then 'depannage' when 'RETOUR' then 'revisite'
 when 'CTRL FLUIDE' then 'controle_etancheite' when 'PREV' then 'preventive' when 'INSTAL' then 'installation'
 when 'VISITE' then 'visite_devis' else nullif(cells->>6,'') end,nullif(cells->>7,''),nullif(cells->>8,''),nullif(cells->>9,''),null,
 nullif(cells->>10,'')::date,null,null,case when nullif(cells->>11,'') like '%h%' then split_part(nullif(cells->>11,''),'h',1)::int*60+
 split_part(nullif(cells->>11,''),'h',2)::int else nullif(cells->>11,'')::int end,replace(lower(nullif(cells->>12,'')),' ','_'),
 replace(nullif(cells->>13,''),' ','_'),null,nullif(cells->>14,''),null,null,null,null,null,nullif(cells->>15,'')::date
 from records where source='interventions_lyon';
create index on visits(visit_date);
create table dispatch as select source,row_no,nullif(cells->>0,'') plan_id,nullif(cells->>1,'')::date planned_on,
 split_part(nullif(cells->>2,''),'-',1)::time slot_start,split_part(nullif(cells->>2,''),'-',2)::time slot_end,
 nullif(cells->>3,'') branch,nullif(cells->>4,'') customer_id,nullif(cells->>5,'') customer_label,nullif(cells->>6,'') equipment_id,
 nullif(cells->>7,'') kind,nullif(cells->>8,'') priority,nullif(cells->>9,'') technician_id,nullif(cells->>10,'') status,
 nullif(cells->>11,'') part_id,nullif(cells->>12,'') parent_job_ref,nullif(cells->>13,'') notes
 from records where source='interventions_planifiees';
alter table dispatch add primary key(plan_id);
create table quotes as select source,row_no,nullif(cells->>0,'') quote_id,nullif(cells->>1,'') branch,nullif(cells->>2,'') customer_id,
 nullif(cells->>3,'')::date requested_on,nullif(cells->>4,'')::date sent_on,nullif(cells->>5,'') origin,nullif(cells->>6,'') subject,
 amount(nullif(cells->>7,'')) net,nullif(cells->>8,'') status,nullif(cells->>9,'')::date answered_on,nullif(cells->>10,'') author_id,
 nullif(cells->>11,'') job_ref from records where source='devis';
alter table quotes add primary key(quote_id);
