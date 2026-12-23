\set ON_ERROR_STOP on
\getenv qa_email MANA_AFTERCARE_EMAIL
\getenv qa_phone MANA_AFTERCARE_PHONE
\getenv qa_password MANA_AFTERCARE_PASSWORD
\getenv qa_run MANA_AFTERCARE_RUN

-- This creates synthetic aftercare records only in the previously established isolated database.
DO $$ BEGIN
  IF current_database() <> 'mana_portal_verify_20261222' THEN
    RAISE EXCEPTION 'Aftercare fixtures require the isolated portal verification database';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM manacommunity.community WHERE id=1 AND name='Portal Test Community A') THEN
    RAISE EXCEPTION 'The synthetic community marker is missing';
  END IF;
END $$;
SET search_path TO manacommunity, public;
BEGIN;
SELECT id AS qa_role_id FROM roles WHERE name='MEMBER' AND community_id=1 ORDER BY id LIMIT 1 \gset
INSERT INTO app_user(full_name,email,phone,password_hash,date_of_birth,gender,role,role_id,
  community_id,role_community_id,kyc_status,is_active,failed_login_attempts,created_at,updated_at,
  notify_email,notify_sms,notify_whatsapp,notify_push)
VALUES ('Local QA Group Buying Aftercare', :'qa_email', :'qa_phone', crypt(:'qa_password',gen_salt('bf',10)),
  DATE '1990-01-01','OTHER','MEMBER',:qa_role_id,1,1,'VERIFIED',true,0,now(),now(),false,false,false,false)
RETURNING id AS qa_user_id \gset
INSERT INTO app_user_roles(user_id,role_id) VALUES (:qa_user_id,:qa_role_id);
INSERT INTO role_permissions(role,role_id,user_id,permission_key)
VALUES ('MEMBER',:qa_role_id,:qa_user_id,'View Group Buying');
INSERT INTO community_module(community_id,module_key,module_label,is_enabled,sort_order,created_at)
SELECT 1,'GROUP_BUYING','Group Buying',true,50,now()
WHERE NOT EXISTS (SELECT 1 FROM community_module WHERE community_id=1 AND module_key='GROUP_BUYING');

INSERT INTO group_buy_deal(community_id,title,category,description,vendor_name,vendor_id,vendor_verified,
  pricing_model,pricing_type,mrp,standard_price,current_price,committed_qty,current_participants,
  target_qty,deal_status,deal_ends_at,created_at,updated_at,created_by,updated_by)
VALUES (1,'LOCAL QA aftercare ' || :'qa_run','Groceries','Synthetic local aftercare test; no real sale or payment.',
  'LOCAL QA synthetic vendor','LOCAL_QA_AFTERCARE',false,'GUARANTEED','QUANTITY',100,100,100,1,1,1,
  'COMPLETED',now()-interval '1 day',now(),now(),:qa_user_id,:qa_user_id)
RETURNING id AS qa_deal_id \gset

-- A completed fixture tests aftercare eligibility. No gateway transaction, commerce order,
-- payment, escrow balance or settlement is created or marked paid.
INSERT INTO group_buy_order(order_number,community_id,user_id,deal_id,deal_title,quantity,unit_price,total_amount,
  status,payment_status,special_notes,created_at,updated_at,created_by,updated_by)
VALUES ('QA-AFTERCARE-' || :'qa_run',1,:qa_user_id,:qa_deal_id,'LOCAL QA aftercare ' || :'qa_run',1,100,100,
  'PICKED_UP','TEST_FIXTURE','LOCAL AFTERCARE QA FIXTURE; NO REAL PAYMENT OR SETTLEMENT',now(),now(),:qa_user_id,:qa_user_id);
COMMIT;
SELECT json_build_object('email',:'qa_email','userId',:qa_user_id,'dealId',:qa_deal_id,
  'orderNumber','QA-AFTERCARE-' || :'qa_run','database',current_database()) AS fixture;
