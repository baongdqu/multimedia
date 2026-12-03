# UIT 3D Campus Simulation

Trò chơi mô phỏng 3D tương tác khuôn viên Trường Đại học Công nghệ Thông tin (UIT - ĐHQG TP.HCM) chạy trên trình duyệt.

## 🎮 Tính năng chính

- **Thế giới mở 3D**: Khám phá toàn bộ khuôn viên UIT (Cổng trước/sau, Tòa A/B/C/E, Sân thể thao, Bãi giữ xe)
- **Vật lý thực tế**: Di chuyển, chạy, nhảy, lái xe máy với vật lý Rapier Physics
- **3 chế độ camera**: Third-person, First-person, Flycam Orbit
- **Hệ thống NPC & Quest**: 8 NPC tương tác, 5 nhiệm vụ tân sinh viên, Quiz UIT + ĐRL
- **Đám đông AI**: 56 nhân vật tự chủ với hành vi xã hội (chat, jog, shelter, wave)
- **Thời gian/Thời tiết**: Ngày / Hoàng hôn / Đêm / Mưa với ánh sáng động
- **Âm thanh procedural**: Nhạc nền, tiếng bước chân, động cơ xe (Web Audio API)
- **Fast Travel**: Minimap 2D với teleport tức thì đến 8 landmark
- **Mobile ready**: Virtual D-pad cho màn hình cảm ứng

## 🛠 Tech Stack

- **Frontend**: React 18 + TypeScript + Vite 6
- **3D**: Three.js + React Three Fiber + React Three Drei
- **Physics**: React Three Rapier (WASM)
- **State**: Zustand (mutable refs cho 60fps)
- **Styling**: Tailwind CSS v4
- **Audio**: Web Audio API (synth real-time)

## 🚀 Cài đặt & Chạy

### 1. Clone repository
```bash
git clone <your-repo-url>
cd uit-3d-campus-sim
```

### 2. Cài đặt dependencies
```bash
npm install
```

### 3. Tải model 3D UIT (bắt buộc)
Model 3D không nằm trong repo do dung lượng lớn. Bạn cần clone từ nguồn gốc:

```bash
# Tạo thư mục models
mkdir -p models/uit-imap-model-design

# Clone model từ UIT-iMap
git clone https://github.com/UIT-iMap/uit-imap-model-design.git models/uit-imap-model-design

# Copy sang public để Vite serve
mkdir -p public/models
cp -r models/uit-imap-model-design public/models/
```

**Hoặc trên Windows PowerShell:**
```powershell
git clone https://github.com/UIT-iMap/uit-imap-model-design.git models/uit-imap-model-design
Copy-Item -Recurse models/uit-imap-model-design public/models/
```

### 4. Chạy development server
```bash
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`

### 5. Build production
```bash
npm run build
npm run preview
```

## 🎮 Điều khiển

| Phím | Chức năng |
|------|-----------|
| `WASD` | Di chuyển |
| `Shift` | Chạy nhanh |
| `Space` | Nhảy |
| `V` | Đổi camera (Thứ 3 → Thứ 1 → Flycam) |
| `H` | Khóa hướng camera |
| `E` | Tương tác NPC / Hotspot |
| `F` | Lên / Xuống xe máy |
| `Cuộn chuột` | Zoom camera |
| `Chuột` | Xoay camera |

## 📁 Cấu trúc dự án

```
src/
├── components/
│   ├── canvas/          # 3D scene components
│   │   ├── Campus/      # Campus model, props, colliders
│   │   ├── Player.tsx   # Nhân vật chính
│   │   ├── CameraRig.tsx
│   │   ├── Environment.tsx
│   │   ├── NPC.tsx
│   │   ├── Hotspot.tsx
│   │   ├── Motorbike.tsx
│   │   └── CampusCrowd.tsx
│   └── ui/              # HUD components
├── hooks/
│   └── useAudio.ts      # Web Audio API synth
├── store/
│   └── useGameStore.ts  # Zustand store
├── data/
│   └── uitData.ts       # Landmarks, NPCs, Quests, Quizzes
├── utils/
│   └── campusTerrain.ts # Heightmap interpolation
├── App.tsx
└── main.tsx
```

## 📚 Tài liệu tham khảo

- **Model 3D**: [UIT-iMap/uit-imap-model-design](https://github.com/UIT-iMap/uit-imap-model-design)
- **Sketchfab reference**: [UIT 3D Model](https://sketchfab.com/3d-models/university-of-information-technology-uit-d181e02670c6451e97c2469030c9a317)

## 📄 License

MIT License - Tự do sử dụng cho mục đích học tập, nghiên cứu.