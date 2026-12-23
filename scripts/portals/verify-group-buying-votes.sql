-- Run after the live demand test; requires its synthetic fixture email.
\set ON_ERROR_STOP on
\getenv qa_email MANA_AFTERCARE_EMAIL
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'mana_portal_verify_20261222' THEN
    RAISE EXCEPTION 'Vote checks require the isolated verification database';
  END IF;
END $$;
SELECT set_config('qa.vote_email', :'qa_email', true);
DO $$
DECLARE
  request_id bigint;
  voter_id bigint;
BEGIN
  SELECT d.id, d.created_by_user_id INTO STRICT request_id, voter_id
  FROM manacommunity.group_buy_demand d JOIN manacommunity.app_user u ON u.id=d.created_by_user_id
  WHERE u.email=current_setting('qa.vote_email') AND u.email LIKE 'aftercare-%@portal.test'
    AND d.title LIKE 'LOCAL QA demand %' AND d.status='FULFILLED'
  ORDER BY d.id DESC LIMIT 1;
  IF NOT EXISTS (SELECT 1 FROM manacommunity.group_buy_demand WHERE id=request_id
                 AND upvotes_count=2 AND interested_residents=2 AND legacy_upvotes_count=0) THEN
    RAISE EXCEPTION 'Concurrent/repeat votes changed demand totals';
  END IF;
  IF (SELECT count(*) FROM manacommunity.group_buy_demand_votes WHERE demand_id=request_id) <> 2 THEN
    RAISE EXCEPTION 'Expected exactly two distinct voters';
  END IF;
  BEGIN
    INSERT INTO manacommunity.group_buy_demand_votes(demand_id,user_id) VALUES(request_id,voter_id);
    RAISE EXCEPTION 'Duplicate vote was accepted by the database';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM manacommunity.group_buy_demand d
       WHERE d.upvotes_count <> d.legacy_upvotes_count +
         (SELECT count(*) FROM manacommunity.group_buy_demand_votes v WHERE v.demand_id=d.id)) THEN
    RAISE EXCEPTION 'Vote ledger and totals diverged';
  END IF;
  RAISE NOTICE 'Passed: two distinct voters, counters agree, duplicate rejected by primary key.';
END $$;
ROLLBACK;
