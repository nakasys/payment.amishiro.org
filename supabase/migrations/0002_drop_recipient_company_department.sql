alter table public.recipients
  drop column if exists management_company,
  drop column if exists department;
