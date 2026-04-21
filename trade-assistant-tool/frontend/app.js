const apiBase = 'http://localhost:8000';

const chartFiles = document.getElementById('chartFiles');
const previewGrid = document.getElementById('previewGrid');
const fileCount = document.getElementById('fileCount');
const form = document.getElementById('analyzeForm');
const statusPill = document.getElementById('statusPill');
const resultsEmpty = document.getElementById('resultsEmpty');
const resultsWrap = document.getElementById('resultsWrap');

chartFiles.addEventListener('change', () => {
  previewGrid.innerHTML = '';
  const files = Array.from(chartFiles.files || []);
  fileCount.textContent = `${files.length}장`;

  files.forEach((file) => {
    const item = document.createElement('div');
    item.className = 'preview-item';

    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.alt = file.name;

    const meta = document.createElement('div');
    meta.className = 'preview-meta';
    meta.textContent = file.name;

    item.appendChild(img);
    item.appendChild(meta);
    previewGrid.appendChild(item);
  });
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus('loading', '분석중');

  const payload = {
    symbol: document.getElementById('symbol').value,
    current_price: Number(document.getElementById('currentPrice').value),
    float_shares: Number(document.getElementById('floatShares').value),
    today_volume: Number(document.getElementById('todayVolume').value),
    recent_5d_volume: Number(document.getElementById('recent5dVolume').value),
    timeframe: document.getElementById('timeframe').value,
    trade_style: document.getElementById('tradeStyle').value,
    notes: document.getElementById('notes').value,
    image_count: (chartFiles.files || []).length,
  };

  try {
    const response = await fetch(`${apiBase}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error('서버 응답 실패');
    }

    const data = await response.json();
    renderResults(data);
    setStatus('done', '완료');
  } catch (error) {
    setStatus('error', '오류');
    resultsEmpty.classList.remove('hidden');
    resultsWrap.classList.add('hidden');
    resultsEmpty.textContent = `분석 중 오류가 발생했습니다: ${error.message}`;
  }
});

function setStatus(type, text) {
  statusPill.className = `status ${type}`;
  statusPill.textContent = text;
}

function renderResults(data) {
  resultsEmpty.classList.add('hidden');
  resultsWrap.classList.remove('hidden');
  resultsWrap.innerHTML = `
    <div class="result-card">
      <h3>기본 구조</h3>
      <div class="metric"><span>종목</span><span>${escapeHtml(data.symbol)}</span></div>
      <div class="metric"><span>시간대</span><span>${escapeHtml(data.timeframe)}</span></div>
      <div class="metric"><span>현재 상태</span><span>${escapeHtml(data.structure)}</span></div>
      <div class="metric"><span>매매 성향</span><span>${escapeHtml(data.trade_style)}</span></div>
      <div class="metric"><span>위험도</span><span class="${riskClass(data.risk_level)}">${escapeHtml(data.risk_level)}</span></div>
      <div class="metric"><span>신뢰도</span><span>${data.confidence_score} / 100</span></div>
    </div>

    <div class="result-card">
      <h3>자리분석</h3>
      <div class="metric"><span>1차 지지</span><span>${formatNum(data.support_1)}</span></div>
      <div class="metric"><span>2차 지지</span><span>${formatNum(data.support_2)}</span></div>
      <div class="metric"><span>1차 저항</span><span>${formatNum(data.resistance_1)}</span></div>
      <div class="metric"><span>2차 저항</span><span>${formatNum(data.resistance_2)}</span></div>
      <div class="metric"><span>공격적 매수</span><span>${escapeHtml(data.buy_zone_aggressive)}</span></div>
      <div class="metric"><span>안전한 매수</span><span>${escapeHtml(data.buy_zone_conservative)}</span></div>
      <div class="metric"><span>무효화</span><span>${escapeHtml(data.invalidation)}</span></div>
    </div>

    <div class="result-card">
      <h3>유통/회전율</h3>
      <div class="metric"><span>당일 거래량</span><span>${formatInteger(data.today_volume)}</span></div>
      <div class="metric"><span>유통주식수</span><span>${formatInteger(data.float_shares)}</span></div>
      <div class="metric"><span>당일 회전율</span><span>${data.today_turnover_pct}%</span></div>
      <div class="metric"><span>5일 회전율</span><span>${data.recent_5d_turnover_pct}%</span></div>
      <div class="metric"><span>수급 강도</span><span>${escapeHtml(data.supply_pressure)}</span></div>
      <div class="metric"><span>소화 추정</span><span>${escapeHtml(data.absorption_estimate)}</span></div>
    </div>

    <div class="result-card">
      <h3>시나리오</h3>
      <ul class="result-list">
        ${data.scenario_points.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
    </div>

    <div class="result-card">
      <h3>실행 계획</h3>
      <ul class="result-list">
        <li>1차 목표가: ${formatNum(data.target_1)}</li>
        <li>2차 목표가: ${formatNum(data.target_2)}</li>
        <li>추천 행동: ${escapeHtml(data.action_plan)}</li>
        <li>업로드 이미지 수: ${data.image_count}장</li>
      </ul>
    </div>

    <div class="result-card">
      <h3>메모 기반 해석</h3>
      <ul class="result-list">
        <li>${escapeHtml(data.memo_summary)}</li>
      </ul>
    </div>
  `;
}

function riskClass(level) {
  if (level === '높음') return 'risk-high';
  if (level === '중간') return 'risk-mid';
  return 'risk-low';
}

function formatNum(value) {
  return Number(value).toFixed(4).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function formatInteger(value) {
  return Number(value).toLocaleString('ko-KR');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
