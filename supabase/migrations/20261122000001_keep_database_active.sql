-- Read a small, stable table every two days to keep the database active.
create extension if not exists pg_cron with schema extensions;

select cron.unschedule(jobid)
from cron.job
where jobname = 'keep-database-active-every-two-days';

select cron.schedule(
  'keep-database-active-every-two-days',
  '0 3 */2 * *',
  'select exists (select 1 from public.tools limit 1);'
);
