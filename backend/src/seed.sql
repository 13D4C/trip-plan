INSERT INTO trip (id,title,destination) VALUES (1,'ทริปปีใหม่ที่ญี่ปุ่น','โอซาก้า · เกียวโต · นารา');
INSERT INTO trip_days VALUES
 (1,'Hotel Forza Osaka Namba','https://www.hotelforza.jp/osakanamba/',false,true,true),
 (2,'Hotel Forza Osaka Namba','https://www.hotelforza.jp/osakanamba/',true,true,true),
 (3,'','',true,true,false);
INSERT INTO activities (day,title,place,start_time,end_time,category,url,link_label) VALUES
 (1,'เดินทางถึงสนามบินคันไซ','Kansai International Airport','08:00','09:30','travel','https://www.google.com/maps/search/?api=1&query=Kansai+International+Airport','แผนที่'),
 (1,'ชิมของอร่อยที่ตลาดคุโรมง','Kuromon Ichiba Market','11:00','12:30','food','https://www.google.com/maps/search/?api=1&query=Kuromon+Ichiba+Market','แผนที่'),
 (1,'เดินเล่นย่านโดทงโบริ','Dotonbori, Osaka','15:00','17:00','sight','https://www.google.com/maps/search/?api=1&query=Dotonbori+Osaka','แผนที่'),
 (2,'ขอพรที่ศาลเจ้าฟูชิมิอินาริ','Fushimi Inari Taisha','08:30','10:30','sight','https://inari.jp/en/','เว็บไซต์'),
 (2,'มื้อกลางวันย่านกิออน','Gion, Kyoto','12:00','13:00','food','https://www.google.com/maps/search/?api=1&query=Gion+Kyoto','แผนที่'),
 (2,'เดินชมวิววัดคิโยมิซุ','Kiyomizu-dera Temple','14:00','16:30','sight','https://www.kiyomizudera.or.jp/en/','เว็บไซต์'),
 (3,'ทักทายกวางที่สวนนารา','Nara Park','09:00','11:00','sight','https://www.google.com/maps/search/?api=1&query=Nara+Park','แผนที่'),
 (3,'ช้อปปิ้งก่อนกลับ','Rinku Premium Outlets','13:00','15:00','shop','https://www.premiumoutlets.co.jp/en/rinku/','เว็บไซต์'),
 (3,'เดินทางกลับกรุงเทพฯ','Kansai International Airport','17:00','21:00','travel','','');
