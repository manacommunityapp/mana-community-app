\set ON_ERROR_STOP on
\getenv fixture_password MANA_LOCAL_FIXTURE_PASSWORD
-- Synthetic fixtures only. Refuse any database other than the named isolated test database.
DO $$ BEGIN
  IF current_database() <> 'mana_portal_verify_20261222' THEN
    RAISE EXCEPTION 'Portal fixtures must run only in the isolated test database';
  END IF;
END $$;
SET search_path TO manacommunity, public;
BEGIN;
INSERT INTO organizations (id,name,code,tier,active,created_at,updated_at)
VALUES (1,'Portal Test Organization','PORTAL-TEST','STANDARD',true,now(),now()) ON CONFLICT (id) DO NOTHING;
INSERT INTO community (id,name,type,invite_code,organization_id,active,created_at,updated_at)
VALUES (1,'Portal Test Community A','APARTMENT','PORTAL-TEST-A',1,true,now(),now()),
       (2,'Portal Test Community B','APARTMENT','PORTAL-TEST-B',1,true,now(),now()) ON CONFLICT (id) DO NOTHING;
INSERT INTO roles(id,name,community_id) VALUES
 (1,'SUPER_ADMIN',NULL),(2,'COMMUNITY_ADMIN',1),(3,'MEMBER',1),(4,'VENDOR',1),
 (5,'SPORTS_ADMIN',1),(6,'ADMIN',1),(7,'SERVICE_PROVIDER',1),(8,'GUARD',1),(9,'MEMBER',2)
ON CONFLICT (id) DO NOTHING;
INSERT INTO app_user(id,full_name,email,phone,password_hash,date_of_birth,gender,role,role_id,
 community_id,role_community_id,flat_no,kyc_status,is_active,failed_login_attempts,created_at,updated_at,
 notify_email,notify_sms,notify_whatsapp,notify_push)
SELECT id, name, email, phone, crypt(:'fixture_password',gen_salt('bf',10)), DATE '1990-01-01','OTHER',role,role_id,
 community_id,community_id,flat_no,'VERIFIED',true,0,now(),now(),false,false,false,false
FROM (VALUES
 (2,'Portal Test Platform Admin','admin@manacommunity.com','9000000002','SUPER_ADMIN',1,1,'A-002'),
 (1001,'Portal Test Resident','resident@portal.test','9000001001','MEMBER',3,1,'A-101'),
 (1002,'Portal Test Community Admin','community-admin@portal.test','9000001002','COMMUNITY_ADMIN',2,1,'A-102'),
 (1003,'Portal Test Vendor','vendor@portal.test','9000001003','VENDOR',4,1,'A-103'),
 (1004,'Portal Test Sports Admin','sports@portal.test','9000001004','SPORTS_ADMIN',5,1,'A-104'),
 (1005,'Portal Test Healthcare Office','healthcare@portal.test','9000001005','ADMIN',6,1,'A-105'),
 (1006,'Portal Test Provider','provider@portal.test','9000001006','SERVICE_PROVIDER',7,1,'A-106'),
 (1007,'Portal Test Guard','guard@portal.test','9000001007','GUARD',8,1,'A-107'),
 (1008,'Portal Test Other Resident','other-resident@portal.test','9000001008','MEMBER',9,2,'B-101')
) AS fixture(id,name,email,phone,role,role_id,community_id,flat_no)
ON CONFLICT (id) DO NOTHING;
INSERT INTO app_user_roles(user_id,role_id) SELECT id,role_id FROM app_user ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role,role_id,user_id,permission_key)
SELECT u.role,u.role_id,u.id,p.permission FROM app_user u CROSS JOIN LATERAL unnest(CASE u.id
 WHEN 1001 THEN ARRAY['View Marketplace','View Events','Register Event','View Resource Booking','View Feed','View Service Catalog']
 WHEN 1002 THEN ARRAY['View Admin','View Admin Dashboard','View Events','Create Event','Manage Event Registration','View Resource Booking','Manage Resources','Approve Bookings','Manage Tickets','View Finance']
 WHEN 1003 THEN ARRAY['View Vendor Management','View Commerce Products','Manage Commerce Products','View Commerce Inventory','Manage Commerce Inventory','View Commerce Orders','Manage Commerce Orders','View Commerce Settlements','View Commerce Analytics','View Marketplace']
 WHEN 1004 THEN ARRAY['View Sports Main','View Sports Menu','Create/Edit Sports Main']
 WHEN 1005 THEN ARRAY['View Healthcare Admin','Manage Healthcare']
 WHEN 1006 THEN ARRAY['View Service Providers','View Service Catalog','View Service Requests','View Work Orders','Manage Work Orders']
 WHEN 1007 THEN ARRAY['Manage Gate','View Visitors','View Guards','Manage Guards','View Parking','Manage Parking','View Safety']
 WHEN 1008 THEN ARRAY['View Marketplace','View Events','Register Event','View Resource Booking']
 ELSE ARRAY[]::text[] END) AS p(permission)
WHERE NOT EXISTS (SELECT 1 FROM role_permissions existing WHERE existing.user_id=u.id AND existing.permission_key=p.permission);
INSERT INTO community_module(community_id,module_key,module_label,is_enabled,sort_order,created_at)
SELECT c.id,m.key,m.key,true,m.position,now() FROM community c
CROSS JOIN (VALUES ('ADMIN_HUB',1),('COMMUNITY_MGMT',2),('EVENTS',3),('BOOKINGS',4),('HELPDESK',5),
 ('FINANCE_MGMT',6),('MARKETPLACE',7),('SPORTS',8),('HEALTH',9),('HOME_SERVICES',10),
 ('SERVICE_PLATFORM',11),('VISITORS',12),('GUARDS',13),('PARKING',14),('SAFETY',15),('COMMERCE',16),('VENDOR_MANAGEMENT',17)) AS m(key,position)
WHERE NOT EXISTS (SELECT 1 FROM community_module existing WHERE existing.community_id=c.id AND existing.module_key=m.key);
INSERT INTO community_settings(community_id,allowed_payment_gateways,manual_payment_enabled,manual_payment_modes)
SELECT id,ARRAY[]::varchar[],true,ARRAY['CASH']::varchar[] FROM community c
WHERE NOT EXISTS (SELECT 1 FROM community_settings s WHERE s.community_id=c.id);
INSERT INTO market_seller_profiles(id,user_id,community_id,business_name,seller_type,kyc_status,is_active,is_open,created_at,updated_at)
VALUES (1,1003,1,'Portal Test Store','LOCAL_MERCHANT','VERIFIED',true,true,now(),now()) ON CONFLICT (id) DO NOTHING;
INSERT INTO service_provider(id,user_id,community_id,provider_type,business_name,verification_status,created_at,updated_at)
VALUES (1,1006,1,'INDIVIDUAL','Portal Test Provider','VERIFIED',now(),now()) ON CONFLICT (id) DO NOTHING;
INSERT INTO service_domain(id,name,slug,active,community_id,created_at)
VALUES (1,'Portal Test Services','portal-test-services',true,1,now()) ON CONFLICT (id) DO NOTHING;
INSERT INTO service_category(id,domain_id,name,slug,active,created_at)
VALUES (1,1,'Portal Test Maintenance','portal-test-maintenance',true,now()) ON CONFLICT (id) DO NOTHING;
INSERT INTO service_request(id,community_id,category_id,requester_id,assigned_provider_id,title,status,urgency,created_at,updated_at)
SELECT 10000+n,1,1,1001,1,'Portal Test Request '||n,'ASSIGNED','NORMAL',now(),now()
FROM generate_series(1,55) AS n ON CONFLICT (id) DO NOTHING;
INSERT INTO work_order(id,community_id,provider_id,service_request_id,status,provider_signoff,resident_signoff,created_at,updated_at)
SELECT 20000+n,1,1,10000+n,'CREATED',false,false,now(),now()
FROM generate_series(1,55) AS n ON CONFLICT (id) DO NOTHING;
-- A synthetic parcel in each community allows pickup and tenant-denial checks.
INSERT INTO parcel_record(id,community_id,flat_no,resident_user_id,courier_name,tracking_number,
 received_by_guard_id,status,collection_otp,created_at)
VALUES (1,1,'A-101',1001,'Portal Test Courier','PORTAL-PARCEL-A',1007,'AWAITING_PICKUP','654321',now()),
       (2,2,'B-101',1008,'Portal Test Courier','PORTAL-PARCEL-B',1007,'AWAITING_PICKUP','654322',now())
ON CONFLICT (id) DO NOTHING;
DO $$ DECLARE t text; s text; v bigint; BEGIN
 FOREACH t IN ARRAY ARRAY['organizations','community','roles','app_user','role_permissions','community_module','community_settings','market_seller_profiles','service_provider','service_domain','service_category','service_request','work_order','parcel_record'] LOOP
   s:=pg_get_serial_sequence('manacommunity.'||t,'id');
   IF s IS NOT NULL THEN EXECUTE format('SELECT coalesce(max(id),0) FROM manacommunity.%I',t) INTO v;
     PERFORM setval(s,greatest(v,1),v>0);
   END IF;
 END LOOP;
END $$;
COMMIT;
