from __future__ import annotations

from dataclasses import dataclass
from typing import List


@dataclass
class AnalyzeInput:
    symbol: str
    current_price: float
    float_shares: float
    today_volume: float
    recent_5d_volume: float
    timeframe: str
    trade_style: str
    notes: str
    image_count: int


def _round(value: float) -> float:
    return round(value, 4)


def _turnover(volume: float, float_shares: float) -> float:
    if float_shares <= 0:
        return 0.0
    return round((volume / float_shares) * 100, 2)


def _supply_pressure(today_turnover: float, recent_5d_turnover: float) -> str:
    if today_turnover >= 25 or recent_5d_turnover >= 120:
        return "매우 강함"
    if today_turnover >= 12 or recent_5d_turnover >= 60:
        return "강함"
    if today_turnover >= 5 or recent_5d_turnover >= 25:
        return "보통"
    return "약함"


def _absorption_estimate(recent_5d_turnover: float) -> str:
    if recent_5d_turnover >= 150:
        return "단기 과열권 가능성, 물량 대거 순환 추정"
    if recent_5d_turnover >= 70:
        return "박스권 소화가 꽤 진행된 편"
    if recent_5d_turnover >= 30:
        return "초기 소화 진행 중"
    return "아직 충분한 물량 소화 확인 전"


def _structure(today_turnover: float, trade_style: str, notes: str) -> str:
    note = notes.lower()
    if "눌림" in notes or trade_style == "눌림형":
        return "눌림 대기형"
    if "돌파" in notes or trade_style == "돌파형":
        return "돌파 감시형"
    if today_turnover >= 15:
        return "급등 후 변동성 확장형"
    return "관찰형"


def analyze_chart(payload: AnalyzeInput) -> dict:
    today_turnover = _turnover(payload.today_volume, payload.float_shares)
    recent_5d_turnover = _turnover(payload.recent_5d_volume, payload.float_shares)

    structure = _structure(today_turnover, payload.trade_style, payload.notes)
    supply_pressure = _supply_pressure(today_turnover, recent_5d_turnover)
    absorption_estimate = _absorption_estimate(recent_5d_turnover)

    vol_factor = min(max(today_turnover / 10, 0.6), 2.2)
    support_1 = _round(payload.current_price * (1 - 0.018 * vol_factor))
    support_2 = _round(payload.current_price * (1 - 0.042 * vol_factor))
    resistance_1 = _round(payload.current_price * (1 + 0.028 * vol_factor))
    resistance_2 = _round(payload.current_price * (1 + 0.065 * vol_factor))
    target_1 = _round(resistance_1)
    target_2 = _round(resistance_2)

    confidence = 58
    if payload.image_count >= 4:
        confidence += 8
    if today_turnover >= 8:
        confidence += 10
    if payload.trade_style in {"눌림형", "돌파형"}:
        confidence += 6
    confidence = min(confidence, 88)

    risk_level = "낮음"
    if today_turnover >= 20:
        risk_level = "높음"
    elif today_turnover >= 8:
        risk_level = "중간"

    buy_zone_aggressive = f"{support_1} ~ {payload.current_price}"
    buy_zone_conservative = f"{support_2} ~ {support_1}"
    invalidation = f"{support_2} 이탈 시 구조 약화"

    scenario_points: List[str] = [
        f"{payload.timeframe} 기준 현재가는 1차 저항 {resistance_1} 부근까지 반등 여지가 있습니다.",
        f"당일 회전율 {today_turnover}%로 유통물량 순환 강도는 {supply_pressure} 수준입니다.",
        f"최근 5일 회전율 {recent_5d_turnover}% 기준 {absorption_estimate}로 해석합니다.",
    ]

    if payload.trade_style == "눌림형":
        scenario_points.append("직접 추격보다 1차 지지 재확인 후 반등봉에서 접근하는 쪽이 유리합니다.")
        action_plan = "1차 지지 확인 후 분할 진입, 종가 기준 이탈 시 정리"
    elif payload.trade_style == "돌파형":
        scenario_points.append("저항 상단 안착 확인 전 선진입 비중은 줄이고 돌파 유지 여부를 체크하세요.")
        action_plan = "1차 저항 돌파 후 눌림 재확인 시 진입"
    else:
        scenario_points.append("상위 시간대와 하위 시간대가 같은 방향인지 먼저 확인한 뒤 진입하세요.")
        action_plan = "공격적 진입보다 확인 후 분할 접근"

    memo_summary = payload.notes.strip() if payload.notes.strip() else "추가 메모 없음. 다음 버전에서는 이미지 패턴 자동추출과 메모 키워드 분석을 함께 반영합니다."

    return {
        "symbol": payload.symbol,
        "timeframe": payload.timeframe,
        "trade_style": payload.trade_style,
        "current_price": payload.current_price,
        "float_shares": int(payload.float_shares),
        "today_volume": int(payload.today_volume),
        "recent_5d_volume": int(payload.recent_5d_volume),
        "today_turnover_pct": today_turnover,
        "recent_5d_turnover_pct": recent_5d_turnover,
        "supply_pressure": supply_pressure,
        "absorption_estimate": absorption_estimate,
        "structure": structure,
        "support_1": support_1,
        "support_2": support_2,
        "resistance_1": resistance_1,
        "resistance_2": resistance_2,
        "buy_zone_aggressive": buy_zone_aggressive,
        "buy_zone_conservative": buy_zone_conservative,
        "invalidation": invalidation,
        "target_1": target_1,
        "target_2": target_2,
        "risk_level": risk_level,
        "confidence_score": confidence,
        "image_count": payload.image_count,
        "scenario_points": scenario_points,
        "action_plan": action_plan,
        "memo_summary": memo_summary,
    }
