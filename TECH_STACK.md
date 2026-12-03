# Công nghệ sử dụng trong đồ án `UIT 3D Campus Simulation`

## 1. Nền tảng Web & Giao diện (Frontend & UI)
- **React (`^18.3.1`) & React DOM (`^18.3.1`):** Xây dựng kiến trúc component cho cả cảnh 3D lẫn giao diện HUD.
- **TypeScript (`^5.6.3`):** Kiểm tra kiểu tĩnh toàn bộ mã nguồn (`tsc -b`).
- **Vite (`^6.0.0`) & `@vitejs/plugin-react` (`^4.3.4`):** Công cụ build, HMR dev server và tách bundle (`manualChunks` + `React.lazy`).
- **Tailwind CSS v4 (`^4.0.0`) & `@tailwindcss/vite` (`^4.0.0`):** Thiết kế giao diện HUD, Minimap, hộp thoại, bảng nhiệm vụ và điều khiển mobile.
- **Lucide React (`^0.460.0`):** Bộ icon cho HUD (đồng hồ, thời tiết, âm thanh, camera, bản đồ, nhiệm vụ).

## 2. Đồ họa 3D & Vật lý (3D Rendering & Physics)
- **Three.js (`^0.169.0`):** Engine đồ họa WebGL nền tảng (`OBJLoader`, `MTLLoader`, `mergeGeometries`, `InstancedMesh`, ánh sáng & đổ bóng realtime).
- **React Three Fiber (`@react-three/fiber` `^8.17.10`):** Kết xuất cảnh 3D theo mô hình khai báo React (`<Canvas>`, `useFrame`, `useLoader`).
- **React Three Drei (`@react-three/drei` `^9.117.3`):** Các thành phần hỗ trợ 3D (`Sky`, `Stars`, `OrbitControls`, `Html`).
- **React Three Rapier (`@react-three/rapier` `^1.5.0`):** Engine vật lý 3D (`RigidBody`, `CapsuleCollider`, `CuboidCollider`, va chạm tường & điều khiển xe máy).

## 3. Quản lý trạng thái, Âm thanh & Lưu trữ
- **Zustand (`^5.0.0`):** Quản lý trạng thái toàn cục nhẹ, không gây re-render thừa mỗi frame cho vị trí nhân vật, camera, thời gian, thời tiết, điểm ĐRL và nhiệm vụ.
- **Web Audio API (Native Browser API):** Tổng hợp âm thanh nền, tiếng bước chân và tiếng động cơ xe máy theo tốc độ (`src/hooks/useAudio.ts`).
- **Web `localStorage`:** Lưu tiến trình điểm rèn luyện (ĐRL) và chuỗi nhiệm vụ đã hoàn thành.
- **Mô hình 3D thật:** Dữ liệu kiến trúc `map.obj` / `map.mtl` từ [UIT-iMap/uit-imap-model-design](https://github.com/UIT-iMap/uit-imap-model-design) kết hợp hệ thống heightmap địa hình `Float32Array` nội suy song tuyến (`getGroundHeight`).

## 4. Công nghệ & Quy trình AI Agent hỗ trợ phát triển
- **AI Agent & Slash Commands:**
  - `/goal`: Chế độ vận hành tự chủ liên tục theo mục tiêu cho đến khi hoàn thành và kiểm chứng đầy đủ các tiêu chí đề ra.
  - `/plan`: Lập kế hoạch kỹ thuật chi tiết (`implementation_plan.md`) để thống nhất kiến trúc, thiết kế và phương án kiểm thử trước khi chỉnh sửa mã nguồn.
  - `/grill-me`: Phỏng vấn phản biện chuyên sâu giúp làm rõ yêu cầu, chốt quyết định thiết kế và loại bỏ các điểm mơ hồ.
- **Điều phối Subagent (Subagent Orchestration):**
  - Sử dụng `invoke_subagent` và `send_message` để phân tách và điều phối các tác nhân chuyên trách độc lập (như `browser` subagent điều khiển Chrome DevTools kiểm thử giao diện/FPS/console, `research` subagent khảo sát mã nguồn).
- **Vòng lặp Agent (Agent Loop / ReAct Loop):**
  - Chu trình lặp tự chủ: *Phân tích bối cảnh → Lập kế hoạch → Chỉnh sửa mã nguồn → Kiểm chứng (`tsc`, `vite build`, Chrome) → Sửa lỗi* cho tới khi hệ thống đạt chất lượng ổn định.
