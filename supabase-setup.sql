-- =========================================================
-- CONFIGURAÇÃO DO SUPABASE PARA O SITE DA LOJA
-- Cole este arquivo inteiro em:
-- Supabase -> SQL Editor -> New query -> Run
-- =========================================================

-- 1. Tabela de produtos
create table if not exists public.produtos (
  id text primary key,
  nome text not null,
  categoria text not null,
  foto text not null default '',
  resumo text not null default '',
  ficha jsonb not null default '[]'::jsonb,
  destaque boolean not null default false,
  criado_em timestamptz not null default now()
);

-- 2. Segurança (RLS): qualquer cliente pode LER; apenas funcionários logados podem CADASTRAR/EDITAR/EXCLUIR
alter table public.produtos enable row level security;

drop policy if exists "Clientes podem ver produtos" on public.produtos;
create policy "Clientes podem ver produtos"
  on public.produtos for select
  to anon, authenticated
  using (true);

drop policy if exists "Funcionarios podem cadastrar produtos" on public.produtos;
create policy "Funcionarios podem cadastrar produtos"
  on public.produtos for insert
  to authenticated
  with check (true);

drop policy if exists "Funcionarios podem editar produtos" on public.produtos;
create policy "Funcionarios podem editar produtos"
  on public.produtos for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Funcionarios podem excluir produtos" on public.produtos;
create policy "Funcionarios podem excluir produtos"
  on public.produtos for delete
  to authenticated
  using (true);

-- 3. Bucket público para fotos dos produtos
insert into storage.buckets (id, name, public)
values ('fotos-produtos', 'fotos-produtos', true)
on conflict (id) do nothing;

drop policy if exists "Publico pode ver fotos dos produtos" on storage.objects;
create policy "Publico pode ver fotos dos produtos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'fotos-produtos');

drop policy if exists "Funcionarios podem enviar fotos" on storage.objects;
create policy "Funcionarios podem enviar fotos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'fotos-produtos');

drop policy if exists "Funcionarios podem atualizar fotos" on storage.objects;
create policy "Funcionarios podem atualizar fotos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'fotos-produtos');

drop policy if exists "Funcionarios podem apagar fotos" on storage.objects;
create policy "Funcionarios podem apagar fotos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'fotos-produtos');
