-- جداول مبسّطة تطابق أعمدة Laravel التي يقرؤها Next.js (للاختبار المحلي فقط).
create table users (id bigserial primary key, full_name varchar(255) not null, phone varchar(255) unique not null default '', password varchar(255) not null default '', role varchar(20) not null default 'user', is_active boolean not null default true, show_contact boolean not null default false, registered_ip varchar(45), last_login_ip varchar(45), last_login_at timestamp, session_epoch int not null default 0, created_at timestamp, updated_at timestamp);
create table login_attempts (id bigserial primary key, phone varchar(32) not null, ip varchar(45) not null, succeeded boolean not null, created_at timestamp default now());
create table beneficiaries (
  id bigserial primary key, display_name varchar(255) not null, account_holder varchar(255) not null,
  bank_name varchar(255) not null, account_number varchar(30) not null, iban varchar(24) not null unique,
  target_amount numeric(12,2) not null, target_deadline date not null, recommended_deadline date not null,
  wedding_date date not null, status varchar(20) not null default 'active', approved_at timestamp null, closed_at timestamp null
);
create table transfers (id bigserial primary key, user_id bigint not null, beneficiary_id bigint not null, amount numeric(12,2) not null, transferred_on date, receipt_path varchar(255), receipt_hash varchar(64), bank_reference varchar(64), is_repeated boolean default false, review_state varchar(30) default 'not_reviewed', created_at timestamp default now(), updated_at timestamp);
create table pages (id bigserial primary key, slug varchar(80) unique not null, title varchar(150) not null, seo_description varchar(300), blocks jsonb default '[]', status varchar(20) default 'draft', is_system boolean default false, published_at timestamp, updated_at timestamp default now());
create table page_revisions (id bigserial primary key, page_id bigint not null, blocks jsonb not null, is_baseline boolean default false, created_at timestamp default now());
create table menu_items (id bigserial primary key, location varchar(20) not null, label varchar(40) not null, page_id bigint, url varchar(500), position smallint not null);
create table site_branding (id bigserial primary key, initiative_name varchar(255) not null, logo_light_path varchar(255), logo_dark_path varchar(255), icon_path varchar(255), logo_height int, primary_color_key varchar(255) not null, secondary_color_key varchar(255) not null);

insert into users (full_name, phone) values ('محمد بن علي العتيبي', '+966500000001'), ('سارة أحمد', '+966500000002');
insert into beneficiaries (display_name, account_holder, bank_name, account_number, iban, target_amount, target_deadline, recommended_deadline, wedding_date, status, approved_at) values
 ('أحمد س.', 'أحمد سالم', 'مصرف الراجحي', '608010167519', 'SA0380000000608010167519', 50000, '2027-03-20', '2027-02-20', '2027-05-01', 'active', now()),
 ('خالد م.', 'خالد محمد', 'بنك الأهلي', '1234567890', 'SA4410000012345678901234', 30000, '2027-04-10', '2027-03-10', '2027-06-01', 'closed', now()),
 ('مسودة غير معتمدة', 'س', 'ب', '1', 'SA0000000000000000000001', 1000, '2027-04-10', '2027-03-10', '2027-06-01', 'active', null);
insert into transfers (user_id, beneficiary_id, amount, created_at) values (1, 1, 12500.50, now() - interval '3 hours'), (2, 1, 5000, now() - interval '2 days'), (2, 2, 30000, now() - interval '9 days');
insert into pages (id, slug, title, seo_description, status, is_system, published_at) values
 (1, 'about', 'من نحن', 'تعريف بالمبادرة', 'published', false, now()),
 (2, 'secret-draft', 'مسودة', null, 'draft', false, null);
insert into page_revisions (page_id, blocks) values
 (1, '[{"type":"rich_text","data":{"heading":"من نحن","body":"<p onclick=\"x()\">نحن <strong>مبادرة</strong><script>alert(1)</script></p>"}},{"type":"counters","data":{"metrics":["available","closed","initiators","receipts","total"]}},{"type":"contact","data":{"phone":"0501234567"}},{"type":"mystery","data":{}}]'),
 (2, '[{"type":"divider","data":{}}]');
insert into menu_items (location, label, page_id, url, position) values ('header','الرئيسية',null,'/',1),('header','المبادرات',null,'/beneficiaries',2),('header','من نحن',1,null,3),('header','مسودة',2,null,4),('footer','الرئيسية',null,'/',1);
insert into site_branding (initiative_name, primary_color_key, secondary_color_key, logo_height) values ('مبادرة العجاونة','forest','brass',40);
