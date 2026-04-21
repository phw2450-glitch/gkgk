# API 초안

## GET /health
서버 상태 확인

## POST /analyze
### request 예시
```json
{
  "symbol": "TSLA",
  "current_price": 1.34,
  "float_shares": 120000000,
  "today_volume": 45000000,
  "recent_5d_volume": 180000000,
  "timeframe": "10분봉",
  "trade_style": "눌림형",
  "notes": "장초반 급등 후 눌림, 거래량 유지",
  "image_count": 6
}
```

### response 핵심 필드
- `support_1`, `support_2`
- `resistance_1`, `resistance_2`
- `buy_zone_aggressive`, `buy_zone_conservative`
- `today_turnover_pct`, `recent_5d_turnover_pct`
- `supply_pressure`, `absorption_estimate`
- `scenario_points`
