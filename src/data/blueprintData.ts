// Auto-extracted verbatim from service-blueprint-cafe-vn-en.html (vi locale)
export interface ActorDef {
  name: string;
  label: string;
  color: string;
  hex: string;
}

export interface BlueprintStep {
  step: string;
  actor: string;
  text: string;
}

export interface CustomerFlow {
  label: string | null;
  connectorBefore: string | null;
  color: string;
  steps: { num: number; text: string }[];
}

export interface RecoveryPlaybook {
  trigger: string;
  owner: string;
  sla: string;
  action: string;
  compensation: string;
}

export interface WaitDesign {
  preProcessAck?: string;
  occupiedStrategy?: string;
  explanationCopy?: string;
  completionFeedback?: string;
}

export interface BlueprintStage {
  id: number;
  code: string;
  name: string;
  en: string;
  goal: string;
  timeOffPeak: string;
  timePeak: string;
  maxOff: number;
  maxPeak: number;
  isStayPhase: boolean;
  isBottleneck: boolean;
  physicalEvidence: string[];
  digitalEvidence: string[];
  customerFlows: CustomerFlow[];
  frontstageSteps: BlueprintStep[];
  backstageSteps: BlueprintStep[];
  support: { actor: string; text: string }[];
  failPoint: string;
  mitigation: string;
  inventoryMapping: { actor: string; action: string; items: string[] }[];
  cxRole: string;
  emotion: number;
  peakEndTag: string;
  emotionNote: string;
  waitDesign?: WaitDesign;
  recoveryPlaybook?: RecoveryPlaybook;
}

export interface InventoryItem {
  id: string;
  item: string;
  cat: string;
  actor: string;
  action: string;
  stage: string;
  cycle: string;
  zoneId: string;
}

export interface BlueprintData {
  title: string;
  subtitle: string;
  businessModel: string;
  location: string;
  offPeakLabel: string;
  peakLabel: string;
  peakDescription: string;
  timeUnit: string;
  stayPhaseNote: string;
  actors: ActorDef[];
  stages: BlueprintStage[];
  inventoryCatalog: InventoryItem[];
  failPoints: { stage: string; title: string; impact: string; fix: string }[];
  experiencePromise: { headline: string; pillars: string[]; antiPatterns: string[] };
  targetPersonas: { name: string; jtbd: string; edgeOutcome: string }[];
  cxScorecard: { metric: string; category: string; baseline: string; target: string; cadence: string; owner: string }[];
}

const ACTOR_HEX: Record<string, string> = {
  "Bảo vệ": "#ea580c",
  "Thu ngân": "#2563eb",
  "Barista": "#16a34a",
  "Phục vụ": "#0891b2",
  "Quản lý ca": "#7c3aed",
  "Hệ thống": "#475569",
};

const INV_ZONE_MAP: Record<string, string> = {
  "inv-01": "bar",
  "inv-02": "bar",
  "inv-03": "storage",
  "inv-04": "storage",
  "inv-05": "bar",
  "inv-06": "storage",
  "inv-07": "pos",
  "inv-08": "storage",
  "inv-09": "bar",
  "inv-10": "bar",
  "inv-11": "bar",
  "inv-12": "bar",
  "inv-13": "bar",
  "inv-14": "pickup",
  "inv-15": "storage",
  "inv-16": "pickup",
  "inv-17": "condiment",
  "inv-18": "condiment",
  "inv-19": "pos",
  "inv-20": "condiment",
  "inv-21": "parking",
  "inv-22": "parking",
  "inv-23": "parking",
  "inv-24": "entrance",
  "inv-25": "seating_wfh",
  "inv-26": "wc",
  "inv-27": "pos",
  "inv-28": "pos",
  "inv-29": "pos",
  "inv-30": "pos",
  "inv-31": "seating_wfh",
  "inv-32": "storage",
  "inv-33": "storage",
};

const raw = {
  "title": "Service Blueprint — Quán Cafe ở Việt Nam",
  "subtitle": "Quán cafe đô thị phục vụ Tại chỗ (Dine-in) & Mang đi (Take-away) qua 3 khung cao điểm sáng, trưa và tối.",
  "businessModel": "Counter-Service (Tại chỗ & Mang đi)",
  "location": "Việt Nam (Đô thị lớn)",
  "offPeakLabel": "Giờ thường",
  "peakLabel": "Giờ cao điểm",
  "peakDescription": "7h30–9h30, 12h30–14h, 19h30–21h30",
  "timeUnit": "phút",
  "stayPhaseNote": "Giai đoạn 6 (Thưởng thức & Ngồi lại): Dao động 45 – 180 phút với khách Dine-in (trò chuyện ~45–60p, làm việc/học bài 2–3 tiếng). Với khách Take-away, giai đoạn này bằng 0 phút.",
  "kpis": [
    {
      "label": "Cấu trúc Blueprint",
      "valueOffPeak": "7 Stages • 6 Lanes",
      "valuePeak": "7 Stages • 6 Lanes",
      "accent": "default"
    },
    {
      "label": "Take-away (Tại quán)",
      "valueOffPeak": "6 – 11 phút",
      "valuePeak": "16 – 30 phút",
      "accent": "dynamic"
    },
    {
      "label": "Dine-in (S1–S7)",
      "valueOffPeak": "54 – 198 phút",
      "valuePeak": "66 – 161 phút",
      "accent": "default"
    },
    {
      "label": "Actors / Inventory",
      "valueOffPeak": "6 Vai trò • 33 Mục",
      "valuePeak": "6 Vai trò • 33 Mục",
      "accent": "default"
    }
  ],
  "actors": [
    {
      "name": "Bảo vệ",
      "label": "Bảo vệ / Giữ xe",
      "color": "c5"
    },
    {
      "name": "Thu ngân",
      "label": "Thu ngân / Order",
      "color": "c1"
    },
    {
      "name": "Barista",
      "label": "Barista / Pha chế",
      "color": "c2"
    },
    {
      "name": "Phục vụ",
      "label": "Phục vụ / Tạp vụ",
      "color": "c3"
    },
    {
      "name": "Quản lý ca",
      "label": "Quản lý ca",
      "color": "c4"
    },
    {
      "name": "Hệ thống",
      "label": "Hệ thống / Support",
      "color": "c6"
    }
  ],
  "stages": [
    {
      "id": 1,
      "code": "S1",
      "name": "1. Tìm hiểu & Quyết định",
      "en": "Pre-visit / Discovery",
      "goal": "Chọn được quán phù hợp nhu cầu (gần, đồ uống ngon, đúng mục đích làm việc/tụ tập, có chỗ đậu xe).",
      "timeOffPeak": "2 – 5 phút",
      "timePeak": "2 – 5 phút",
      "maxOff": 5,
      "maxPeak": 5,
      "isStayPhase": false,
      "isBottleneck": false,
      "physicalEvidence": [
        "Mặt tiền & Biển hiệu quán",
        "Bảng Standee chữ A khuyến mãi ngoài cửa"
      ],
      "digitalEvidence": [
        "Google Maps (giờ mở, đánh giá, ảnh)",
        "Fanpage Facebook / TikTok quán",
        "Menu giá online & Zalo OA"
      ],
      "customerFlows": [
        {
          "label": "Scenario A: Tìm Online",
          "connectorBefore": null,
          "color": "c1",
          "steps": [
            {
              "num": 1,
              "text": "Tìm quán trên Google Maps / TikTok, xem ảnh không gian & menu giá."
            },
            {
              "num": 2,
              "text": "Kiểm tra giờ mở cửa, review về Wi-Fi, ổ cắm và chỗ đậu xe."
            },
            {
              "num": 3,
              "text": "Chốt chọn quán & mở bản đồ di chuyển tới quán."
            }
          ]
        },
        {
          "label": "Scenario B: Walk-in (Đi ngang qua)",
          "connectorBefore": "hoặc",
          "color": "c4",
          "steps": [
            {
              "num": 1,
              "text": "Đi ngang qua thấy mặt tiền bắt mắt hoặc bảng Standee món mới."
            },
            {
              "num": 2,
              "text": "Quan sát nhanh độ đông & chỗ đậu xe, quyết định ghé vào."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Thu ngân",
          "text": "Kiểm tra vệ sinh mặt tiền, đặt bảng Standee chữ A & bật đèn biển hiệu trước giờ mở cửa."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Quản lý ca",
          "text": "Cập nhật giờ mở cửa, món mới / món tạm hết lên Google Maps & Fanpage."
        },
        {
          "step": "Step 2",
          "actor": "Quản lý ca",
          "text": "Theo dõi và phản hồi các đánh giá, câu hỏi mới của khách trên kênh số."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "Google Business Profile, Fanpage/TikTok Marketing, Zalo OA định vị cửa hàng."
        }
      ],
      "failPoint": "Thông tin giờ mở cửa hoặc tình trạng chỗ đậu xe sai lệch trên Google Maps khiến khách đến nơi phải quay về.",
      "mitigation": "Cập nhật Google Maps real-time dịp lễ; đăng rõ ảnh bãi xe và chính sách gửi xe miễn phí trên bio/Maps.",
      "inventoryMapping": [
        {
          "actor": "Quản lý ca",
          "action": "Trưng bày khuyến mãi mặt tiền",
          "items": [
            "Bảng Standee chữ A",
            "Poster món theo mùa",
            "Đèn biển hiệu LED"
          ]
        },
        {
          "actor": "Hệ thống",
          "action": "Vận hành kênh số & định vị",
          "items": [
            "Tài khoản Google Business",
            "Bộ ảnh không gian & menu số",
            "Zalo OA"
          ]
        }
      ],
      "cxRole": "hygiene",
      "emotion": 4,
      "peakEndTag": "Tìm đường tức thì",
      "emotionNote": "Thông tin giờ mở cửa, chỗ đậu xe và menu giá rõ ngay lần xem đầu.",
      "waitDesign": {
        "explanationCopy": "Hiển thị trước tình trạng chỗ ngồi & bãi xe trên Google Maps / Zalo OA."
      }
    },
    {
      "id": 2,
      "code": "S2",
      "name": "2. Đến quán & Gửi xe",
      "en": "Arrival & Parking",
      "goal": "Đậu xe máy nhanh, an toàn, không lo nắng nóng hay mưa ướt và bước vào quán thoải mái.",
      "timeOffPeak": "1 – 2 phút",
      "timePeak": "3 – 5 phút",
      "maxOff": 2,
      "maxPeak": 5,
      "isStayPhase": false,
      "isBottleneck": true,
      "physicalEvidence": [
        "Bãi giữ xe vỉa hè / hầm",
        "Bốt bảo vệ",
        "Thẻ giữ xe / vé giấy",
        "Tấm che yên & Ô che mưa",
        "Cửa kính ra vào"
      ],
      "digitalEvidence": [],
      "customerFlows": [
        {
          "label": null,
          "connectorBefore": null,
          "color": "primary",
          "steps": [
            {
              "num": 1,
              "text": "Chạy xe máy vào lề/bãi xe, dừng xe tắt máy theo hướng dẫn."
            },
            {
              "num": 2,
              "text": "Cất nón bảo hiểm/tư trang và nhận thẻ giữ xe từ bảo vệ."
            },
            {
              "num": 3,
              "text": "Di chuyển từ bãi xe qua cửa bước vào bên trong quán."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Bảo vệ",
          "text": "Ra hiệu hướng dẫn vị trí đậu & hỗ trợ dắt xe gọn vào hàng."
        },
        {
          "step": "Step 2",
          "actor": "Bảo vệ",
          "text": "Ghi biển số (nếu dùng vé giấy) và trao thẻ giữ xe cho khách."
        },
        {
          "step": "Step 3",
          "actor": "Bảo vệ",
          "text": "Che tấm chống nắng lên yên xe (hoặc che dù đưa khách vào cửa khi mưa) và mở cửa chào."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Bảo vệ",
          "text": "Sắp xếp lại hàng xe (tách xe take-away ra ngoài cùng, xe ngồi lâu vào trong)."
        },
        {
          "step": "Step 2",
          "actor": "Quản lý ca",
          "text": "Kích hoạt & điều phối sang bãi gửi xe liên kết dự phòng khi bãi chính gần đầy."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "Camera an ninh bãi xe, hợp đồng bãi xe liên kết dự phòng, bộ đàm nội bộ."
        }
      ],
      "failPoint": "Kẹt bãi xe giờ cao điểm hoặc trời mưa to không có dù che, bảo vệ thái độ gắt gỏng làm khách bỏ đi ngay từ cửa.",
      "mitigation": "Tách làn xe Take-away (đậu ngoài cùng) và Dine-in; chuẩn bị sẵn 3–4 dù lớn & áo mưa dự phòng; kết nối bộ đàm với quản lý khi quá tải.",
      "inventoryMapping": [
        {
          "actor": "Bảo vệ",
          "action": "Điều phối & nhận giữ xe máy",
          "items": [
            "Thẻ giữ xe nhựa cứng/vé giấy",
            "Bút phấn viết biển số",
            "Còi & áo đồng phục bảo vệ",
            "Camera giám sát bãi xe"
          ]
        },
        {
          "actor": "Bảo vệ",
          "action": "Bảo vệ xe & hỗ trợ thời tiết",
          "items": [
            "Tấm bạt/miếng che yên chống nắng",
            "Ô/dù cầm tay cỡ lớn",
            "Kệ/rổ đựng áo mưa ướt trước cửa"
          ]
        }
      ],
      "cxRole": "signature-peak",
      "emotion": 5,
      "peakEndTag": "Đón tiếp dưới mưa & nắng",
      "emotionNote": "Xóa lo âu chờ ngoài cửa nhờ đón ô và chào hỏi ngay trong 5 giây.",
      "waitDesign": {
        "preProcessAck": "Bảo vệ chào & phát thẻ xe ngay <= 5 giây khi vừa tấp vào lề.",
        "occupiedStrategy": "Che ô đưa vào mái hiên khô ráo (ngày mưa) hoặc hướng dẫn làn Take-away nhanh.",
        "explanationCopy": "Nếu bãi chính đầy, chỉ ngay bãi dự phòng đối tác cách 40m.",
        "completionFeedback": "Trao thẻ xe kèm câu chúc ngắn & mở cửa bước vào không gian mát."
      },
      "recoveryPlaybook": {
        "trigger": "Bãi xe tràn vào giờ cao điểm hoặc mưa lớn không kịp che ô.",
        "owner": "Bảo vệ",
        "sla": "<= 30 giây tại cổng",
        "action": "Ưu tiên dắt xe khách Take-away sát hiên, bật 3–4 ô lớn che liên tục và hướng dẫn xe ở lâu sang bãi đối tác có thẻ miễn phí.",
        "compensation": "Khăn giấy khô miễn phí tại sảnh + ưu tiên nhận món nhanh từ Quản lý ca nếu khách bị ướt mưa."
      }
    },
    {
      "id": 3,
      "code": "S3",
      "name": "3. Xem Menu & Order",
      "en": "Menu & Ordering",
      "goal": "Chọn được đồ uống hợp khẩu vị (độ đậm, đường, đá, topping) và bánh ăn kèm nhanh chóng, đúng ý.",
      "timeOffPeak": "1.5 – 3 phút",
      "timePeak": "4 – 8 phút",
      "maxOff": 3,
      "maxPeak": 8,
      "isStayPhase": false,
      "isBottleneck": true,
      "physicalEvidence": [
        "Không gian hàng chờ (Queue)",
        "Quầy thu ngân",
        "Menu bảng treo & Menu bàn",
        "Tủ mát trưng bày bánh ngọt"
      ],
      "digitalEvidence": [
        "Màn hình phụ POS hiển thị đơn đang nhập",
        "QR Menu điện tử (nếu có)"
      ],
      "customerFlows": [
        {
          "label": null,
          "connectorBefore": null,
          "color": "primary",
          "steps": [
            {
              "num": 1,
              "text": "Xếp hàng tại quầy, đọc menu bảng treo / menu cầm tay và xem tủ bánh."
            },
            {
              "num": 2,
              "text": "Hỏi thu ngân tư vấn món best-seller / ít ngọt / không caffeine (nếu cần)."
            },
            {
              "num": 3,
              "text": "Đọc đơn (món, size, mức đường/đá, bánh kèm) và báo Tại chỗ hay Mang đi."
            },
            {
              "num": 4,
              "text": "Kiểm tra lại danh sách món & ghi chú trên màn hình phụ POS để xác nhận."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Thu ngân",
          "text": "Chào khách, lắng nghe nhu cầu & tư vấn món phù hợp."
        },
        {
          "step": "Step 2",
          "actor": "Thu ngân",
          "text": "Nhập đơn & modifier (đường/đá/topping) lên POS; gợi ý upsell size L hoặc combo bánh."
        },
        {
          "step": "Step 3",
          "actor": "Thu ngân",
          "text": "Đọc xác nhận lại toàn bộ đơn hàng + tổng tiền trước khi thanh toán."
        },
        {
          "step": "Step 4 (To-Be)",
          "actor": "Thu ngân",
          "text": "Bật Tablet nhận đơn dọc hàng khi >5 khách & gợi ý làn Express Cold Brew cho khách vội."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Barista",
          "text": "Báo sớm danh sách món sắp hết nguyên liệu (86-list) cho thu ngân để tránh nhận đơn rồi báo hết."
        },
        {
          "step": "Step 2",
          "actor": "Quản lý ca",
          "text": "Khi hàng chờ > 5 người, mở thêm POS phụ hoặc cử nhân viên cầm tablet nhận order sớm."
        },
        {
          "step": "Step 3 (To-Be)",
          "actor": "Quản lý ca",
          "text": "Theo dõi cảnh báo Par-level nguyên liệu trên POS để ẩn/đổi món trên bảng số trước khi hết hẳn."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "Phần mềm POS (iPOS / KiotViet / Sapo) cấu hình sẵn modifier (đường/đá/topping) & combo upsell."
        }
      ],
      "failPoint": "Hàng chờ dồn ứ giờ sáng (7h30–9h) vì khách phân vân lâu; hoặc thu ngân nhập sai ghi chú ít đá/mang đi khiến phải làm lại.",
      "mitigation": "Thiết kế menu có tag Best-seller/Signature rõ ràng; bật màn hình phụ cho khách tự kiểm tra lại đơn trước khi bấm thanh toán.",
      "inventoryMapping": [
        {
          "actor": "Thu ngân",
          "action": "Tư vấn & trưng bày sản phẩm",
          "items": [
            "Menu bảng đèn treo tường",
            "Menu cầm tay/Standee món mới",
            "Tủ mát kính trưng bày bánh",
            "Kẹp gắp bánh & khay trưng bày"
          ]
        },
        {
          "actor": "Thu ngân",
          "action": "Ghi nhận đơn hàng chính xác",
          "items": [
            "Máy POS cảm ứng + màn hình phụ",
            "Phần mềm POS đã nạp công thức & modifier"
          ]
        }
      ],
      "cxRole": "hygiene",
      "emotion": 4,
      "peakEndTag": "Order dưới 90s",
      "emotionNote": "Hàng di chuyển nhanh, có gợi ý món rót sẵn nếu khách đang vội.",
      "waitDesign": {
        "preProcessAck": "Thu ngân gật đầu chào hàng đang chờ và phát menu cầm tay để xem trước.",
        "occupiedStrategy": "Xem bảng Best-seller & chọn sẵn mức đường/đá trên Standee khi còn đứng hàng.",
        "explanationCopy": "Khi hàng > 5 người, Quản lý ca điều phối Tablet nhận order dọc hàng + báo ETA thật."
      },
      "recoveryPlaybook": {
        "trigger": "Khách xếp hàng > 3 phút hoặc món khách muốn đặt vừa hết giữa ca.",
        "owner": "Thu ngân",
        "sla": "<= 45 giây tại quầy",
        "action": "Chủ động tách đơn Express (Cold Brew / Trà ủ sẵn <60s) hoặc cầm Tablet chốt món ngay trong hàng.",
        "compensation": "Tặng thử ngụm nhỏ (tasting cup) món thay thế tương đương hoặc nâng size miễn phí nếu khách phải đổi món do hết hàng."
      }
    },
    {
      "id": 4,
      "code": "S4",
      "name": "4. Thanh toán & Chọn chỗ",
      "en": "Payment & Seating",
      "goal": "Thanh toán gọn lẹ không lỗi mạng; nhanh chóng có chỗ ngồi ưng ý (có ổ cắm, Wi-Fi mạnh) hoặc khu đứng chờ tiện lợi.",
      "timeOffPeak": "0.5 – 1 phút",
      "timePeak": "1 – 2 phút",
      "maxOff": 1,
      "maxPeak": 2,
      "isStayPhase": false,
      "isBottleneck": false,
      "physicalEvidence": [
        "Hóa đơn giấy (có in pass Wi-Fi)",
        "Tiền mặt / Thẻ ngân hàng",
        "Thẻ rung (Pager)",
        "Bàn ghế & Ổ cắm điện"
      ],
      "digitalEvidence": [
        "Mã VietQR động trên màn hình",
        "App Ngân hàng / Ví MoMo",
        "Âm thanh loa TingTing báo tiền vào",
        "Mạng Wi-Fi (SSID & đăng nhập)"
      ],
      "customerFlows": [
        {
          "label": "Bước chung (Thanh toán)",
          "connectorBefore": null,
          "color": "primary",
          "steps": [
            {
              "num": 1,
              "text": "Quét mã VietQR / MoMo, chạm thẻ hoặc trả tiền mặt; đọc SĐT tích điểm."
            },
            {
              "num": 2,
              "text": "Nhận hóa đơn (xem pass Wi-Fi) và nhận thẻ rung lấy nước (Pager)."
            }
          ]
        },
        {
          "label": "Nhánh A: Tại chỗ (Dine-in)",
          "connectorBefore": "↓ rẽ nhánh",
          "color": "c2",
          "steps": [
            {
              "num": 3,
              "text": "Di chuyển lên lầu/khu ngồi, chọn bàn gần ổ cắm điện & kết nối Wi-Fi."
            }
          ]
        },
        {
          "label": "Nhánh B: Mang đi (Take-away)",
          "connectorBefore": "hoặc",
          "color": "c5",
          "steps": [
            {
              "num": 3,
              "text": "Di chuyển sang khu vực ghế chờ gần quầy Pick-up đợi gọi thẻ."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Thu ngân",
          "text": "Xuất mã VietQR động / quẹt thẻ / nhận & thối tiền mặt; nghe loa TingTing xác nhận tiền vào."
        },
        {
          "step": "Step 2",
          "actor": "Thu ngân",
          "text": "In hóa đơn, trao thẻ rung & chỉ khách vị trí pass Wi-Fi / tầng còn bàn trống."
        },
        {
          "step": "Step 3",
          "actor": "Phục vụ",
          "text": "Hướng dẫn khách đến bàn trống đã lau sạch (khi quán đông)."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Barista",
          "text": "Nhận bill & tem dán ly tự động in ra tại quầy Bar ngay khi POS hoàn tất thanh toán."
        },
        {
          "step": "Step 2",
          "actor": "Quản lý ca",
          "text": "Đổi thêm tiền lẻ cho két thu ngân hoặc đối soát nhanh giao dịch chuyển khoản bị treo."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "Cổng thanh toán VietQR liên kết ngân hàng + Loa đọc số tiền; CRM tích điểm theo SĐT/Zalo; Trừ kho tự động (BOM)."
        }
      ],
      "failPoint": "App ngân hàng lag / khách gửi ảnh chuyển khoản giả; thiếu tiền lẻ thối; thẻ rung hết pin hoặc khách tìm không thấy bàn có ổ cắm.",
      "mitigation": "Dùng VietQR động tích hợp POS + Loa TingTing báo tiền vào tức thì; chuẩn bị định mức tiền lẻ đầu ca; sạc đầy đế thẻ rung liên tục.",
      "inventoryMapping": [
        {
          "actor": "Thu ngân",
          "action": "Thu tiền mặt & không tiền mặt",
          "items": [
            "Ngăn kéo tiền (Cash drawer)",
            "Quỹ tiền lẻ đầu ca (1k–50k)",
            "Bảng/Màn hình VietQR động",
            "Loa thông báo chuyển khoản",
            "Máy quẹt thẻ mPOS"
          ]
        },
        {
          "actor": "Thu ngân",
          "action": "In bill & phát thiết bị chờ",
          "items": [
            "Máy in bill nhiệt + cuộn giấy K80",
            "Bộ 16–20 thẻ rung (Pager) & đế sạc"
          ]
        },
        {
          "actor": "Phục vụ",
          "action": "Chuẩn bị chỗ ngồi & kết nối",
          "items": [
            "Bàn ghế phân khu (làm việc/nhóm)",
            "Ổ cắm điện gắn tường/sàn",
            "Hệ thống Wi-Fi Mesh đa băng tần"
          ]
        }
      ],
      "cxRole": "hygiene",
      "emotion": 4,
      "peakEndTag": "1 chạm VietQR + Audio TingTing",
      "emotionNote": "Xác nhận thanh toán tức thì không cần đợi kiểm tra màn hình chuyển khoản.",
      "waitDesign": {
        "preProcessAck": "Quét mã VietQR động hiển thị đúng số tiền trong <= 1s.",
        "completionFeedback": "Loa TingTing báo 'Đã nhận' trong 1–2s kèm thẻ rung sáng đèn & số thứ tự rõ."
      },
      "recoveryPlaybook": {
        "trigger": "Mạng ngân hàng trễ >10s chưa báo tingting hoặc lỗi máy POS.",
        "owner": "Thu ngân",
        "sla": "<= 30 giây tại quầy",
        "action": "Chuyển tức thì sang POS 4G dự phòng / đối chiếu mã giao dịch 1 lần, không bắt khách chuyển lại 2 lần.",
        "compensation": "Đưa thẻ rung ngay để Barista pha song song trong lúc Quản lý ca kiểm tra đối soát hộ khách."
      }
    },
    {
      "id": 5,
      "code": "S5",
      "name": "5. Chờ pha chế & Nhận đồ",
      "en": "Preparation & Pickup",
      "goal": "Nhận đồ uống nhanh, đúng món/nhiệt độ/ghi chú, trình bày đẹp và đủ phụ kiện đi kèm.",
      "timeOffPeak": "3 – 5 phút",
      "timePeak": "8 – 15 phút",
      "maxOff": 5,
      "maxPeak": 15,
      "isStayPhase": false,
      "isBottleneck": true,
      "physicalEvidence": [
        "Thẻ rung nháy đèn & bíp",
        "Quầy Pick-up & Quầy bar mở",
        "Tem dán món trên ly",
        "Khay phục vụ / Túi mang đi",
        "Quầy Condiment (ống hút, giấy, đường)"
      ],
      "digitalEvidence": [],
      "customerFlows": [
        {
          "label": "Bước chung (Nhận đồ)",
          "connectorBefore": null,
          "color": "primary",
          "steps": [
            {
              "num": 1,
              "text": "Ngồi chờ (hoặc đứng đợi take-away) trong lúc quầy bar pha chế."
            },
            {
              "num": 2,
              "text": "Nghe thẻ rung báo hiệu → Mang thẻ ra quầy Pick-up trả thẻ & nhận khay/túi đồ."
            },
            {
              "num": 3,
              "text": "Kiểm tra tem ly, ghé quầy tự phục vụ lấy ống hút, khăn giấy, đường nước."
            }
          ]
        },
        {
          "label": "Nhánh A: Tại chỗ (Dine-in)",
          "connectorBefore": "↓ rẽ nhánh",
          "color": "c2",
          "steps": [
            {
              "num": 4,
              "text": "Mang khay đồ uống & bánh quay lại bàn đã chọn."
            }
          ]
        },
        {
          "label": "Nhánh B: Mang đi (Take-away)",
          "connectorBefore": "hoặc",
          "color": "c5",
          "steps": [
            {
              "num": 4,
              "text": "Kiểm tra túi/nắp chống đổ, rời quầy đi thẳng ra bãi xe (chuyển sang S7)."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Barista",
          "text": "Bấm gọi số thẻ rung ngay khi hoàn tất đủ đồ uống & bánh của đơn."
        },
        {
          "step": "Step 2",
          "actor": "Barista",
          "text": "Thu lại thẻ rung, mỉm cười trao khay nước (hoặc túi mang đi) và cảm ơn khách."
        },
        {
          "step": "Step 3",
          "actor": "Phục vụ",
          "text": "Hỗ trợ bưng khay ra bàn cho khách đi nhóm đông, lớn tuổi hoặc bế trẻ nhỏ."
        },
        {
          "step": "Step 4 (To-Be)",
          "actor": "Barista",
          "text": "Tách luồng 2 Barista (Nóng vs Lạnh), giữ nhịp ETA <6p tại chỗ và trao kèm lời chúc ngắn."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Barista",
          "text": "Đọc tem đơn, dán tem lên đúng loại ly (thủy tinh vs. nhựa/giấy) & xếp thứ tự pha."
        },
        {
          "step": "Step 2",
          "actor": "Barista",
          "text": "Chiết xuất espresso / rót cốt trà / lắc shaker / đánh sữa / thêm đá & topping theo SOP; hâm bánh nếu cần."
        },
        {
          "step": "Step 3",
          "actor": "Barista",
          "text": "QC ngoại quan (độ đầy, lớp foam, sạch miệng ly) & đặt lên khay hoặc ép màng đóng túi."
        },
        {
          "step": "Step 4",
          "actor": "Phục vụ",
          "text": "Châm thêm đá viên vào thùng bar, bổ sung ly/nắp/ống hút và nấu mẻ topping mới."
        },
        {
          "step": "Step 5 (To-Be)",
          "actor": "Hệ thống",
          "text": "Tự động giới hạn đơn Delivery App khi hàng tại quầy vượt ngưỡng & giữ sẵn batch Cold Brew."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "Máy in tem dán ly tự động, SOP công thức chuẩn hóa, Hệ thống lọc nước RO, Quy trình sơ chế đầu ca (Prep & Shelf-life)."
        }
      ],
      "failPoint": "Nghẽn cổ chai lớn nhất: Đơn tại quán bị dồn chung với 10–15 đơn GrabFood / ShopeeFood giờ cao điểm khiến khách chờ quá 12–15 phút; hoặc hết đá viên/sữa.",
      "mitigation": "Tách luồng 2 Barista giờ cao điểm (1 máy espresso/nóng, 1 trà/đá xay) hoặc tách kênh Delivery; ủ sẵn cốt cà phê phin & cốt trà định chuẩn.",
      "inventoryMapping": [
        {
          "actor": "Barista",
          "action": "Pha chế đồ uống theo SOP",
          "items": [
            "Cà phê hạt/bột phin, trà các loại",
            "Sữa đặc, sữa tươi, sữa hạt, kem béo",
            "Syrup, mứt trái cây, trái cây tươi, topping",
            "Đá viên tinh khiết & nước lọc RO",
            "Máy pha Espresso, máy xay hạt, máy xay sinh tố",
            "Phin pha, bình ủ trà, shaker, jigger, cân tiểu ly",
            "Lò vi sóng / lò nướng hâm bánh"
          ]
        },
        {
          "actor": "Barista",
          "action": "Đóng gói & giao đồ uống",
          "items": [
            "Máy in tem & cuộn tem dán ly",
            "Ly thủy tinh, tách sứ, đế lót ly, khay bưng",
            "Ly nhựa PET/PP, ly giấy nóng + sleeve",
            "Nắp ly / máy ép màng, túi chữ T, khay giấy 2–4 ly"
          ]
        },
        {
          "actor": "Phục vụ",
          "action": "Duy trì quầy tự phục vụ",
          "items": [
            "Ống hút các cỡ, que khuấy, khăn giấy, gói đường"
          ]
        }
      ],
      "cxRole": "signature-peak",
      "emotion": 5,
      "peakEndTag": "Barista Craft & Minh bạch ETA",
      "emotionNote": "Biến thời gian chờ 3–5p thành trải nghiệm xem pha chế trực quan & cầm ly đúng gu.",
      "waitDesign": {
        "preProcessAck": "Thẻ rung & màn hình POS hiển thị ngay số thứ tự đang pha chế (<2s sau thanh toán).",
        "occupiedStrategy": "Khách quan sát quầy pha mở, hương cafe rang xay và nếm thử cold brew theo mùa.",
        "explanationCopy": "Nếu đơn vượt 10 giây chờ hệ thống hoặc cao điểm >5 phút, hiển thị ETA dự kiến rõ ràng.",
        "completionFeedback": "Thẻ rung + đèn chớp đồng thời gọi tên/chào thân thiện khi trao đúng ly vừa hoàn thiện."
      },
      "recoveryPlaybook": {
        "trigger": "Pha sai độ ngọt/đá, tràn nắp take-away hoặc chờ quá 8 phút giờ cao điểm.",
        "owner": "Barista",
        "sla": "<= 60 giây tại quầy trả món",
        "action": "Xin lỗi trực tiếp 1 chạm, pha lại ngay ưu tiên hàng đầu không bắt khách quay lại xếp hàng thu ngân.",
        "compensation": "Pha lại ly mới 100% + tặng 1 bánh quy / topping hoặc voucher 20% lần sau do Barista trao tận tay."
      }
    },
    {
      "id": 6,
      "code": "S6",
      "name": "6. Thưởng thức & Ngồi lại",
      "en": "Consumption & Stay",
      "goal": "Tận hưởng đồ uống ngon đến giọt cuối; làm việc tập trung hoặc trò chuyện thoải mái trong không gian mát, sạch.",
      "timeOffPeak": "45 – 180 phút",
      "timePeak": "45 – 120 phút",
      "maxOff": 0,
      "maxPeak": 0,
      "isStayPhase": true,
      "isBottleneck": false,
      "physicalEvidence": [
        "Hương vị đồ uống & độ tan đá",
        "Nhiệt độ điều hòa & Âm nhạc",
        "Bình trà đá miễn phí",
        "Nhà vệ sinh (WC)",
        "Độ sạch sẽ bàn ghế"
      ],
      "digitalEvidence": [
        "Tốc độ & độ ổn định kết nối Wi-Fi",
        "Bài đăng Story / Check-in mạng xã hội"
      ],
      "customerFlows": [
        {
          "label": "Nhánh A: Tại chỗ (Dine-in)",
          "connectorBefore": null,
          "color": "c2",
          "steps": [
            {
              "num": 1,
              "text": "Thưởng thức đồ uống & bánh (chụp ảnh check-in nếu thích)."
            },
            {
              "num": 2,
              "text": "Làm việc laptop / học bài / trò chuyện; lấy hoặc xin thêm trà đá miễn phí."
            },
            {
              "num": 3,
              "text": "Sử dụng nhà vệ sinh (WC) hoặc nhờ nhân viên hỗ trợ (đổi món lỗi, chỉnh điều hòa/Wi-Fi) nếu phát sinh."
            }
          ]
        },
        {
          "label": "Nhánh B: Mang đi (Take-away)",
          "connectorBefore": "hoặc",
          "color": "c5",
          "steps": [
            {
              "num": 1,
              "text": "Bỏ qua giai đoạn ngồi tại quán (0 phút) — chuyển thẳng sang S7."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Phục vụ",
          "text": "Đi tuần không gian định kỳ, châm trà đá miễn phí & xin phép thu dọn ly rỗng/giấy rác."
        },
        {
          "step": "Step 2",
          "actor": "Quản lý ca",
          "text": "Tiếp nhận & xử lý ngay phản hồi của khách (làm lại ly mới miễn phí nếu sai vị/nhạt; chỉnh điều hòa/nhạc)."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Phục vụ",
          "text": "Rửa & tráng tiệt trùng ly thủy tinh/tách sứ đã thu hồi, lau khô xếp lại giá quầy Bar."
        },
        {
          "step": "Step 2",
          "actor": "Phục vụ",
          "text": "Kiểm tra & vệ sinh WC, bổ sung giấy/xà phòng theo chu kỳ 45–60 phút."
        },
        {
          "step": "Step 3",
          "actor": "Quản lý ca",
          "text": "Theo dõi băng thông Wi-Fi, điều chỉnh âm lượng nhạc & nhiệt độ theo mật độ khách."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "Internet cáp quang doanh nghiệp + Router cân bằng tải, Hệ thống điện-lạnh-âm thanh, Checklist vệ sinh ATTP & WC."
        }
      ],
      "failPoint": "Wi-Fi rớt mạng khi quá 40 thiết bị; WC hết giấy/ướt sàn bốc mùi; điều hòa quá lạnh hoặc quá nóng; bàn trước rời đi không ai dọn kịp.",
      "mitigation": "Cài đặt hệ thống Wi-Fi Mesh chịu tải cao có tự động refresh lease; treo bảng checklist vệ sinh WC ký tên mỗi giờ; bố trí runner trực từng tầng.",
      "inventoryMapping": [
        {
          "actor": "Phục vụ",
          "action": "Phục vụ trà đá & dọn bàn nhanh",
          "items": [
            "Bình trà đá/nước lọc miễn phí + ly nhỏ",
            "Khay thu dọn ly bẩn",
            "Bình xịt cồn/lau bàn & khăn lau riêng",
            "Thùng rác phân loại & túi rác lớn"
          ]
        },
        {
          "actor": "Phục vụ",
          "action": "Rửa dụng cụ & vệ sinh WC",
          "items": [
            "Bồn rửa 2–3 ngăn, nước rửa chén, giá úp ly",
            "Giấy vệ sinh, xà phòng rửa tay, khăn giấy lau tay",
            "Tinh dầu/xịt phòng, dụng cụ lau sàn, bảng checklist WC"
          ]
        },
        {
          "actor": "Quản lý ca",
          "action": "Duy trì môi trường trải nghiệm",
          "items": [
            "Điều hòa & remote",
            "Hệ thống loa & playlist nhạc",
            "Router Wi-Fi doanh nghiệp"
          ]
        }
      ],
      "cxRole": "hygiene",
      "emotion": 5,
      "peakEndTag": "Không gian tập trung không gián đoạn",
      "emotionNote": "Wi-Fi ổn định, nhiều ổ cắm và nhà vệ sinh sạch đều đặn giúp khách ngồi trọn buổi thoải mái.",
      "waitDesign": {
        "occupiedStrategy": "Tự phục vụ nước lọc mát & Wi-Fi 1 chạm mượt mà."
      },
      "recoveryPlaybook": {
        "trigger": "Khách làm đổ nước, Wi-Fi gián đoạn cục bộ hoặc bàn ghế ồn/ẩm ướt.",
        "owner": "Phục vụ",
        "sla": "<= 2 phút tại bàn",
        "action": "Mang bộ lau khô tức thì & chủ động chuyển khách sang bàn dự phòng yên tĩnh.",
        "compensation": "Pha bù miễn phí phần nước bị đổ mà không tính thêm phí."
      }
    },
    {
      "id": 7,
      "code": "S7",
      "name": "7. Rời quán & Sau trải nghiệm",
      "en": "Departure & Post-service",
      "goal": "Lấy xe nhanh chóng không phải chờ lâu; cảm thấy hài lòng và có động lực quay lại lần sau.",
      "timeOffPeak": "1 – 2 phút",
      "timePeak": "3 – 6 phút",
      "maxOff": 2,
      "maxPeak": 6,
      "isStayPhase": false,
      "isBottleneck": false,
      "physicalEvidence": [
        "Cửa ra vào",
        "Quầy tự thu gom ly (nếu có)",
        "Bãi giữ xe & Thẻ xe trả lại"
      ],
      "digitalEvidence": [
        "Tin nhắn cảm ơn & điểm tích lũy Zalo OA",
        "Voucher cho lần quay lại",
        "Trang đánh giá Google Maps / Fanpage"
      ],
      "customerFlows": [
        {
          "label": null,
          "connectorBefore": null,
          "color": "primary",
          "steps": [
            {
              "num": 1,
              "text": "Thu dọn laptop/tư trang, rời bàn (mang khay ra quầy thu gom nếu có) và đi ra cửa."
            },
            {
              "num": 2,
              "text": "Đưa thẻ giữ xe cho bảo vệ, nhận xe máy và di chuyển rời quán."
            },
            {
              "num": 3,
              "text": "(Sau trải nghiệm) Nhận điểm/voucher trên Zalo OA; để lại review Google Maps (tùy chọn)."
            }
          ]
        }
      ],
      "frontstageSteps": [
        {
          "step": "Step 1",
          "actor": "Thu ngân",
          "text": "Cúi đầu cảm ơn và chào tạm biệt khi khách đi ngang cửa."
        },
        {
          "step": "Step 2",
          "actor": "Bảo vệ",
          "text": "Thu lại thẻ xe, dắt xe quay đầu sẵn hướng ra đường & hỗ trợ quan sát giao thông."
        }
      ],
      "backstageSteps": [
        {
          "step": "Step 1",
          "actor": "Phục vụ",
          "text": "Dọn sạch ly còn lại, lau cồn mặt bàn & xếp ghế ngay ngắn (< 2 phút) để đón khách mới."
        },
        {
          "step": "Step 2",
          "actor": "Quản lý ca",
          "text": "(Cuối ca) Đóng ca POS, đối soát tiền mặt & chuyển khoản, kiểm kê tồn kho & đặt hàng hôm sau."
        }
      ],
      "support": [
        {
          "actor": "Hệ thống",
          "text": "CRM tự động gửi tin nhắn cảm ơn + điểm tích lũy + mã ưu đãi qua Zalo OA; Báo cáo doanh thu & kho cuối ngày."
        }
      ],
      "failPoint": "Xe của khách bị kẹt sâu bên trong 3–4 lớp xe khác khiến khách phải đợi 5–6 phút dưới nắng; hoặc nhân viên quên dọn bàn cũ.",
      "mitigation": "Bảo vệ sắp xếp chừa lối đi giữa các hàng xe; khách đưa thẻ sớm 1 phút hoặc báo qua bộ đàm cho quán có hầm xe.",
      "inventoryMapping": [
        {
          "actor": "Bảo vệ",
          "action": "Trả xe & hỗ trợ ra đường",
          "items": [
            "Hộp/khay thu hồi thẻ giữ xe",
            "Còi & gậy phản quang (buổi tối)"
          ]
        },
        {
          "actor": "Quản lý ca",
          "action": "Kết ca, đối soát & đặt hàng ngày mai",
          "items": [
            "Báo cáo đóng ca POS",
            "Sổ/App kiểm kê tồn kho cuối ngày",
            "Két sắt lưu tiền mặt"
          ]
        },
        {
          "actor": "Hệ thống",
          "action": "Chăm sóc sau bán & giữ chân khách",
          "items": [
            "Hệ thống CRM / Zalo OA gửi điểm & voucher",
            "Biểu mẫu khảo sát hài lòng (CSAT)"
          ]
        }
      ],
      "cxRole": "positive-ending",
      "emotion": 5,
      "peakEndTag": "Ra về nhẹ nhàng",
      "emotionNote": "Dắt xe sẵn hướng đi, trao lại trải nghiệm tích cực để đọng lại ký ức đẹp cuối hành trình.",
      "waitDesign": {
        "preProcessAck": "Quầy trả khay 1 bước không cần chờ dọn; Bảo vệ nhận thẻ xe và dắt xe ra lối thoáng ngay."
      },
      "recoveryPlaybook": {
        "trigger": "Kẹt dắt xe ra khỏi bãi giờ tan tầm hoặc phản hồi chưa hài lòng lúc ra về.",
        "owner": "Quản lý ca",
        "sla": "<= 60 giây trước khi rời quán",
        "action": "Hỗ trợ mở làn ra riêng cho xe đang vội; lắng nghe và xử lý hoàn thiện ngay trước khi khách rời cửa.",
        "compensation": "Tặng mã ưu đãi đồ uống cho lần ghé tiếp theo để hóa giải ấn tượng cuối."
      }
    }
  ],
  "inventoryCatalog": [
    {
      "item": "Cà phê hạt rang (Arabica/Blend) & Bột cà phê phin (Robusta)",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Chiết xuất Espresso, pha cà phê phin sữa đá",
      "stage": "S5 • Pha chế",
      "cycle": "Nhập 1–2 lần/tuần (FIFO)",
      "id": "inv-01"
    },
    {
      "item": "Cốt trà lá (Trà đen, Ô long, Trà lài, Matcha)",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Ủ cốt trà làm trà trái cây, trà sữa",
      "stage": "S5 • Pha chế",
      "cycle": "Ủ mới mỗi 4–6 tiếng; nhập tuần",
      "id": "inv-02"
    },
    {
      "item": "Đá viên tinh khiết (Đá bi / Đá mi)",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Pha đồ lạnh, xay đá xay, phục vụ trà đá",
      "stage": "S5, S6 • Pha chế & Ngồi lại",
      "cycle": "Giao hàng ngày (1–2 chuyến/ngày)",
      "id": "inv-03"
    },
    {
      "item": "Sữa đặc có đường, Sữa tươi thanh trùng/tiệt trùng, Sữa hạt",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Pha bạc xỉu, cà phê sữa đá, latte, trà sữa",
      "stage": "S5 • Pha chế",
      "cycle": "Nhập mỗi 1–2 ngày (bảo quản lạnh 2–4°C)",
      "id": "inv-04"
    },
    {
      "item": "Syrup, mứt trái cây, đường nước & trái cây tươi (cam, đào, sả, chanh)",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Pha chế trà trái cây, đá xay, soda",
      "stage": "S5 • Pha chế",
      "cycle": "Trái cây nhập hàng ngày; syrup theo tuần",
      "id": "inv-05"
    },
    {
      "item": "Topping nấu sẵn (Trân châu, thạch, kem cheese, flan)",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Thêm topping theo yêu cầu order",
      "stage": "S5 • Pha chế",
      "cycle": "Nấu mới đầu ca, dán nhãn hạn 4–8h",
      "id": "inv-06"
    },
    {
      "item": "Bánh ngọt trưng bày (Croissant, Tiramisu, Bông lan trứng muối...)",
      "cat": "Nguyên liệu F&B",
      "actor": "Thu ngân",
      "action": "Trưng bày tủ kính, upsell & giao kèm nước",
      "stage": "S3, S5 • Order & Nhận đồ",
      "cycle": "Nhập mỗi sáng từ bếp trung tâm/NCC",
      "id": "inv-07"
    },
    {
      "item": "Nước tinh khiết qua hệ thống lọc RO",
      "cat": "Nguyên liệu F&B",
      "actor": "Barista",
      "action": "Pha máy espresso, ủ trà, nước lọc cho khách",
      "stage": "S5, S6 • Pha chế & Ngồi lại",
      "cycle": "Liên tục; thay lõi lọc mỗi 3–6 tháng",
      "id": "inv-08"
    },
    {
      "item": "Máy pha Espresso 2 group & Máy xay hạt (Grinder)",
      "cat": "Máy móc & Dụng cụ Bar",
      "actor": "Barista",
      "action": "Xay hạt & chiết xuất espresso theo chuẩn",
      "stage": "S5 • Pha chế",
      "cycle": "Tài sản cố định; vệ sinh cuối ngày, bảo trì quý",
      "id": "inv-09"
    },
    {
      "item": "Máy xay sinh tố công nghiệp (Blender) & Bình đun nước nóng",
      "cat": "Máy móc & Dụng cụ Bar",
      "actor": "Barista",
      "action": "Làm món đá xay & cấp nước nóng ủ trà/phin",
      "stage": "S5 • Pha chế",
      "cycle": "Tài sản cố định; kiểm tra lưỡi dao hàng tuần",
      "id": "inv-10"
    },
    {
      "item": "Tủ mát bàn bar, Tủ đông & Thùng giữ nhiệt đựng đá",
      "cat": "Máy móc & Dụng cụ Bar",
      "actor": "Barista",
      "action": "Bảo quản sữa/topping/đá ngay tầm tay pha chế",
      "stage": "S5 • Pha chế",
      "cycle": "Cố định; kiểm tra nhiệt độ đầu/cuối ca",
      "id": "inv-11"
    },
    {
      "item": "Dụng cụ Bar (Phin, bình ủ trà, shaker, jigger, cân tiểu ly, ca đánh sữa, tamper)",
      "cat": "Máy móc & Dụng cụ Bar",
      "actor": "Barista",
      "action": "Định lượng chính xác và pha chế theo SOP",
      "stage": "S5 • Pha chế",
      "cycle": "Cố định; kiểm đếm & vệ sinh mỗi ca",
      "id": "inv-12"
    },
    {
      "item": "Lò vi sóng / Lò nướng mini & Kẹp gắp bánh",
      "cat": "Máy móc & Dụng cụ Bar",
      "actor": "Barista",
      "action": "Hâm nóng bánh ngọt trước khi ra món",
      "stage": "S5 • Pha chế",
      "cycle": "Cố định; vệ sinh cuối ngày",
      "id": "inv-13"
    },
    {
      "item": "Máy ép miệng ly & Khăn lau bar phân màu (vòi hơi/bàn/ly)",
      "cat": "Máy móc & Dụng cụ Bar",
      "actor": "Barista",
      "action": "Đóng gói đồ mang đi & giữ vệ sinh quầy bar",
      "stage": "S5 • Pha chế",
      "cycle": "Thay cuộn màng khi hết; giặt/khử khuẩn khăn hàng ngày",
      "id": "inv-14"
    },
    {
      "item": "Ly thủy tinh (size M/L), Tách sứ nóng + đĩa lót, Muỗng inox, Lót ly",
      "cat": "Bao bì & Phục vụ",
      "actor": "Barista",
      "action": "Phục vụ khách uống tại chỗ",
      "stage": "S5, S6 • Nhận đồ & Thưởng thức",
      "cycle": "Rửa quay vòng; bổ sung định kỳ do rơi vỡ",
      "id": "inv-15"
    },
    {
      "item": "Ly nhựa PET/PP (M/L), Ly giấy nóng + tay cầm chống nóng (Sleeve)",
      "cat": "Bao bì & Phục vụ",
      "actor": "Barista",
      "action": "Đựng đồ uống mang đi (Take-away / Delivery)",
      "stage": "S5 • Pha chế & Nhận đồ",
      "cycle": "Kiểm tồn hàng ngày; nhập hàng tuần",
      "id": "inv-16"
    },
    {
      "item": "Nắp ly (bằng/cầu/uống trực tiếp), Ống hút, Que khuấy, Túi chữ T, Khay giấy 2–4 ly",
      "cat": "Bao bì & Phục vụ",
      "actor": "Barista",
      "action": "Đóng gói chắc chắn chống đổ & cấp tại quầy tự phục vụ",
      "stage": "S5 • Nhận đồ",
      "cycle": "Bổ sung vào quầy mỗi ca; nhập hàng tuần",
      "id": "inv-17"
    },
    {
      "item": "Khay bưng nước chống trượt & Khay thu dọn ly bẩn",
      "cat": "Bao bì & Phục vụ",
      "actor": "Phục vụ",
      "action": "Giao đồ uống và thu dọn bàn nhanh",
      "stage": "S5, S6 • Nhận đồ & Ngồi lại",
      "cycle": "Cố định; rửa & lau khô liên tục",
      "id": "inv-18"
    },
    {
      "item": "Hộp đựng bánh giấy, Dao/Nĩa nhựa hoặc inox, Khăn giấy ăn",
      "cat": "Bao bì & Phục vụ",
      "actor": "Thu ngân",
      "action": "Đóng gói hoặc dọn bánh ngọt cho khách",
      "stage": "S3, S5 • Order & Nhận đồ",
      "cycle": "Bổ sung mỗi ca; nhập theo tuần",
      "id": "inv-19"
    },
    {
      "item": "Bình đựng trà đá / nước lọc miễn phí + Ly nhỏ tại quầy tự phục vụ",
      "cat": "Bao bì & Phục vụ",
      "actor": "Phục vụ",
      "action": "Châm nước lọc/trà đá cho khách ngồi lâu",
      "stage": "S6 • Thưởng thức",
      "cycle": "Châm bổ sung mỗi 30–60 phút",
      "id": "inv-20"
    },
    {
      "item": "Thẻ giữ xe nhựa cứng (hoặc vé giấy) & Bút phấn ghi biển số",
      "cat": "Bãi xe & Không gian",
      "actor": "Bảo vệ",
      "action": "Phát thẻ & đối chiếu trả xe chính xác",
      "stage": "S2, S7 • Gửi & Lấy xe",
      "cycle": "Kiểm đếm số thẻ đầu/cuối ca",
      "id": "inv-21"
    },
    {
      "item": "Tấm che yên xe chống nắng, Ô/dù lớn che mưa, Kệ để áo mưa",
      "cat": "Bãi xe & Không gian",
      "actor": "Bảo vệ",
      "action": "Bảo vệ xe & che mưa cho khách từ bãi xe vào cửa",
      "stage": "S2, S7 • Gửi & Lấy xe",
      "cycle": "Kiểm tra hàng ngày, thay khi rách/hỏng",
      "id": "inv-22"
    },
    {
      "item": "Còi điều phối, Gậy phản quang, Áo đồng phục bảo vệ, Biển báo bãi xe",
      "cat": "Bãi xe & Không gian",
      "actor": "Bảo vệ",
      "action": "Hướng dẫn xe vào bãi & hỗ trợ khách qua đường",
      "stage": "S2, S7 • Gửi & Lấy xe",
      "cycle": "Cố định theo nhân sự trực",
      "id": "inv-23"
    },
    {
      "item": "Bảng Standee chữ A, Menu đèn treo, Menu để bàn, Tủ mát kính trưng bày bánh",
      "cat": "Bãi xe & Không gian",
      "actor": "Thu ngân",
      "action": "Thu hút khách từ mặt tiền & giúp khách chọn món nhanh",
      "stage": "S1, S3 • Trước đến & Order",
      "cycle": "Cập nhật khi đổi menu/mùa chiến dịch",
      "id": "inv-24"
    },
    {
      "item": "Bàn ghế đa dạng (làm việc/nhóm), Ổ cắm điện gắn tường/sàn, Đèn & Cây xanh",
      "cat": "Bãi xe & Không gian",
      "actor": "Phục vụ",
      "action": "Đáp ứng nhu cầu làm việc laptop & tụ tập nhóm",
      "stage": "S4, S6 • Chọn chỗ & Ngồi lại",
      "cycle": "Kiểm tra an toàn điện & vệ sinh hàng ngày",
      "id": "inv-25"
    },
    {
      "item": "Vật tư vệ sinh & WC (Giấy VS, xà phòng, xịt phòng, nước lau bàn/sàn, túi rác)",
      "cat": "Bãi xe & Không gian",
      "actor": "Phục vụ",
      "action": "Giữ bàn ghế sạch sẽ & nhà vệ sinh thơm tho",
      "stage": "S6, S7 • Ngồi lại & Rời đi",
      "cycle": "Kiểm tra mỗi 45–60 phút; nhập theo tuần",
      "id": "inv-26"
    },
    {
      "item": "Máy POS cảm ứng + Màn hình phụ cho khách + Máy in bill (giấy K80) + Máy in tem",
      "cat": "IT / POS & Vận hành",
      "actor": "Thu ngân",
      "action": "Nhập đơn, in hóa đơn (kèm pass Wi-Fi) & đẩy tem sang Bar",
      "stage": "S3, S4, S5 • Order → Pha chế",
      "cycle": "Luôn trữ sẵn 5–10 cuộn giấy in & tem dự phòng",
      "id": "inv-27"
    },
    {
      "item": "Ngăn kéo đựng tiền (Cash drawer) + Quỹ tiền lẻ đầu ca (1k–50k)",
      "cat": "IT / POS & Vận hành",
      "actor": "Thu ngân",
      "action": "Thu tiền mặt & thối tiền nhanh không bị khựng",
      "stage": "S4 • Thanh toán",
      "cycle": "Chuẩn bị quỹ tiền lẻ cố định đầu mỗi ngày",
      "id": "inv-28"
    },
    {
      "item": "Standee VietQR động, Loa TingTing báo chuyển khoản, Máy quẹt thẻ mPOS",
      "cat": "IT / POS & Vận hành",
      "actor": "Thu ngân",
      "action": "Xác nhận thanh toán không tiền mặt tức thì, chống bill giả",
      "stage": "S4 • Thanh toán",
      "cycle": "Sạc pin mPOS/Loa hàng đêm; kiểm kết nối đầu ca",
      "id": "inv-29"
    },
    {
      "item": "Bộ 16–20 Thẻ rung (Pager) kèm đế sạc",
      "cat": "IT / POS & Vận hành",
      "actor": "Thu ngân",
      "action": "Thông báo khách ra quầy nhận nước khi pha chế xong",
      "stage": "S4, S5 • Thanh toán & Nhận đồ",
      "cycle": "Vệ sinh bề mặt & cắm sạc liên tục sau khi thu lại",
      "id": "inv-30"
    },
    {
      "item": "Hệ thống Internet cáp quang + Bộ phát Wi-Fi Mesh chịu tải cao",
      "cat": "IT / POS & Vận hành",
      "actor": "Quản lý ca",
      "action": "Đảm bảo khách WFH kết nối ổn định & POS không rớt mạng",
      "stage": "S4, S6 • Chọn chỗ & Ngồi lại",
      "cycle": "Giám sát liên tục; có 4G backup cho POS",
      "id": "inv-31"
    },
    {
      "item": "Bộ đàm liên lạc nội bộ (quán nhiều tầng), Camera an ninh, Bình PCCC, Tủ y tế",
      "cat": "IT / POS & Vận hành",
      "actor": "Quản lý ca",
      "action": "Điều phối nhanh giữa Bảo vệ – Thu ngân – Lầu trên & đảm bảo an toàn",
      "stage": "S2–S7 • Toàn hành trình",
      "cycle": "Sạc bộ đàm mỗi ca; kiểm định PCCC định kỳ",
      "id": "inv-32"
    },
    {
      "item": "Tem dán hạn sử dụng (Date sticker), Sổ/App kiểm kê kho & Két sắt chốt ca",
      "cat": "IT / POS & Vận hành",
      "actor": "Quản lý ca",
      "action": "Kiểm soát chất lượng ATTP, đối soát doanh thu & đặt hàng hôm sau",
      "stage": "S5, S7 • Hậu trường & Cuối ca",
      "cycle": "Kiểm kê cuối ngày; dán tem mỗi khi mở nắp/ủ mới",
      "id": "inv-33"
    }
  ],
  "failPoints": [
    {
      "stage": "S2 • Gửi xe",
      "title": "Quá tải bãi xe giờ cao điểm & trời mưa",
      "impact": "Khách bỏ đi ngay trước khi bước vào quán (mất doanh thu từ bước đầu).",
      "fix": "Tách xe take-away đậu ngoài cùng; ký bãi gửi xe liên kết dự phòng; luôn có sẵn 3–4 dù lớn & áo mưa bọc yên."
    },
    {
      "stage": "S3–S4 • Order & Thanh toán",
      "title": "Nghẽn hàng chờ sáng & lỗi xác nhận chuyển khoản",
      "impact": "Dân văn phòng vội giờ làm bỏ hàng chờ; rủi ro bill chuyển khoản giả.",
      "fix": "Dùng VietQR động sinh từ POS + Loa TingTing đọc tiền tự động; bố trí nhân viên cầm tablet nhận order sớm khi hàng > 5 người."
    },
    {
      "stage": "S5 • Pha chế (Bottleneck #1)",
      "title": "Đơn tại quán bị kẹt chung với đơn App Delivery",
      "impact": "Khách chờ 12–15+ phút mới có ly nước, trải nghiệm giảm mạnh.",
      "fix": "Tách vai Barista giờ cao điểm (máy pha nóng vs. trà/lạnh), giới hạn số đơn Delivery nhận đồng thời hoặc prep sẵn cốt trà/phin."
    },
    {
      "stage": "S6 • Ngồi lại làm việc",
      "title": "Wi-Fi chập chờn, thiếu ổ cắm & WC bẩn",
      "impact": "Nhóm khách ngồi làm việc (chiếm tỷ trọng lớn ở VN) không quay lại lần 2.",
      "fix": "Lắp Wi-Fi Mesh chịu tải 60–100 thiết bị; bổ sung ổ cắm cố định dọc tường; checklist vệ sinh WC mỗi 45–60 phút có chữ ký."
    },
    {
      "stage": "S5–S6 • Hậu trường & Kho",
      "title": "Hết đá viên tinh khiết hoặc sữa tươi giữa ca",
      "impact": "Phải báo hết món best-seller hoặc tạm dừng phục vụ đồ lạnh.",
      "fix": "Đặt ngưỡng tồn tối thiểu (Par level) trên POS, ký 2 NCC đá viên giao 2 khung giờ/ngày (sáng sớm & đầu giờ chiều)."
    }
  ],
  "experiencePromise": {
    "headline": "Đón xe không ướt, gọi món dưới 90 giây, thấy rõ thời gian chờ và luôn ra về nhẹ nhàng hài lòng.",
    "pillars": [
      "Hygiene không ma sát",
      "2 Đỉnh trải nghiệm (Đón tiếp & Handoff)",
      "Khôi phục tại chỗ <= 60s"
    ],
    "antiPatterns": [
      "Không bắt khách nhắc lại yêu cầu giữa Thu ngân và Barista",
      "Không để khách chờ vượt 10 giây hoặc xếp hàng mù mờ không ETA"
    ]
  },
  "targetPersonas": [
    {
      "name": "Dân văn phòng vội (Take-away)",
      "jtbd": "Nhận đúng ly cafe ngon dưới 5 phút kịp giờ họp sáng.",
      "edgeOutcome": "Nếu hàng >5 người, Thu ngân cầm máy tính bảng chốt đơn di động ngay hàng hoặc gợi ý món Cold Brew rót sẵn <60s."
    },
    {
      "name": "Người làm việc từ xa (Dine-in 2–3h)",
      "jtbd": "Ngồi yên tĩnh có Wi-Fi ổn định, ổ cắm và không bị làm phiền.",
      "edgeOutcome": "Nếu tầng yên tĩnh hết bàn có ổ cắm, Phục vụ chỉ định ổ cắm dự phòng hoặc tặng phiếu ưu tiên góc làm việc."
    },
    {
      "name": "Khách không đủ điều kiện (Xe quá khổ / Món hết nguyên liệu)",
      "jtbd": "Không mất công đứng chờ vô ích khi xe ô tô hoặc món signature hết hàng.",
      "edgeOutcome": "Bảo vệ chỉ dẫn bãi ô tô đối tác cách 40m; Thu ngân đề xuất 1 món tương đương kèm thử vị miễn phí thay vì chỉ báo 'hết'."
    }
  ],
  "cxScorecard": [
    {
      "metric": "Tỷ lệ hoàn thành đơn không bỏ hàng (Completion Rate)",
      "category": "KPI Cốt lõi",
      "baseline": "88%",
      "target": ">= 97%",
      "cadence": "Hàng tuần",
      "owner": "Quản lý ca"
    },
    {
      "metric": "Hài lòng khách hàng (CSAT)",
      "category": "KPI Cốt lõi",
      "baseline": "4.4 / 5",
      "target": ">= 4.8 / 5",
      "cadence": "Hàng tuần",
      "owner": "Quản lý ca"
    },
    {
      "metric": "Chi phí vận hành trên mỗi đơn (Cost / Transaction)",
      "category": "KPI Cốt lõi",
      "baseline": "14,200đ",
      "target": "<= 12,800đ",
      "cadence": "Hàng tháng",
      "owner": "Quản lý ca"
    },
    {
      "metric": "Tỷ lệ sử dụng kênh số / VietQR & Pre-order (Digital Take-up)",
      "category": "KPI Cốt lõi",
      "baseline": "64%",
      "target": ">= 85%",
      "cadence": "Hàng tuần",
      "owner": "Thu ngân"
    },
    {
      "metric": "Chỉ số nỗ lực khách hàng (CES 1–7, càng thấp càng tốt)",
      "category": "Effort Loyalty",
      "baseline": "2.6",
      "target": "<= 1.5",
      "cadence": "2 tuần/lần",
      "owner": "Quản lý ca"
    },
    {
      "metric": "Tỷ lệ khách quay lại trong 30 ngày / NPS",
      "category": "Relationship",
      "baseline": "38% / +41",
      "target": ">= 52% / >= +60",
      "cadence": "Hàng tháng",
      "owner": "Quản lý ca"
    }
  ],
  "validationPlan": [
    {
      "stage": "S2 • Đỗ xe",
      "dropOffSignal": "Khách quay đầu bỏ đi ở cổng > 3% vào giờ cao điểm hoặc trời mưa",
      "researchQuestion": "Điều gì khiến khách ngại dừng xe (thiếu người đón 5s đầu hay không thấy chỗ trống)?",
      "method": "Đếm quan sát tại cổng + hỏi nhanh 5 khách mới hàng tuần",
      "cadence": "Hàng tuần"
    },
    {
      "stage": "S3–S4 • Order",
      "dropOffSignal": "Khách rời hàng khi > 4 người chờ hoặc lỗi QR > 2%",
      "researchQuestion": "Khách vội sáng rời hàng vì thời gian chờ thực hay vì không rõ ETA?",
      "method": "Log thời gian POS + phỏng vấn ngắn khách Take-away",
      "cadence": "2 tuần/lần"
    },
    {
      "stage": "S5–S6 • Quầy & Ngồi",
      "dropOffSignal": "Chờ pha chế cao điểm > 8 phút hoặc rớt kết nối Wi-Fi tăng",
      "researchQuestion": "Trải nghiệm Peak #2 có bù đắp được độ trễ khi quá tải app giao hàng không?",
      "method": "Khảo sát QR trên thẻ rung + kiểm tra định kỳ 10 khách WFH",
      "cadence": "Hàng tháng"
    }
  ]
};

export const BLUEPRINT_DATA: BlueprintData = {
  title: raw.title,
  subtitle: raw.subtitle,
  businessModel: raw.businessModel,
  location: raw.location,
  offPeakLabel: raw.offPeakLabel,
  peakLabel: raw.peakLabel,
  peakDescription: raw.peakDescription,
  timeUnit: raw.timeUnit,
  stayPhaseNote: raw.stayPhaseNote,
  actors: raw.actors.map((a: any) => ({ ...a, hex: ACTOR_HEX[a.name] || "#09090b" })),
  stages: raw.stages,
  inventoryCatalog: raw.inventoryCatalog.map((it: any) => ({ ...it, zoneId: INV_ZONE_MAP[it.id] || "bar" })),
  failPoints: raw.failPoints,
  experiencePromise: raw.experiencePromise,
  targetPersonas: raw.targetPersonas,
  cxScorecard: raw.cxScorecard,
};
