with mapped as (
select source,row_no from thermos.employees
union all
select source,row_no from thermos.customers
union all
select source,row_no from thermos.contracts
union all
select source,row_no from thermos.equipment
union all
select source,row_no from thermos.parts
union all
select source,row_no from thermos.shifts
union all
select source,row_no from thermos.visits
union all
select source,row_no from thermos.dispatch
union all
select source,row_no from thermos.quotes
union all
select source,row_no from thermos.invoices
union all
select source,row_no from thermos.parts_used
union all
select source,row_no from thermos.warranty_claims
union all
select source,row_no from thermos.warehouse_stock
union all
select source,row_no from thermos.vehicle_stock
union all
select source,row_no from thermos.calls
union all
select source,row_no from thermos.emails
union all
select source,row_no from thermos.team_messages
union all
select source,row_no from thermos.documents
), coverage as (
select source,row_no,count(*) n from mapped group by source,row_no)
select count(*) records, count(*) filter(where n is null) unmapped,
 count(*) filter(where n>1) multiply_mapped from thermos.records left join coverage using(source,row_no);
