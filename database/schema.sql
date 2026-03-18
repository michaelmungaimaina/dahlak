-- ═══════════════════════════════════════════════════════════════════
-- DAHLAK FURNITURE — MySQL Database Schema
-- ═══════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS dahlak_furniture
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dahlak_furniture;

-- ─────────────────────────────────────────────────────────────────
-- USERS (admin accounts)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(60) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,       -- bcrypt hash
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(160),
  role        ENUM('admin','editor') DEFAULT 'admin',
  last_login  DATETIME,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Default admin — password: dahlak2026
INSERT INTO users (username, password, name, email, role) VALUES
  ('admin', '$2b$10$xQZ9k2VJZ3mR7LpN8sWdqOtY6uVbXcAe1j4HfGiKnMwPsRzE0DyiK', 'Administrator', 'admin@dahlakfurniture.co.ke', 'admin');

-- ─────────────────────────────────────────────────────────────────
-- SITE SETTINGS (key/value store for all editable content)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_settings (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(120) NOT NULL UNIQUE,
  setting_val LONGTEXT,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO site_settings (setting_key, setting_val) VALUES
  ('hero_headline',   'Furniture Solutions for Homes, Real Estate Developers & Businesses in Kenya'),
  ('hero_subtext',    'Bulk furniture supply, custom designs, and professional installation for apartments, offices, hotels, and commercial projects.'),
  ('hero_badge',      '⭐ Est. 1991 · Nairobi, Kenya'),
  ('hero_bg_image',   ''),
  ('about_story',     'Dahlak Furniture is a furniture and interior solutions company based in Nairobi, Kenya. Founded with a vision to improve living and working spaces, we specialize in supplying high-quality home and office furniture combining comfort, durability, and modern style. For over three decades, we have been the trusted partner for real estate developers, corporate offices, hotels, restaurants, and homeowners across Kenya.'),
  ('about_mission',   'At Dahlak Furniture, we believe furniture is more than just objects in a room — it defines how people live, work, and relax. Our mission is to provide high-quality, stylish, and affordable furniture while maintaining excellent customer service.'),
  ('about_hero_image',''),
  ('contact_phone',   '+254 700 000 000'),
  ('contact_whatsapp','+254 700 000 000'),
  ('contact_email',   'info@dahlakfurniture.co.ke'),
  ('contact_address', 'Industrial Area, Nairobi, Kenya'),
  ('contact_map_embed',''),
  ('logo_url',        'https://imgur.com/vdJrXvW.png'),
  ('logo_footer_url', 'https://imgur.com/bIE8VnT.png'),
  ('social_facebook', '#'),
  ('social_instagram','#'),
  ('social_twitter',  '#'),
  ('social_linkedin', '#'),
  ('portfolio_banner_image', ''),
  ('why_bg_image', ''),
  ('cta_bg_image', ''),
  ('quote_left_image', ''),
  ('solutions_banner_image', ''),
  ('gtm_id', ''),
  ('ga4_id', ''),
  ('pixel_id', ''),
  ('privacy_policy', 'Your privacy policy content goes here.'),
  ('terms_of_service', 'Your terms of service content goes here.');

-- ─────────────────────────────────────────────────────────────────
-- PORTFOLIO PROJECTS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS portfolio (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  category    ENUM('Residential','Office','Hospitality') NOT NULL DEFAULT 'Residential',
  location    VARCHAR(200),
  units       VARCHAR(100),
  description TEXT,
  image_url   VARCHAR(500),
  sort_order  SMALLINT DEFAULT 0,
  is_active   TINYINT(1) DEFAULT 1,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO portfolio (title, category, location, units, description, image_url, sort_order) VALUES
  ('Kilimani Apartment Complex', 'Residential', 'Kilimani, Nairobi', '48 Units',
   'Complete furnishing of 48 apartments including living rooms, bedrooms, and kitchen cabinetry.',
   'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=700&auto=format&fit=crop&q=80', 1),
  ('Westlands Corporate Hub', 'Office', 'Westlands, Nairobi', '3 Floors',
   'Full office fit-out including workstations, conference rooms, and executive suites.',
   'https://images.unsplash.com/photo-1497366216548-37526070297c?w=700&auto=format&fit=crop&q=80', 2),
  ('Lavington Luxury Villas', 'Residential', 'Lavington, Nairobi', '12 Units',
   'High-end custom furniture for 12 luxury villas with bespoke wardrobes and kitchen cabinets.',
   'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=700&auto=format&fit=crop&q=80', 3),
  ('Upperhill Boutique Hotel', 'Hospitality', 'Upperhill, Nairobi', '60 Rooms',
   'Complete hotel room furnishing including beds, wardrobes, and lounge areas.',
   'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=700&auto=format&fit=crop&q=80', 4),
  ('Karen Business Park', 'Office', 'Karen, Nairobi', '8 Offices',
   'Modern office workstations, reception desks, and conference room furniture.',
   'https://images.unsplash.com/photo-1562664377-709f2c337eb2?w=700&auto=format&fit=crop&q=80', 5),
  ('Airbnb Portfolio – Kileleshwa', 'Hospitality', 'Kileleshwa, Nairobi', '15 Units',
   'Furnished 15 Airbnb units with complete apartment packages for maximum ROI.',
   'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=700&auto=format&fit=crop&q=80', 6);

-- ─────────────────────────────────────────────────────────────────
-- TESTIMONIALS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS testimonials (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(120) NOT NULL,
  client_role VARCHAR(160),
  content     TEXT NOT NULL,
  rating      TINYINT DEFAULT 5,
  avatar_url  VARCHAR(500),
  is_active   TINYINT(1) DEFAULT 1,
  sort_order  SMALLINT DEFAULT 0,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO testimonials (client_name, client_role, content, rating, sort_order) VALUES
  ('James Mwangi', 'Real Estate Developer', 'Dahlak Furniture delivered high-quality furniture for our 48-unit apartment project on time and within budget. Exceptional service from a truly professional team.', 5, 1),
  ('Sarah Odhiambo', 'Interior Designer', 'The custom wardrobes and kitchen cabinets they manufactured exceeded our client''s expectations. Highly recommended for any commercial project.', 5, 2),
  ('David Kariuki', 'Hotel Manager', 'Professional installation, durable materials, and great pricing for bulk orders. Our go-to furniture partner in Nairobi without a doubt.', 5, 3),
  ('Aisha Wanjiku', 'Property Developer', 'We furnished 24 units in Westlands with Dahlak and the quality was outstanding. The team handled logistics seamlessly from production to installation.', 5, 4),
  ('Michael Oduya', 'Airbnb Host', 'Quick turnaround, beautiful designs, and the pricing for bulk orders was very competitive. My Airbnb properties look stunning!', 5, 5);

-- ─────────────────────────────────────────────────────────────────
-- QUOTE REQUESTS (CRM)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quotes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(160) NOT NULL,
  company         VARCHAR(200),
  phone           VARCHAR(30) NOT NULL,
  email           VARCHAR(200) NOT NULL,
  project_type    VARCHAR(100),
  project_size    VARCHAR(100),
  notes           TEXT,
  status          ENUM('New','Contacted','In Progress','Quoted','Won','Lost') DEFAULT 'New',
  admin_notes     TEXT,
  follow_up_sent  TINYINT(1) DEFAULT 0,
  source          VARCHAR(80) DEFAULT 'Website Form',
  utm_source      VARCHAR(100),
  utm_medium      VARCHAR(100),
  utm_campaign    VARCHAR(100),
  utm_content     VARCHAR(100),
  page_referrer   VARCHAR(500),
  ip_address      VARCHAR(45),
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO quotes (name, company, phone, email, project_type, project_size, status, created_at) VALUES
  ('Peter Njoroge',  'Njoroge Developers',  '+254 722 111 222', 'peter@njorogedev.co.ke',  'Apartment project', '10–50 units', 'New',         '2026-03-05 10:00:00'),
  ('Amina Hassan',   'Hassan Properties',   '+254 733 222 333', 'amina@hassanprop.co.ke',  'Office project',    '5–10 units',  'In Progress', '2026-03-06 11:30:00'),
  ('Grace Muthoni',  'Muthoni Hospitality', '+254 744 333 444', 'grace@muthonihospitality.co.ke', 'Hotel project', '50+ units', 'Quoted', '2026-03-07 09:15:00'),
  ('Brian Omondi',   'Omondi Real Estate',  '+254 755 444 555', 'brian@omondiRE.co.ke',    'Apartment project', '50+ units',   'Won',         '2026-03-08 14:20:00');

-- ─────────────────────────────────────────────────────────────────
-- LEADS (separate from quotes — broader CRM)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leads (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(160) NOT NULL,
  phone       VARCHAR(30),
  email       VARCHAR(200),
  interest    VARCHAR(200),
  source      ENUM('WhatsApp','Website','Referral','Walk-in','Social Media','Phone Call','Other') DEFAULT 'Website',
  status      ENUM('New','Contacted','Interested','Converted','Lost') DEFAULT 'New',
  notes       TEXT,
  assigned_to VARCHAR(120),
  follow_up_date DATE,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO leads (name, phone, email, interest, source, status, notes) VALUES
  ('Mary Wanjiku',  '+254 711 100 200', 'mary@example.com', 'Apartment furniture',  'WhatsApp', 'New',        'Interested in 1BR package'),
  ('Tom Otieno',    '+254 722 200 300', 'tom@example.com',  'Office furniture',      'Website',  'Contacted',  'Needs 20 workstations'),
  ('Fatuma Abdi',   '+254 733 300 400', 'fatuma@example.com','Hotel furniture',      'Referral', 'Interested', 'Boutique hotel in Mombasa');

-- ─────────────────────────────────────────────────────────────────
-- SITE VISITS (showroom / site visits tracking)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_visits (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(160) NOT NULL,
  phone       VARCHAR(30),
  visit_type  ENUM('Showroom','Project Site','Home Visit','Office Visit') DEFAULT 'Showroom',
  location    VARCHAR(300),
  visit_date  DATETIME,
  status      ENUM('Scheduled','Completed','Cancelled','No-show') DEFAULT 'Scheduled',
  notes       TEXT,
  linked_quote_id INT UNSIGNED,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (linked_quote_id) REFERENCES quotes(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO site_visits (client_name, phone, visit_type, location, visit_date, status) VALUES
  ('Peter Njoroge', '+254 722 111 222', 'Showroom',      'Industrial Area, Nairobi', '2026-03-20 10:00:00', 'Scheduled'),
  ('Amina Hassan',  '+254 733 222 333', 'Project Site',  'Westlands Office Block',   '2026-03-15 14:00:00', 'Completed'),
  ('Grace Muthoni', '+254 744 333 444', 'Showroom',      'Industrial Area, Nairobi', '2026-03-22 11:00:00', 'Scheduled');

-- ─────────────────────────────────────────────────────────────────
-- PAGE ANALYTICS (server-side hit tracking)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS page_views (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  page_name   VARCHAR(100) NOT NULL,
  page_path   VARCHAR(300),
  session_id  VARCHAR(100),
  ip_address  VARCHAR(45),
  user_agent  VARCHAR(500),
  referrer    VARCHAR(500),
  utm_source  VARCHAR(100),
  utm_medium  VARCHAR(100),
  utm_campaign VARCHAR(100),
  country     VARCHAR(80),
  city        VARCHAR(80),
  viewed_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_page    (page_name),
  INDEX idx_date    (viewed_at),
  INDEX idx_session (session_id)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────────
-- EMAIL LOGS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_logs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  to_email    VARCHAR(200) NOT NULL,
  to_name     VARCHAR(160),
  subject     VARCHAR(300) NOT NULL,
  template    VARCHAR(100),
  status      ENUM('sent','failed','pending') DEFAULT 'pending',
  error_msg   TEXT,
  quote_id    INT UNSIGNED,
  sent_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────────
-- APARTMENT PACKAGES
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS apartment_packages (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  price       VARCHAR(100),
  head_color  VARCHAR(20) DEFAULT '#2D5A3D',
  sort_order  SMALLINT DEFAULT 0,
  is_active   TINYINT(1) DEFAULT 1,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS package_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  package_id  INT UNSIGNED NOT NULL,
  item_name   VARCHAR(200) NOT NULL,
  sort_order  SMALLINT DEFAULT 0,
  FOREIGN KEY (package_id) REFERENCES apartment_packages(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO apartment_packages (name, price, head_color, sort_order) VALUES
  ('Studio Package',      'From KES 85,000',  '#2D5A3D', 1),
  ('1 Bedroom Package',   'From KES 145,000', '#6B3E26', 2),
  ('2 Bedroom Package',   'From KES 220,000', '#2D5A3D', 3);

INSERT INTO package_items (package_id, item_name, sort_order) VALUES
  (1,'Sofa',1),(1,'Coffee Table',2),(1,'Bed Frame',3),(1,'Wardrobe',4),(1,'Dining Table',5),(1,'Curtains',6),
  (2,'Sofa Set',1),(2,'Coffee Table',2),(2,'TV Stand',3),(2,'Bed + Mattress',4),(2,'Wardrobe',5),(2,'Dining Table',6),
  (3,'Full Living Room Set',1),(3,'2 Complete Bedrooms',2),(3,'Dining Area',3),(3,'Curtains & Accessories',4),(3,'TV Stands',5),(3,'Wardrobes × 2',6);

-- ─────────────────────────────────────────────────────────────────
-- SOLUTION ITEMS (office, hotel, custom pill lists)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS solution_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category    ENUM('office','hotel','custom') NOT NULL,
  item_name   VARCHAR(200) NOT NULL,
  sort_order  SMALLINT DEFAULT 0
) ENGINE=InnoDB;

INSERT INTO solution_items (category, item_name, sort_order) VALUES
  ('office','Office Desks',1),('office','Workstations',2),('office','Executive Desks',3),
  ('office','Conference Tables',4),('office','Reception Desks',5),('office','Ergonomic Chairs',6),
  ('office','Boardroom Furniture',7),('office','Storage & Shelving',8),
  ('hotel','Hotel Beds & Headboards',1),('hotel','Wardrobes',2),('hotel','Nightstands',3),
  ('hotel','Lounge Chairs',4),('hotel','Dining Tables',5),('hotel','Reception Furniture',6),
  ('hotel','TV Cabinets',7),('hotel','Luggage Racks',8),
  ('custom','Built-in Wardrobes',1),('custom','Kitchen Cabinets',2),('custom','TV Units',3),
  ('custom','Built-in Storage',4),('custom','Custom Shelving',5),('custom','Bespoke Designs',6),
  ('custom','Vanity Units',7),('custom','Study Desks',8);

-- ─────────────────────────────────────────────────────────────────
-- SESSIONS (for admin authentication)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_sessions (
  id          VARCHAR(128) PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  ip_address  VARCHAR(45),
  user_agent  VARCHAR(500),
  expires_at  DATETIME NOT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
