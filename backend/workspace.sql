-- Read the synthetic Thermos export in one consistent PostgreSQL statement.
with customers as (
 select customer_id id,name,address,city,phone,email,segment,siret,
 case branch when 'Vénissieux' then 'Lyon' else 'Paris' end site
 from thermos.customers
), invoices as (
 select invoice_id id,coalesce(customer_label,'Client à identifier') name,
 case branch when 'Vénissieux' then 'Lyon' else 'Paris' end site,
 customer_id client,issued_on issued,lower(kind) kind,job_ref job,net,gross amount,due_on due,
 coalesce(paid_on::text,'') paid,coalesce(reminders,0) reminders
 from thermos.invoices
), planning as (
 select plan_id id,planned_on date,to_char(slot_start,'HH24:MI')||'-'||to_char(slot_end,'HH24:MI') slot,
 customer_id client,equipment_id asset,kind,priority,technician_id tech,status,d.part_id part,
 parent_job_ref job,notes note,i.quantity stock,
 count(*) over(partition by technician_id,planned_on,slot_start,slot_end) slots
 from thermos.dispatch d left join thermos.inventory i using(part_id,branch)
 order by planned_on,slot_start,priority,plan_id
), equipment as (
 select equipment_id id,customer_id client,category kind,brand,model,serial_number serial,contract_id contract
 from thermos.equipment
), contracts as (
 select contract_id id,customer_id client,plan kind,starts_on date,annual_net amount,status
 from thermos.contracts
), team as (
 select employee_id id,concat_ws(' ',first_name,last_name) name,job_title kind,department,
 case branch when 'Vénissieux' then 'Lyon' else 'Paris' end site,email
 from thermos.employees where left_on is null order by employee_id
), quotes as (
 select quote_id id,customer_id client,requested_on date,subject kind,net amount,status
 from thermos.quotes where status in ('a_envoyer','en_attente') order by requested_on,quote_id
), messages as (
 select message_id id,coalesce(subject,'Sans objet') name,coalesce(sender,'') sender,sent_at::date date,
 coalesce(body,'') note,mailbox box,coalesce(array_to_string(attachments,', '),'') files
 from thermos.emails order by sent_at desc,row_no limit 500
)
select json_build_object(
 'customers',(select json_agg(c) from customers c),
 'invoices',(select json_agg(i) from invoices i),
 'planning',(select json_agg(p) from planning p),
 'equipment',(select json_agg(e) from equipment e),
 'contracts',(select json_agg(c) from contracts c),
 'team',(select json_agg(t) from team t),
 'quotes',(select json_agg(q) from quotes q),
 'messages',(select json_agg(m) from messages m)
) as data
