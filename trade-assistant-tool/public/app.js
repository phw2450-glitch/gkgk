const COLORS = {
  protein: "#2f7f77",
  carbs: "#e78a44",
  fat: "#f2c84b",
  olive: "#54745a",
  citrus: "#f0b43f",
  tomato: "#d96142",
  berry: "#b34f70",
  sky: "#5798ad",
  line: "rgba(55, 62, 39, 0.14)",
};

const SAMPLE_FOODS = [
  {
    id: "greek-yogurt",
    name: "그릭요거트 볼",
    serving: "1 bowl (280 g)",
    calories: 360,
    carbs: 48,
    protein: 24,
    fat: 8,
    sugar: 22,
    fiber: 6,
    sodium: 120,
  },
  {
    id: "salmon-box",
    name: "연어 현미 도시락",
    serving: "1 tray (430 g)",
    calories: 610,
    carbs: 70,
    protein: 35,
    fat: 21,
    sugar: 6,
    fiber: 8,
    sodium: 850,
  },
  {
    id: "chicken-salad",
    name: "닭가슴살 샐러드",
    serving: "1 bowl (320 g)",
    calories: 430,
    carbs: 28,
    protein: 38,
    fat: 18,
    sugar: 8,
    fiber: 9,
    sodium: 620,
  },
  {
    id: "ramen",
    name: "라면 한 그릇",
    serving: "1 bowl (550 g)",
    calories: 500,
    carbs: 78,
    protein: 12,
    fat: 17,
    sugar: 4,
    fiber: 3,
    sodium: 1800,
  },
  {
    id: "energy-bar",
    name: "에너지바",
    serving: "1 bar (55 g)",
    calories: 230,
    carbs: 32,
    protein: 10,
    fat: 7,
    sugar: 16,
    fiber: 4,
    sodium: 180,
  },
  {
    id: "avocado-toast",
    name: "아보카도 토스트",
    serving: "1 plate (210 g)",
    calories: 420,
    carbs: 42,
    protein: 15,
    fat: 24,
    sugar: 5,
    fiber: 11,
    sodium: 540,
  },
];

const LAB_FOODS = [
  {
    id: "lemon",
    code: "LE",
    name: "레몬",
    category: "산성 과일",
    serving: "100 g",
    nutrition: { calories: 29, carbs: 9.3, protein: 1.1, fat: 0.3, sugar: 2.5, fiber: 2.8, sodium: 2, vitaminC: 53, water: 89 },
    compounds: [
      { name: "구연산", role: "신맛과 낮은 pH를 만드는 유기산" },
      { name: "비타민 C", role: "산화와 열에 민감한 수용성 비타민" },
      { name: "리모넨", role: "껍질 향을 내는 휘발성 정유 성분" },
      { name: "펙틴", role: "과육의 점성과 젤 형성에 관여" },
    ],
    traits: { heatSensitive: 82, freezeCellDamage: 56, waterSoluble: 92, oxygenSensitive: 62, acidStable: 92, oilSoluble: 58, pigmentSensitive: 18, pungency: 0, starch: 0, proteinReactive: 8 },
    notes: {
      heat: "레몬은 가열하면 상큼한 향 성분이 빠르게 날아가고 비타민 C가 줄어들 수 있습니다.",
      freeze: "냉동 후 해동하면 세포벽이 약해져 즙이 쉽게 나오지만 산미는 비교적 유지됩니다.",
      water: "물에 닿으면 구연산과 비타민 C가 물로 빠져나와 레몬물이 됩니다.",
      oxygen: "자른 면이 공기에 닿으면 비타민 C가 산화되지만 낮은 pH 덕분에 갈변은 약합니다.",
      acid: "이미 산성이 강해서 추가 산성 환경에서는 큰 변화보다 산미 강화가 중심입니다.",
      oil: "껍질의 리모넨 같은 향 성분은 기름에 잘 옮겨가 향유처럼 느껴질 수 있습니다.",
    },
  },
  {
    id: "strawberry",
    code: "ST",
    name: "딸기",
    category: "붉은 과일",
    serving: "100 g",
    nutrition: { calories: 32, carbs: 7.7, protein: 0.7, fat: 0.3, sugar: 4.9, fiber: 2, sodium: 1, vitaminC: 59, water: 91 },
    compounds: [
      { name: "안토시아닌", role: "붉은 색을 내는 폴리페놀 색소" },
      { name: "비타민 C", role: "열, 산소, 물에 민감한 수용성 비타민" },
      { name: "펙틴", role: "과육의 무름과 잼의 점도에 관여" },
      { name: "에스터 향 성분", role: "딸기의 달콤한 향을 만드는 휘발성 성분" },
    ],
    traits: { heatSensitive: 78, freezeCellDamage: 78, waterSoluble: 74, oxygenSensitive: 70, acidStable: 68, oilSoluble: 20, pigmentSensitive: 72, pungency: 0, starch: 0, proteinReactive: 5 },
    notes: {
      heat: "딸기는 가열하면 향은 줄고 펙틴과 당이 농축되어 잼 같은 질감으로 변합니다.",
      freeze: "냉동하면 얼음 결정 때문에 해동 시 물러지고 과즙이 빠져나오기 쉽습니다.",
      water: "물에 오래 닿으면 당, 산, 향 성분 일부가 희석되고 표면이 물러질 수 있습니다.",
      oxygen: "자른 딸기는 산소와 만나 향과 비타민 C가 줄어들며 색이 탁해질 수 있습니다.",
      acid: "약한 산성 환경은 붉은 색을 비교적 선명하게 유지하는 데 도움이 됩니다.",
      oil: "기름에는 잘 녹는 성분이 많지 않아 향 추출 효과는 레몬이나 고추보다 약합니다.",
    },
  },
  {
    id: "chili",
    code: "CH",
    name: "고추",
    category: "매운 채소",
    serving: "100 g",
    nutrition: { calories: 40, carbs: 9, protein: 2, fat: 0.4, sugar: 5.3, fiber: 1.5, sodium: 7, vitaminC: 144, water: 88 },
    compounds: [
      { name: "캡사이신", role: "매운맛을 내며 물보다 기름에 잘 이동" },
      { name: "카로티노이드", role: "빨간색과 주황색 색감을 만드는 지용성 색소" },
      { name: "비타민 C", role: "신선 고추에 많은 수용성 비타민" },
      { name: "플라보노이드", role: "향과 쓴맛, 항산화 특성에 관여" },
    ],
    traits: { heatSensitive: 74, freezeCellDamage: 55, waterSoluble: 38, oxygenSensitive: 48, acidStable: 55, oilSoluble: 92, pigmentSensitive: 56, pungency: 96, starch: 0, proteinReactive: 10 },
    notes: {
      heat: "고추는 가열해도 매운맛은 비교적 남지만 비타민 C와 신선한 향은 줄어듭니다.",
      freeze: "냉동하면 조직은 부드러워지지만 매운맛 성분은 크게 사라지지 않습니다.",
      water: "캡사이신은 물에 잘 녹지 않아 물에 담가도 매운맛 제거 효과는 제한적입니다.",
      oxygen: "자른 고추는 향과 색이 서서히 약해지고 건조되며 매운맛은 농축되어 느껴질 수 있습니다.",
      acid: "식초나 레몬즙과 만나면 매운맛이 둥글게 느껴지고 피클처럼 저장성이 올라갑니다.",
      oil: "캡사이신과 카로티노이드가 기름으로 잘 빠져나와 고추기름처럼 변합니다.",
    },
  },
  {
    id: "apple",
    code: "AP",
    name: "사과",
    category: "과일",
    serving: "100 g",
    nutrition: { calories: 52, carbs: 13.8, protein: 0.3, fat: 0.2, sugar: 10.4, fiber: 2.4, sodium: 1, vitaminC: 4.6, water: 86 },
    compounds: [
      { name: "폴리페놀", role: "갈변 반응의 기질이 되는 항산화 성분" },
      { name: "폴리페놀 산화효소", role: "자른 면의 효소적 갈변에 관여" },
      { name: "펙틴", role: "아삭함과 조리 시 부드러움에 관여" },
      { name: "과당", role: "단맛과 가열 시 농축감에 관여" },
    ],
    traits: { heatSensitive: 42, freezeCellDamage: 66, waterSoluble: 54, oxygenSensitive: 90, acidStable: 60, oilSoluble: 12, pigmentSensitive: 46, pungency: 0, starch: 5, proteinReactive: 4 },
    notes: {
      heat: "사과는 가열하면 펙틴이 풀리며 부드러워지고 당이 농축되어 단맛이 도드라집니다.",
      freeze: "냉동 후 해동하면 아삭함이 크게 줄고 과즙이 빠져나오기 쉽습니다.",
      water: "물에 담그면 표면 산소 접촉은 줄지만 향과 당 일부가 희석될 수 있습니다.",
      oxygen: "사과의 자른 면은 산소와 효소가 만나 빠르게 갈변할 수 있습니다.",
      acid: "레몬즙 같은 산은 효소 활성을 낮춰 갈변을 늦추는 데 도움이 됩니다.",
      oil: "기름과의 직접 반응은 크지 않지만 구우면 표면 열전달이 좋아져 갈색화가 빨라집니다.",
    },
  },
  {
    id: "onion",
    code: "ON",
    name: "양파",
    category: "향신 채소",
    serving: "100 g",
    nutrition: { calories: 40, carbs: 9.3, protein: 1.1, fat: 0.1, sugar: 4.2, fiber: 1.7, sodium: 4, vitaminC: 7.4, water: 89 },
    compounds: [
      { name: "황화합물", role: "매운 향과 눈물 유발 성분의 기반" },
      { name: "퀘르세틴", role: "양파 껍질과 겉부분에 많은 폴리페놀" },
      { name: "프럭탄", role: "단맛과 장내 발효성 탄수화물에 관여" },
      { name: "환원당", role: "가열 시 갈색화와 단맛 강화에 관여" },
    ],
    traits: { heatSensitive: 48, freezeCellDamage: 64, waterSoluble: 62, oxygenSensitive: 50, acidStable: 52, oilSoluble: 45, pigmentSensitive: 25, pungency: 58, starch: 0, proteinReactive: 12 },
    notes: {
      heat: "양파는 가열하면 매운 향이 줄고 당이 농축되며 캐러멜화와 마이야르 향이 생깁니다.",
      freeze: "냉동하면 조직이 무너져 생식용 아삭함은 줄지만 볶음용으로는 쓰기 쉬워집니다.",
      water: "물에 담그면 매운 수용성 성분이 빠져나와 맛이 순해질 수 있습니다.",
      oxygen: "절단 후 공기와 만나 매운 향 성분이 만들어지고 시간이 지나면 향이 둔해집니다.",
      acid: "산성 절임에서는 매운맛이 둥글어지고 저장 중 색과 향이 안정됩니다.",
      oil: "기름에 볶으면 향 성분이 기름으로 퍼지고 갈색화 향이 강해집니다.",
    },
  },
  {
    id: "garlic",
    code: "GA",
    name: "마늘",
    category: "향신 채소",
    serving: "100 g",
    nutrition: { calories: 149, carbs: 33, protein: 6.4, fat: 0.5, sugar: 1, fiber: 2.1, sodium: 17, vitaminC: 31, water: 59 },
    compounds: [
      { name: "알리신", role: "마늘을 으깰 때 생성되는 강한 향 성분" },
      { name: "알리이나아제", role: "알리신 생성을 돕는 효소" },
      { name: "황화합물", role: "마늘 특유의 향과 열 변화에 관여" },
      { name: "당과 아미노산", role: "구울 때 갈색화와 고소한 향을 만듦" },
    ],
    traits: { heatSensitive: 66, freezeCellDamage: 48, waterSoluble: 46, oxygenSensitive: 58, acidStable: 44, oilSoluble: 72, pigmentSensitive: 18, pungency: 78, starch: 0, proteinReactive: 24 },
    notes: {
      heat: "마늘은 가열하면 알리신의 날카로운 향이 줄고 고소한 황화합물 향으로 바뀝니다.",
      freeze: "냉동하면 조직이 약해져 다지기 쉬워지고 해동 후 향이 빠르게 퍼집니다.",
      water: "물에 닿으면 매운맛 일부가 빠져나가지만 향의 핵심은 으깨는 정도에 더 크게 좌우됩니다.",
      oxygen: "다진 뒤 공기와 만나면 알리신 생성이 진행되다가 시간이 지나며 다른 황화합물로 바뀝니다.",
      acid: "산성 환경에서는 마늘이 파랗거나 초록빛을 띠는 색 변화가 생길 수 있습니다.",
      oil: "기름에는 향 성분이 잘 배어 마늘기름이 되지만 너무 높은 열에서는 쉽게 탑니다.",
    },
  },
  {
    id: "potato",
    code: "PO",
    name: "감자",
    category: "전분 식품",
    serving: "100 g",
    nutrition: { calories: 77, carbs: 17, protein: 2, fat: 0.1, sugar: 0.8, fiber: 2.2, sodium: 6, vitaminC: 20, water: 79 },
    compounds: [
      { name: "전분", role: "가열 시 호화되어 포슬포슬하거나 쫀득한 질감 형성" },
      { name: "저항성 전분", role: "익힌 뒤 식히면 일부 증가할 수 있는 전분" },
      { name: "비타민 C", role: "가열과 물 조리에 줄어들 수 있는 수용성 비타민" },
      { name: "아미노산과 당", role: "굽거나 튀길 때 갈색화에 관여" },
    ],
    traits: { heatSensitive: 58, freezeCellDamage: 72, waterSoluble: 58, oxygenSensitive: 38, acidStable: 45, oilSoluble: 18, pigmentSensitive: 28, pungency: 0, starch: 96, proteinReactive: 18 },
    notes: {
      heat: "감자는 가열하면 전분이 호화되어 날것의 단단함이 사라지고 먹기 쉬워집니다.",
      freeze: "생감자를 냉동하면 세포와 전분 구조가 망가져 해동 후 질감이 거칠어질 수 있습니다.",
      water: "삶는 동안 비타민 C와 미네랄 일부가 물로 빠져나갈 수 있습니다.",
      oxygen: "껍질을 벗긴 감자는 공기와 만나 표면이 갈색이나 회색으로 변할 수 있습니다.",
      acid: "산성 물은 감자의 펙틴 분해를 늦춰 익는 속도와 부드러움에 영향을 줄 수 있습니다.",
      oil: "기름과 높은 열을 만나면 표면 수분이 빠지고 바삭한 갈색화가 생깁니다.",
    },
  },
  {
    id: "milk",
    code: "MI",
    name: "우유",
    category: "단백질 음료",
    serving: "100 g",
    nutrition: { calories: 61, carbs: 4.8, protein: 3.2, fat: 3.3, sugar: 5.1, fiber: 0, sodium: 43, vitaminC: 0, water: 88 },
    compounds: [
      { name: "카제인", role: "산성 환경에서 응고되기 쉬운 주요 단백질" },
      { name: "유청 단백질", role: "가열 시 변성되어 막과 거품에 관여" },
      { name: "유당", role: "가열 시 단맛과 갈색화에 일부 관여" },
      { name: "유지방", role: "향과 질감, 냉동 시 분리에 관여" },
    ],
    traits: { heatSensitive: 52, freezeCellDamage: 68, waterSoluble: 28, oxygenSensitive: 28, acidStable: 12, oilSoluble: 32, pigmentSensitive: 8, pungency: 0, starch: 0, proteinReactive: 92 },
    notes: {
      heat: "우유는 가열하면 유청 단백질이 변성되고 표면 막이나 고소한 향이 생길 수 있습니다.",
      freeze: "냉동 후 해동하면 지방과 단백질이 분리되어 입자가 거칠게 느껴질 수 있습니다.",
      water: "물과 섞이면 농도가 낮아지고 단백질, 지방, 유당의 감각 강도가 희석됩니다.",
      oxygen: "공기 노출 자체보다 빛과 온도, 시간이 산패취와 신선도 저하에 더 큰 영향을 줍니다.",
      acid: "레몬즙이나 식초와 만나면 카제인이 응고되어 리코타 같은 커드가 생길 수 있습니다.",
      oil: "기름과 직접 섞이면 유화가 불안정하지만 단백질과 지방이 소스의 질감을 만들 수 있습니다.",
    },
  },
];

const LAB_SCENARIOS = [
  { id: "heat", label: "열을 가했을 때", verb: "가열" },
  { id: "freeze", label: "얼렸을 때", verb: "냉동" },
  { id: "water", label: "물과 만났을 때", verb: "물 접촉" },
  { id: "oxygen", label: "공기와 만났을 때", verb: "산소 노출" },
  { id: "acid", label: "산성 재료와 만났을 때", verb: "산 접촉" },
  { id: "oil", label: "기름과 만났을 때", verb: "기름 접촉" },
];

const INTENSITY_LABELS = {
  1: "약함",
  2: "보통",
  3: "강함",
};

const FIELD_IDS = [
  "foodName",
  "serving",
  "servingMultiplier",
  "calories",
  "carbs",
  "protein",
  "fat",
  "sugar",
  "fiber",
  "sodium",
  "targetCalories",
  "targetProtein",
  "targetFiber",
  "targetSodium",
  "targetSugar",
];

const fields = Object.fromEntries(FIELD_IDS.map((id) => [id, document.getElementById(id)]));
const sampleButtons = document.querySelectorAll("[data-sample]");
const labPresetButtons = document.querySelectorAll("[data-lab-preset]");
const copySummaryButton = document.getElementById("copySummaryButton");
const servingMultiplierLabel = document.getElementById("servingMultiplierLabel");
const labFoodSelect = document.getElementById("labFoodSelect");
const labScenarioSelect = document.getElementById("labScenarioSelect");
const reactionIntensity = document.getElementById("reactionIntensity");
const reactionIntensityLabel = document.getElementById("reactionIntensityLabel");
const loadLabFoodButton = document.getElementById("loadLabFoodButton");
const scenarioMatrix = document.getElementById("scenarioMatrix");

let latestSummary = "";

setupReactionLab();
restoreState();
bindEvents();
updateDashboard();
renderReactionLab();

function bindEvents() {
  for (const field of Object.values(fields)) {
    field.addEventListener("input", updateDashboard);
  }

  for (const button of sampleButtons) {
    button.addEventListener("click", () => {
      const sample = SAMPLE_FOODS.find((food) => food.id === button.dataset.sample);
      if (sample) loadFood(sample);
    });
  }

  for (const button of labPresetButtons) {
    button.addEventListener("click", () => {
      if (button.dataset.labPreset) {
        labFoodSelect.value = button.dataset.labPreset;
        labScenarioSelect.value = button.dataset.labPreset === "chili" ? "oil" : "heat";
        renderReactionLab();
        persistState();
        document.querySelector(".lab-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  labFoodSelect.addEventListener("change", () => {
    renderReactionLab();
    persistState();
  });
  labScenarioSelect.addEventListener("change", () => {
    renderReactionLab();
    persistState();
  });
  reactionIntensity.addEventListener("input", () => {
    renderReactionLab();
    persistState();
  });
  loadLabFoodButton.addEventListener("click", () => {
    const food = getSelectedLabFood();
    loadFood(labFoodToNutritionFood(food));
  });
  scenarioMatrix.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest("[data-scenario-id]");
    if (!button) return;
    labScenarioSelect.value = button.dataset.scenarioId;
    renderReactionLab();
    persistState();
  });

  copySummaryButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(latestSummary);
      flashCopyButton("복사됨");
    } catch {
      flashCopyButton("복사 실패");
    }
  });
}

function setupReactionLab() {
  labFoodSelect.innerHTML = LAB_FOODS.map(
    (food) => `<option value="${food.id}">${escapeHtml(food.name)} · ${escapeHtml(food.category)}</option>`,
  ).join("");
  labScenarioSelect.innerHTML = LAB_SCENARIOS.map(
    (scenario) => `<option value="${scenario.id}">${escapeHtml(scenario.label)}</option>`,
  ).join("");
}

function updateDashboard() {
  const baseFood = readFoodFromForm();
  const targets = readTargets();
  const multiplier = readNumber(fields.servingMultiplier, 1);
  const food = scaleFood(baseFood, multiplier);
  const stats = calculateStats(food, targets);

  servingMultiplierLabel.textContent = `${multiplier.toFixed(1)}x`;

  renderHero(food, stats);
  renderMacro(food, stats);
  renderDaily(food, targets, stats);
  renderRadar(stats);
  renderInsights(food, targets, stats);
  renderComparison(food, targets);
  persistState();
}

function readFoodFromForm() {
  return {
    name: fields.foodName.value.trim() || "이름 없는 식품",
    serving: fields.serving.value.trim() || "1회 제공량",
    calories: readNumber(fields.calories),
    carbs: readNumber(fields.carbs),
    protein: readNumber(fields.protein),
    fat: readNumber(fields.fat),
    sugar: readNumber(fields.sugar),
    fiber: readNumber(fields.fiber),
    sodium: readNumber(fields.sodium),
  };
}

function readTargets() {
  return {
    calories: readNumber(fields.targetCalories, 2000),
    protein: readNumber(fields.targetProtein, 60),
    fiber: readNumber(fields.targetFiber, 25),
    sodium: readNumber(fields.targetSodium, 2000),
    sugar: readNumber(fields.targetSugar, 50),
  };
}

function readNumber(field, fallback = 0) {
  const value = Number(field?.value);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function scaleFood(food, multiplier) {
  const scaled = { ...food };
  for (const key of ["calories", "carbs", "protein", "fat", "sugar", "fiber", "sodium"]) {
    scaled[key] = round(food[key] * multiplier, key === "sodium" || key === "calories" ? 0 : 1);
  }
  scaled.multiplier = multiplier;
  return scaled;
}

function loadFood(food) {
  fields.foodName.value = food.name;
  fields.serving.value = food.serving;
  fields.servingMultiplier.value = "1";
  for (const key of ["calories", "carbs", "protein", "fat", "sugar", "fiber", "sodium"]) {
    fields[key].value = String(food[key]);
  }
  updateDashboard();
}

function calculateStats(food, targets) {
  const macroCalories = {
    protein: food.protein * 4,
    carbs: food.carbs * 4,
    fat: food.fat * 9,
  };
  const macroTotal = macroCalories.protein + macroCalories.carbs + macroCalories.fat;
  const calories = food.calories || macroTotal;

  const macros = [
    {
      key: "protein",
      label: "단백질",
      grams: food.protein,
      calories: macroCalories.protein,
      percent: percentOf(macroCalories.protein, macroTotal),
      color: COLORS.protein,
    },
    {
      key: "carbs",
      label: "탄수화물",
      grams: food.carbs,
      calories: macroCalories.carbs,
      percent: percentOf(macroCalories.carbs, macroTotal),
      color: COLORS.carbs,
    },
    {
      key: "fat",
      label: "지방",
      grams: food.fat,
      calories: macroCalories.fat,
      percent: percentOf(macroCalories.fat, macroTotal),
      color: COLORS.fat,
    },
  ];

  const leader = macros.reduce((best, item) => (item.calories > best.calories ? item : best), macros[0]);
  const mealTarget = targets.calories * 0.3;
  const proteinScore = positiveScore(food.protein, targets.protein, 0.3);
  const fiberScore = positiveScore(food.fiber, targets.fiber, 0.28);
  const calorieFitScore = calories > 0 ? clamp(100 - (Math.abs(calories - mealTarget) / mealTarget) * 100) : 0;
  const macroBalanceScore = macroBalance(macros);
  const sodiumScore = lowIsGoodScore(food.sodium, targets.sodium, 0.28);
  const sugarScore = lowIsGoodScore(food.sugar, targets.sugar, 0.24);
  const scoreItems = [
    { label: "단백질 밀도", value: proteinScore, color: COLORS.protein },
    { label: "식이섬유", value: fiberScore, color: COLORS.olive },
    { label: "칼로리 적합도", value: calorieFitScore, color: COLORS.citrus },
    { label: "매크로 균형", value: macroBalanceScore, color: COLORS.sky },
    { label: "나트륨 관리", value: sodiumScore, color: COLORS.tomato },
    { label: "당류 관리", value: sugarScore, color: COLORS.berry },
  ];
  const score = Math.round(
    proteinScore * 0.18 +
      fiberScore * 0.16 +
      calorieFitScore * 0.16 +
      macroBalanceScore * 0.16 +
      sodiumScore * 0.18 +
      sugarScore * 0.16,
  );

  return {
    calories,
    macroCalories,
    macroTotal,
    macros,
    leader: macroTotal > 0 ? leader : null,
    score: calories > 0 || macroTotal > 0 ? score : 0,
    grade: gradeForScore(score),
    scoreItems,
    macroCalorieGap: calories > 0 && macroTotal > 0 ? Math.abs(calories - macroTotal) / calories : 0,
    energyDensity: energyDensity(food, calories),
  };
}

function renderHero(food, stats) {
  document.getElementById("heroScore").textContent = String(stats.score);
  document.getElementById("heroGrade").textContent = stats.grade;
  document.getElementById("heroCalories").textContent = `${formatNumber(stats.calories, 0)} kcal`;
  document.getElementById("heroLeader").textContent = stats.leader
    ? `${stats.leader.label} ${formatNumber(stats.leader.percent, 0)}%`
    : "-";
}

function renderMacro(food, stats) {
  const donut = document.getElementById("macroDonut");
  const p = stats.macros[0].percent;
  const c = stats.macros[1].percent;
  const pDeg = (p / 100) * 360;
  const cDeg = ((p + c) / 100) * 360;
  const background =
    stats.macroTotal > 0
      ? `conic-gradient(${COLORS.protein} 0 ${pDeg}deg, ${COLORS.carbs} ${pDeg}deg ${cDeg}deg, ${COLORS.fat} ${cDeg}deg 360deg)`
      : "conic-gradient(rgba(55, 62, 39, 0.12), rgba(55, 62, 39, 0.12))";
  donut.style.setProperty("--donut-bg", background);

  document.getElementById("donutFoodName").textContent = food.name;
  document.getElementById("donutCalories").textContent = formatNumber(stats.calories, 0);
  document.getElementById("macroAccuracy").textContent =
    stats.macroCalorieGap > 0.12 ? `라벨-매크로 ${Math.round(stats.macroCalorieGap * 100)}% 차이` : "라벨 기준";

  document.getElementById("macroLegend").innerHTML = stats.macros.map(renderMacroRow).join("");
}

function renderMacroRow(item) {
  return `
    <article class="legend-row">
      <div class="legend-head">
        <span>${escapeHtml(item.label)} ${formatNumber(item.grams, 1)}g</span>
        <span>${formatNumber(item.percent, 0)}% · ${formatNumber(item.calories, 0)} kcal</span>
      </div>
      <div class="bar-track">
        <span class="bar-fill" style="--width: ${clamp(item.percent)}%; --bar-color: ${item.color};"></span>
      </div>
    </article>
  `;
}

function renderDaily(food, targets) {
  const rows = [
    {
      label: "칼로리",
      value: food.calories,
      unit: "kcal",
      target: targets.calories,
      percent: percentOf(food.calories, targets.calories),
      color: COLORS.tomato,
      note: "하루 목표 열량 대비 비율입니다.",
    },
    {
      label: "단백질",
      value: food.protein,
      unit: "g",
      target: targets.protein,
      percent: percentOf(food.protein, targets.protein),
      color: COLORS.protein,
      note: "목표 섭취량을 채우는 데 기여하는 정도입니다.",
    },
    {
      label: "식이섬유",
      value: food.fiber,
      unit: "g",
      target: targets.fiber,
      percent: percentOf(food.fiber, targets.fiber),
      color: COLORS.olive,
      note: "포만감과 식사 균형을 볼 때 유용한 지표입니다.",
    },
    {
      label: "나트륨",
      value: food.sodium,
      unit: "mg",
      target: targets.sodium,
      percent: percentOf(food.sodium, targets.sodium),
      color: COLORS.citrus,
      lowIsBetter: true,
      note: "상한 기준에 가까울수록 주의 색으로 표시됩니다.",
    },
    {
      label: "당류",
      value: food.sugar,
      unit: "g",
      target: targets.sugar,
      percent: percentOf(food.sugar, targets.sugar),
      color: COLORS.berry,
      lowIsBetter: true,
      note: "상한 기준에 가까울수록 주의 색으로 표시됩니다.",
    },
  ];

  document.getElementById("dailyBars").innerHTML = rows
    .map((row) => {
      const isWarning = row.lowIsBetter && row.percent >= 50;
      const isDanger = row.percent >= 100 || (!row.lowIsBetter && row.percent >= 55 && row.label === "칼로리");
      return `
        <article class="daily-row ${isWarning ? "is-warning" : ""} ${isDanger ? "is-danger" : ""}">
          <div class="daily-head">
            <span>${escapeHtml(row.label)} ${formatNumber(row.value, row.unit === "mg" || row.unit === "kcal" ? 0 : 1)}${row.unit}</span>
            <span>${formatNumber(row.percent, 0)}% / ${formatNumber(row.target, 0)}${row.unit}</span>
          </div>
          <div class="bar-track">
            <span class="bar-fill" style="--width: ${Math.min(row.percent, 100)}%; --bar-color: ${row.color};"></span>
          </div>
          <small>${escapeHtml(row.note)}</small>
        </article>
      `;
    })
    .join("");
}

function renderRadar(stats) {
  const svg = document.getElementById("radarChart");
  svg.innerHTML = "";

  const center = 130;
  const radius = 88;
  const count = stats.scoreItems.length;
  const gridLevels = [0.33, 0.66, 1];

  for (const level of gridLevels) {
    appendSvg(svg, "polygon", {
      points: polygonPoints(count, center, radius * level, () => 1),
      class: "radar-grid",
    });
  }

  stats.scoreItems.forEach((item, index) => {
    const end = pointOnRadar(index, count, center, radius);
    appendSvg(svg, "line", {
      x1: center,
      y1: center,
      x2: end.x,
      y2: end.y,
      class: "radar-axis",
    });

    const labelPoint = pointOnRadar(index, count, center, radius + 24);
    const label = appendSvg(svg, "text", {
      x: labelPoint.x,
      y: labelPoint.y,
      class: "radar-label",
      "text-anchor": labelPoint.x < center - 8 ? "end" : labelPoint.x > center + 8 ? "start" : "middle",
      "dominant-baseline": "middle",
    });
    label.textContent = item.label.replace(" ", "\n");
  });

  appendSvg(svg, "polygon", {
    points: polygonPoints(count, center, radius, (index) => stats.scoreItems[index].value / 100),
    class: "radar-area",
  });

  stats.scoreItems.forEach((item, index) => {
    const point = pointOnRadar(index, count, center, radius * (item.value / 100));
    appendSvg(svg, "circle", {
      cx: point.x,
      cy: point.y,
      r: 5,
      class: "radar-dot",
    });
  });

  document.getElementById("scoreBreakdown").innerHTML = stats.scoreItems
    .map(
      (item) => `
        <article class="score-row">
          <div class="score-head">
            <span>${escapeHtml(item.label)}</span>
            <span>${formatNumber(item.value, 0)}점</span>
          </div>
          <div class="bar-track">
            <span class="bar-fill" style="--width: ${clamp(item.value)}%; --bar-color: ${item.color};"></span>
          </div>
        </article>
      `,
    )
    .join("");

  document.getElementById("balanceSummary").textContent = buildBalanceSummary(stats);
}

function renderInsights(food, targets, stats) {
  const insights = buildInsights(food, targets, stats);
  latestSummary = `${food.name} (${food.serving}, ${food.multiplier.toFixed(1)}배): ${formatNumber(
    stats.calories,
    0,
  )}kcal, 단백질 ${formatNumber(food.protein, 1)}g, 탄수화물 ${formatNumber(food.carbs, 1)}g, 지방 ${formatNumber(
    food.fat,
    1,
  )}g, 나트륨 ${formatNumber(food.sodium, 0)}mg. 균형 점수 ${stats.score}점 - ${stats.grade}. ${
    insights[2].body
  }`;

  document.getElementById("insightCards").innerHTML = insights
    .map(
      (item) => `
        <article class="insight-card">
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.body)}</p>
        </article>
      `,
    )
    .join("");
}

function renderComparison(currentFood, targets) {
  const items = [{ ...currentFood, id: "current", isCurrent: true }, ...SAMPLE_FOODS];

  document.getElementById("comparisonGrid").innerHTML = items
    .map((food) => {
      const stats = calculateStats(food, targets);
      return `
        <article class="food-card ${food.isCurrent ? "is-current" : ""}">
          <div class="food-card-head">
            <div>
              <h3>${escapeHtml(food.isCurrent ? `${food.name} (현재)` : food.name)}</h3>
              <p>${escapeHtml(food.serving)}</p>
            </div>
            <span class="food-score">${stats.score}</span>
          </div>
          <div class="food-metrics">
            <span>열량 <b>${formatNumber(stats.calories, 0)} kcal</b></span>
            <span>단백질 <b>${formatNumber(food.protein, 1)} g</b></span>
            <span>당류 <b>${formatNumber(food.sugar, 1)} g</b></span>
            <span>나트륨 <b>${formatNumber(food.sodium, 0)} mg</b></span>
          </div>
          <div class="bar-track" aria-label="균형 점수">
            <span class="bar-fill" style="--width: ${stats.score}%; --bar-color: ${scoreColor(stats.score)};"></span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderReactionLab() {
  const food = getSelectedLabFood();
  const scenario = getSelectedScenario();
  const intensity = Number(reactionIntensity.value || 2);
  const reaction = buildReaction(food, scenario, intensity);

  reactionIntensityLabel.textContent = INTENSITY_LABELS[intensity] || "보통";
  document.getElementById("reactionIcon").textContent = food.code;
  document.getElementById("reactionFoodMeta").textContent = `${food.name} · ${food.category} · ${scenario.verb}`;
  document.getElementById("reactionTitle").textContent = scenario.label;
  document.getElementById("reactionSummary").textContent = reaction.summary;
  document.getElementById("reactionScore").textContent = reaction.scoreLabel;

  document.getElementById("labNutritionFacts").innerHTML = renderLabNutritionFacts(food);
  document.getElementById("compoundChips").innerHTML = food.compounds
    .map(
      (compound) => `
        <span class="compound-chip" title="${escapeHtml(compound.role)}">${escapeHtml(compound.name)}</span>
      `,
    )
    .join("");
  document.getElementById("reactionChanges").innerHTML = reaction.changes
    .map(
      (change) => `
        <div class="reaction-step">
          <strong>${escapeHtml(change.title)}</strong>
          <p>${escapeHtml(change.body)}</p>
        </div>
      `,
    )
    .join("");
  document.getElementById("reactionImpactBars").innerHTML = reaction.impacts
    .map(
      (impact) => `
        <article class="impact-row">
          <div class="impact-head">
            <span>${escapeHtml(impact.label)}</span>
            <span>${formatNumber(impact.value, 0)}%</span>
          </div>
          <div class="bar-track">
            <span class="bar-fill" style="--width: ${clamp(impact.value)}%; --bar-color: ${impact.color};"></span>
          </div>
        </article>
      `,
    )
    .join("");
  scenarioMatrix.innerHTML = renderScenarioMatrix(food, intensity, scenario.id);
}

function renderLabNutritionFacts(food) {
  const facts = [
    ["열량", `${formatNumber(food.nutrition.calories, 0)} kcal`],
    ["탄수화물", `${formatNumber(food.nutrition.carbs, 1)} g`],
    ["단백질", `${formatNumber(food.nutrition.protein, 1)} g`],
    ["지방", `${formatNumber(food.nutrition.fat, 1)} g`],
    ["당류", `${formatNumber(food.nutrition.sugar, 1)} g`],
    ["식이섬유", `${formatNumber(food.nutrition.fiber, 1)} g`],
    ["나트륨", `${formatNumber(food.nutrition.sodium, 0)} mg`],
    ["비타민 C", `${formatNumber(food.nutrition.vitaminC, 1)} mg`],
    ["수분", `${formatNumber(food.nutrition.water, 0)}% 안팎`],
  ];

  return facts
    .map(
      ([label, value]) => `
        <div class="lab-fact">
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
        </div>
      `,
    )
    .join("");
}

function buildReaction(food, scenario, intensity) {
  const factor = intensity === 1 ? 0.68 : intensity === 3 ? 1.25 : 1;
  const traits = food.traits;
  const base = scenarioImpactBase(food, scenario.id, factor);
  const changeLevel = Math.round((base.reactionLoad + base.textureChange + (100 - base.vitaminRetention)) / 3);

  return {
    summary: food.notes[scenario.id],
    scoreLabel: reactionScoreLabel(changeLevel),
    changes: scenarioChanges(food, scenario.id, factor),
    impacts: [
      { label: "비타민 C 보존", value: base.vitaminRetention, color: COLORS.protein },
      { label: "향과 색 보존", value: base.sensoryRetention, color: COLORS.citrus },
      { label: "조직 유지", value: base.textureRetention, color: COLORS.olive },
      { label: "성분 추출/반응", value: base.reactionLoad, color: traits.pungency > 50 ? COLORS.tomato : COLORS.sky },
    ],
  };
}

function renderScenarioMatrix(food, intensity, activeScenarioId) {
  return LAB_SCENARIOS.map((scenario) => {
    const base = scenarioImpactBase(food, scenario.id, intensity === 1 ? 0.68 : intensity === 3 ? 1.25 : 1);
    const changeLevel = Math.round((base.reactionLoad + base.textureChange + (100 - base.vitaminRetention)) / 3);
    const activeClass = scenario.id === activeScenarioId ? " is-active" : "";
    return `
      <button class="scenario-chip${activeClass}" type="button" data-scenario-id="${scenario.id}">
        <strong>${escapeHtml(scenario.label)}</strong>
        <span>${reactionScoreLabel(changeLevel)} · 반응 ${formatNumber(base.reactionLoad, 0)}%</span>
        <small>비타민 C 보존 ${formatNumber(base.vitaminRetention, 0)}% · 조직 유지 ${formatNumber(base.textureRetention, 0)}%</small>
      </button>
    `;
  }).join("");
}

function scenarioImpactBase(food, scenarioId, factor) {
  const traits = food.traits;
  const defaults = {
    vitaminRetention: 90,
    sensoryRetention: 88,
    textureRetention: 86,
    textureChange: 14,
    reactionLoad: 32,
  };

  if (scenarioId === "heat") {
    const vitaminLoss = traits.heatSensitive * 0.45 * factor;
    const sensoryLoss = (traits.heatSensitive * 0.24 + traits.pigmentSensitive * 0.2 + traits.pungency * 0.08) * factor;
    const textureChange = (traits.starch * 0.55 + traits.proteinReactive * 0.35 + 35) * factor;
    return {
      vitaminRetention: clamp(100 - vitaminLoss),
      sensoryRetention: clamp(100 - sensoryLoss),
      textureRetention: clamp(100 - textureChange * 0.65),
      textureChange: clamp(textureChange),
      reactionLoad: clamp(35 + traits.starch * 0.35 + traits.proteinReactive * 0.28 + traits.pungency * 0.12),
    };
  }

  if (scenarioId === "freeze") {
    const textureChange = (traits.freezeCellDamage * 0.7 + food.nutrition.water * 0.16) * factor;
    return {
      vitaminRetention: clamp(96 - traits.oxygenSensitive * 0.08 * factor),
      sensoryRetention: clamp(92 - traits.freezeCellDamage * 0.22 * factor),
      textureRetention: clamp(100 - textureChange),
      textureChange: clamp(textureChange),
      reactionLoad: clamp(24 + traits.freezeCellDamage * 0.42),
    };
  }

  if (scenarioId === "water") {
    const leaching = traits.waterSoluble * factor;
    const capsaicinPenalty = traits.pungency > 50 ? 24 : 0;
    return {
      vitaminRetention: clamp(100 - leaching * 0.35),
      sensoryRetention: clamp(100 - leaching * 0.28 - capsaicinPenalty),
      textureRetention: clamp(92 - food.nutrition.water * 0.08 * factor),
      textureChange: clamp(leaching * 0.5),
      reactionLoad: clamp(leaching),
    };
  }

  if (scenarioId === "oxygen") {
    const oxidation = traits.oxygenSensitive * factor;
    return {
      vitaminRetention: clamp(100 - oxidation * 0.46),
      sensoryRetention: clamp(100 - oxidation * 0.55 - traits.pigmentSensitive * 0.12),
      textureRetention: clamp(90 - oxidation * 0.15),
      textureChange: clamp(oxidation * 0.34),
      reactionLoad: clamp(oxidation),
    };
  }

  if (scenarioId === "acid") {
    const acidShock = (100 - traits.acidStable) * factor;
    return {
      vitaminRetention: clamp(94 - acidShock * 0.06),
      sensoryRetention: clamp(92 - acidShock * 0.18 + traits.pigmentSensitive * 0.08),
      textureRetention: clamp(95 - traits.proteinReactive * 0.55 * factor - acidShock * 0.12),
      textureChange: clamp(acidShock * 0.28 + traits.proteinReactive * 0.72),
      reactionLoad: clamp(35 + acidShock * 0.45 + traits.proteinReactive * 0.55),
    };
  }

  if (scenarioId === "oil") {
    const extraction = traits.oilSoluble * factor;
    return {
      vitaminRetention: clamp(94 - traits.heatSensitive * 0.06 * factor),
      sensoryRetention: clamp(82 + extraction * 0.08 - traits.heatSensitive * 0.08),
      textureRetention: clamp(90 - extraction * 0.08),
      textureChange: clamp(18 + extraction * 0.25),
      reactionLoad: clamp(extraction),
    };
  }

  return defaults;
}

function scenarioChanges(food, scenarioId, factor) {
  const traits = food.traits;
  const keyCompounds = food.compounds.slice(0, 2).map((compound) => compound.name).join(", ");
  const intensityText = factor < 0.8 ? "짧거나 약한 조건에서는" : factor > 1.1 ? "강한 조건에서는" : "보통 조건에서는";

  if (scenarioId === "heat") {
    return [
      {
        title: "열 변성 및 분해",
        body: `${intensityText} 비타민 C 같은 열 민감 성분이 줄고, 수분이 빠지며 맛이 농축됩니다.`,
      },
      {
        title: "향과 색 변화",
        body: `${keyCompounds} 중 휘발성 향은 약해질 수 있고, 색소는 식품별 안정성에 따라 탁해지거나 진해집니다.`,
      },
      {
        title: traits.starch > 50 ? "전분 호화" : traits.proteinReactive > 50 ? "단백질 변성" : "세포벽 연화",
        body:
          traits.starch > 50
            ? "전분 입자가 물과 열을 받아 팽윤하면서 단단한 조직이 부드럽게 익습니다."
            : traits.proteinReactive > 50
              ? "단백질 구조가 풀리고 다시 뭉치며 막, 응고, 고소한 향이 생길 수 있습니다."
              : "펙틴과 세포벽이 약해져 아삭함은 줄고 부드러운 질감이 커집니다.",
      },
    ];
  }

  if (scenarioId === "freeze") {
    return [
      {
        title: "얼음 결정",
        body: `${intensityText} 세포 속 물이 얼며 부피가 커지고, 해동 후 과즙이나 수분이 빠져나오기 쉽습니다.`,
      },
      {
        title: "영양 보존",
        body: "냉동 자체는 열보다 비타민 손실이 작지만, 해동 중 흘러나오는 물에 수용성 성분이 함께 빠질 수 있습니다.",
      },
      {
        title: "질감 변화",
        body: traits.freezeCellDamage > 65 ? "해동 후 무름, 분리, 거친 질감이 크게 느껴질 수 있습니다." : "조직 변화는 있지만 향과 맛의 핵심은 비교적 남습니다.",
      },
    ];
  }

  if (scenarioId === "water") {
    return [
      {
        title: "수용성 성분 용출",
        body: `${intensityText} 당, 산, 비타민 C, 미네랄처럼 물에 녹기 쉬운 성분이 주변 물로 이동합니다.`,
      },
      {
        title: traits.pungency > 50 ? "매운맛은 물에 잘 안 녹음" : "맛의 희석",
        body:
          traits.pungency > 50
            ? "캡사이신은 지용성 성격이 강해 물로 씻어도 매운맛이 완전히 빠지기 어렵습니다."
            : "향과 산미, 단맛이 물에 퍼지면서 식품 자체의 맛은 약해질 수 있습니다.",
      },
      {
        title: "삼투와 표면 변화",
        body: "짧은 접촉은 표면을 촉촉하게 만들고, 긴 접촉은 무름이나 맛 빠짐을 키울 수 있습니다.",
      },
    ];
  }

  if (scenarioId === "oxygen") {
    return [
      {
        title: "산화",
        body: `${intensityText} 비타민 C, 향 성분, 일부 색소가 산소와 만나 천천히 약해질 수 있습니다.`,
      },
      {
        title: traits.oxygenSensitive > 65 ? "효소적 갈변" : "향의 둔화",
        body:
          traits.oxygenSensitive > 65
            ? "자른 면에서 효소와 폴리페놀이 반응해 갈색이나 탁한 색으로 변할 가능성이 큽니다."
            : "갈변보다 향의 휘발, 건조, 산화취가 더 눈에 띌 수 있습니다.",
      },
      {
        title: "보관 조건",
        body: "밀폐, 저온, 산성 재료는 산화 속도를 늦추는 데 도움이 됩니다.",
      },
    ];
  }

  if (scenarioId === "acid") {
    return [
      {
        title: "pH 변화",
        body: `${intensityText} 산성 환경이 효소 활성을 낮추거나 단백질 구조를 바꾸는 방향으로 작용합니다.`,
      },
      {
        title: traits.proteinReactive > 50 ? "단백질 응고" : "색과 향 안정화",
        body:
          traits.proteinReactive > 50
            ? "우유나 단백질이 많은 식품은 산과 만나 커드처럼 뭉칠 수 있습니다."
            : "일부 과일 색소는 산성에서 더 선명하게 보이고, 갈변은 늦어질 수 있습니다.",
      },
      {
        title: "맛의 균형",
        body: "산미가 더해지면 단맛, 매운맛, 기름진 맛이 상대적으로 산뜻하게 느껴질 수 있습니다.",
      },
    ];
  }

  return [
    {
      title: "지용성 성분 추출",
      body: `${intensityText} 향 성분, 카로티노이드, 캡사이신처럼 기름에 잘 이동하는 성분이 기름 쪽으로 퍼집니다.`,
    },
    {
      title: traits.pungency > 50 ? "매운맛 전달" : "향의 전달",
      body:
        traits.pungency > 50
          ? "캡사이신이 기름에 잘 녹아 매운맛이 기름 전체로 강하게 퍼질 수 있습니다."
          : "기름이 향을 붙잡아 풍미를 오래 남기지만 수용성 비타민을 보존하는 역할은 제한적입니다.",
    },
    {
      title: "열이 함께 있으면",
      body: "기름 조리는 보통 열을 동반하므로 표면 갈색화, 향 생성, 열 민감 영양소 감소가 함께 일어날 수 있습니다.",
    },
  ];
}

function reactionScoreLabel(level) {
  if (level >= 74) return "큰 변화";
  if (level >= 45) return "중간 변화";
  return "작은 변화";
}

function getSelectedLabFood() {
  return LAB_FOODS.find((food) => food.id === labFoodSelect.value) || LAB_FOODS[0];
}

function getSelectedScenario() {
  return LAB_SCENARIOS.find((scenario) => scenario.id === labScenarioSelect.value) || LAB_SCENARIOS[0];
}

function labFoodToNutritionFood(food) {
  return {
    id: food.id,
    name: food.name,
    serving: food.serving,
    calories: food.nutrition.calories,
    carbs: food.nutrition.carbs,
    protein: food.nutrition.protein,
    fat: food.nutrition.fat,
    sugar: food.nutrition.sugar,
    fiber: food.nutrition.fiber,
    sodium: food.nutrition.sodium,
  };
}

function buildInsights(food, targets, stats) {
  const proteinItem = findScore(stats, "단백질 밀도");
  const fiberItem = findScore(stats, "식이섬유");
  const sodiumPct = percentOf(food.sodium, targets.sodium);
  const sugarPct = percentOf(food.sugar, targets.sugar);
  const caloriePct = percentOf(stats.calories, targets.calories);

  let strength = "현재 식품은 입력한 수치를 기준으로 전체 영양 밸런스를 안정적으로 시각화할 수 있습니다.";
  if (proteinItem.value >= 82) {
    strength = "단백질 기여도가 높아 한 끼의 포만감과 근육 유지 관점에서 강점이 있습니다.";
  } else if (fiberItem.value >= 82) {
    strength = "식이섬유가 충분한 편이라 포만감과 탄수화물 균형을 보완하기 좋습니다.";
  } else if (stats.scoreItems.find((item) => item.label === "나트륨 관리").value >= 88) {
    strength = "나트륨 부담이 낮아 다른 음식과 조합하기 쉬운 편입니다.";
  }

  let caution = "특별히 튀는 위험 신호는 약하지만, 실제 식단에서는 다른 끼니와 합산해서 보는 것이 좋습니다.";
  if (sodiumPct >= 70) {
    caution = "나트륨이 하루 상한에 빠르게 가까워집니다. 국물, 소스, 짠 반찬을 함께 먹는 조합은 조심해 주세요.";
  } else if (sugarPct >= 55) {
    caution = "당류 비중이 높은 편입니다. 음료나 디저트와 함께 먹으면 하루 상한을 넘기기 쉽습니다.";
  } else if (caloriePct >= 38) {
    caution = "한 끼 기준으로 열량이 큰 편입니다. 같은 날 다른 끼니는 단백질과 채소 중심으로 가볍게 맞추면 균형이 좋아집니다.";
  }

  let suggestion = "현재 구성은 무난합니다. 더 선명한 균형을 원하면 단백질, 식이섬유, 나트륨 중 가장 낮은 점수부터 보완하세요.";
  if (proteinItem.value < 58) {
    suggestion = "단백질이 낮은 편입니다. 달걀, 두부, 생선, 닭가슴살, 그릭요거트 같은 식품을 곁들이면 점수가 올라갑니다.";
  } else if (fiberItem.value < 58) {
    suggestion = "식이섬유가 낮은 편입니다. 샐러드, 채소, 콩류, 통곡물 토핑을 추가하면 포만감과 밸런스가 좋아집니다.";
  } else if (sodiumPct >= 50) {
    suggestion = "나트륨 비율이 높은 편입니다. 저염 소스, 물에 헹군 반찬, 신선한 채소를 곁들이는 조합이 어울립니다.";
  }

  return [
    { title: "강점", body: strength },
    { title: "주의할 점", body: caution },
    { title: "보완 아이디어", body: suggestion },
  ];
}

function buildBalanceSummary(stats) {
  if (stats.score >= 85) {
    return "전체적으로 단백질, 섬유, 나트륨, 당류 관리가 고르게 잡힌 식품입니다. 같은 날 다른 끼니와 조합하기도 편합니다.";
  }
  if (stats.score >= 70) {
    return "균형은 좋은 편이지만 한두 개 지표가 점수를 끌어내리고 있습니다. 낮은 막대부터 보완하면 더 안정적인 식사가 됩니다.";
  }
  if (stats.score >= 55) {
    return "영양소 중 일부가 치우쳐 있습니다. 단독 식사보다는 부족한 영양소를 채우는 사이드와 함께 보는 편이 좋습니다.";
  }
  return "점수가 낮게 나온 식품입니다. 나트륨, 당류, 단백질, 식이섬유 중 어떤 축이 약한지 확인하고 조합으로 보완해 주세요.";
}

function findScore(stats, label) {
  return stats.scoreItems.find((item) => item.label === label) || { value: 0 };
}

function positiveScore(value, target, share) {
  return clamp((value / Math.max(target * share, 1)) * 100);
}

function lowIsGoodScore(value, dailyLimit, comfortableShare) {
  const share = value / Math.max(dailyLimit, 1);
  if (share <= comfortableShare) return 100;
  if (share >= 1) return 0;
  return clamp(100 - ((share - comfortableShare) / (1 - comfortableShare)) * 100);
}

function macroBalance(macros) {
  const ideal = { protein: 24, carbs: 46, fat: 30 };
  const totalDistance = macros.reduce((sum, item) => sum + Math.abs(item.percent - ideal[item.key]), 0);
  return clamp(100 - totalDistance * 1.18);
}

function energyDensity(food, calories) {
  const grams = parseServingGrams(food.serving);
  return grams ? calories / grams * 100 : null;
}

function parseServingGrams(serving) {
  const match = String(serving).match(/(\d+(?:\.\d+)?)\s*g/i);
  return match ? Number(match[1]) : null;
}

function gradeForScore(score) {
  if (score >= 85) return "매우 균형적";
  if (score >= 72) return "균형 좋음";
  if (score >= 55) return "보완하면 좋음";
  if (score > 0) return "주의 필요";
  return "입력 대기";
}

function scoreColor(score) {
  if (score >= 80) return COLORS.olive;
  if (score >= 60) return COLORS.citrus;
  return COLORS.tomato;
}

function percentOf(value, total) {
  return total > 0 ? (value / total) * 100 : 0;
}

function polygonPoints(count, center, radius, valueForIndex) {
  return Array.from({ length: count }, (_, index) => {
    const point = pointOnRadar(index, count, center, radius * valueForIndex(index));
    return `${point.x},${point.y}`;
  }).join(" ");
}

function pointOnRadar(index, count, center, radius) {
  const angle = -Math.PI / 2 + (Math.PI * 2 * index) / count;
  return {
    x: round(center + Math.cos(angle) * radius, 2),
    y: round(center + Math.sin(angle) * radius, 2),
  };
}

function appendSvg(parent, tag, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, String(value));
  }
  parent.appendChild(node);
  return node;
}

function persistState() {
  const payload = {};
  for (const id of FIELD_IDS) {
    payload[id] = fields[id].value;
  }
  payload.labFood = labFoodSelect.value;
  payload.labScenario = labScenarioSelect.value;
  payload.reactionIntensity = reactionIntensity.value;
  try {
    localStorage.setItem("nutri-canvas-state", JSON.stringify(payload));
  } catch {
    // Local storage can be unavailable in private or restricted browser contexts.
  }
}

function restoreState() {
  try {
    const payload = JSON.parse(localStorage.getItem("nutri-canvas-state") || "null");
    if (!payload) return;
    for (const id of FIELD_IDS) {
      if (payload[id] !== undefined && fields[id]) {
        fields[id].value = payload[id];
      }
    }
    if (payload.labFood && LAB_FOODS.some((food) => food.id === payload.labFood)) {
      labFoodSelect.value = payload.labFood;
    }
    if (payload.labScenario && LAB_SCENARIOS.some((scenario) => scenario.id === payload.labScenario)) {
      labScenarioSelect.value = payload.labScenario;
    }
    if (payload.reactionIntensity) {
      reactionIntensity.value = payload.reactionIntensity;
    }
  } catch {
    localStorage.removeItem("nutri-canvas-state");
  }
}

function flashCopyButton(text) {
  const original = copySummaryButton.textContent;
  copySummaryButton.textContent = text;
  window.setTimeout(() => {
    copySummaryButton.textContent = original;
  }, 1400);
}

function formatNumber(value, digits = 0) {
  return Number(value || 0).toLocaleString("ko-KR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

function round(value, digits = 0) {
  const factor = 10 ** digits;
  return Math.round(Number(value || 0) * factor) / factor;
}

function clamp(value, min = 0, max = 100) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
