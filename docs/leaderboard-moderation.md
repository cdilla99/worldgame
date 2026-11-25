# Leaderboard moderation

Reports require a signed-in account. They are stored in
`earthling_private.leaderboard_reports`; account restrictions are stored in
`earthling_private.leaderboard_blocks`. Both tables have RLS and no grants to
anonymous or authenticated app roles. Reporter identifiers are never included in
the public board. No service credential belongs in the frontend.

The operator must review reports in the Supabase SQL editor using administrator
access. There are no automated removals based on report counts and no automatic
review notifications. Check this queue while public rankings are enabled:

```sql
select id, player_id, nickname, reason, reported_at
from earthling_private.leaderboard_reports
where resolved_at is null
order by reported_at;
```

Review the name and relevant run records before acting. A high score or a report
alone is not proof of cheating. For offensive names, confirm the context; the
automatic name filter is only a small English-language baseline. Keep moderator
notes in the restriction reason, without unnecessary personal information.

To remove public participation for a confirmed abusive account, substitute the
reviewed account UUID and reason, then run this as one transaction:

```sql
begin;
insert into earthling_private.leaderboard_blocks(player_id,reason)
values ('REVIEWED_ACCOUNT_UUID'::uuid,'Confirmed reason')
on conflict(player_id) do update set reason=excluded.reason,blocked_at=clock_timestamp();
delete from public.leaderboard_profiles where player_id='REVIEWED_ACCOUNT_UUID'::uuid;
update earthling_private.leaderboard_reports set resolved_at=clock_timestamp()
where player_id='REVIEWED_ACCOUNT_UUID'::uuid and resolved_at is null;
commit;
```

Deleting participation immediately removes the public ranking projection.
The restriction prevents rejoining under a new nickname. Personal progress is
preserved. Remove a restriction by deleting the reviewed block row; the player
must explicitly rejoin, and old scores do not become public again.

To dismiss an unfounded report, set `resolved_at=clock_timestamp()` for the
reviewed report ID. Do not give ordinary players read or write access to these
tables. Account deletion cascades to associated reports and blocks. Review
resolved-report retention periodically; no scheduled retention job is installed.

Community rankings still accept bounded player-submitted totals. Server-issued
questions and answer validation are required before introducing prizes or
presenting rankings as independently verified competition.
