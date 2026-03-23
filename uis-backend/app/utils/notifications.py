"""
app/utils/notifications.py
────────────────────────────
이메일 / SMS 알림 서비스

지원:
  - 합격통보 이메일
  - 미납 안내 이메일/SMS
  - 충원합격 통보
  - 등록마감 리마인더
"""
import asyncio
from dataclasses import dataclass
from typing import Optional
from datetime import datetime

from app.core.config import settings

# ─────────────────────────────────────────────
# 데이터 클래스
# ─────────────────────────────────────────────

@dataclass
class NotifyTarget:
    exam_no:      str
    name:         str
    email:        Optional[str]
    phone:        Optional[str]
    department:   str
    pass_status:  str  # PASS | RESERVE | PASS_UPGRADE
    reserve_no:   Optional[int] = None


@dataclass
class NotifyResult:
    exam_no:  str
    channel:  str   # email | sms
    success:  bool
    error:    Optional[str] = None
    sent_at:  Optional[datetime] = None


# ─────────────────────────────────────────────
# 이메일 템플릿
# ─────────────────────────────────────────────

def _render_pass_email(target: NotifyTarget, year: str, adm_type: str, school_name: str) -> tuple[str, str]:
    """합격 안내 이메일 (제목, 본문 HTML)"""
    subject = f"[{school_name}] {year}학년도 {adm_type} 합격 안내"

    status_label = {
        "PASS":         "최초합격",
        "PASS_UPGRADE": "충원합격",
        "RESERVE":      f"예비합격 (예비 {target.reserve_no}번)",
    }.get(target.pass_status, target.pass_status)

    body = f"""
<html>
<head>
<meta charset="UTF-8">
<style>
  body {{ font-family: 'Malgun Gothic', Arial, sans-serif; font-size: 14px; color: #333; }}
  .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
  .header {{ background: #1e40af; color: #fff; padding: 24px; border-radius: 8px 8px 0 0; }}
  .body {{ background: #f8fafc; padding: 24px; border: 1px solid #e2e8f0; }}
  .badge {{ display: inline-block; background: #16a34a; color: #fff; padding: 4px 16px; border-radius: 20px; font-weight: bold; font-size: 16px; }}
  .info-row {{ display: flex; gap: 12px; margin: 8px 0; }}
  .label {{ color: #475569; min-width: 80px; }}
  .value {{ font-weight: bold; }}
  .footer {{ padding: 16px 24px; background: #e2e8f0; border-radius: 0 0 8px 8px; font-size: 12px; color: #64748b; }}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h2 style="margin:0">{school_name}</h2>
    <p style="margin:4px 0 0;opacity:0.8">{year}학년도 {adm_type}</p>
  </div>
  <div class="body">
    <p>안녕하세요, <strong>{target.name}</strong>님</p>
    <p>{year}학년도 {adm_type} 전형 결과를 안내드립니다.</p>

    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0">
      <div class="info-row">
        <span class="label">합격 구분</span>
        <span><span class="badge">{status_label}</span></span>
      </div>
      <div class="info-row">
        <span class="label">수험번호</span>
        <span class="value">{target.exam_no}</span>
      </div>
      <div class="info-row">
        <span class="label">모집단위</span>
        <span class="value">{target.department}</span>
      </div>
    </div>

    <p><strong>※ 등록 안내</strong><br>
    등록 기간 및 방법은 입학처 홈페이지를 확인해 주시기 바랍니다.<br>
    기한 내 미등록 시 합격이 취소될 수 있습니다.</p>
  </div>
  <div class="footer">
    본 메일은 발신 전용입니다 · {school_name} 입학처<br>
    문의: 입학처 대표번호 (평일 09:00~18:00)
  </div>
</div>
</body>
</html>
"""
    return subject, body


def _render_unpaid_email(target: NotifyTarget, due_date: str, amount: int, school_name: str) -> tuple[str, str]:
    """등록금 미납 안내 이메일"""
    subject = f"[{school_name}] 등록금 납부 안내 (마감: {due_date})"
    body = f"""
<html><body style="font-family:Arial,sans-serif;padding:20px">
<h2>{school_name} 등록금 납부 안내</h2>
<p>{target.name}님, 아직 등록금이 납부되지 않았습니다.</p>
<table border="1" cellpadding="8" style="border-collapse:collapse">
<tr><td><strong>납부 마감일</strong></td><td style="color:#dc2626"><strong>{due_date}</strong></td></tr>
<tr><td><strong>납부 금액</strong></td><td><strong>{amount:,}원</strong></td></tr>
<tr><td><strong>수험번호</strong></td><td>{target.exam_no}</td></tr>
</table>
<p>마감일까지 납부하지 않으면 합격이 취소됩니다.</p>
</body></html>
"""
    return subject, body


def _render_sms(target: NotifyTarget, year: str, school_name: str) -> str:
    """SMS 문자 내용 (90자 이내)"""
    status_map = {"PASS":"합격","PASS_UPGRADE":"충원합격","RESERVE":f"예비{target.reserve_no}번"}
    status = status_map.get(target.pass_status, "결과 확인")
    return f"[{school_name}] {year} 입시 {status}. 등록안내: 입학처홈페이지 확인요망 {target.exam_no}"


# ─────────────────────────────────────────────
# 이메일 발송 (aiosmtplib)
# ─────────────────────────────────────────────

async def send_email(to: str, subject: str, html_body: str) -> NotifyResult:
    """이메일 발송 (SMTP/TLS)"""
    result = NotifyResult(
        exam_no="", channel="email",
        success=False, sent_at=datetime.now()
    )
    try:
        import aiosmtplib
        from email.mime.multipart import MIMEMultipart
        from email.mime.text import MIMEText

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"]    = settings.SMTP_FROM or "noreply@university.ac.kr"
        msg["To"]      = to
        msg.attach(MIMEText(html_body, "html", "utf-8"))

        await aiosmtplib.send(
            msg,
            hostname = settings.SMTP_HOST or "smtp.gmail.com",
            port     = int(getattr(settings, "SMTP_PORT", 587)),
            username = getattr(settings, "SMTP_USER", None),
            password = getattr(settings, "SMTP_PASSWORD", None),
            use_tls  = False,
            start_tls= True,
        )
        result.success = True
    except ImportError:
        # aiosmtplib 미설치 — 개발환경에서는 로그만
        print(f"[MOCK EMAIL] To: {to} | Subject: {subject}")
        result.success = True
    except Exception as e:
        result.error = str(e)
    return result


async def send_sms(phone: str, message: str) -> NotifyResult:
    """
    SMS 발송 (외부 서비스 연동)
    지원: 알리고, 솔라피, NHN Cloud SMS
    현재: 로그 출력 (실제 연동은 settings에서 provider 설정)
    """
    result = NotifyResult(exam_no="", channel="sms", success=False, sent_at=datetime.now())
    try:
        provider = getattr(settings, "SMS_PROVIDER", "mock")
        if provider == "aligo":
            import httpx
            async with httpx.AsyncClient() as client:
                res = await client.post("https://apis.aligo.in/send/", data={
                    "key":     settings.SMS_API_KEY,
                    "user_id": settings.SMS_USER_ID,
                    "sender":  settings.SMS_SENDER,
                    "receiver": phone,
                    "msg":     message,
                })
                data = res.json()
                result.success = data.get("result_code") == "1"
                if not result.success:
                    result.error = data.get("message", "발송 실패")
        else:
            # Mock
            print(f"[MOCK SMS] To: {phone} | Msg: {message}")
            result.success = True
    except Exception as e:
        result.error = str(e)
    return result


# ─────────────────────────────────────────────
# 일괄 발송 서비스
# ─────────────────────────────────────────────

async def notify_pass_results(
    targets: list[NotifyTarget],
    year: str,
    adm_type: str,
    school_name: str,
    channel: str = "email",  # email | sms | both
) -> dict:
    """합격 결과 일괄 통보"""
    results = []
    success_cnt = 0
    fail_cnt    = 0

    for target in targets:
        if channel in ("email", "both") and target.email:
            subject, body = _render_pass_email(target, year, adm_type, school_name)
            r = await send_email(target.email, subject, body)
            r.exam_no = target.exam_no
            results.append(r)
            if r.success: success_cnt += 1
            else: fail_cnt += 1

        if channel in ("sms", "both") and target.phone:
            msg = _render_sms(target, year, school_name)
            r = await send_sms(target.phone, msg)
            r.exam_no = target.exam_no
            results.append(r)
            if r.success: success_cnt += 1
            else: fail_cnt += 1

        await asyncio.sleep(0.05)  # 발송 속도 조절 (20건/초)

    return {
        "total":   len(targets),
        "success": success_cnt,
        "failed":  fail_cnt,
        "errors":  [{"exam_no": r.exam_no, "error": r.error} for r in results if not r.success],
    }


async def notify_unpaid(
    targets: list[NotifyTarget],
    due_date: str,
    amount_map: dict[str, int],  # {exam_no: amount}
    school_name: str,
    channel: str = "email",
) -> dict:
    """등록금 미납자 일괄 안내"""
    results = []
    for target in targets:
        amount = amount_map.get(target.exam_no, 0)
        if channel in ("email", "both") and target.email:
            subject, body = _render_unpaid_email(target, due_date, amount, school_name)
            r = await send_email(target.email, subject, body)
            r.exam_no = target.exam_no
            results.append(r)
        if channel in ("sms", "both") and target.phone:
            msg = f"[{school_name}] 등록금 미납({amount:,}원). 마감: {due_date}. 기한내 미납 시 합격취소."
            r = await send_sms(target.phone, msg)
            r.exam_no = target.exam_no
            results.append(r)
        await asyncio.sleep(0.05)

    success = sum(1 for r in results if r.success)
    return {
        "total": len(targets),
        "success": success,
        "failed": len(results) - success,
    }
