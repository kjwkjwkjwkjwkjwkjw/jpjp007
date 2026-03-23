"""
app/engines/parsers.py
──────────────────────
수능 텍스트 + 학생부 DB3 파서
앱 인프라 의존성 없는 순수 Python 모듈
"""
import re
import os
import sqlite3
import tempfile
from typing import Optional

# ──────────────────────────────────────────────────────────
# 코드표
# ──────────────────────────────────────────────────────────

EXPLORE_CODES = {
    "03":"생활과윤리","04":"윤리와사상","05":"한국지리","06":"세계지리",
    "07":"동아시아사","08":"세계사","09":"경제","10":"정치와법","11":"사회문화",
    "12":"물리학Ⅰ","13":"화학Ⅰ","14":"생명과학Ⅰ","15":"지구과학Ⅰ",
    "16":"물리학Ⅱ","17":"화학Ⅱ","18":"생명과학Ⅱ","19":"지구과학Ⅱ",
    "20":"농업기술기초","21":"공업일반","22":"상업경제","23":"수산해운",
    "24":"인간발달","25":"체육","26":"음악","27":"미술","28":"기술가정",
    "--":"미응시",
}
MATH_ELEC = {"1":"확률과통계","2":"미적분","3":"기하","--":"미응시"}
KOR_ELEC  = {"1":"화법과작문","2":"언어와매체","--":"미응시"}


# ──────────────────────────────────────────────────────────
# 공통 헬퍼
# ──────────────────────────────────────────────────────────

def _safe_int(s: str) -> Optional[int]:
    try:
        v = s.strip()
        return None if v in ("--", "-", "") else int(v)
    except:
        return None

def _safe_grade(s: str) -> Optional[int]:
    """등급 파싱 + 1-9 범위 검증"""
    try:
        v = s.strip()
        if v in ("--", "-", ""): return None
        n = int(v)
        return n if 1 <= n <= 9 else None
    except:
        return None

def _safe_float(v) -> Optional[float]:
    try: return float(v) if v is not None else None
    except: return None

def _safe_db_int(v) -> Optional[int]:
    try: return int(v) if v is not None else None
    except: return None


# ──────────────────────────────────────────────────────────
# 교과영역 / 유형 추론
# ──────────────────────────────────────────────────────────

def infer_subject_area(name: str) -> str:
    n = name.lower()
    if any(k in n for k in ["국어","문학","독서","화법","언어매체","작문"]): return "국어"
    if any(k in n for k in ["수학","미적분","확률","기하","통계"]): return "수학"
    if any(k in n for k in ["영어","영문"]): return "영어"
    if any(k in n for k in ["물리","화학","생명","지구","과학"]): return "과학"
    if any(k in n for k in ["사회","역사","한국사","지리","경제","정치","윤리","도덕"]): return "사회"
    if any(k in n for k in ["체육","스포츠"]): return "체육"
    if any(k in n for k in ["음악","미술","예술"]): return "예술"
    return "기타"

def infer_subject_type(name: str) -> str:
    career_kw = ["심화","고급","전문","융합","창의","탐구","과제","소논문"]
    return "진로선택" if any(k in name for k in career_kw) else "일반"


# ──────────────────────────────────────────────────────────
# 수능 성적 파서
# ──────────────────────────────────────────────────────────

def parse_suneung_line(line: str) -> dict:
    """
    KICE 수능 성적 고정폭 텍스트 1라인 파싱
    예) 16081722김지웅  99101910059151 97 42512 90 3861412112 3 45 385 4 42 2863--  -  -
    """
    if not line or len(line) < 10:
        return {"error": True, "raw": line, "message": "라인 길이 부족"}

    try:
        exam_no = line[:8].strip()

        # 성명: 8번 이후 첫 숫자/- 등장 전까지
        name_end = 8
        while name_end < len(line) and not (line[name_end].isdigit() or line[name_end] == '-'):
            name_end += 1
        name = line[8:name_end].strip()

        # 숫자부 공백 제거 후 포지션 파싱
        raw = line[name_end:].replace(" ", "")
        pos = [0]

        def take(n):
            v = raw[pos[0]:pos[0]+n]
            pos[0] += n
            return v

        return {
            "exam_no": exam_no,
            "name": name,
            "raw": line,
            "error": False,
            "korean": {
                "std":        _safe_int(take(3)),
                "percentile": _safe_int(take(2)),
                "grade":      _safe_grade(take(1)),
                "elective":   KOR_ELEC.get(take(1), ""),
            },
            "math": {
                "std":        _safe_int(take(3)),
                "percentile": _safe_int(take(2)),
                "grade":      _safe_grade(take(1)),
                "elective":   MATH_ELEC.get(take(1), ""),
            },
            "english":  {"grade": _safe_grade(take(1) + take(1))},
            "history":  {"grade": _safe_grade(take(1) + take(1))},
            "explore1": {
                "code":       (c1 := take(2)),
                "name":       EXPLORE_CODES.get(c1, c1),
                "std":        _safe_int(take(3)),
                "percentile": _safe_int(take(2)),
                "grade":      _safe_grade(take(1)),
            },
            "explore2": {
                "code":       (c2 := take(2)),
                "name":       EXPLORE_CODES.get(c2, c2),
                "std":        _safe_int(take(3)),
                "percentile": _safe_int(take(2)),
                "grade":      _safe_grade(take(1)),
            },
            "second_foreign": {
                "code":       take(2),
                "percentile": _safe_int(take(2)),
                "grade":      _safe_grade(take(1)),
            },
        }
    except Exception as e:
        return {"error": True, "raw": line, "message": str(e)}


def parse_suneung_file(content: str) -> list[dict]:
    """파일 전체 라인 파싱 (EUC-KR 디코딩 후 전달)"""
    return [
        parse_suneung_line(line.rstrip())
        for line in content.splitlines()
        if line.strip()
    ]


# ──────────────────────────────────────────────────────────
# 수능최저 판정
# ──────────────────────────────────────────────────────────

def check_min_rule(rule: str, grades: dict) -> bool:
    """
    수능최저 규칙 문자열 판정
    예: "2개영역 합9이내", "3개영역 합4이내", "영어1등급"
    """
    if not rule or rule.strip() in ("없음", "미적용", ""):
        return True

    valid = sorted([v for v in grades.values() if v is not None and 1 <= v <= 9])

    # "N개영역 합M이내"
    m = re.search(r"(\d)\s*개.{0,5}합\s*(\d+)", rule)
    if m:
        n, threshold = int(m.group(1)), int(m.group(2))
        return len(valid) >= n and sum(valid[:n]) <= threshold

    # "영어N등급"
    m2 = re.search(r"영어\s*(\d)\s*등급", rule)
    if m2:
        req = int(m2.group(1))
        eng = grades.get("영어")
        return eng is not None and eng <= req

    return True


# ──────────────────────────────────────────────────────────
# DB3 파서
# ──────────────────────────────────────────────────────────

def parse_db3_bytes(db3_bytes: bytes) -> list[dict]:
    """SQLite DB3 바이트 → subjectscore 테이블 파싱"""
    with tempfile.NamedTemporaryFile(suffix=".db3", delete=False) as tmp:
        tmp.write(db3_bytes)
        tmp_path = tmp.name

    try:
        conn = sqlite3.connect(tmp_path)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [r["name"] for r in cur.fetchall()]

        if "subjectscore" not in tables:
            raise ValueError(f"subjectscore 테이블이 없습니다. 발견된 테이블: {tables}")

        cur.execute("PRAGMA table_info(subjectscore)")
        cols = {r["name"] for r in cur.fetchall()}
        required = {"student_id", "subject_name", "credit_unit"}
        missing = required - cols
        if missing:
            raise ValueError(f"필수 컬럼 누락: {missing}")

        cur.execute("SELECT * FROM subjectscore")
        result = []
        for row in cur.fetchall():
            d = dict(row)
            sname = d.get("subject_name") or d.get("subjectName", "")
            result.append({
                "student_id":   str(d.get("student_id", "")),
                "subject_code": d.get("subject_code") or d.get("subjectCode"),
                "subject_name": sname,
                "subject_area": (
                    d.get("subject_area") or d.get("subjectArea")
                    or infer_subject_area(sname)
                ),
                "grade":        _safe_db_int(d.get("grade")),
                "raw_score":    _safe_float(d.get("raw_score") or d.get("rawScore")),
                "std_score":    _safe_float(d.get("std_score") or d.get("stdScore")),
                "credit_unit":  _safe_db_int(d.get("credit_unit") or d.get("creditUnit")) or 1,
                "percentile":   _safe_float(d.get("percentile")),
                "subject_type": (
                    d.get("subject_type") or d.get("subjectType")
                    or infer_subject_type(sname)
                ),
                "school_year":  _safe_db_int(d.get("school_year") or d.get("schoolYear")),
                "semester":     _safe_db_int(d.get("semester")),
                "achievement":  d.get("achievement"),
            })
        conn.close()
        return result
    finally:
        os.unlink(tmp_path)


def parse_db3_behavior(db3_bytes: bytes) -> list[dict]:
    """학교폭력 이력 테이블 파싱 (behavior_log / schoolviolence)"""
    with tempfile.NamedTemporaryFile(suffix=".db3", delete=False) as tmp:
        tmp.write(db3_bytes)
        tmp_path = tmp.name

    try:
        conn = sqlite3.connect(tmp_path)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [r["name"] for r in cur.fetchall()]

        beh_tables = [t for t in tables if any(
            kw in t.lower() for kw in ["behavior","violence","school_violence","폭력"]
        )]
        if not beh_tables:
            conn.close()
            return []

        cur.execute(f"SELECT * FROM {beh_tables[0]}")
        result = [{
            "student_id":     str(dict(r).get("student_id", "")),
            "violation_code": _safe_db_int(dict(r).get("violation_code") or dict(r).get("code") or 0) or 0,
            "measure_date":   dict(r).get("measure_date") or dict(r).get("date"),
            "description":    dict(r).get("description") or dict(r).get("desc", ""),
        } for r in cur.fetchall()]
        conn.close()
        return result
    finally:
        os.unlink(tmp_path)
