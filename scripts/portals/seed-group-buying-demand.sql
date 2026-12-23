\set ON_ERROR_STOP on
\getenv qa_email MANA_AFTERCARE_EMAIL
\getenv qa_phone MANA_AFTERCARE_PHONE
\getenv qa_password MANA_AFTERCARE_PASSWORD
DO $$ BEGIN
  IF current_database() <> 'mana_portal_verify_20261222' THEN
    RAISE EXCEPTION 'Demand fixtures require the isolated portal verification database';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM manacommunity.community WHERE id=1 AND name='Portal Test Community A') THEN
    RAISE EXCEPTION 'The synthetic community marker is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM manacommunity.community WHERE id=2 AND name='Portal Test Community B') THEN
    RAISE EXCEPTION 'The second synthetic community marker is missing';
  END IF;
END $$;
SET search_path TO manacommunity, public;
BEGIN;
INSERT INTO app_user(full_name,email,phone,password_hash,date_of_birth,gender,role,role_id,
  community_id,role_community_id,kyc_status,is_active,failed_login_attempts,created_at,updated_at,
  notify_email,notify_sms,notify_whatsapp,notify_push)
SELECT fixture.name,fixture.email,fixture.phone,crypt(:'qa_password',gen_salt('bf',10)),DATE '1990-01-01',
  'OTHER',fixture.role,r.id,fixture.community_id,fixture.community_id,'VERIFIED',true,0,now(),now(),false,false,false,false
FROM (VALUES
  ('Local QA Demand Resident',:'qa_email',:'qa_phone','MEMBER',1),
  ('Local QA Demand Vendor','vendor-' || :'qa_email','8' || substring(:'qa_phone' from 2),'VENDOR',1),
  ('Local QA Other Resident','other-' || :'qa_email','7' || substring(:'qa_phone' from 2),'MEMBER',2)
) AS fixture(name,email,phone,role,community_id)
JOIN roles r ON r.name=fixture.role AND r.community_id=fixture.community_id;
INSERT INTO app_user_roles(user_id,role_id)
SELECT id,role_id FROM app_user WHERE email IN (:'qa_email','vendor-' || :'qa_email','other-' || :'qa_email');
INSERT INTO role_permissions(role,role_id,user_id,permission_key)
SELECT role,role_id,id,'View Group Buying' FROM app_user WHERE email IN (:'qa_email','vendor-' || :'qa_email','other-' || :'qa_email');
INSERT INTO community_module(community_id,module_key,module_label,is_enabled,sort_order,created_at)
SELECT 1,'GROUP_BUYING','Group Buying',true,50,now()
WHERE NOT EXISTS (SELECT 1 FROM community_module WHERE community_id=1 AND module_key='GROUP_BUYING');
INSERT INTO community_module(community_id,module_key,module_label,is_enabled,sort_order,created_at)
SELECT 2,'GROUP_BUYING','Group Buying',true,50,now()
WHERE NOT EXISTS (SELECT 1 FROM community_module WHERE community_id=2 AND module_key='GROUP_BUYING');
COMMIT;
SELECT json_build_object('email',:'qa_email','vendorEmail','vendor-' || :'qa_email',
  'database',current_database()) AS fixture;
