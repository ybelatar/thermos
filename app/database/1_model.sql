set local search_path = thermos, pg_catalog;
set local datestyle = 'ISO, DMY';

-- Empty CSV values become NULL only in the operational tables.
create function thermos.amount(t text) returns numeric language sql immutable
set search_path = pg_catalog as $$ select replace(replace(t,' ',''),',','.')::numeric $$;

create table branches(name text primary key, region text unique not null);
insert into branches values ('Gennevilliers','IDF'),('Vénissieux','Lyon');

create table employees as select source,row_no,nullif(cells->>0,'') employee_id,nullif(cells->>1,'') first_name,
 nullif(cells->>2,'') last_name,nullif(cells->>3,'') initials,nullif(cells->>4,'') job_title,nullif(cells->>5,'') department,
 nullif(cells->>6,'') branch,nullif(cells->>7,'') manager_id,nullif(cells->>8,'')::date hired_on,nullif(cells->>9,'')::date left_on,
 nullif(cells->>10,'') contract_type,amount(nullif(cells->>11,'')) workload_pct,nullif(cells->>12,'') skill_level,
 nullif(cells->>13,'') annual_cost_band,nullif(cells->>14,'') email from records where source='salaries';
alter table employees add primary key(employee_id);
create table customers as
select source,row_no,nullif(cells->>0,'') customer_id,'Gennevilliers'::text branch,nullif(cells->>1,'') name,
 nullif(cells->>2,'') brand,nullif(cells->>3,'') segment,nullif(cells->>4,'') address,nullif(cells->>5,'') postcode,nullif(cells->>6,'') city,
 replace(nullif(cells->>7,''),' ','') siret,nullif(cells->>8,'') contact_name,nullif(cells->>9,'') phone,nullif(cells->>10,'') email,
 nullif(cells->>11,'') sales_ref,nullif(cells->>11,'') salesperson_id,nullif(cells->>12,'')::date created_on,
 nullif(cells->>13,'')='actif' active,null::numeric credit_limit from records where source='clients_idf_sellsy'
union all select source,row_no,nullif(cells->>0,''),'Vénissieux',nullif(cells->>1,''),null,nullif(cells->>7,''),nullif(cells->>2,''),
 nullif(cells->>3,''),nullif(cells->>4,''),replace(nullif(cells->>6,''),' ',''),null,nullif(cells->>5,''),null,nullif(cells->>11,''),null,
 nullif(cells->>8,'')::date,nullif(cells->>10,'')='Oui',amount(nullif(cells->>9,'')) from records where source='clients_lyon_ebp';
alter table customers add primary key(customer_id);
create index on customers(siret);
create table contracts as select source,row_no,nullif(cells->>0,'') contract_id,nullif(cells->>1,'') customer_id,
 nullif(cells->>2,'') plan,nullif(cells->>3,'')::date starts_on,nullif(cells->>4,'') renewal_type,amount(nullif(cells->>5,'')) annual_net,
 nullif(cells->>6,'')::integer equipment_count,nullif(cells->>7,'')::date ends_on,nullif(cells->>8,'') status,
 nullif(cells->>9,'')::date renewed_on from records where source='contrats_maintenance';
alter table contracts add primary key(contract_id);
create table equipment as select source,row_no,nullif(cells->>0,'') equipment_id,nullif(cells->>1,'') customer_id,
 nullif(cells->>2,'') branch,nullif(cells->>3,'') category,nullif(cells->>4,'') brand,nullif(cells->>5,'') model,nullif(cells->>6,'') serial_number,
 nullif(cells->>7,'')::date commissioned_on,nullif(cells->>8,'')='oui' sold_by_brevane,nullif(cells->>9,'') refrigerant,
 amount(nullif(cells->>10,'')) charge_kg,nullif(cells->>11,'') contract_id,nullif(cells->>12,'')::date last_leak_check,
 nullif(cells->>13,'') location from records where source='parc_equipements';
alter table equipment add primary key(equipment_id);
create table parts as select source,row_no,nullif(cells->>0,'') part_id,nullif(cells->>1,'') label,nullif(cells->>2,'') family,
 nullif(cells->>3,'') brand,amount(nullif(cells->>4,'')) purchase_net,amount(nullif(cells->>5,'')) sale_net
 from records where source='catalogue_pieces';
alter table parts add primary key(part_id);
