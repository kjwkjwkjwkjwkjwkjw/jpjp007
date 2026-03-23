"""
app/engines/scoring_engine.py
──────────────────────────────
사정 엔진 (Python 포팅 - React 프로토타입과 동일한 로직)
모집단위별 교과점수 산출, 동점자 처리, 순위 산정
"""
from dataclasses import dataclass, field
from typing import Optional

import enum

class ScoreFormula(str, enum.Enum):
    STANDARD             = "standard"
    PHYSICAL_EDU         = "physical_edu"
    SPORTS_LEISURE       = "sports_leisure"
    SPORTS_REHAB         = "sports_rehab"
    SPORTS_REHAB_ATHLETE = "sports_rehab_athlete"
    SPORTS_GUIDANCE      = "sports_guidance"

class ViolencePolicy(str, enum.Enum):
    STANDARD = "standard"
    MEDICAL  = "medical"
    LIBERAL  = "liberal"


# ─────────────────────────────────────────────
# 산출식 파라미터 테이블
# ─────────────────────────────────────────────

FORMULA_PARAMS: dict[str, dict] = {
    ScoreFormula.STANDARD:             {"base": 700, "range": 300, "max": 1000},
    ScoreFormula.PHYSICAL_EDU:         {"base": 490, "range": 210, "max": 700},
    ScoreFormula.SPORTS_LEISURE:       {"base": 420, "range": 180, "max": 600},
    ScoreFormula.SPORTS_REHAB:         {"base": 420, "range": 180, "max": 600},
    ScoreFormula.SPORTS_REHAB_ATHLETE: {"base": 630, "range": 270, "max": 900},
    ScoreFormula.SPORTS_GUIDANCE:      {"base": 126, "range": 54,  "max": 180},
}

# 학교폭력 감점 기준 (코드 → 감점점수, 9999=사정제외)
VIOLENCE_PENALTIES: dict[str, dict] = {
    ViolencePolicy.STANDARD: {
        0: 0, 1: 50, 2: 0,   3: 100, 4: 50,
        5: 50, 6: 100, 7: 150, 8: 200, 9: 9999,
    },
    ViolencePolicy.MEDICAL: {
        0: 0, 1: 50, 2: 80,  3: 100, 4: 80,
        5: 80, 6: 100, 7: 150, 8: 200, 9: 9999,
    },
    ViolencePolicy.LIBERAL: {
        0: 0, 1: 50, 2: 80,  3: 100,
        4: 9999, 5: 9999, 6: 9999, 7: 9999, 8: 9999, 9: 9999,
    },
}

# 출결 점수 (운동선수출신전형)
def get_attendance_score(absence_days: int) -> float:
    if absence_days == 0:   return 100
    if absence_days <= 2:   return 99
    if absence_days <= 4:   return 98
    if absence_days <= 6:   return 97
    return 96


# ─────────────────────────────────────────────
# 데이터 클래스
# ─────────────────────────────────────────────

@dataclass
class SubjectInput:
    subject_area: str         # 국어 | 수학 | 영어 | 사회 | 과학
    subject_name: str
    grade: Optional[int]      # 1~9 (진로선택은 None)
    credit_unit: int
    subject_type: str = "일반" # 일반 | 진로선택
    school_year: Optional[int] = None
    achievement: Optional[str] = None  # A/B/C (진로선택)


@dataclass
class ApplicantInput:
    applicant_id: int
    exam_no: str
    name: str
    department: str
    formula: ScoreFormula
    violence_policy: ViolencePolicy
    subjects: list[SubjectInput] = field(default_factory=list)
    absence_days: int = 0
    violence_code: int = 0
    has_attendance: bool = False     # 운동선수출신전형 여부


@dataclass
class ScoringOutput:
    applicant_id: int
    exam_no: str
    name: str
    department: str
    avg_grade: Optional[float]
    subject_score: Optional[float]
    attendance_score: Optional[float]
    violence_penalty: float
    total_score: Optional[float]
    max_score: float
    is_excluded: bool
    exclusion_reason: Optional[str]
    selected_subjects: list[SubjectInput] = field(default_factory=list)
    career_subject_count: int = 0
    dept_rank: Optional[int] = None


# ─────────────────────────────────────────────
# 핵심 계산 함수
# ─────────────────────────────────────────────

def select_subjects(subjects: list[SubjectInput]) -> list[SubjectInput]:
    """
    우수 12과목 선택 규칙:
    - 등급 낮은 순(= 좋은 순) 정렬
    - 진로선택과목 최대 2개 포함
    - 총 12과목 이내
    """
    # 유효 과목만 필터 (등급 1~9, 이수단위 1 이상)
    valid = [s for s in subjects if 1 <= s.grade <= 9 and s.credit_unit >= 1]
    # 등급 오름차순 정렬 (1등급이 가장 앞)
    sorted_subjects = sorted(valid, key=lambda s: (s.grade, -s.credit_unit))

    selected = []
    career_count = 0
    for subj in sorted_subjects:
        if len(selected) >= 12:
            break
        if subj.subject_type == "진로선택":
            if career_count < 2:
                selected.append(subj)
                career_count += 1
        else:
            selected.append(subj)

    return selected


def calc_avg_grade(selected: list[SubjectInput]) -> Optional[float]:
    """가중 평균 석차등급 계산"""
    # None 등급 제외 (진로선택 과목 등)
    valid = [s for s in selected if s.grade is not None and 1 <= s.grade <= 9 and s.credit_unit > 0]
    if not valid:
        return None
    sum_gu = sum(s.grade * s.credit_unit for s in valid)
    sum_u  = sum(s.credit_unit for s in valid)
    if sum_u == 0:
        return None
    return round(sum_gu / sum_u, 3)


def calc_subject_score(avg_grade: float, formula: ScoreFormula) -> float:
    """
    교과점수 산출식: base + (9 - 평균등급) × range / 8
    결과 소수점 2자리 반올림
    """
    params = FORMULA_PARAMS.get(formula, FORMULA_PARAMS[ScoreFormula.STANDARD])
    score = params["base"] + (9 - avg_grade) * params["range"] / 8
    # 범위 클램핑: base ≤ score ≤ max
    score = min(max(score, params["base"]), params["max"])
    return round(score, 2)


def get_max_score(formula: ScoreFormula, has_attendance: bool) -> float:
    params = FORMULA_PARAMS.get(formula, FORMULA_PARAMS[ScoreFormula.STANDARD])
    base_max = params["max"]
    return float(base_max + (100 if has_attendance else 0))


def get_violence_penalty(code: int, policy: ViolencePolicy) -> float:
    penalty_map = VIOLENCE_PENALTIES.get(policy, VIOLENCE_PENALTIES[ViolencePolicy.STANDARD])
    return float(penalty_map.get(code, 0))


# ─────────────────────────────────────────────
# 메인 사정 함수
# ─────────────────────────────────────────────

def score_one(applicant: ApplicantInput) -> ScoringOutput:
    """수험생 1명 사정 처리"""
    selected = select_subjects(applicant.subjects)
    avg_grade = calc_avg_grade(selected)

    if avg_grade is None:
        return ScoringOutput(
            applicant_id=applicant.applicant_id,
            exam_no=applicant.exam_no,
            name=applicant.name,
            department=applicant.department,
            avg_grade=None,
            subject_score=None,
            attendance_score=None,
            violence_penalty=0,
            total_score=None,
            max_score=get_max_score(applicant.formula, applicant.has_attendance),
            is_excluded=True,
            exclusion_reason="반영 과목 없음",
            selected_subjects=[],
            career_subject_count=0,
        )

    subject_score = calc_subject_score(avg_grade, applicant.formula)
    attendance_score = (
        get_attendance_score(applicant.absence_days) if applicant.has_attendance else None
    )
    violence_penalty = get_violence_penalty(applicant.violence_code, applicant.violence_policy)

    is_excluded = violence_penalty >= 9999
    total = None
    if not is_excluded:
        base_total = subject_score + (attendance_score or 0)
        total = round(base_total - violence_penalty, 2)

    career_count = sum(1 for s in selected if s.subject_type == "진로선택")

    return ScoringOutput(
        applicant_id=applicant.applicant_id,
        exam_no=applicant.exam_no,
        name=applicant.name,
        department=applicant.department,
        avg_grade=avg_grade,
        subject_score=subject_score,
        attendance_score=attendance_score,
        violence_penalty=0 if is_excluded else violence_penalty,
        total_score=total,
        max_score=get_max_score(applicant.formula, applicant.has_attendance),
        is_excluded=is_excluded,
        exclusion_reason="학교폭력 사정제외" if is_excluded else None,
        selected_subjects=selected,
        career_subject_count=career_count,
    )


def score_batch(applicants: list[ApplicantInput]) -> list[ScoringOutput]:
    """다수 수험생 일괄 사정"""
    return [score_one(a) for a in applicants]


# ─────────────────────────────────────────────
# 순위 산정 (동점자 처리 포함)
# ─────────────────────────────────────────────

def rank_within_department(results: list[ScoringOutput]) -> list[ScoringOutput]:
    """
    모집단위 내 순위 산정
    동점자 처리: 전형총점 → 평균등급(낮을수록 우수) → 사정제외 후순위
    """
    valid   = [r for r in results if not r.is_excluded and r.total_score is not None]
    excluded = [r for r in results if r.is_excluded or r.total_score is None]

    # 정렬: 총점 내림차순, 동점 시 평균등급 오름차순 (낮을수록 좋음)
    valid.sort(key=lambda r: (-r.total_score, r.avg_grade or 9))

    for i, r in enumerate(valid):
        r.dept_rank = i + 1

    for r in excluded:
        r.dept_rank = None

    return valid + excluded


def assign_ranks(all_results: list[ScoringOutput]) -> list[ScoringOutput]:
    """
    전체 결과에서 모집단위별 순위 산정
    """
    # 모집단위별 그룹핑
    dept_groups: dict[str, list[ScoringOutput]] = {}
    for r in all_results:
        dept_groups.setdefault(r.department, []).append(r)

    ranked_all = []
    for dept, group in dept_groups.items():
        ranked = rank_within_department(group)
        ranked_all.extend(ranked)

    return ranked_all


# ─────────────────────────────────────────────
# 테스트/호환 헬퍼 (test_all.py 에서 사용)
# ─────────────────────────────────────────────

def get_violence_deduct(code: int, policy: ViolencePolicy):
    """get_violence_penalty 래퍼 — None=사정제외"""
    pen_map = VIOLENCE_PENALTIES.get(policy, VIOLENCE_PENALTIES[ViolencePolicy.STANDARD])
    raw = pen_map.get(code, 0)
    if raw is None or raw >= 9999:
        return None  # 사정 제외
    return float(raw)


def select_12_subjects(subjects: list[SubjectInput]) -> tuple[list[SubjectInput], int]:
    """select_subjects 래퍼 — (선택과목, 진로선택수) 반환"""
    # None 등급인 진로선택 과목도 포함 (achievement 기준)
    career_all  = [s for s in subjects if s.subject_type == "진로선택"]
    regular_all = [s for s in subjects if s.subject_type != "진로선택"
                   and s.grade is not None and 1 <= s.grade <= 9 and s.credit_unit >= 1]

    reg_sorted    = sorted(regular_all, key=lambda s: (s.grade, -s.credit_unit))
    career_sorted = sorted(career_all,  key=lambda s: {"A":1,"B":2,"C":3}.get(s.achievement or "B", 2))

    selected = []
    career_cnt = 0
    for s in career_sorted:
        if career_cnt >= 2: break
        selected.append(s); career_cnt += 1
    for s in reg_sorted:
        if len(selected) >= 12: break
        selected.append(s)
    return selected, career_cnt


def rank_and_assign(
    outputs: list,
    quota_inner: int,
    quota_outer: int,
    subjects_map=None,
) -> list[dict]:
    """assign_ranks 래퍼 — dict 리스트 반환 형식"""
    quota = quota_inner + quota_outer
    valid    = [o for o in outputs if not o.is_excluded and o.total_score is not None]
    excluded = [o for o in outputs if  o.is_excluded or  o.total_score is None]

    sorted_valid = sorted(valid, key=lambda o: -(o.total_score or 0))

    result = []
    reserve_no = 0
    for i, o in enumerate(sorted_valid):
        rank = i + 1
        if rank <= quota:
            result.append({"applicant_id":o.applicant_id,"exam_no":o.exam_no,"name":o.name,
                           "rank":rank,"reserve_no":None,"pass_status":"PASS",
                           "total_score":o.total_score,"avg_grade":o.avg_grade})
        else:
            reserve_no += 1
            result.append({"applicant_id":o.applicant_id,"exam_no":o.exam_no,"name":o.name,
                           "rank":rank,"reserve_no":reserve_no,"pass_status":"RESERVE",
                           "total_score":o.total_score,"avg_grade":o.avg_grade})
    for o in excluded:
        result.append({"applicant_id":o.applicant_id,"exam_no":o.exam_no,"name":o.name,
                       "rank":None,"reserve_no":None,
                       "pass_status":"EXCLUDED" if o.is_excluded else "FAIL",
                       "total_score":None,"avg_grade":None})
    return result


def make_test_input(
    applicant_id: int = 1,
    exam_no: str = "2026000001",
    formula: ScoreFormula = ScoreFormula.STANDARD,
    violence_code: int = 0,
    grades=None,
) -> ApplicantInput:
    """테스트용 ApplicantInput 생성"""
    if grades is None:
        grades = [
            ("국어","국어",2,4,"일반",1), ("문학","국어",2,3,"일반",2),
            ("수학Ⅰ","수학",3,4,"일반",1), ("수학Ⅱ","수학",3,3,"일반",2),
            ("영어","영어",2,4,"일반",1), ("한국사","사회",1,2,"일반",1),
            ("생명과학Ⅰ","과학",2,3,"일반",2), ("화학Ⅰ","과학",3,3,"일반",2),
            ("사회문화","사회",2,3,"일반",2), ("경제","사회",3,2,"일반",3),
            ("수학Ⅲ","수학",2,2,"일반",3), ("영어Ⅱ","영어",2,2,"일반",3),
        ]
    subjects = [SubjectInput(
                    subject_area=g[1], subject_name=g[0], grade=g[2],
                    credit_unit=g[3], subject_type=g[4], school_year=g[5]
                ) for g in grades]
    return ApplicantInput(
        applicant_id=applicant_id, exam_no=exam_no, name=f"수험생{applicant_id}",
        department="간호학과", formula=formula,
        violence_policy=ViolencePolicy.STANDARD,
        subjects=subjects, violence_code=violence_code,
        has_attendance=False, absence_days=0,
    )
