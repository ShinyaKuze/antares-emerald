"""Bilingual editorial content for the Antares website.

EN is the default; 繁體中文 mirrors the approved source copy with grammatical
polish only (the source contained a few "We allows / We delivers" fragments).
`build_site.py` turns these structures into static HTML.
"""

# ---------------------------------------------------------------------------
# Industries — order follows the supplied Front Page table (01 → 08).
# ---------------------------------------------------------------------------
INDUSTRIES = [
    {
        "slug": "cloud-services",
        "num": "01",
        "name_en": "Cloud Services",
        "name_zh": "雲端服務",
        "tagline_en": "Elastic capacity that scales with your business",
        "tagline_zh": "彈性算力，隨業務需求擴展",
        "desc_en": "Provides cloud service providers and platform operators with scalable compute and infrastructure capacity, so they can extend services on demand, optimize resource allocation, and stay focused on their products and user experience.",
        "desc_zh": "為雲端服務供應商與平台營運商提供可擴展的算力與基礎設施容量，協助其隨需擴展服務、最佳化資源配置，並專注於產品與使用者體驗。",
        "services_en": "Antares provides cloud service providers and platform operators with scalable compute and infrastructure capacity, enabling them to extend service capabilities on demand, optimize resource allocation, and stay focused on their products and user experience.",
        "services_zh": "安塔里斯為雲端服務供應商與平台營運商提供可擴充的運算與基礎設施容量，使其能隨需擴展服務能力、最佳化資源配置，並專注於自身產品與使用者體驗。",
        "why_en": "As customer demand evolves, building and operating infrastructure in-house often involves substantial capital commitment and extended delivery cycles. Antares lets providers respond to shifting workloads with on-demand capacity while preserving service continuity and competitive positioning.",
        "why_zh": "隨著客戶需求不斷演變，自行建置與營運基礎設施往往需要龐大的資本投入與漫長的交付週期。安塔里斯讓服務供應商能以隨需容量因應工作負載的變化，同時維持服務連續性與競爭優勢。",
        "alt_en": "Ionic-blue illustration of a glowing cloud network streaming data points across a deep navy background.",
        "alt_zh": "深海軍藍背景上，發光的雲端網路與流動資料節點構成的離子藍插畫。",
    },
    {
        "slug": "machine-learning",
        "num": "02",
        "name_en": "Machine Learning",
        "name_zh": "機器學習",
        "tagline_en": "Move models from experimentation to production faster",
        "tagline_zh": "讓模型更快從實驗走向正式環境",
        "desc_en": "High-performance GPU compute and cluster environments for model training, fine-tuning, and inference—covering workloads from early experimentation to large-scale distributed training. Elastic capacity shortens iteration cycles and reduces upfront hardware investment.",
        "desc_zh": "提供面向模型訓練、微調與推論的高效能 GPU 算力與叢集環境，涵蓋從早期實驗到大規模分散式訓練的工作負載，以彈性容量加快迭代並減少硬體前期投入。",
        "services_en": "Antares delivers high-performance GPU compute and cluster environments for model training, fine-tuning, and inference, supporting workloads that range from early experimentation to large-scale distributed training.",
        "services_zh": "安塔里斯為模型訓練、微調與推論提供高效能 GPU 運算資源與叢集環境，支援從早期實驗到大規模分散式訓練的各類工作負載。",
        "why_en": "The pace of model iteration is a decisive competitive factor. With elastic capacity and high-performance infrastructure, Antares enables teams to shorten training cycles, accelerate experimentation, and avoid the upfront investment associated with hardware procurement.",
        "why_zh": "模型迭代速度是決定競爭力的關鍵因素。以彈性容量與高效能基礎設施，安塔里斯讓團隊縮短訓練週期、加快實驗節奏，並避免硬體採購所需的前期投資。",
        "alt_en": "Blue dotted neural-network matrix shaped like a series of luminous peaks against a dark field.",
        "alt_zh": "深色背景上如連綿光峰般排列的藍色點陣神經網路矩陣。",
    },
    {
        "slug": "financial-services",
        "num": "03",
        "name_en": "Financial Services",
        "name_zh": "金融服務",
        "tagline_en": "High performance with data governance built in",
        "tagline_zh": "高效能與資料治理並重",
        "desc_en": "Secure, dependable compute for quantitative analysis, risk modeling, fraud detection, and intelligent advisory—balancing high performance with the data governance requirements of financial institutions, while meeting strict standards for latency, data security, and regulatory compliance.",
        "desc_zh": "為量化分析、風險建模、詐欺偵測與智慧投顧提供安全可靠的算力，在滿足延遲、資料安全與法規遵循要求的同時，支持金融機構持續創新。",
        "services_en": "Antares provides secure, dependable compute for quantitative analysis, risk modeling, fraud detection, and intelligent advisory, balancing high performance with the data governance requirements of financial institutions.",
        "services_zh": "安塔里斯為量化分析、風險建模、詐欺偵測與智慧投顧提供安全可靠的運算資源，在高效能與金融機構的資料治理要求之間取得平衡。",
        "why_en": "Financial operations demand rigorous standards of latency, data security, and regulatory adherence. Antares combines high-performance compute with stable, well-governed infrastructure, enabling institutions to pursue innovation while maintaining compliance.",
        "why_zh": "金融營運對延遲、資料安全與法規遵循有嚴格的標準。安塔里斯結合高效能運算與穩定、治理完善的基礎設施，讓機構在追求創新的同時維持合規。",
        "alt_en": "Glowing blue market line climbing across a dark data grid with sweeping light trails.",
        "alt_zh": "深色資料網格上，發光的藍色行情折線不斷攀升，伴隨掃掠的光軌。",
    },
    {
        "slug": "physical-ai-robotics",
        "num": "04",
        "name_en": "Physical AI & Robotics",
        "name_zh": "實體 AI 與機器人",
        "tagline_en": "From virtual simulation to real-world deployment",
        "tagline_zh": "從虛擬模擬走向真實世界",
        "desc_en": "Training compute and large-scale simulation capacity for robotics and embodied AI, supporting sensor data processing, policy training, and validation in virtual environments. Higher throughput accelerates the path from algorithm to deployment.",
        "desc_zh": "為機器人與具身智慧提供訓練算力與大規模模擬容量，支援感測器資料處理、策略訓練與虛擬環境驗證，以更高處理量加速從演算法到部署的進程。",
        "services_en": "Antares supplies training compute and large-scale simulation capacity for robotics and embodied AI, supporting sensor data processing, policy training, and validation in virtual environments.",
        "services_zh": "安塔里斯為機器人與具身智慧提供訓練運算資源與大規模模擬容量，支援感測器資料處理、策略訓練，以及虛擬環境中的驗證。",
        "why_en": "Physical AI depends on extensive simulation and iterative refinement, placing considerable demands on compute scale and parallelism. Antares enables research and engineering teams to run simulation and training workloads at higher throughput, accelerating the path from algorithm to deployment.",
        "why_zh": "實體 AI 高度依賴大量的模擬與反覆迭代，對運算規模與平行處理能力有極高的要求。安塔里斯讓研究與工程團隊以更高的處理量執行模擬與訓練工作負載，加速從演算法到部署的進程。",
        "alt_en": "Abstract robotic arm reaching across a luminous simulation grid in cool blue light.",
        "alt_zh": "冷藍光中，抽象機械臂伸向發光模擬網格的畫面。",
    },
    {
        "slug": "retail-commerce",
        "num": "05",
        "name_en": "Retail & Commerce",
        "name_zh": "零售與商業",
        "tagline_en": "Elastic capacity for seasonal traffic peaks",
        "tagline_zh": "彈性應對季節性流量高峰",
        "desc_en": "Compute that spans the full pipeline from data analytics to real-time inference, powering personalization, demand forecasting, inventory optimization, and visual search. Elastic capacity absorbs seasonal peaks while balancing service quality and infrastructure cost.",
        "desc_zh": "以涵蓋資料分析到即時推論的算力，支撐個人化推薦、需求預測、庫存最佳化與視覺搜尋，並為季節性峰值提供彈性容量，在服務品質與成本之間保持平衡。",
        "services_en": "Antares underpins personalization, demand forecasting, inventory optimization, and visual search with compute that supports the full pipeline from data analytics to real-time inference.",
        "services_zh": "安塔里斯以運算資源支撐個人化推薦、需求預測、庫存最佳化與視覺搜尋，涵蓋從資料分析到即時推論的完整流程。",
        "why_en": "Retail traffic is distinctly seasonal, while customer experience is highly sensitive to responsiveness. Antares provides elastic capacity for peak demand, enabling merchants to uphold service quality while managing infrastructure costs.",
        "why_zh": "零售流量具有明顯的季節性，而顧客體驗又對回應速度高度敏感。安塔里斯為尖峰需求提供彈性容量，讓商家在控管基礎設施成本的同時維持服務品質。",
        "alt_en": "Abstract ion-blue data stream with luminous particles sweeping across a dotted field.",
        "alt_zh": "點陣場域上，帶有發光粒子的抽象離子藍資料流。",
    },
    {
        "slug": "media-entertainment",
        "num": "06",
        "name_en": "Media & Entertainment",
        "name_zh": "媒體與娛樂",
        "tagline_en": "Get creative work to final render, faster",
        "tagline_zh": "讓創意更快完成算圖",
        "desc_en": "GPU-accelerated compute for content generation, visual effects rendering, video processing, and game development—supporting both generative AI pipelines and established production workflows. On-demand capacity flexes with project schedules and helps shorten delivery timelines.",
        "desc_zh": "為內容生成、視覺特效算圖、影片處理與遊戲開發提供 GPU 加速算力，同時支援生成式 AI 流程與既有製作工作流程，以隨需容量配合專案節奏、縮短交付週期。",
        "services_en": "Antares provides GPU-accelerated compute for content generation, visual effects rendering, video processing, and game development, supporting both generative AI pipelines and established production workflows.",
        "services_zh": "安塔里斯為內容生成、視覺特效算圖、影片處理與遊戲開發提供 GPU 加速運算資源，同時支援生成式 AI 流程與既有製作工作流程。",
        "why_en": "Media production workloads are bursty and compute-intensive. By replacing fixed clusters with on-demand capacity, Antares enables production teams to allocate resources flexibly across project timelines and shorten delivery schedules.",
        "why_zh": "媒體製作工作負載具有突發性與高運算密度的特性。以隨需容量取代固定叢集，安塔里斯讓製作團隊能在專案時程內靈活調度資源，並縮短交付時程。",
        "alt_en": "Symmetrical blue light ribbons radiating from a luminous central creative spark.",
        "alt_zh": "從中央明亮創作火花向四周對稱輻射的藍色光帶。",
    },
    {
        "slug": "healthcare",
        "num": "07",
        "name_en": "Healthcare",
        "name_zh": "醫療保健",
        "tagline_en": "Secure compute that accelerates clinical translation",
        "tagline_zh": "以安全算力加速臨床轉化",
        "desc_en": "High-performance compute for medical imaging analysis, genomic research, drug discovery, and clinical decision support—meeting healthcare's demands for data processing capacity and security. Helps institutions and research teams move discoveries into clinical practice faster.",
        "desc_zh": "為醫學影像分析、基因體研究、藥物探索與臨床決策支援提供高效能運算，在滿足資料處理能力與安全要求的同時，協助機構加快將研究轉化為臨床應用。",
        "services_en": "Antares provides high-performance compute for medical imaging analysis, genomic research, drug discovery, and clinical decision support, meeting healthcare's requirements for data processing capacity and security.",
        "services_zh": "安塔里斯為醫學影像分析、基因體研究、藥物探索與臨床決策支援提供高效能運算資源，滿足醫療領域對資料處理能力與安全性的要求。",
        "why_en": "The scale and sensitivity of healthcare data present a dual challenge for infrastructure. Antares delivers the required compute while upholding data security, helping healthcare organizations and research teams accelerate the translation of research into clinical practice.",
        "why_zh": "醫療資料的規模與敏感性對基礎設施構成雙重挑戰。安塔里斯在提供所需運算資源的同時，堅守資料安全，協助醫療機構與研究團隊加快研究成果轉化為臨床應用。",
        "alt_en": "Blue waveform and double helix merging into a luminous molecular light field.",
        "alt_zh": "藍色波形與雙股螺旋融入發光分子光場的意象。",
    },
    {
        "slug": "other-industries",
        "num": "08",
        "name_en": "Other Industries",
        "name_zh": "其他產業",
        "tagline_en": "General-purpose compute for diverse requirements",
        "tagline_zh": "通用算力，回應差異化需求",
        "desc_en": "General-purpose compute infrastructure for manufacturing, energy, transportation, education, and the public sector, supporting AI training and inference, data analytics, and high-performance computing. Flexible, elastic infrastructure adapts to varied business scenarios.",
        "desc_zh": "為製造、能源、運輸、教育與公共部門等領域提供通用算力基礎設施，支援 AI 訓練與推論、資料分析及高效能運算，以靈活、彈性的基礎設施適配不同業務情境。",
        "services_en": "Antares provides general-purpose compute infrastructure for sectors such as manufacturing, energy, transportation, education, and the public sector, supporting AI training and inference, data analytics, and high-performance computing.",
        "services_zh": "安塔里斯為製造、能源、運輸、教育與公共部門等領域提供通用運算基礎設施，支援 AI 訓練與推論、資料分析及高效能運算。",
        "why_en": "As digital transformation progresses, demand for compute continues to grow across sectors, though its shape varies considerably. Antares offers versatile, elastic infrastructure that adapts to diverse requirements, enabling organizations in every industry to access compute on demand and concentrate on innovation within their core business.",
        "why_zh": "隨著數位轉型的推進，各產業對運算的需求持續成長，但需求形態差異極大。安塔里斯提供多功能、具彈性的基礎設施，能適應多元需求，讓各產業的組織都能隨需取得運算資源，並專注於核心業務的創新。",
        "alt_en": "Abstract hub of interconnected blue pathways and glowing data nodes.",
        "alt_zh": "相互連結的藍色路徑與發光資料節點組成的抽象樞紐。",
    },
]

INDUSTRY_BY_SLUG = {x["slug"]: x for x in INDUSTRIES}

# ---------------------------------------------------------------------------
# Solutions — 13 capability domains supplied in the artwork brief.
# ---------------------------------------------------------------------------
HPC_CAPABILITIES = [
    {
        "slug": "advanced-cooling-architecture",
        "title_en": "Advanced Cooling Architecture",
        "title_zh": "先進冷卻架構",
        "desc_en": "A high-efficiency cooling architecture — integrating liquid cooling, precision air conditioning, and optimized airflow management — is essential to dissipate extreme rack-level heat loads, preserve equipment reliability, and drive continuous improvement in power usage effectiveness (PUE).",
        "desc_zh": "高效能的冷卻架構——整合液冷、精密空調與最佳化氣流管理——對於消散極高的機櫃級熱負載、維持設備可靠度，以及持續提升電力使用效率（PUE）至關重要。",
    },
    {
        "slug": "high-reliability-power",
        "title_en": "High-Reliability Power Distribution",
        "title_zh": "高可靠度供配電系統",
        "desc_en": "Dual-feed, high-availability power distribution built on N+1 or 2N topology delivers clean and stable electricity to compute, storage, and network infrastructure while eliminating single points of failure.",
        "desc_zh": "採用雙迴路供電、以 N+1 或 2N 拓撲建構的高可用性配電系統，為運算、儲存與網路設施提供潔淨且穩定的電力，同時消除單點故障。",
    },
    {
        "slug": "backup-power-continuity",
        "title_en": "Backup Power and Continuity Assurance",
        "title_zh": "備援電力與營運不中斷保障",
        "desc_en": "Uninterruptible power supplies, on-site generation, and automated transfer mechanisms guarantee continuity of mission-critical operations during grid disturbances, while enabling orderly load shedding and controlled shutdown when required.",
        "desc_zh": "不斷電系統（UPS）、現場發電機組與自動切換機制，可確保市電異常期間關鍵任務營運不中斷，並在必要時進行有序的負載卸載與可控停機。",
    },
    {
        "slug": "high-speed-network-fabric",
        "title_en": "High-Speed and Low-Latency Network Fabric",
        "title_zh": "高速低延遲網路互連架構",
        "desc_en": "A high-bandwidth, low-latency, non-blocking or low-contention interconnect fabric with redundant paths is required to support tightly coupled HPC workloads, large-scale data movement, and distributed storage access.",
        "desc_zh": "需具備高頻寬、低延遲、無阻塞或低競爭的互連網路架構，並搭配備援路徑，以支援緊密耦合的 HPC 工作負載、大規模資料傳輸及分散式儲存存取。",
    },
    {
        "slug": "redundancy-fault-tolerance",
        "title_en": "Redundancy and Fault Tolerance",
        "title_zh": "備援與容錯機制",
        "desc_en": "Component-, system-, and facility-level redundancy, coupled with concurrent maintainability, sustains service availability and prevents localized failures from escalating into operational outages.",
        "desc_zh": "零件、系統與設施層級的備援設計，結合線上維護能力，可持續維持服務可用性，避免局部故障擴大為營運中斷。",
    },
    {
        "slug": "intelligent-monitoring-operations",
        "title_en": "Intelligent Monitoring and Operations",
        "title_zh": "智慧監控與維運",
        "desc_en": "Integrated DCIM, environmental telemetry, and AI-assisted analytics provide real-time operational visibility, predictive maintenance, and rapid fault isolation, shifting operations from reactive response to proactive management.",
        "desc_zh": "整合式 DCIM、環境遙測與 AI 輔助分析，提供即時的營運可視性、預測性維護與快速故障隔離，使維運模式從被動回應轉變為主動管理。",
    },
    {
        "slug": "layered-physical-security",
        "title_en": "Layered Physical Security",
        "title_zh": "多層次實體安全防護",
        "desc_en": "Layered physical security — encompassing perimeter protection, zone-based access control, identity verification, video surveillance, and audit trails — safeguards high-value assets, intellectual property, and sensitive data against unauthorized access.",
        "desc_zh": "多層次實體安全防護——涵蓋周界防護、分區門禁管制、身分驗證、視訊監控與稽核軌跡——可保護高價值資產、智慧財產及敏感資料，防範未經授權的存取。",
    },
]

AI_CAPABILITIES = [
    {
        "slug": "ai-accelerator-adoption",
        "title_en": "Continuous Adoption of State-of-the-Art AI Accelerators",
        "title_zh": "持續導入最先進的 AI 加速器",
        "desc_en": "Sustained investment in the latest-generation accelerators ensures that training and inference workloads achieve optimal throughput, latency, and cost-efficiency as model complexity escalates.",
        "desc_zh": "持續投資最新一代加速器，確保訓練與推論工作負載在模型複雜度不斷提升的同時，仍能達到最佳的處理量、延遲與成本效益。",
    },
    {
        "slug": "regulatory-compliance-governance",
        "title_en": "Regulatory Compliance and AI Governance",
        "title_zh": "法規遵循與 AI 治理",
        "desc_en": "Robust governance frameworks aligned with evolving global regulations — including data privacy mandates and AI-specific legislation — ensure transparent, auditable, and responsible operation across all jurisdictions.",
        "desc_zh": "健全的治理框架緊密契合不斷演進的全球法規，包括資料隱私規範與 AI 專門立法，確保在所有司法管轄區都能透明、可稽核且負責任地營運。",
    },
    {
        "slug": "enterprise-customer-support",
        "title_en": "Enterprise-Grade Customer Support",
        "title_zh": "企業級客戶支援",
        "desc_en": "A mature, enterprise-grade support model with defined SLAs, 24/7 expert escalation, and proactive account management sustains customer trust and maximizes uptime for mission-critical deployments.",
        "desc_zh": "成熟的企業級支援模式，搭配明確的服務等級協定（SLA）、24 小時全年無休的專家支援，以及主動式客戶管理，可持續鞏固客戶信任，並讓關鍵任務部署的上線時間最大化。",
    },
    {
        "slug": "scalable-data-center-footprint",
        "title_en": "Scalable Data Center Footprint",
        "title_zh": "可擴充的資料中心規模",
        "desc_en": "A modular, standards-based expansion roadmap across power, cooling, and floor space accommodates surging compute demand and enables capacity to be added without operational disruption.",
        "desc_zh": "模組化、標準化的擴充藍圖，涵蓋電力、冷卻與機房空間，可滿足激增的運算需求，並在不影響營運的前提下新增容量。",
    },
    {
        "slug": "sustainability-energy-efficiency",
        "title_en": "Sustainability and Energy Efficiency",
        "title_zh": "永續發展與能源效率",
        "desc_en": "Energy-aware infrastructure design, renewable power procurement, and advanced cooling strategies reduce operational carbon footprint while improving power usage effectiveness (PUE) and long-term cost sustainability.",
        "desc_zh": "以能源效率為考量的基礎設施設計、再生能源採購，以及先進的冷卻策略，可降低營運碳足跡，同時改善電力使用效率（PUE）與長期成本的可持續性。",
    },
    {
        "slug": "security-model-asset-protection",
        "title_en": "Security and Model Asset Protection",
        "title_zh": "安全防護與模型資產保護",
        "desc_en": "End-to-end security — encompassing tenant isolation, encryption, and rigorous access governance — protects proprietary models, sensitive datasets, and intellectual property throughout the infrastructure lifecycle.",
        "desc_zh": "端對端的安全防護——涵蓋租戶隔離、加密與嚴謹的存取治理——可在基礎設施的整個生命週期中，保護專有模型、敏感資料集與智慧財產。",
    },
]

# ---------------------------------------------------------------------------
# Contact enquiry options / intent prefill.
# ---------------------------------------------------------------------------
INTERESTS = {
    "hpc-data-center": {
        "en": "High-Performance Computing Data Center Solution",
        "zh": "高效能運算（HPC）資料中心解決方案",
    },
    "ai-infrastructure": {
        "en": "Growth-Oriented AI Infrastructure",
        "zh": "成長型 AI 基礎設施",
    },
}
for _ind in INDUSTRIES:
    INTERESTS[_ind["slug"]] = {"en": _ind["name_en"], "zh": _ind["name_zh"]}

GPU_OPTIONS = [
    ("", "Select a platform", "選擇平台"),
    ("nvidia-vr200-nvl72", "NVIDIA VR200 NVL72", "NVIDIA VR200 NVL72"),
    ("nvidia-gb300-nvl72", "NVIDIA GB300 NVL72", "NVIDIA GB300 NVL72"),
    ("nvl72-hgx-b300", "NVL72 HGX B300", "NVL72 HGX B300"),
    ("other", "Other", "其他"),
]

# ---------------------------------------------------------------------------
# FAQ — answers are grounded in the supplied capability and company copy.
# ---------------------------------------------------------------------------
FAQS = [
    {
        "q_en": "What workloads can Antares infrastructure support?",
        "q_zh": "安塔里斯的基礎設施支援哪些工作負載？",
        "a_en": "Our infrastructure is designed for AI training, inference, and scientific computing, as well as simulation, data analytics, and other high-performance computing workloads. We serve developers, enterprises, and research organizations across our eight focus industries.",
        "a_zh": "我們的基礎設施專為 AI 訓練、推論與科學運算打造，也支援模擬、資料分析及其他高效能運算工作負載。我們服務涵蓋八大重點產業的開發者、企業與研究機構。",
    },
    {
        "q_en": "Can capacity scale as our requirements grow?",
        "q_zh": "隨著需求成長，容量可以擴充嗎？",
        "a_en": "Yes. Our growth-oriented AI infrastructure is built around modular expansion across power, cooling, and floor space. A standards-based roadmap allows capacity to be added without operational disruption.",
        "a_zh": "可以。我們的成長型 AI 基礎設施以電力、冷卻與機房空間的模組化擴充為核心，並透過標準化的擴充藍圖，在不影響營運的前提下新增容量。",
    },
    {
        "q_en": "Which GPU platforms can I inquire about?",
        "q_zh": "我可以洽詢哪些 GPU 平台？",
        "a_en": "The current inquiry options are NVIDIA VR200 NVL72, NVIDIA GB300 NVL72, and NVL72 HGX B300. If your requirements call for something else, choose “Other” and tell us what you have in mind.",
        "a_zh": "目前表單提供的洽詢選項為 NVIDIA VR200 NVL72、NVIDIA GB300 NVL72 與 NVL72 HGX B300。若您有其他需求，請選擇「其他」並說明您的規劃。",
    },
    {
        "q_en": "How does Antares approach reliability and security?",
        "q_zh": "安塔里斯如何確保可靠度與安全？",
        "a_en": "Reliability is designed in at every layer: dual-feed power distribution, backup power, redundant network paths, and fault-tolerant systems. Physical security and end-to-end data security are layered on top, supported by intelligent monitoring and operations.",
        "a_zh": "我們將可靠度設計進每一個層面：雙迴路供配電、備援電力、網路備援路徑與容錯系統。同時以多層次實體安全與端對端資料安全防護疊加其上，並由智慧監控與維運提供支援。",
    },
    {
        "q_en": "Can you support compliance and AI governance needs?",
        "q_zh": "安塔里斯能支援法規遵循與 AI 治理需求嗎？",
        "a_en": "Yes. We work within governance frameworks aligned with applicable global regulations, including data privacy requirements and AI-specific legislation. Tenant isolation, encryption, and access governance help protect proprietary models and sensitive datasets.",
        "a_zh": "可以。我們的治理框架緊密契合適用的全球法規，包括資料隱私規範與 AI 專門立法。透過租戶隔離、加密與存取治理，協助保護專有模型與敏感資料集。",
    },
    {
        "q_en": "What happens after I submit the form?",
        "q_zh": "送出表單後會發生什麼？",
        "a_en": "Your inquiry reaches the Antares team with the details you provide. We review the workload, scale, and delivery requirements, then follow up by email to discuss the right next step. You can also write directly to hello@antares.cloud.",
        "a_zh": "您提供的資訊會傳達給安塔里斯團隊。我們會先評估您的工作負載、規模與交付需求，再透過電子郵件與您聯繫，討論合適的下一步。您也可以直接來信 hello@antares.cloud。",
    },
]

# ---------------------------------------------------------------------------
# Closing call-to-action bands (one per page; intentionally distinct).
# ---------------------------------------------------------------------------
CTAS = {
    "home": {
        "eyebrow_en": "Start a conversation",
        "eyebrow_zh": "開始對話",
        "title_en": "Let the Next Stage of Compute Growth<br>Begin with Reliable Infrastructure",
        "title_zh": "讓算力成長的下一階段，<br>從可靠的基礎設施開始。",
        "lead_en": "Share your AI and high-performance computing workloads, scale, and delivery plans with us.",
        "lead_zh": "歡迎分享您的 AI 與高效能運算工作負載、規模與交付計畫。",
        "cta_en": "Contact Our Team",
        "cta_zh": "聯絡我們的團隊",
        "href": "/contact/",
    },
    "solutions": {
        "eyebrow_en": "Let's talk infrastructure",
        "eyebrow_zh": "開始對話",
        "title_en": "The right infrastructure starts<br>with the right conversation.",
        "title_zh": "理想的基礎設施，<br>始於一場深入的對話。",
        "lead_en": "Tell us what you are building, where it needs to run, and how you expect it to grow. We will help you identify the right path.",
        "lead_zh": "告訴我們您正在打造什麼、預計在哪裡運行，以及未來的成長規劃。我們將協助您找到合適的方向。",
        "cta_en": "Discuss your workload",
        "cta_zh": "討論您的需求",
        "href": "/contact/?interest=general",
    },
    "industries": {
        "eyebrow_en": "Start a conversation",
        "eyebrow_zh": "開始對話",
        "title_en": "Your industry has its own pace.<br>Let's build infrastructure that keeps up.",
        "title_zh": "每個產業都有自己的節奏。<br>讓我們打造跟得上的基礎設施。",
        "lead_en": "From your first workload to your next stage of growth, talk to us about what your organization needs to achieve.",
        "lead_zh": "從第一個工作負載到下一個成長階段，與我們談談您的組織希望達成的目標。",
        "cta_en": "Start a conversation",
        "cta_zh": "開始對話",
        "href": "/contact/?interest=general",
    },
    "company": {
        "eyebrow_en": "Build with Antares",
        "eyebrow_zh": "與安塔里斯同行",
        "title_en": "Bring your infrastructure ambitions<br>to a team built for the long term.",
        "title_zh": "把基礎設施的雄心，<br>交給以長期主義為本的團隊。",
        "lead_en": "Whether you are planning a new facility or expanding for the next generation of AI, we welcome the conversation.",
        "lead_zh": "無論您正在規劃新的設施，或為下一代 AI 擴充既有容量，我們都期待與您交流。",
        "cta_en": "Meet with our team",
        "cta_zh": "與我們的團隊會面",
        "href": "/contact/?interest=general",
    },
}

PARTNERS = [
    ("nvidia", "NVIDIA"),
    ("amd", "AMD"),
    ("asus", "ASUS"),
    ("gigabyte", "GIGABYTE"),
    ("hpe", "HPE"),
    ("intel", "Intel"),
]
