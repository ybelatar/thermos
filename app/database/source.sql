create schema thermos;
revoke all on schema thermos from public, anon, authenticated;
create table thermos.sources(
 source text primary key, path text unique not null, sha256 text not null,
 fields text[] not null, expected_rows integer not null, loaded_at timestamptz default now());
create table thermos.records(
 source text references thermos.sources, row_no integer check(row_no>0),
 cells jsonb not null check(jsonb_typeof(cells)='array'), primary key(source,row_no));
alter table thermos.sources enable row level security;
alter table thermos.records enable row level security;
