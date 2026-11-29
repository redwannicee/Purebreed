-- Optional sample products (no images). Safe to run once; delete them later in Admin -> Products.
INSERT OR IGNORE INTO products (id, slug, name_en, name_bn, description_en, description_bn, category, price, discount_price, unit, image_url, stock, is_active, is_featured, is_rnd, created_at, updated_at) VALUES
('demo-turmeric','pure-turmeric-powder','Pure Turmeric Powder','বিশুদ্ধ হলুদ গুঁড়া','Vibrant, aromatic turmeric ground in small batches for everyday cooking.','','spices',220,195,'200g','',32,1,0,0,datetime('now'),datetime('now')),
('demo-chilli','red-chilli-powder','Red Chilli Powder','লাল মরিচ গুঁড়া','Clean heat, rich colour and a fresh chilli aroma.','','spices',240,NULL,'200g','',26,1,0,0,datetime('now'),datetime('now')),
('demo-cumin','roasted-cumin-powder','Roasted Cumin Powder','ভাজা জিরা গুঁড়া','Warm, nutty cumin roasted and ground for finishing and cooking.','','spices',290,NULL,'150g','',18,1,0,0,datetime('now'),datetime('now')),
('demo-mustard-oil','cold-pressed-mustard-oil','Cold-Pressed Mustard Oil','ঘানি ভাঙা সরিষার তেল','Bold, naturally aromatic mustard oil made with careful cold pressing.','','oil',420,395,'500ml','',14,1,0,0,datetime('now'),datetime('now')),
('demo-mango-pickle','homestyle-mango-pickle','Homestyle Mango Pickle','ঘরোয়া আমের আচার','Tangy green mango, warming spices and a familiar homemade finish.','','pickle',330,NULL,'350g','',21,1,0,0,datetime('now'),datetime('now')),
('demo-garlic-paste','fresh-garlic-paste','Fresh Garlic Paste','রসুন বাটা','Convenient, flavourful garlic paste for faster everyday meals.','','paste',180,NULL,'250g','',16,1,0,0,datetime('now'),datetime('now')),
('demo-honey-drink','ginger-honey-drink','Ginger Honey Drink','আদা মধু পানীয়','A bright, comforting blend of ginger and honey.','','drinks',360,NULL,'400ml','',9,1,0,0,datetime('now'),datetime('now')),
('demo-marinade','smoky-bbq-marinade','Smoky BBQ Marinade','স্মোকি বারবিকিউ মেরিনেড','A balanced, savoury marinade for quick grills and roasts.','','marinade',285,NULL,'300g','',0,1,0,0,datetime('now'),datetime('now')),
('demo-rnd-coriander-paste','fresh-coriander-paste-rnd','Fresh Coriander Paste — R&D Batch','ধনেপাতা বাটা — গবেষণা ব্যাচ','A limited small-batch coriander paste developed for bright, fresh everyday cooking.','','paste',210,NULL,'250g','',12,1,0,1,datetime('now'),datetime('now')),
('demo-rnd-chilli-pickle','green-chilli-lime-pickle-rnd','Green Chilli & Lime Pickle — R&D Batch','কাঁচামরিচ ও লেবুর আচার — গবেষণা ব্যাচ','A lively limited-release pickle balancing fresh chilli heat with fragrant lime.','','pickle',295,NULL,'300g','',8,1,0,1,datetime('now'),datetime('now'));

-- Optional demo coupons (need migration 0002). Local testing only.
INSERT OR IGNORE INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, used_count, starts_at, expires_at, is_active, note, created_at, updated_at) VALUES
('demo-coupon-10','WELCOME10','percent',10,500,100,NULL,0,NULL,NULL,1,'demo: 10% off orders over 500, max 100',datetime('now'),datetime('now')),
('demo-coupon-50','TAKA50','fixed',50,0,NULL,3,0,NULL,NULL,1,'demo: flat 50 off, first 3 uses',datetime('now'),datetime('now'));
