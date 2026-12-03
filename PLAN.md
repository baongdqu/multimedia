# 🏫 Kế Hoạch Triển Khai (v3): Game Giả Lập 3D Tham Quan Trường UIT (Tích hợp UIT-iMap 3D)

## 1. Mục tiêu Dự án & Chiến lược Asset (Hybrid 3D Strategy)
Xây dựng ứng dụng Web 3D tương tác mô phỏng toàn bộ khuôn viên **Trường Đại học Công nghệ Thông tin (UIT - ĐHQG TP.HCM)** mượt mà ở 60fps trên trình duyệt.

> [!IMPORTANT]
> **Nguồn Asset 3D Chính thức (Fresh GitHub Clone):**
> - Toàn bộ model 3D khuôn viên được tải mới trực tiếp từ repository `https://github.com/UIT-iMap/uit-imap-model-design` vào thư mục gốc mới: `models/uit-imap-model-design/` (gồm `map.obj`, `map.mtl`, `map/uit_logo...`, `map.skp`, `map.blend1`).
> - **Lưu ý phạm vi thư mục:** Chỉ sử dụng nguồn model mới tải tại `models/uit-imap-model-design/` (không sử dụng hai thư mục cũ `uit-references/uit-imap-model-design` và `uit-3d-campus/public/models`).
> - **Lớp Bổ sung & Tương tác Procedural (Interactive & Polish Layer):** Nhân vật sinh viên, NPC hướng dẫn viên, Info Hotspots phát sáng, cây xanh/đèn đường (`InstancedMesh`), và âm thanh (Web Audio API) được dựng dạng module độc lập để dễ tùy biến và mở rộng về sau.

---

## 2. Kiến trúc Hệ thống & Tech Stack
- **Core Framework:** React 18 + TypeScript + Vite
- **3D Engine:** Three.js + `@react-three/fiber` (R3F) + `@react-three/drei` (`OBJLoader`, `MTLLoader`, hoặc `useGLTF` nếu convert tối ưu sang `.glb`)
- **Physics & Colliders:** `@react-three/rapier`
  - Nhân vật: `<RigidBody type="dynamic" lockRotations>` + `<CapsuleCollider>`
  - Model UIT-iMap: `<RigidBody type="fixed" colliders="trimesh">` (kết hợp Cuboid Colliders đơn giản hóa tại các khu vực mặt đất/tường chính nếu cần để tối ưu FPS).
- **State Management:** `zustand` (quản lý Camera Mode, tọa độ Fast Travel, hộp thoại NPC/Hotspot, Thời gian/Thời tiết, Âm thanh, và trạng thái loading model 3D).
- **UI / HUD:** Tailwind CSS + `lucide-react` (Màn hình Loading, Minimap 2D, Menu Fast Travel, Hộp thoại NPC, Control Panel).

---

## 3. Sơ đồ Tỷ lệ, Chuẩn hóa Tọa độ & Bố cục Khuôn viên UIT
Quy ước đơn vị: `1 unit = 1 mét` (Mặt đất `y = 0`, hướng Bắc `-Z`, hướng Nam `+Z`, hướng Đông `+X`, hướng Tây `-X`).
Kích thước khuôn viên tổng thể: `~180m x 160m`.

1. **Tự động Căn chỉnh (Auto-Normalize & Grounding) cho `models/uit-imap-model-design/map.obj`:**
   - Dùng `THREE.Box3().setFromObject(obj)` để tính bounding box thực tế của `map.obj`.
   - Căn tâm X/Z về `(0, 0)`, đặt đáy mô hình (`min.y`) khớp chính xác mặt đất `y = 0`, và scale về kích thước khuôn viên chuẩn (`~180m × 160m`) sao cho chiều cao nhân vật (`~1.7m`) khớp tỷ lệ thực tế với cửa ra vào và các tầng lầu.
2. **Tối ưu Vật liệu & Bóng đổ (Material & Shadow Pass):**
   - Duyệt `obj.traverse()` để bật `castShadow = true`, `receiveShadow = true`, chuẩn hóa `roughness`/`metalness` và xử lý double-sided nếu cần cho tường mỏng xuất từ SketchUp.
   - Hỗ trợ phát sáng (`emissive`) cho cửa sổ kính khi chuyển sang chế độ **Ban đêm (Night)**.
3. **Các khu vực mốc chính cần hiệu chỉnh tọa độ khớp với model UIT-iMap:**

| Khu vực / Công trình | Tọa độ tham chiếu (x, z) | Kích thước ước tính (W × D × H) | Đặc điểm nhận diện |
| :--- | :--- | :--- | :--- |
| Cổng chính UIT | `(0, 65)` | `18m × 4m × 7m` | Cổng chào màu xanh dương đặc trưng UIT, bảng tên trường, chốt bảo vệ |
| Quảng trường & Sân trước | `(0, 35)` | `40m × 35m` | Đường trục chính lát gạch, bồn hoa trung tâm, cột cờ |
| Tòa nhà A (Hành chính) | `(0, 5)` | `44m × 16m × 18m` | Tòa trung tâm 4–5 tầng, sảnh chính mở rộng, logo UIT trên mái |
| Tòa nhà B (Giảng đường) | `(-42, -10)` | `36m × 14m × 18m` | Khối giảng đường cánh trái, hành lang nhiều tầng, cầu nối sang tòa A |
| Tòa nhà C (Thực hành / Lab) | `(42, -10)` | `36m × 14m × 18m` | Khối phòng máy cánh phải, hệ thống cửa sổ kính xanh đặc trưng |
| Tòa nhà E (Hội trường & Thư viện) | `(0, -45)` | `48m × 22m × 22m` | Tòa nhà hiện đại cao tầng phía sau, sảnh rộng, mặt kính lớn |
| Sân thể thao (Bóng chuyền / Bóng rổ) | `(-48, 35)` | `32m × 22m` | Sân kẻ vạch màu xanh/đỏ, trụ bóng rổ, hàng rào lưới |
| Bãi giữ xe Sinh viên | `(48, 38)` | `34m × 24m` | Mái che tôn xanh/xám, hàng cột thép và các khối xe |

---

## 4. Lưu ý Kỹ thuật Cốt lõi (Key Engineering Decisions)
- **Loading UX cho Model UIT-iMap:**
  - Dùng `<Suspense>` + màn hình Loading (`LoadingScreen.tsx`) hiển thị tiến trình tải `map.obj` / `map.mtl` và texture từ `models/uit-imap-model-design/`.
  - *(Tùy chọn tối ưu sau)*: Có thể convert `map.obj` + `map.mtl` sang `.glb` nén Draco để giảm dung lượng tải.
- **Rapier Physics & Chống rung Camera (Anti-Jitter):**
  - Nhân vật sử dụng `<RigidBody type="dynamic" lockRotations>` kết hợp `<CapsuleCollider>` với vận tốc tuyến tính (`setLinvel`) cập nhật trong `useFrame`.
  - Camera Third-Person theo dõi `rigidBody.translation()` qua nội suy mượt (`1 - Math.exp(-speed * delta)`).
- **Cơ chế Fast Travel an toàn:**
  - Store phát tín hiệu `teleportTarget: [x, y, z]`.
  - `Player.tsx` gọi `rigidBody.setTranslation({ x, y: y + 1.5, z }, true)` kèm `rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true)` để tránh bị physics kéo ngược hoặc rơi xuyên sàn `trimesh`.
- **Điều khiển:**
  - PC First: `WASD` / mũi tên di chuyển, `Shift` chạy, `Space` nhảy, `E` tương tác NPC/Hotspot, `V` đổi Camera (Third-Person ↔ Flycam Orbit), chuột xoay góc nhìn.
  - Mobile Ready: Cụm nút điều hướng cảm ứng (`MobileControls.tsx`) tự hiển thị trên màn hình nhỏ/cảm ứng.

---

## 5. Lộ trình Triển khai Theo Giai đoạn (Phased Roadmap)
1. **Giai đoạn 1: Khởi tạo, Tích hợp Model UIT-iMap & Khung MVP**
   - Thiết lập cấu trúc Vite + React + TypeScript + R3F + Rapier + Zustand + Tailwind.
   - Xây dựng `UitImapModel.tsx` nạp trực tiếp từ nguồn mới `models/uit-imap-model-design/` (`map.obj`, `map.mtl`, texture đi kèm), tự động căn scale/grounding, bật bóng đổ và gắn `<RigidBody type="fixed" colliders="trimesh">`.
   - Xây dựng `Player.tsx` + `CameraRig.tsx` + `LoadingScreen.tsx`.
2. **Giai đoạn 2: Hiệu chỉnh Khuôn viên, Cảnh quan & Colliders**
   - Hiệu chỉnh tọa độ 8 khu vực mốc khớp 100% với model `UIT-iMap`.
   - Bổ sung cảnh quan (`PropsInstanced.tsx`: cây xanh, đèn đường, ghế đá bằng `InstancedMesh`).
   - Tinh chỉnh colliders đảm bảo nhân vật di chuyển mượt, không kẹt hay xuyên tường.
3. **Giai đoạn 3: Tính năng Tương tác & HUD**
   - **Minimap 2D & Fast Travel (`Minimap.tsx`):** Bản đồ thu nhỏ khớp tọa độ `(x, z)` thực tế, mũi tên hướng nhân vật real-time, nút Fast Travel đến 8 khu vực.
   - **Info Hotspots (`Hotspot.tsx`):** Điểm đánh dấu 3D phát sáng trước từng khu vực; lại gần hoặc click để xem thông tin chi tiết.
   - **NPC Hướng dẫn viên (`NPC.tsx` & `DialogueBox.tsx`):** Đặt NPC tại Cổng, Sảnh A, Sảnh E, Sân thể thao; nhấn `E` để trò chuyện.
4. **Giai đoạn 4: Môi trường, Âm thanh, Mobile & Tối ưu**
   - **Thời gian / Thời tiết (`Environment.tsx`):** Chuyển đổi Ngày / Hoàng hôn / Đêm (mặt trời, bầu trời, sương mù, bật đèn ban đêm).
   - **Âm thanh Procedural (`useAudio.ts`):** Web Audio API tạo nhạc nền (có Mute/Unmute) + tiếng bước chân theo tốc độ di chuyển.
   - **Mobile Controls (`MobileControls.tsx`):** Virtual D-Pad & nút tương tác cảm ứng.

---

## 6. Cấu trúc Thư mục Đề xuất
```text
project-root/
├── models/
│   └── uit-imap-model-design/       # Nguồn model 3D clone mới từ GitHub UIT-iMap/uit-imap-model-design
│       ├── map.obj
│       ├── map.mtl
│       └── map/                     # Textures đi kèm (uit_logo...)
└── src/
    ├── components/
    │   ├── canvas/
    │   │   ├── Campus/
    │   │   │   ├── UitImapModel.tsx     # Loader + Auto-scale + Trimesh Collider cho UIT-iMap
    │   │   │   ├── CampusLayout.tsx     # Tổng hợp UitImapModel + mặt đất mở rộng + biển hiệu
    │   │   │   └── PropsInstanced.tsx   # Cây xanh, đèn đường, ghế đá (InstancedMesh)
    │   │   ├── Player.tsx               # Nhân vật sinh viên & Rapier RigidBody
    │   │   ├── CameraRig.tsx            # Third-Person & Orbit Flycam
    │   │   ├── Environment.tsx          # Ánh sáng, Sky, Day/Sunset/Night
    │   │   ├── NPC.tsx                  # NPC tương tác
    │   │   └── Hotspot.tsx              # Điểm thông tin 3D
    │   └── ui/
    │       ├── LoadingScreen.tsx        # Màn hình chờ tải model 3D
    │       ├── Minimap.tsx              # Bản đồ thu nhỏ & Fast Travel
    │       ├── DialogueBox.tsx          # Hộp thoại NPC / Info Hotspot
    │       ├── ControlPanel.tsx         # Đổi Camera, Thời gian, Âm thanh
    │       ├── MobileControls.tsx       # Nút cảm ứng cho mobile
    │       └── Instructions.tsx         # Hướng dẫn phím bấm (WASD, Shift, E, V)
    ├── hooks/
    │   └── useAudio.ts                  # Web Audio API (BGM + Footsteps)
    ├── store/
    │   └── useGameStore.ts              # Zustand store toàn cục
    ├── data/
    │   └── uitData.ts                   # Tọa độ hiệu chỉnh theo UIT-iMap, nội dung NPC & Hotspots
    ├── App.tsx
    └── main.tsx
```

---

## 7. Kế hoạch Kiểm thử (Verification Plan)
- **Tự động:** Chạy `npm run build` sau mỗi giai đoạn để đảm bảo 0 lỗi TypeScript và bundle Vite sạch sẽ.
- **Thủ công trên trình duyệt (`npm run dev`):**
  1. Model `map.obj` + `map.mtl` từ `models/uit-imap-model-design/` hiển thị đầy đủ, đúng tỷ lệ với nhân vật, không đen vật liệu hay lơ lửng.
  2. Di chuyển `WASD` / `Shift` / `Space` mượt mà ở 60fps, không rung camera, không rơi xuyên sàn `trimesh`.
  3. Chuyển đổi Third-Person ↔ Flycam Orbit (`V`) ổn định; Fast Travel đưa nhân vật đến đúng từng khu vực.
  4. Tương tác NPC (`E`) & Hotspots, chuyển đổi Ngày/Hoàng hôn/Đêm và bật/tắt âm thanh hoạt động không lỗi autoplay policy.
