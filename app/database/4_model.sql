set local search_path = thermos, pg_catalog;
set local datestyle = 'ISO, DMY';

create table calls as select source,row_no,nullif(cells->>0,'')::timestamp called_at,nullif(cells->>1,'') queue,
 nullif(cells->>2,'') caller_number,nullif(cells->>3,'') customer_id,nullif(cells->>4,'')::integer wait_seconds,
 nullif(cells->>5,'')='oui' answered,nullif(cells->>6,'')::integer duration_seconds,nullif(cells->>7,'') agent_id,
 nullif(cells->>8,'') reason,nullif(cells->>9,'') note from records where source='appels_aircall';
create index on calls(called_at);
create table emails as select source,row_no,nullif(cells->>0,'') message_id,nullif(cells->>1,'') thread_id,
 nullif(cells->>2,'') mailbox,nullif(cells->>3,'')::timestamp sent_at,nullif(cells->>4,'') sender,nullif(cells->>5,'') recipient,
 nullif(cells->>6,'') subject,nullif(cells->>7,'') body,array(select jsonb_array_elements_text(cells->8)) attachments
 from records where source='courriels';
alter table emails add primary key(message_id);
create index on emails(thread_id,sent_at);
create table team_messages as select source,row_no,nullif(cells->>0,'') message_id,nullif(cells->>1,'') channel,
 nullif(cells->>2,'')::timestamp sent_at,nullif(cells->>3,'') author_id,nullif(cells->>4,'') body,nullif(cells->>5,'') reply_to
 from records where source='teams';
alter table team_messages add primary key(message_id);
create table documents as select source,row_no,case when source like 'context-en/%' then 'en'
 when source like '%/%' then 'fr' end language,
 case when source like '%entretiens/%' then 'interview' when source like '%documents/%' then 'memo'
 else 'metadata' end category,replace(source,'context-en/','') document_key,nullif(cells->>0,'') body
 from records where source like '%.md' or source='SCHEMA.json';
