-- Each person's own payment handles, shown to people who owe them. We never move money.
alter table users add column pay_links jsonb not null default '{}';
