-- v100: o mesmo aparelho pode receber avisos do professor E do aluno (antes o último a ligar tomava o lugar).
alter table public.push_subscriptions add constraint push_subscriptions_endpoint_kind_key unique (endpoint, owner_kind);
alter table public.push_subscriptions drop constraint push_subscriptions_endpoint_key;
