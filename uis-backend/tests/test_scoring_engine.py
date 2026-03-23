"""
tests/test_scoring_engine.py
──────────────────────────────
사정 엔진 단위 테스트
실행: pytest tests/ -v
"""
import pytest
from app.engines.scoring_engine import (
    SubjectInput, ApplicantInput, ScoringOutput,
    select_subjects, calc_avg_grade, calc_subject_score,
    score_one, assign_ranks,
    ScoreFormula, ViolencePolicy,
)


# ─────────────────────────────────────────────
# 테스트 픽스처
# ─────────────────────────────────────────────

def make_subject(name: str, grade: int, unit: int, type_: str = "일반") -> SubjectInput:
    return SubjectInput(
        subject_area="국어" if "국어" in name else "수학",
        subject_name=name,
        grade=grade,
        credit_unit=unit,
        subject_type=type_,
    )


def make_applicant(subjects: list[SubjectInput], **kwargs) -> ApplicantInput:
    return ApplicantInput(
        applicant_id=kwargs.get("id", 1),
        exam_no=kwargs.get("exam_no", "2026000001"),
        name=kwargs.get("name", "홍길동"),
        department=kwargs.get("dept", "간호학과"),
        formula=kwargs.get("formula", ScoreFormula.STANDARD),
        violence_policy=kwargs.get("v_policy", ViolencePolicy.STANDARD),
        subjects=subjects,
        absence_days=kwargs.get("absence_days", 0),
        violence_code=kwargs.get("violence_code", 0),
        has_attendance=kwargs.get("has_attendance", False),
    )


# ─────────────────────────────────────────────
# 과목 선택 테스트
# ─────────────────────────────────────────────

class TestSelectSubjects:

    def test_basic_12_subjects(self):
        """12과목 이하면 전부 선택"""
        subjects = [make_subject(f"과목{i}", i % 9 + 1, 3) for i in range(10)]
        selected = select_subjects(subjects)
        assert len(selected) <= 12

    def test_career_subject_max_2(self):
        """진로선택 과목은 최대 2개"""
        subjects = [
            make_subject("국어", 2, 4, "일반"),
            make_subject("수학", 2, 4, "일반"),
            make_subject("영어", 2, 4, "일반"),
            make_subject("진로1", 1, 3, "진로선택"),
            make_subject("진로2", 1, 3, "진로선택"),
            make_subject("진로3", 1, 3, "진로선택"),
        ]
        selected = select_subjects(subjects)
        career = [s for s in selected if s.subject_type == "진로선택"]
        assert len(career) <= 2

    def test_best_grades_selected(self):
        """좋은 등급(낮은 숫자) 순으로 선택 (등급 1~9 범위 유지)"""
        # 1~9등급 과목 15개 생성 (사이클로 반복)
        subjects = [make_subject(f"과목{i}", (i % 9) + 1, 2) for i in range(15)]
        selected = select_subjects(subjects)
        # 12과목 이하 선택
        assert len(selected) <= 12
        # 선택된 과목의 등급이 미선택 과목보다 항상 낮거나 같아야 함
        selected_grades = sorted(s.grade for s in selected)
        all_valid_grades = sorted(((s.grade) for s in subjects if 1 <= s.grade <= 9))
        assert selected_grades == sorted(all_valid_grades[:len(selected)])

    def test_empty_subjects(self):
        """과목 없으면 빈 리스트"""
        assert select_subjects([]) == []


# ─────────────────────────────────────────────
# 평균등급 계산 테스트
# ─────────────────────────────────────────────

class TestCalcAvgGrade:

    def test_simple_average(self):
        """단순 가중평균"""
        subjects = [
            make_subject("국어", 2, 4),   # 8
            make_subject("수학", 4, 4),   # 16
        ]
        avg = calc_avg_grade(subjects)
        assert avg == pytest.approx(3.0, abs=0.001)  # (8+16) / 8 = 3

    def test_single_subject(self):
        subjects = [make_subject("국어", 3, 3)]
        assert calc_avg_grade(subjects) == 3.0

    def test_all_grade_1(self):
        subjects = [make_subject(f"s{i}", 1, 3) for i in range(5)]
        assert calc_avg_grade(subjects) == 1.0


# ─────────────────────────────────────────────
# 점수 산출 테스트
# ─────────────────────────────────────────────

class TestCalcSubjectScore:

    def test_perfect_grade(self):
        """1등급 → 만점"""
        score = calc_subject_score(1.0, ScoreFormula.STANDARD)
        assert score == pytest.approx(1000.0, abs=0.01)

    def test_worst_grade(self):
        """9등급 → 기본점수(700)"""
        score = calc_subject_score(9.0, ScoreFormula.STANDARD)
        assert score == pytest.approx(700.0, abs=0.01)

    def test_formula_physical_edu(self):
        """체육교육과 공식"""
        score = calc_subject_score(1.0, ScoreFormula.PHYSICAL_EDU)
        assert score == pytest.approx(700.0, abs=0.01)

    def test_formula_sports_leisure(self):
        """스포츠레저학 공식"""
        score = calc_subject_score(1.0, ScoreFormula.SPORTS_LEISURE)
        assert score == pytest.approx(600.0, abs=0.01)

    def test_mid_grade(self):
        """5등급 = base + (9-5) * range/8"""
        score = calc_subject_score(5.0, ScoreFormula.STANDARD)
        expected = 700 + (9 - 5) * 300 / 8
        assert score == pytest.approx(expected, abs=0.01)


# ─────────────────────────────────────────────
# 전체 사정 테스트
# ─────────────────────────────────────────────

class TestScoreOne:

    def test_normal_student(self):
        """정상 사정"""
        subjects = [
            make_subject("국어", 2, 4),
            make_subject("수학", 3, 4),
            make_subject("영어", 2, 4),
            make_subject("한국사", 1, 2),
        ]
        applicant = make_applicant(subjects)
        result = score_one(applicant)

        assert not result.is_excluded
        assert result.total_score is not None
        assert result.total_score > 700
        assert result.avg_grade is not None

    def test_violence_code_9_excluded(self):
        """9호 학교폭력 → 사정제외"""
        subjects = [make_subject("국어", 1, 4)]
        applicant = make_applicant(subjects, violence_code=9)
        result = score_one(applicant)

        assert result.is_excluded
        assert result.total_score is None

    def test_violence_code_8_penalty(self):
        """8호 → 200점 감점"""
        subjects = [make_subject("국어", 1, 4)] * 6
        applicant = make_applicant(subjects, violence_code=8)
        result = score_one(applicant)

        assert not result.is_excluded
        assert result.violence_penalty == 200

    def test_no_subjects_excluded(self):
        """과목 없음 → 사정제외"""
        applicant = make_applicant([])
        result = score_one(applicant)
        assert result.is_excluded

    def test_attendance_score(self):
        """운동선수전형 출결"""
        subjects = [make_subject("국어", 3, 4)]
        applicant = make_applicant(subjects, has_attendance=True, absence_days=3)
        result = score_one(applicant)

        assert result.attendance_score == 98


# ─────────────────────────────────────────────
# 순위 산정 테스트
# ─────────────────────────────────────────────

class TestRanking:

    def _make_result(self, aid, score, dept, excluded=False) -> ScoringOutput:
        return ScoringOutput(
            applicant_id=aid, exam_no=str(aid), name=f"학생{aid}",
            department=dept, avg_grade=2.0, subject_score=score,
            attendance_score=None, violence_penalty=0,
            total_score=None if excluded else score,
            max_score=1000, is_excluded=excluded,
            exclusion_reason="test" if excluded else None,
        )

    def test_rank_order(self):
        """점수 높은 순으로 순위 부여"""
        results = [
            self._make_result(1, 900, "간호학과"),
            self._make_result(2, 950, "간호학과"),
            self._make_result(3, 850, "간호학과"),
        ]
        ranked = assign_ranks(results)
        by_id = {r.applicant_id: r for r in ranked}

        assert by_id[2].dept_rank == 1  # 950점 1위
        assert by_id[1].dept_rank == 2  # 900점 2위
        assert by_id[3].dept_rank == 3  # 850점 3위

    def test_excluded_no_rank(self):
        """사정제외는 순위 없음"""
        results = [
            self._make_result(1, 900, "간호학과"),
            self._make_result(2, 950, "간호학과", excluded=True),
        ]
        ranked = assign_ranks(results)
        by_id = {r.applicant_id: r for r in ranked}

        assert by_id[1].dept_rank == 1
        assert by_id[2].dept_rank is None

    def test_separate_departments(self):
        """모집단위별 독립 순위"""
        results = [
            self._make_result(1, 900, "간호학과"),
            self._make_result(2, 800, "경찰학부"),
            self._make_result(3, 850, "간호학과"),
        ]
        ranked = assign_ranks(results)
        by_id = {r.applicant_id: r for r in ranked}

        assert by_id[1].dept_rank == 1   # 간호 1위
        assert by_id[3].dept_rank == 2   # 간호 2위
        assert by_id[2].dept_rank == 1   # 경찰 1위 (독립)
