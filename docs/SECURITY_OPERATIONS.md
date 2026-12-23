# YPL 보안 운영 및 배포 체크리스트

이 문서는 코드 저장소 밖의 인프라(Supabase 대시보드, Cloudflare 대시보드, GitHub Secrets)에서 운영진이 직접 적용해야 하는 보안 설정 절차를 정리한다.

## 1. Supabase DB 마이그레이션 적용

1. Supabase SQL Editor에서 [docs/db/security_hardening.sql](db/security_hardening.sql)을 순서대로 한 번 실행한다.
   - `application_edit_gate`가 PIN 미설정 신청 건을 `no_pin`으로 차단(fail-closed)하고, 구글 계정 신청 건에 `auth.uid()` 검증을 강제한다.
   - `apply_event_with_pin` RPC가 신규 신청과 PIN 등록을 원자적으로 처리한다.
   - `admin_audit_logs` 테이블과 `log_admin_action` 함수가 생성된다.
2. 이어서 [docs/db/security_followup.sql](db/security_followup.sql)을 실행한다. `save_push_subscription`의 중복 정의를 없애고 총 1,000건 및 분당 30건 등록 제한을 적용하며, 진행 중인 배틀 목록의 인덱스를 만든다.
3. Supabase Dashboard > Database > Security Advisor(`supabase db lint`)를 열어 경고 항목이 없는지 확인한다.

## 2. Supabase Edge Functions 상태 확인

`origin/main`의 Edge Functions는 이미 `supabase/functions/_shared/http.ts`를 통해 CORS 출처 제한(`https://league.pokeyonsei.com` 및 로컬 개발 출처)과 IP 기반 Rate Limit, 내부 시크릿(`YPL_INTERNAL_SECRET`)을 적용하고 있다. 함수 코드를 변경한 경우에만 아래 순서로 재배포한다.

```bash
npm run build:battle
npx supabase functions deploy battle --use-api --no-verify-jwt --project-ref rqffrogcverfjqzjasax
npx supabase functions deploy notify-announcement --use-api --no-verify-jwt --project-ref rqffrogcverfjqzjasax
```

## 3. Cloudflare 프록시 및 HTTP 보안 헤더 적용

현재 `league.pokeyonsei.com` CNAME은 GitHub Pages 직결(`DNS only`)이므로 보안 헤더와 L7 WAF가 없다. 아래 순서로 전환한다.

1. Cloudflare DNS에서 `league` CNAME 레코드를 **Proxied(주황 구름)**로 전환하고, SSL/TLS 암호화 모드를 **Full (strict)**로 설정한다.
2. **Rules > Transform Rules > Modify Response Header**에서 다음 응답 헤더를 일괄 추가한다.
   - `Strict-Transport-Security`: `max-age=31536000; includeSubDomains; preload`
   - `X-Content-Type-Options`: `nosniff`
   - `X-Frame-Options`: `DENY`
   - `Referrer-Policy`: `strict-origin-when-cross-origin`
   - `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
   - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://rqffrogcverfjqzjasax.supabase.co wss://rqffrogcverfjqzjasax.supabase.co; frame-ancestors 'none'; object-src 'none'; base-uri 'self'`
   > 참고: `index.html`의 테마 초기화 스크립트와 `vite.config.js`의 `version.json` 체크 인라인 스크립트를 SHA-256 해시로 고정하거나 외부 파일로 분리한 뒤 `'unsafe-inline'`을 제거하는 것을 권장한다.
3. **Security > WAF > Rate limiting rules**를 추가한다.
   - `/functions/v1/battle` 및 `/rest/v1/rpc/*`: IP당 1분 60회 초과 시 차단(또는 Managed Challenge).
4. **Cloudflare Turnstile**(선택): `community_write`, `apply_event_with_pin` 호출 전 봇 검증 토큰을 붙이면 무차별 스팸을 원천 차단할 수 있다.
5. 적용 후 [Mozilla Observatory](https://observatory.mozilla.org/)와 [SecurityHeaders](https://securityheaders.com/)에서 `league.pokeyonsei.com` A+ 등급을 확인한다.

## 4. Supabase Auth PKCE, 운영진 계정 분리 및 MFA

1. `src/services/visitorAuth.js`가 이미 OAuth 2.0 PKCE(`S256`)를 사용하므로, Supabase Dashboard > Authentication > URL Configuration의 Redirect URLs에 `https://league.pokeyonsei.com/**`가 등록되어 있는지 확인한다.
2. 공용 관리자 계정 대신 운영진 개인별 Supabase Auth 계정을 발급하고 `app_metadata: { "ypl_admin": true }`를 부여한다.
3. 모든 운영진 계정에 **TOTP MFA(2단계 인증)**를 필수로 등록하고, 임기 종료 시 해당 계정의 `ypl_admin` 플래그를 즉시 회수한다.

## 5. 백업 정리 및 시크릿 로테이션 런북

- **백업 테이블 파기**: `ypl_backup.site_data_20261103`, `ypl_backup.site_data_20261104`, `ypl_backup.event_registrations_20261104` 등은 이전 점검 당시의 스냅샷이다. 복구 필요가 없어진 시점에 `drop schema ypl_backup cascade;`로 파기해 불필요한 장기 보관 데이터를 줄인다.
- **시크릿 유출 시 로테이션 절차**:
  1. `SUPABASE_SERVICE_ROLE_KEY`: Supabase Dashboard > Project Settings > API에서 재발급 후 GitHub Repository Secrets 및 Edge Functions 환경에 즉시 반영한다.
  2. `VAPID_KEYS`: 새 JWK 키 쌍을 생성해 Supabase Edge Function Secret(`VAPID_KEYS`)과 `src/services/announcementPush.js`의 `VAPID_PUBLIC_KEY`를 함께 교체한다(기존 구독은 재구독 필요).
  3. Google OAuth Client Secret: Google Cloud Console에서 새 시크릿을 발급하고 Supabase Auth > Providers > Google에 즉시 갱신한다.
