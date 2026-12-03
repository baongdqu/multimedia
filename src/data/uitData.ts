export interface Landmark {
  id: string;
  name: string;
  shortName: string;
  position: [number, number, number];
  description: string;
  details: string[];
}

export interface NPCData {
  id: string;
  name: string;
  role: string;
  position: [number, number, number];
  shirtColor: string;
  patrolRadius: number;
  walkSpeed: number;
  randomGreetings: string[];
  dialogues: string[];
}

export interface QuestItem {
  id: string;
  title: string;
  objective: string;
  targetNpcId: string;
  targetPosition: [number, number, number];
  rewardDrl: number;
  completionText: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  rewardDrl: number;
}

export const SPAWN_POINT: [number, number, number] = [-66, 2, -2];

export const UIT_LANDMARKS: Landmark[] = [
  {
    id: 'gate',
    name: 'Cổng trước UIT',
    shortName: 'Cổng trước',
    position: [-72, 2, -2],
    description: 'Cổng chào phía trước của Trường Đại học Công nghệ Thông tin (ĐHQG-HCM).',
    details: [
      'Địa chỉ: Khu phố 6, P. Linh Trung, TP. Thủ Đức, TP.HCM.',
      'Chốt bảo vệ trực 24/7, kiểm soát thẻ sinh viên và khách tham quan.',
      'Kết nối trực tiếp trục đường chính dẫn vào khu giảng đường và Tòa E, Tòa A.',
    ],
  },
  {
    id: 'back-gate',
    name: 'Cổng sau UIT',
    shortName: 'Cổng sau',
    position: [20, 2, 88],
    description: 'Khu vực cổng phụ phía sau với nhà bảo vệ và lối ra vào thuận tiện cho sinh viên.',
    details: [
      'Kết nối nhanh với khu Tòa C và Bãi giữ xe sinh viên.',
      'Khu vực có chốt bảo vệ túc trực giữ an ninh trật tự toàn trường.',
    ],
  },
  {
    id: 'building-a',
    name: 'Tòa nhà A (Hành chính)',
    shortName: 'Tòa A',
    position: [-28, 2, 24],
    description: 'Tòa nhà trung tâm hành chính đối xứng với sảnh chính và khu đón tiếp sinh viên.',
    details: [
      'Phòng Đào tạo Đại học, Phòng Công tác Sinh viên, Phòng Tài chính.',
      'Hội trường A và khu vực tiếp nhận hồ sơ, giải đáp thủ tục sinh viên.',
      'Kết nối hành lang mái che xanh dẫn thẳng qua các tòa giảng đường.',
    ],
  },
  {
    id: 'building-b',
    name: 'Tòa nhà B (Giảng đường)',
    shortName: 'Tòa B',
    position: [0, 2, 27],
    description: 'Khối giảng đường vòng cung đặc trưng với các dãy ban công trắng nhiều tầng.',
    details: [
      'Trang bị máy chiếu, hệ thống âm thanh và điều hòa phục vụ các lớp đại cương & chuyên ngành.',
      'Nằm cạnh khu vực Tòa A và hướng ra sân trung tâm.',
    ],
  },
  {
    id: 'building-c',
    name: 'Tòa nhà C (Thực hành / Lab)',
    shortName: 'Tòa C',
    position: [0, 2, 58],
    description: 'Khối tòa nhà mặt tiền nổi bật với dòng chữ Trường Đại học Công nghệ Thông tin & hệ thống phòng Lab.',
    details: [
      'Các phòng máy tính cấu hình cao phục vụ thực hành Lập trình, Mạng, An toàn thông tin, AI.',
      'Nhiều phòng Lab nghiên cứu chuyên sâu của các khoa và nhóm sinh viên NCKH.',
    ],
  },
  {
    id: 'building-e',
    name: 'Tòa nhà E (Hội trường & Thư viện)',
    shortName: 'Tòa E',
    position: [-54, 2, 25],
    description: 'Tòa nhà hiện đại cao tầng với mặt kính xanh đặc trưng và biểu tượng chữ UIT nổi bật phía trước.',
    details: [
      'Thư viện trung tâm UIT với không gian tự học yên tĩnh, khu đọc nhóm và kho tài liệu số.',
      'Văn phòng các Khoa: KHMT, CNPM, HTTT, MMT&TT, KTMT, KTTT.',
      'Hội trường E quy mô lớn dành cho hội thảo công nghệ và bảo vệ khóa luận.',
    ],
  },
  {
    id: 'sports',
    name: 'Sân thể thao (Bóng chuyền / Bóng rổ)',
    shortName: 'Sân thể thao',
    position: [52, 2, -2],
    description: 'Khu vực rèn luyện thể chất với sân bóng rổ, bóng chuyền và sân cầu lông/tennis ngoài trời.',
    details: [
      'Sân hoạt động sôi nổi vào buổi chiều tối sau giờ học.',
      'Nơi tập luyện của các CLB Bóng rổ, Bóng chuyền và giải Hội thao UIT.',
    ],
  },
  {
    id: 'parking',
    name: 'Bãi giữ xe Sinh viên',
    shortName: 'Bãi giữ xe',
    position: [22, 2, 62],
    description: 'Khu vực nhà xe có mái che dành cho sinh viên và khách tham quan.',
    details: [
      'Hệ thống thẻ từ thông minh giúp ra vào nhanh chóng, an toàn.',
      'Mái che rộng rãi bảo vệ xe khỏi nắng mưa.',
    ],
  },
];

export const UIT_NPCS: NPCData[] = [
  {
    id: 'npc-gate',
    name: 'Anh Minh - Cựu Sinh viên',
    role: 'Hướng dẫn viên Cổng trước',
    position: [-68, 0, -2],
    shirtColor: '#0ea5e9',
    patrolRadius: 5,
    walkSpeed: 1.6,
    randomGreetings: [
      'Chào bạn! Sáng nay sân trường mát mẻ ghê, bạn mới tới tham quan UIT hả?',
      'Hế lô tân sinh viên tương lai! Mình đang đi dạo quanh cổng trước đón khách nè.',
      'Chào mừng bạn ghé thăm UIT! Cần hỏi đường tới tòa nào cứ hỏi mình nhé.',
    ],
    dialogues: [
      'Từ Cổng trước đi vào bên trong sẽ thấy Tòa E, Tòa A, Tòa B và khu Tòa C rất rõ ràng.',
      'Bạn có thể mở bản đồ góc dưới bên phải để Fast Travel nhanh tới bất kỳ tòa nhà nào nhé!',
    ],
  },
  {
    id: 'npc-plaza',
    name: 'Bạn Lan - CLB Nhiếp ảnh UIT',
    role: 'Sinh viên năm 2 (Cổng sau)',
    position: [16, 0, 84],
    shirtColor: '#ec4899',
    patrolRadius: 5,
    walkSpeed: 1.8,
    randomGreetings: [
      'Á, chào bạn! Mình đang đi loanh quanh khu Cổng sau tìm góc chụp ảnh nè 📸',
      'Hôm nay ánh sáng nắng đẹp quá, chụp check-in quanh trường là hết sẩy!',
      'Chào bạn nhé! Thử chuyển sang chế độ Hoàng hôn ở góc trên bên phải xem trường lên đèn siêu chill luôn.',
    ],
    dialogues: [
      'Khu vực Cổng sau nối rất gần với Tòa C và Bãi giữ xe sinh viên.',
      'Chiều tối ở đây gió mát lắm, sinh viên hay đi dạo nói chuyện trước khi ra về.',
    ],
  },
  {
    id: 'npc-a',
    name: 'Chị Thảo - Ban Chấp hành Đoàn',
    role: 'Tư vấn Tân sinh viên (Sảnh A)',
    position: [-24, 0, 26],
    shirtColor: '#2563eb',
    patrolRadius: 4.5,
    walkSpeed: 1.5,
    randomGreetings: [
      'Chào bạn! Mình vừa hỗ trợ vài bạn làm thẻ sinh viên xong, bạn cần tư vấn gì không?',
      'Hoan nghênh bạn tới Sảnh A! Đây là khu vực nhộn nhịp nhất trường mỗi đầu tuần đó.',
      'Xin chào! Nếu bạn đang tìm Phòng Đào tạo hay Công tác Sinh viên thì ở ngay Tòa A nha.',
    ],
    dialogues: [
      'Tòa A là trái tim hành chính của UIT, xử lý học vụ, học bổng và xác nhận sinh viên.',
      'Ngay bên cạnh là Tòa B vòng cung (Giảng đường) và Tòa E cao tầng (Thư viện & Văn phòng Khoa).',
    ],
  },
  {
    id: 'npc-b',
    name: 'Bạn Tuấn - Khoa CNPM',
    role: 'Sinh viên năm 3 (Tòa B)',
    position: [4, 0, 26],
    shirtColor: '#7c3aed',
    patrolRadius: 5,
    walkSpeed: 2.0,
    randomGreetings: [
      'Chào bạn! Mình vừa tan ca học môn Kiến trúc Phần mềm ở Tòa B ra nè.',
      'Tranh thủ đi bộ thư giãn chút trước khi qua Tòa C thực hành tiếp!',
      'Ê chào bạn! Giảng đường Tòa B hôm nay máy lạnh mát rượi luôn.',
    ],
    dialogues: [
      'Tòa B vòng cung tập trung nhiều giảng đường lớn cho các môn đại cương và chuyên ngành.',
      'Từ Tòa B có lối đi thẳng sang Tòa A rất tiện khi trời mưa.',
    ],
  },
  {
    id: 'npc-c',
    name: 'Bạn Vy - Đội An ninh Mạng',
    role: 'Sinh viên nghiên cứu Lab (Tòa C)',
    position: [-4, 0, 62],
    shirtColor: '#059669',
    patrolRadius: 5,
    walkSpeed: 1.9,
    randomGreetings: [
      'Chào bạn! Tụi mình vừa giải xong một bài CTF ở phòng Lab Tòa C nè 💻',
      'Hế lô! Đang đi hít thở khí trời xíu rồi quay lại code tiếp.',
      'Chào bạn tham quan khu Thực hành Tòa C nha!',
    ],
    dialogues: [
      'Tòa C là nơi đặt hàng chục phòng máy thực hành cấu hình cao và các Lab AI, IoT, An toàn thông tin.',
      'Mùa thi hay mùa đồ án, đèn phòng Lab Tòa C sáng tới tận chiều tối luôn.',
    ],
  },
  {
    id: 'npc-e',
    name: 'Thầy Hùng - Cố vấn Học tập',
    role: 'Đại diện Tòa nhà E',
    position: [-50, 0, 26],
    shirtColor: '#0f766e',
    patrolRadius: 3,
    walkSpeed: 1.4,
    randomGreetings: [
      'Chào em! Em đang đi tham quan khu Thư viện và Văn phòng khoa ở Tòa E à?',
      'Chào mừng em đến với Tòa nhà E. Chúc em có một ngày khám phá trường thật vui!',
      'Xin chào! Thầy đang đi dạo kiểm tra khuôn viên trước giờ họp khoa.',
    ],
    dialogues: [
      'Tòa nhà E là nơi đặt văn phòng 6 khoa đào tạo cùng Thư viện trung tâm hiện đại của UIT.',
      'Khu tự học trên Thư viện Tòa E luôn là địa điểm lý tưởng để ôn thi và làm đồ án nhóm.',
    ],
  },
  {
    id: 'npc-sports',
    name: 'Bạn Khang - Đội Bóng rổ UIT',
    role: 'Thành viên CLB Thể thao',
    position: [48, 0, -2],
    shirtColor: '#ea580c',
    patrolRadius: 5,
    walkSpeed: 2.2,
    randomGreetings: [
      'Hey! Chuẩn bị khởi động làm vài hiệp bóng rổ không bạn ơi? 🏀',
      'Chào bạn! Chiều nào sân thể thao cũng đông vui náo nhiệt nhất trường đó.',
      'Hello! Mình đang đi bộ quanh sân chờ đồng đội tới tập.',
    ],
    dialogues: [
      'Ngoài học tập, sinh viên UIT còn cực kỳ năng nổ với hơn 20 CLB thể thao, học thuật và văn nghệ.',
      'Thử nhấn phím V để chuyển góc nhìn thứ nhất hoặc Flycam ngắm toàn cảnh sân thể thao nha!',
    ],
  },
  {
    id: 'npc-parking',
    name: 'Chú Tám - Tổ Bảo vệ',
    role: 'Quản lý Bãi giữ xe Sinh viên',
    position: [22, 0, 64],
    shirtColor: '#475569',
    patrolRadius: 3.5,
    walkSpeed: 1.5,
    randomGreetings: [
      'Chào cháu! Hôm nay bãi xe ngay ngắn gọn gàng lắm, cứ yên tâm gửi xe nhé.',
      'Bác đang đi tuần quanh khu nhà xe sinh viên đây. Cháu tham quan trường vui vẻ nha!',
      'Chào cháu sinh viên! Nhớ mang theo thẻ từ khi ra vào cổng bãi xe nhé.',
    ],
    dialogues: [
      'Nhà xe UIT có mái che rộng và hệ thống quét thẻ từ thông minh giúp giảm ùn tắc giờ cao điểm.',
      'Các hàng xe được xếp ngăn nắp theo từng dãy để sinh viên dễ tìm sau giờ tan học.',
    ],
  },
];

export const UIT_QUESTS: QuestItem[] = [
  {
    id: 'quest-1-gate',
    title: 'Nhiệm vụ 1: Nhập học tại Cổng trước',
    objective: 'Gặp Anh Minh (Cựu Sinh viên) ở Cổng trước để nhận hướng dẫn tân sinh viên.',
    targetNpcId: 'npc-gate',
    targetPosition: [-68, 0, -2],
    rewardDrl: 15,
    completionText: 'Hoàn thành Nhiệm vụ 1! Bạn đã nắm rõ đường đi từ Cổng trước vào trường.',
  },
  {
    id: 'quest-2-building-a',
    title: 'Nhiệm vụ 2: Làm thủ tục Sảnh A',
    objective: 'Tới Tòa nhà A gặp Chị Thảo (BCH Đoàn) để xác nhận hồ sơ tân sinh viên.',
    targetNpcId: 'npc-a',
    targetPosition: [-24, 0, 26],
    rewardDrl: 20,
    completionText: 'Hoàn thành Nhiệm vụ 2! Hồ sơ nhập học tại Tòa A đã được xác nhận.',
  },
  {
    id: 'quest-3-building-b',
    title: 'Nhiệm vụ 3: Tham quan Giảng đường B',
    objective: 'Di chuyển tới Tòa B gặp Bạn Tuấn (Khoa CNPM) tìm hiểu lịch học lý thuyết.',
    targetNpcId: 'npc-b',
    targetPosition: [4, 0, 26],
    rewardDrl: 20,
    completionText: 'Hoàn thành Nhiệm vụ 3! Bạn đã biết vị trí các giảng đường Tòa B.',
  },
  {
    id: 'quest-4-building-c',
    title: 'Nhiệm vụ 4: Khám phá Lab Thực hành C',
    objective: 'Tới Tòa C gặp Bạn Vy tìm hiểu phòng máy & CLB An ninh mạng.',
    targetNpcId: 'npc-c',
    targetPosition: [-4, 0, 62],
    rewardDrl: 20,
    completionText: 'Hoàn thành Nhiệm vụ 4! Bạn đã sẵn sàng cho các giờ thực hành tại Tòa C.',
  },
  {
    id: 'quest-5-building-e',
    title: 'Nhiệm vụ 5: Thư viện Tòa E & Hội thao',
    objective: 'Tới Tòa nhà E gặp Thầy Hùng (Cố vấn Học tập) để hoàn tất hành trình tân sinh viên.',
    targetNpcId: 'npc-e',
    targetPosition: [-50, 0, 26],
    rewardDrl: 25,
    completionText: 'Xuất sắc! Bạn đã hoàn thành trọn vẹn chuỗi 5 nhiệm vụ Tân sinh viên UIT!',
  },
];

export const UIT_QUIZZES: QuizQuestion[] = [
  {
    id: 'quiz-1',
    question: 'UIT là tên viết tắt tiếng Anh của trường đại học nào thuộc ĐHQG-HCM?',
    options: [
      'University of Information Technology',
      'University of Industrial Technology',
      'United Institute of Telecom',
    ],
    correctIndex: 0,
    rewardDrl: 10,
  },
  {
    id: 'quiz-2',
    question: 'Tòa nhà nào tại UIT là trung tâm hành chính, Phòng Đào tạo và Công tác Sinh viên?',
    options: ['Tòa nhà B', 'Tòa nhà A', 'Tòa nhà C'],
    correctIndex: 1,
    rewardDrl: 10,
  },
  {
    id: 'quiz-3',
    question: 'Thư viện trung tâm và văn phòng các Khoa đào tạo tập trung chủ yếu ở tòa nào?',
    options: ['Tòa nhà E', 'Nhà xe Sinh viên', 'Cổng chính'],
    correctIndex: 0,
    rewardDrl: 10,
  },
  {
    id: 'quiz-4',
    question: 'Màu sắc nhận diện thương hiệu đặc trưng của UIT là màu nào?',
    options: ['Đỏ rực', 'Xanh dương (UIT Blue)', 'Tím đậm'],
    correctIndex: 1,
    rewardDrl: 10,
  },
];
