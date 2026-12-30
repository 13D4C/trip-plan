# TripPlan

เว็บวางแผนทริปภาษาไทยสำหรับวันที่ 1–3 มกราคม 2570 ใช้ SolidJS, TypeScript, คอมโพเนนต์แบบ shadcn-solid บน Kobalte และ Tailwind CSS, Rust (Axum) และ PostgreSQL

## เปิดเว็บไซต์

```sh
docker compose up --build -d
```

เปิด [TripPlan](http://localhost:8080) บนคอมพิวเตอร์ หรือเปิด `http://<IP ของคอมพิวเตอร์>:8080` บนมือถือที่ใช้ Wi-Fi เดียวกัน เปลี่ยนพอร์ตได้ด้วยตัวแปร `PORT` และตั้งรหัสผ่านฐานข้อมูลด้วย `POSTGRES_PASSWORD` ก่อนสร้างฐานข้อมูลครั้งแรก

## การใช้งาน

- **แผนการเดินทาง** แสดงตารางทุกวัน เลือกดูเฉพาะวันและพิมพ์ตารางได้ กดชื่อกิจกรรมเพื่อแก้ไข
- **กิจกรรม** ค้นหากิจกรรมตามชื่อหรือสถานที่ เพิ่ม แก้ไข ย้ายวัน และลบกิจกรรมพร้อมยืนยันก่อนลบ ระบบเรียงตามเวลาเริ่ม และแสดงกิจกรรมที่เวลาซ้อนกันเป็นคนละรายการ
- **ลิงก์ของทริป** รวมลิงก์ที่แนบกับกิจกรรม ค้นหาและกรองตามวันได้
- **แก้ไขทริป** เปลี่ยนชื่อทริปและจุดหมายปลายทางได้จากปุ่มบนภาพปก กด **เปลี่ยนรูปปก** เพื่อเลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB ลากรูปในกรอบเพื่อจัดตำแหน่งและกดบันทึก
- **โหมดสว่างและมืด** ใช้ปุ่มรูปพระจันทร์หรือพระอาทิตย์บนแถบเมนู ตัวเลือกจะจำไว้ในเบราว์เซอร์

แอปใช้แผนทริปร่วมกันหนึ่งแผนสำหรับผู้ที่เข้าถึงเว็บไซต์ ผู้ที่เปิดหน้าเว็บจะเห็นการเปลี่ยนแปลงอัตโนมัติผ่าน Server-Sent Events ข้อมูลตัวอย่างทริปญี่ปุ่นจะถูกสร้างเมื่อเริ่มฐานข้อมูลครั้งแรก การเปลี่ยนแปลงเก็บใน PostgreSQL ผ่าน named volume `trip_data`

## พัฒนา Frontend

เปิด Docker Compose ตามข้างต้น จากนั้นรัน

```sh
npm ci
npm run dev
```

Vite ส่งคำขอ `/api` ไปยัง Compose ที่พอร์ต 8080 ส่วน production ใช้ Nginx ให้บริการ frontend และส่งคำขอ API ไปยัง Rust ตรวจ TypeScript และสร้างไฟล์ production ด้วย `npm run build`

<details>
<summary>ภาพประกอบปกทริป</summary>

ภาพ [japan.webp](public/japan.webp) สร้างด้วย ImageGen แบบ built-in โดยใช้พรอมป์ต์นี้

> Use case: illustration-story. Asset type: extra-wide panoramic travel journal web banner, landscape aspect ratio 3:1. A bright polished flat gouache and cut-paper editorial illustration of Japan, a bold vermilion and muted coral red five-storey pagoda on the RIGHT, snowcapped blue Mount Fuji in the middle distance, little sweeping blue hills and pale blue lake, small salmon pink cherry trees, soft pine green tree shapes, and a warm muted orange circular rising sun with a couple of white flat clouds. Clean geometric silhouettes, elegant screen printed vintage Japanese travel poster, softly textured, no outlines. Crisp graphic shapes and confident attractive color palette. Editorial and contemporary, delightful yet composed. Main scene in bottom-right two thirds, open pale cornflower-blue sky across the left, horizon at lower third, landscape softly slopes lower toward the left until the leftmost third is almost entirely pale icy blue open sky. Wide composition, zoomed out, entire large pagoda visible in frame with top margin. No lettering, no border, no words, no text, no logos, no watermark.

</details>
