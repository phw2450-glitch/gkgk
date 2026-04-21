const statusPill = document.getElementById("statusPill");
const healthPill = document.getElementById("healthPill");
const chartFiles = document.getElementById("chartFiles");
const previewMeta = document.getElementById("previewMeta");
const previewGrid = document.getElementById("previewGrid");
const analyzeForm = document.getElementById("analyzeForm");
const submitButton = document.getElementById("submitButton");
const resultsEmpty = document.getElementById("resultsEmpty");
const resultsWrap = document.getElementById("resultsWrap");
const historyList = document.getElementById("historyList");
const outcomePanel = document.getElementById("outcomePanel");
const outcomeForm = document.getElementById("outcomeForm");
const historyItemTemplate = document.getElementById("historyItemTemplate");
const referenceForm = document.getElementById("referenceForm");
const referenceFile = document.getElementById("referenceFile");
const referencePreviewMeta = document.getElementById("referencePreviewMeta");
const referencePreviewGrid = document.getElementById("referencePreviewGrid");
const referenceList = document.getElementById("referenceList");
const referenceItemTemplate = document.getElementById("referenceItemTemplate");
const referenceSubmitButton = document.getElementById("referenceSubmitButton");

let currentAnalysisId = null;

chartFiles.addEventListener("change", () => renderFilePreview(chartFiles.files, previewMeta, previewGrid));
referenceFile.addEventListener("change", () => renderFilePreview(referenceFile.files, referencePreviewMeta, referencePreviewGrid));
analyzeForm.addEventListener("submit", handleAnalyzeSubmit);
outcomeForm.addEventListener("submit", handleOutcomeSubmit);
referenceForm.addEventListener("submit", handleReferenceSubmit);

boot();

async function boot() {
  await Promise.all([checkHealth(), loadHistory(), loadReferenceCases()]);
}

async function checkHealth() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("health failed");
    healthPill.className = "status done";
    healthPill.textContent = "서버 정상";
  } catch {
    healthPill.className = "status error";
    healthPill.textContent = "서버 오류";
  }
}

function renderFilePreview(fileList, metaNode, gridNode) {
  const files = Array.from(fileList || []);
  metaNode.textContent = files.length ? `${files.length}장 선택됨` : "선택된 파일 없음";
  gridNode.innerHTML = "";

  for (const file of files) {
    const item = document.createElement("div");
    item.className = "preview-item";

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = file.name;

    const caption = document.createElement("div");
    caption.className = "preview-caption";
    caption.innerHTML = `<strong>${escapeHtml(file.name)}</strong><span>${formatBytes(file.size)}</span>`;

    item.append(img, caption);
    gridNode.appendChild(item);
  }
}

async function handleAnalyzeSubmit(event) {
  event.preventDefault();
  const files = Array.from(chartFiles.files || []);
  if (!files.length) {
    setStatus("error", "이미지 필요");
    return;
  }

  setButtonBusy(submitButton, true, "분석중...");
  setStatus("loading", "업로드중");

  try {
    const imageKeys = await uploadFiles(files);
    const payload = {
      imageKeys,
      notes: document.getElementById("notes").value.trim(),
    };

    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    const data = await response.json();
    currentAnalysisId = data.analysisId;
    renderAnalysis(data);
    outcomePanel.classList.remove("hidden");
    hydrateOutcomeForm(data.outcome || null);
    setStatus("done", "분석 완료");
    await loadHistory();
  } catch (error) {
    setStatus("error", "분석 실패");
    showError(extractMessage(error));
  } finally {
    setButtonBusy(submitButton, false, "분석 시작");
  }
}

async function handleReferenceSubmit(event) {
  event.preventDefault();
  const file = referenceFile.files?.[0];
  if (!file) {
    setStatus("error", "reference 이미지 필요");
    return;
  }

  setButtonBusy(referenceSubmitButton, true, "저장중...");
  setStatus("loading", "라이브러리 업로드중");

  try {
    const [imageKey] = await uploadFiles([file]);
    const payload = {
      imageKey,
      symbol: document.getElementById("referenceSymbol").value.trim(),
      timeframe: document.getElementById("referenceTimeframe").value,
      notes: document.getElementById("referenceNotes").value.trim(),
      tags: document
        .getElementById("referenceTags")
        .value.split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    const response = await fetch("/api/reference-cases", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    await response.json();
    referenceForm.reset();
    renderFilePreview([], referencePreviewMeta, referencePreviewGrid);
    setStatus("done", "라이브러리 저장");
    await loadReferenceCases();
  } catch (error) {
    setStatus("error", "라이브러리 저장 실패");
    showError(extractMessage(error));
  } finally {
    setButtonBusy(referenceSubmitButton, false, "라이브러리에 저장");
  }
}

async function uploadFiles(files) {
  const uploads = files.map(async (file) => {
    const formData = new FormData();
    formData.append("file", file, file.name);

    const uploadResponse = await fetch("/api/uploads", {
      method: "POST",
      body: formData,
    });
    if (!uploadResponse.ok) {
      throw new Error(await readErrorMessage(uploadResponse));
    }

    const payload = await uploadResponse.json();
    return payload.imageKey;
  });

  return Promise.all(uploads);
}

async function loadHistory() {
  try {
    const response = await fetch("/api/analyses");
    if (!response.ok) throw new Error("history failed");
    const data = await response.json();
    renderHistory(data.items || []);
  } catch {
    historyList.innerHTML = `<div class="empty-state">분석 기록을 불러오지 못했습니다.</div>`;
  }
}

async function loadReferenceCases() {
  try {
    const response = await fetch("/api/reference-cases");
    if (!response.ok) throw new Error("reference failed");
    const data = await response.json();
    renderReferenceCases(data.items || []);
  } catch {
    referenceList.innerHTML = `<div class="empty-state">reference case를 불러오지 못했습니다.</div>`;
  }
}

function renderHistory(items) {
  historyList.innerHTML = "";

  if (!items.length) {
    historyList.innerHTML = `<div class="empty-state">저장된 분석 기록이 아직 없습니다.</div>`;
    return;
  }

  for (const item of items) {
    const node = historyItemTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".history-symbol").textContent = formatSymbolLabel(item.symbol);
    node.querySelector(".history-action").textContent = `${item.direction} · ${item.action_label}`;
    const outcome = item.actual_direction ? ` / 결과 ${item.actual_direction}${item.action_fit ? " · 적합" : " · 재검토"}` : "";
    node.querySelector(".history-meta").textContent =
      `${item.analysis_completeness} · ${item.timeframe_summary}${outcome}`;
    node.addEventListener("click", () => openAnalysis(item.id));
    historyList.appendChild(node);
  }
}

function renderReferenceCases(items) {
  referenceList.innerHTML = "";

  if (!items.length) {
    referenceList.innerHTML = `<div class="empty-state">아직 등록된 reference case가 없습니다.</div>`;
    return;
  }

  for (const item of items) {
    const node = referenceItemTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".reference-thumb").src = item.previewUrl;
    node.querySelector(".reference-thumb").alt = `${formatSymbolLabel(item.symbol)} ${item.timeframe}`;
    node.querySelector(".reference-symbol").textContent = formatSymbolLabel(item.symbol);
    node.querySelector(".reference-timeframe").textContent = item.timeframe;
    node.querySelector(".reference-notes").textContent = item.notes || "메모 없음";
    node.querySelector(".reference-tags").innerHTML = (item.tags || [])
      .map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`)
      .join("");
    node.querySelector(".reference-outcome").textContent = item.knownOutcome?.direction
      ? `결과 ${item.knownOutcome.direction} · ${item.knownOutcome.actionFit ? "적합" : "재검토"}`
      : "결과 라벨 없음";
    referenceList.appendChild(node);
  }
}

async function openAnalysis(analysisId) {
  setStatus("loading", "기록 불러오는 중");
  try {
    const response = await fetch(`/api/analyses/${analysisId}`);
    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    const detail = await response.json();
    currentAnalysisId = detail.id;
    renderAnalysis({
      analysisId: detail.id,
      ...detail,
    });

    hydrateOutcomeForm(detail.outcome);
    outcomePanel.classList.remove("hidden");
    setStatus("done", "기록 불러옴");
  } catch (error) {
    setStatus("error", "불러오기 실패");
    showError(extractMessage(error));
  }
}

function renderAnalysis(data) {
  resultsEmpty.classList.add("hidden");
  resultsWrap.classList.remove("hidden");

  const sequenceInsight = data.sequenceInsight || {};
  const focusTimeframes = (sequenceInsight.focusTimeframes || data.featureSnapshot?.timeframes || []).join(" + ") || "-";
  const timeFocus = [sequenceInsight.primarySessionBucket, sequenceInsight.primaryTimeRange]
    .filter((item) => item && item !== "불명" && item !== "시간 미상")
    .join(" · ") || "시간 구간 미상";
  const warningItems = data.warnings?.length
    ? data.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : `<li>현재 경고 없음</li>`;
  const evidenceItems = (data.evidence || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const supportTags = (data.supportLevels || []).map((value) => `<span class="tag">${formatNumber(value)}</span>`).join("");
  const resistanceTags = (data.resistanceLevels || []).map((value) => `<span class="tag">${formatNumber(value)}</span>`).join("");
  const overlayGallery = renderOverlayGallery(data.selectedImages || [], data.overlayAnnotations || []);
  const similarCases = renderSimilarCases(data.similarCases || []);

  resultsWrap.innerHTML = `
    <div class="result-card result-card-hero">
      <div class="badge-row">
        <span class="badge accent">${escapeHtml(data.direction || "중립")}</span>
        <span class="badge">${escapeHtml(data.actionLabel || data.overallAction || "대기")}</span>
        <span class="badge">${escapeHtml(data.analysisCompleteness || data.analysisStatus || "부분 분석")}</span>
        <span class="badge">${escapeHtml(data.predictionHorizon || "향후 10~30분")}</span>
      </div>
      <div class="metric-list" style="margin-top: 16px;">
        <div class="metric"><span class="metric-label">분석 봉</span><strong>${escapeHtml(focusTimeframes)}</strong></div>
        <div class="metric"><span class="metric-label">현재 시간 구간</span><strong>${escapeHtml(timeFocus)}</strong></div>
        <div class="metric"><span class="metric-label">현재 단계</span><strong>${escapeHtml(sequenceInsight.primaryPhaseLabel || "불명")}</strong></div>
        <div class="metric"><span class="metric-label">패턴 유지 판단</span><strong>${escapeHtml(sequenceInsight.patternRespectLabel || "-")}</strong></div>
      </div>
    </div>

    <div class="result-grid">
      <section class="result-card">
        <h3>행동 점검</h3>
        <div class="grade-list">
          ${renderGradePill("단기 추가상승", data.shortTermGrade)}
          ${renderGradePill("고점 재돌파", data.breakoutRetestGrade)}
          ${renderGradePill("10~30분 유지력", data.closeUpGrade)}
        </div>
      </section>

      <section class="result-card">
        <h3>시간 흐름 매칭</h3>
        <div class="metric-list">
          <div class="metric"><span class="metric-label">같은 봉 사례</span><strong>${escapeHtml(String(sequenceInsight.timeframeMatchCount ?? 0))}건</strong></div>
          <div class="metric"><span class="metric-label">비슷한 시간 구간</span><strong>${escapeHtml(String(sequenceInsight.timeWindowMatchCount ?? 0))}건</strong></div>
          <div class="metric"><span class="metric-label">우세 단계</span><strong>${escapeHtml(sequenceInsight.dominantPhaseLabel || "불명")}</strong></div>
          <div class="metric"><span class="metric-label">유지 점수</span><strong>${escapeHtml(String(sequenceInsight.patternRespectScore ?? 0))}</strong></div>
        </div>
      </section>

      <section class="result-card">
        <h3>지지/저항 후보</h3>
        <div class="metric-list">
          <div class="metric"><span class="metric-label">지지 후보</span><span class="tag-list">${supportTags || '<span class="tag">없음</span>'}</span></div>
          <div class="metric"><span class="metric-label">저항 후보</span><span class="tag-list">${resistanceTags || '<span class="tag">없음</span>'}</span></div>
          <div class="metric"><span class="metric-label">대표 구간</span><strong>${escapeHtml(data.buyZonePrimary || "-")}</strong></div>
          <div class="metric"><span class="metric-label">무효화</span><strong>${escapeHtml(data.invalidation || "-")}</strong></div>
        </div>
      </section>

      <section class="result-card">
        <h3>유사 사례 상위 3개</h3>
        ${similarCases.top}
      </section>
    </div>

    <section class="result-card">
      <h3>차트 오버레이</h3>
      ${overlayGallery}
    </section>

    <div class="result-grid">
      <section class="result-card">
        <h3>패턴 해석</h3>
        <ul class="list-block">${(sequenceInsight.notes || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("") || "<li>패턴 해석 없음</li>"}</ul>
      </section>

      <section class="result-card">
        <h3>근거</h3>
        <ul class="list-block">${evidenceItems || "<li>근거 없음</li>"}</ul>
      </section>

      <section class="result-card">
        <h3>경고</h3>
        <ul class="list-block">${warningItems}</ul>
      </section>
    </div>

    ${similarCases.more}
  `;
}

function renderOverlayGallery(images, annotations) {
  if (!images.length) {
    return `<div class="empty-state tight">대표 이미지가 없습니다.</div>`;
  }

  const annotationMap = new Map(
    annotations.map((annotation) => [annotation.imageId || annotation.imageKey, annotation]),
  );

  return `
    <div class="overlay-gallery">
      ${images
        .map((image) => {
          const annotation = annotationMap.get(image.imageId || image.imageKey);
          return `
            <article class="overlay-card">
              <div class="overlay-media">
                <img src="${image.previewUrl}" alt="${escapeHtml(image.imageKey)}" />
                ${annotation ? renderOverlaySvg(annotation) : ""}
              </div>
              <div class="image-meta">
                <strong>${escapeHtml(image.timeframe)}</strong>
                <span>${escapeHtml(image.imageKey)}</span>
                <span>차트 소스 ${escapeHtml(image.chartSource || "toss")} · 품질 ${escapeHtml(image.qualityLabel)}</span>
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderOverlaySvg(annotation) {
  const svgItems = (annotation.items || [])
    .map((item) => {
      const color = item.color || "#b44d1f";
      if (item.type === "line") {
        return `<line x1="${scale(item.x1)}" y1="${scale(item.y1)}" x2="${scale(item.x2)}" y2="${scale(item.y2)}" stroke="${color}" stroke-width="6" stroke-linecap="round" />
          ${item.label ? `<text x="${scale(0.1)}" y="${scale(item.y1) - 8}" fill="${color}" font-size="24" font-weight="700">${escapeHtml(item.label)}</text>` : ""}`;
      }
      if (item.type === "zone" || item.type === "box") {
        return `<rect x="${scale(item.x)}" y="${scale(item.y)}" width="${scale(item.width)}" height="${scale(item.height)}" rx="18" ry="18" fill="${color}" stroke="${color}" stroke-width="3" />
          ${item.label ? `<text x="${scale((item.x || 0) + 0.02)}" y="${scale((item.y || 0) + 0.04)}" fill="#7f2f10" font-size="24" font-weight="700">${escapeHtml(item.label)}</text>` : ""}`;
      }
      if (item.type === "marker") {
        return `<circle cx="${scale(item.x)}" cy="${scale(item.y)}" r="12" fill="${color}" />
          ${item.label ? `<text x="${scale((item.x || 0) - 0.09)}" y="${scale((item.y || 0) - 0.02)}" fill="${color}" font-size="22" font-weight="700">${escapeHtml(item.label)}</text>` : ""}`;
      }
      return `<text x="${scale(item.x)}" y="${scale(item.y)}" fill="${color}" font-size="26" font-weight="800">${escapeHtml(item.text || item.label || "")}</text>`;
    })
    .join("");

  return `<svg class="overlay-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">${svgItems}</svg>`;
}

function renderSimilarCases(similarCases) {
  if (!similarCases.length) {
    return {
      top: `<div class="empty-state tight">등록된 유사 사례가 아직 없습니다. 패턴 라이브러리를 먼저 채워 주세요.</div>`,
      more: "",
    };
  }

  const topCases = similarCases.slice(0, 3);
  const remaining = similarCases.slice(3);

  return {
    top: `<div class="similar-grid">${topCases.map(renderSimilarCaseCard).join("")}</div>`,
    more: remaining.length
      ? `<section class="result-card">
          <h3>추가 유사 사례</h3>
          <div class="similar-list">${remaining.map(renderSimilarCaseCard).join("")}</div>
        </section>`
      : "",
  };
}

function renderSimilarCaseCard(item) {
  const outcome = item.knownOutcome?.direction
    ? `${item.knownOutcome.direction} · ${item.knownOutcome.actionFit ? "적합" : "재검토"}`
    : "결과 라벨 없음";
  return `
    <article class="similar-card">
      <img src="${item.previewImage}" alt="${escapeHtml(formatSymbolLabel(item.symbol))}" />
      <div class="similar-body">
        <div class="badge-row">
          <span class="badge">${escapeHtml(formatSymbolLabel(item.symbol))}</span>
          <span class="badge">${item.similarityScore}% 유사</span>
        </div>
        <strong>${escapeHtml((item.timeframes || []).join(" + ") || "시간대 미상")}</strong>
        <small>${escapeHtml([item.sessionBucket, item.visibleTimeRange].filter((value) => value && value !== "불명" && value !== "시간 미상").join(" · ") || "시간 구간 미상")}</small>
        <small>${escapeHtml(item.phaseLabel || "불명")}</small>
        <p>${escapeHtml(item.reasonSummary || "유사 요약 없음")}</p>
        <small>${escapeHtml(outcome)}</small>
      </div>
    </article>
  `;
}

function hydrateOutcomeForm(outcome) {
  if (!outcome) {
    document.getElementById("actualDirection").value = "상승 우세";
    document.getElementById("actionFit").value = "true";
    document.getElementById("outcomeMemo").value = "";
    return;
  }

  document.getElementById("actualDirection").value = outcome.actual_direction || "상승 우세";
  document.getElementById("actionFit").value = outcome.action_fit ? "true" : "false";
  document.getElementById("outcomeMemo").value = outcome.memo || "";
}

async function handleOutcomeSubmit(event) {
  event.preventDefault();
  if (!currentAnalysisId) {
    setStatus("error", "분석 선택 필요");
    return;
  }

  setStatus("loading", "사후 기록 저장중");

  try {
    const payload = {
      actualDirection: document.getElementById("actualDirection").value,
      actionFit: document.getElementById("actionFit").value === "true",
      memo: document.getElementById("outcomeMemo").value.trim(),
    };

    const response = await fetch(`/api/analyses/${currentAnalysisId}/outcome`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    setStatus("done", "사후 기록 저장");
    await loadHistory();
  } catch (error) {
    setStatus("error", "사후 기록 실패");
    showError(extractMessage(error));
  }
}

function renderGradePill(label, grade) {
  const css = grade === "높음" ? "high" : grade === "보통" ? "mid" : "low";
  return `<span class="grade-pill ${css}">${escapeHtml(label)} · ${escapeHtml(grade || "낮음")}</span>`;
}

function setButtonBusy(button, isBusy, text) {
  button.disabled = isBusy;
  button.textContent = text;
}

function setStatus(type, text) {
  statusPill.className = `status ${type}`;
  statusPill.textContent = text;
}

function showError(message) {
  resultsEmpty.classList.add("hidden");
  resultsWrap.classList.remove("hidden");
  resultsWrap.innerHTML = `<div class="result-card"><h3>오류</h3><p>${escapeHtml(message)}</p></div>`;
}

async function readErrorMessage(response) {
  const text = await response.text();
  try {
    const payload = JSON.parse(text);
    return payload?.error?.message || text;
  } catch {
    return text;
  }
}

function formatBytes(size) {
  if (size >= 1_000_000) return `${(size / 1_000_000).toFixed(1)} MB`;
  if (size >= 1_000) return `${(size / 1_000).toFixed(0)} KB`;
  return `${size} B`;
}

function formatNumber(value) {
  return Number(value).toLocaleString("ko-KR", { maximumFractionDigits: 4 });
}

function formatPercent(value) {
  return `${Number(value || 0).toLocaleString("ko-KR", { maximumFractionDigits: 2 })}%`;
}

function formatSymbolLabel(value) {
  const normalized = String(value || "").trim();
  if (!normalized || normalized.startsWith("UNK")) {
    return "패턴 사례";
  }
  return normalized;
}

function extractMessage(error) {
  if (error instanceof Error) return error.message;
  return "알 수 없는 오류가 발생했습니다.";
}

function scale(value) {
  return Math.round(Number(value || 0) * 1000);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
