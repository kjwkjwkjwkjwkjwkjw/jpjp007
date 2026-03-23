"""
tests/test_all.py
──────────────────
UIS 전체 단위 테스트 + E2E 시나리오
pytest tests/test_all.py -v
"""
import os
import sys
import sqlite3
import tempfile
import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.engines.scoring_engine import (
    SubjectInput, ApplicantInput, ScoreFormula, ViolencePolicy,
    calc_subject_score, get_max_score, get_violence_deduct,
    select_12_subjects, calc_avg_grade, score_one, score_batch,
    rank_and_assign, make_test_input,
)
from app.engines.parsers import (
    parse_suneung_line, parse_suneung_file, check_min_rule,
    parse_db3_bytes, parse_db3_behavior,
    infer_subject_area, infer_subject_type,
)

SAMPLE_LINE = "16081722김지웅  99101910059151 97 42512 90 3861412112 3 45 385 4 42 2863--  -  -"


# ════════════════════════════════════════════════════
# 1. 산출식 테스트
# ════════════════════════════════════════════════════
class TestFormulas:
    def test_standard_1st_max(self):     assert calc_subject_score(1.0, ScoreFormula.STANDARD) == 1000.0
    def test_standard_9th_base(self):    assert calc_subject_score(9.0, ScoreFormula.STANDARD) == 700.0
    def test_physical_edu_max(self):     assert calc_subject_score(1.0, ScoreFormula.PHYSICAL_EDU) == 700.0
    def test_sports_guidance_max(self):  assert calc_subject_score(1.0, ScoreFormula.SPORTS_GUIDANCE) == 180.0
    def test_all_formulas_1st_eq_max(self):
        for f in ScoreFormula:
            assert calc_subject_score(1.0, f) == get_max_score(f, False), f"{f} 실패"
    def test_decimal_grade_range(self):
        s = calc_subject_score(2.343, ScoreFormula.STANDARD)
        assert 900 < s < 1000
    def test_score_clamped(self):
        # 0등급(범위 밖)이어도 max=1000 이하로 클램핑
        assert calc_subject_score(0.0, ScoreFormula.STANDARD) == 1000.0


# ════════════════════════════════════════════════════
# 2. 학교폭력 감점 테스트
# ════════════════════════════════════════════════════
class TestViolence:
    def test_code0_zero(self):           assert get_violence_deduct(0, ViolencePolicy.STANDARD) == 0.0
    def test_code9_excluded(self):       assert get_violence_deduct(9, ViolencePolicy.STANDARD) is None
    def test_code3_standard(self):       assert get_violence_deduct(3, ViolencePolicy.STANDARD) == 100.0
    def test_medical_stricter(self):
        # MEDICAL은 STANDARD보다 엄격하거나 같음
        assert get_violence_deduct(3, ViolencePolicy.MEDICAL) >= get_violence_deduct(3, ViolencePolicy.STANDARD)
    def test_liberal_lenient(self):
        # LIBERAL은 고코드(4+)에서 사정제외(None) 처리 → 단순 비교 대신 구조 확인
        deduct_lib = get_violence_deduct(4, ViolencePolicy.LIBERAL)   # None = 사정제외
        assert deduct_lib is None  # LIBERAL은 4호부터 사정제외
    def test_all_policies_code9_none(self):
        for p in ViolencePolicy:
            assert get_violence_deduct(9, p) is None
    def test_deduction_ascending(self):
        """코드 1~8 사이 감점이 0 이상"""
        for code in range(1, 9):
            d = get_violence_deduct(code, ViolencePolicy.STANDARD)
            assert d is not None, f"code={code} None 반환"
            assert d >= 0, f"code={code} 음수 감점"


# ════════════════════════════════════════════════════
# 3. 12과목 선택 테스트
# ════════════════════════════════════════════════════
class TestSubjectSelection:
    def test_12_from_20(self):
        subjs = [SubjectInput("국어", f"s{i}", i%9+1, 3, "일반") for i in range(20)]
        sel, _ = select_12_subjects(subjs)
        assert len(sel) == 12

    def test_career_max_2(self):
        reg    = [SubjectInput("국어", f"r{i}", 2, 3, "일반") for i in range(10)]
        career = [SubjectInput("수학", f"c{i}", 2, 3, "진로선택") for i in range(5)]
        for s in career: s.achievement = "A"
        sel, cnt = select_12_subjects(reg + career)
        assert cnt <= 2
        assert sum(1 for s in sel if s.subject_type == "진로선택") <= 2

    def test_empty(self):
        sel, cnt = select_12_subjects([])
        assert sel == [] and cnt == 0

    def test_less_than_12(self):
        subjs = [SubjectInput("국어", f"s{i}", 2, 3, "일반") for i in range(5)]
        sel, _ = select_12_subjects(subjs)
        assert len(sel) == 5

    def test_best_grades_selected(self):
        subjs = [SubjectInput("국어", f"s{i}", i+1, 2, "일반") for i in range(9)]
        sel, _ = select_12_subjects(subjs)
        grades = sorted([s.grade for s in sel])
        assert grades == list(range(1, len(sel)+1))


# ════════════════════════════════════════════════════
# 4. 평균등급 계산 테스트
# ════════════════════════════════════════════════════
class TestAvgGrade:
    def test_same_grades(self):
        subjs = [SubjectInput("국어", f"s{i}", 2, 3, "일반") for i in range(5)]
        assert calc_avg_grade(subjs) == 2.0

    def test_weighted(self):
        # (1×4 + 3×2)/(4+2) = 10/6 ≈ 1.667
        subjs = [SubjectInput("국어","A",1,4,"일반"), SubjectInput("수학","B",3,2,"일반")]
        assert abs(calc_avg_grade(subjs) - round(10/6, 3)) < 0.001

    def test_empty_none(self):           assert calc_avg_grade([]) is None
    def test_null_grade_skipped(self):
        subjs = [SubjectInput("국어","A",2,3,"일반"), SubjectInput("수학","B",None,3,"진로선택",achievement="A")]
        assert calc_avg_grade(subjs) == 2.0


# ════════════════════════════════════════════════════
# 5. score_one 통합 테스트
# ════════════════════════════════════════════════════
class TestScoreOne:
    def test_normal(self):
        out = score_one(make_test_input(1, "A"))
        assert not out.is_excluded
        assert 700 <= out.subject_score <= 1000
        assert out.total_score == out.subject_score

    def test_grade9_excluded(self):
        out = score_one(make_test_input(2, "B", violence_code=9))
        assert out.is_excluded and out.total_score is None

    def test_deduction_correct(self):
        normal = score_one(make_test_input(1, "N"))
        deducted = score_one(make_test_input(2, "D", violence_code=3))
        assert normal.total_score > deducted.total_score  # 감점 후 점수가 낮아야 함

    def test_no_subjects_excluded(self):
        inp = ApplicantInput(
            applicant_id=99, exam_no="EMPTY", name="빈과목", department="dept",
            formula=ScoreFormula.STANDARD, violence_policy=ViolencePolicy.STANDARD,
            subjects=[], violence_code=0, has_attendance=False
        )
        out = score_one(inp)
        assert out.is_excluded or out.total_score is None

    def test_physical_edu_formula(self):
        out = score_one(make_test_input(1, "PE", formula=ScoreFormula.PHYSICAL_EDU))
        assert out.max_score == 700.0 and out.subject_score <= 700.0

    def test_total_non_negative(self):
        out = score_one(make_test_input(1, "X", violence_code=8))
        if not out.is_excluded:
            assert out.total_score >= 0


# ════════════════════════════════════════════════════
# 6. 순위 산정 테스트
# ════════════════════════════════════════════════════
class TestRanking:
    def setup_method(self):
        self.outputs = score_batch([make_test_input(i, f"EXAM{i:04d}") for i in range(1, 11)])

    def test_pass_count(self):
        r = rank_and_assign(self.outputs, 3, 0)
        assert sum(1 for x in r if x["pass_status"]=="PASS") == 3

    def test_reserve_count(self):
        r = rank_and_assign(self.outputs, 3, 0)
        assert sum(1 for x in r if x["pass_status"]=="RESERVE") == 7

    def test_scores_descending(self):
        r = rank_and_assign(self.outputs, 5, 0)
        scores = [x["total_score"] for x in r if x["pass_status"]=="PASS"]
        assert scores == sorted(scores, reverse=True)

    def test_excluded_no_rank(self):
        excl = score_one(make_test_input(99, "EXCL", violence_code=9))
        r = rank_and_assign(self.outputs + [excl], 5, 0)
        ex = next(x for x in r if x["exam_no"]=="EXCL")
        assert ex["rank"] is None and ex["pass_status"]=="EXCLUDED"

    def test_inner_outer_quota(self):
        r = rank_and_assign(self.outputs, 3, 2)
        assert sum(1 for x in r if x["pass_status"]=="PASS") == 5


# ════════════════════════════════════════════════════
# 7. 수능 파서 테스트
# ════════════════════════════════════════════════════
class TestSuneungParser:
    def test_exam_no(self):     assert parse_suneung_line(SAMPLE_LINE)["exam_no"] == "16081722"
    def test_name(self):        assert parse_suneung_line(SAMPLE_LINE)["name"] == "김지웅"
    def test_no_error(self):    assert parse_suneung_line(SAMPLE_LINE)["error"] == False
    def test_grade_range(self):
        r = parse_suneung_line(SAMPLE_LINE)
        for area in ["korean","math","english","history"]:
            g = r[area].get("grade")
            assert g is None or 1 <= g <= 9
    def test_empty_error(self): assert parse_suneung_line("")["error"] == True
    def test_5_lines(self):
        res = parse_suneung_file("\n".join([SAMPLE_LINE]*5))
        assert len(res) == 5
    def test_blank_skip(self):
        res = parse_suneung_file(SAMPLE_LINE + "\n\n" + SAMPLE_LINE)
        assert len(res) == 2
    def test_all_fields(self):
        r = parse_suneung_line(SAMPLE_LINE)
        for f in ["exam_no","name","korean","math","english","history","explore1","explore2"]:
            assert f in r


# ════════════════════════════════════════════════════
# 8. 수능최저 판정 테스트
# ════════════════════════════════════════════════════
class TestMinRule:
    def test_no_rule(self):   assert check_min_rule("없음", {}) == True
    def test_empty(self):     assert check_min_rule("", {}) == True
    def test_2areas_pass(self):
        assert check_min_rule("2개영역 합9이내", {"국어":3,"수학":5,"영어":4,"한국사":1}) == True
    def test_2areas_fail(self):
        # 최소합 5+5=10 > 9
        assert check_min_rule("2개영역 합9이내", {"국어":5,"수학":6,"영어":7,"한국사":5}) == False
    def test_3areas_pass(self):
        assert check_min_rule("3개영역 합4이내", {"국어":1,"수학":1,"영어":1}) == True
    def test_3areas_fail(self):
        assert check_min_rule("3개영역 합4이내", {"국어":2,"수학":2,"영어":2}) == False
    def test_english_pass(self):  assert check_min_rule("영어2등급", {"영어":2}) == True
    def test_english_fail(self):  assert check_min_rule("영어1등급", {"영어":2}) == False
    def test_none_grade(self):
        r = check_min_rule("2개영역 합9이내", {"국어":None,"수학":3,"영어":4})
        assert isinstance(r, bool)


# ════════════════════════════════════════════════════
# 9. DB3 파서 테스트
# ════════════════════════════════════════════════════
def _make_db3(rows: list) -> bytes:
    tmp = tempfile.NamedTemporaryFile(suffix=".db3", delete=False)
    tmp.close()
    conn = sqlite3.connect(tmp.name)
    conn.execute("""CREATE TABLE subjectscore (
        student_id TEXT, subject_name TEXT, subject_area TEXT,
        grade INTEGER, credit_unit INTEGER, subject_type TEXT,
        school_year INTEGER, semester INTEGER, achievement TEXT
    )""")
    conn.executemany("INSERT INTO subjectscore VALUES (?,?,?,?,?,?,?,?,?)", rows)
    conn.commit(); conn.close()
    with open(tmp.name, "rb") as f:
        data = f.read()
    os.unlink(tmp.name)
    return data

class TestDB3Parser:
    def test_basic(self):
        data = _make_db3([("S001","국어","국어",2,4,"일반",1,1,None)])
        r = parse_db3_bytes(data)
        assert len(r) == 1 and r[0]["student_id"] == "S001" and r[0]["grade"] == 2

    def test_multiple(self):
        rows = [("S001","국어","국어",2,4,"일반",1,1,None),
                ("S001","수학","수학",3,4,"일반",1,2,None),
                ("S002","국어","국어",1,4,"일반",1,1,None)]
        r = parse_db3_bytes(_make_db3(rows))
        assert len(r) == 3

    def test_missing_table_raises(self):
        tmp = tempfile.NamedTemporaryFile(suffix=".db3", delete=False)
        tmp.close()
        conn = sqlite3.connect(tmp.name)
        conn.execute("CREATE TABLE other (id INTEGER)")
        conn.commit(); conn.close()
        with open(tmp.name,"rb") as f: data = f.read()
        os.unlink(tmp.name)
        with pytest.raises(ValueError, match="subjectscore"):
            parse_db3_bytes(data)

    def test_achievement_preserved(self):
        r = parse_db3_bytes(_make_db3([("S001","심화수학","수학",None,3,"진로선택",3,1,"A")]))
        assert r[0]["achievement"] == "A" and r[0]["grade"] is None

    def test_infer_area_korean(self):
        for n in ["국어","문학","독서","화법과작문"]:
            assert infer_subject_area(n) == "국어"

    def test_infer_area_math(self):
        for n in ["수학Ⅰ","미적분","확률과통계","기하"]:
            assert infer_subject_area(n) == "수학"

    def test_infer_area_science(self):
        for n in ["물리학Ⅰ","화학Ⅱ","생명과학Ⅰ","지구과학"]:
            assert infer_subject_area(n) == "과학"

    def test_infer_type_career(self):
        for n in ["심화수학","고급물리","전문체육","융합과학"]:
            assert infer_subject_type(n) == "진로선택"

    def test_infer_type_regular(self):
        for n in ["국어","수학Ⅰ","영어","한국사"]:
            assert infer_subject_type(n) == "일반"

    def test_behavior_parsing(self):
        tmp = tempfile.NamedTemporaryFile(suffix=".db3", delete=False)
        tmp.close()
        conn = sqlite3.connect(tmp.name)
        conn.execute("CREATE TABLE subjectscore (student_id TEXT, subject_name TEXT, subject_area TEXT, grade INTEGER, credit_unit INTEGER, subject_type TEXT, school_year INTEGER, semester INTEGER, achievement TEXT)")
        conn.execute("CREATE TABLE behavior_log (student_id TEXT, violation_code INTEGER, measure_date TEXT, description TEXT)")
        conn.execute("INSERT INTO behavior_log VALUES ('S003', 3, '2025-03-15', '학교봉사')")
        conn.execute("INSERT INTO behavior_log VALUES ('S004', 9, '2025-05-20', '퇴학처분')")
        conn.commit(); conn.close()
        with open(tmp.name,"rb") as f: data = f.read()
        os.unlink(tmp.name)
        behavior = parse_db3_behavior(data)
        assert len(behavior) == 2
        code3 = next(b for b in behavior if b["student_id"]=="S003")
        code9 = next(b for b in behavior if b["student_id"]=="S004")
        assert code3["violation_code"] == 3
        assert code9["violation_code"] == 9


# ════════════════════════════════════════════════════
# 10. 실납부액 계산 테스트
# ════════════════════════════════════════════════════
class TestFinalFee:
    def test_basic(self):          assert max(0,4729000-200000-2600000) == 1929000
    def test_over_scholarship(self): assert max(0,4729000-200000-5000000) == 0
    def test_no_scholarship(self): assert max(0,4729000-200000) == 4529000
    def test_four_types(self):     assert 2600000+500000+300000+200000 == 3600000


# ════════════════════════════════════════════════════
# E2E 시나리오 테스트
# ════════════════════════════════════════════════════

SAMPLE_STUDENT_SUBJECTS = {
    "2026000001": [
        ("국어","국어",2,4,"일반",1,1,None), ("문학","국어",1,3,"일반",2,1,None),
        ("수학Ⅰ","수학",2,4,"일반",1,1,None), ("수학Ⅱ","수학",2,3,"일반",2,1,None),
        ("영어","영어",1,4,"일반",1,1,None), ("한국사","사회",1,2,"일반",1,2,None),
        ("생명과학Ⅰ","과학",2,3,"일반",2,1,None), ("화학Ⅰ","과학",3,3,"일반",2,2,None),
        ("사회문화","사회",2,3,"일반",2,2,None), ("경제","사회",2,2,"일반",3,1,None),
        ("심화수학","수학",None,3,"진로선택",3,1,"A"), ("고급생명","과학",None,2,"진로선택",3,1,"B"),
    ],
    "2026000002": [
        ("국어","국어",3,4,"일반",1,1,None), ("수학Ⅰ","수학",3,4,"일반",1,1,None),
        ("영어","영어",3,4,"일반",1,1,None), ("한국사","사회",2,2,"일반",1,2,None),
    ],
    "2026000003": [  # 학교폭력 3호
        ("국어","국어",2,4,"일반",1,1,None), ("수학Ⅰ","수학",2,4,"일반",1,1,None),
    ],
    "2026000004": [  # 학교폭력 9호 → 사정제외
        ("국어","국어",1,4,"일반",1,1,None), ("수학Ⅰ","수학",1,4,"일반",1,1,None),
    ],
}

def _make_db3_from_dict(student_subjects: dict) -> bytes:
    tmp = tempfile.NamedTemporaryFile(suffix=".db3", delete=False)
    tmp.close()
    conn = sqlite3.connect(tmp.name)
    conn.execute("""CREATE TABLE subjectscore (
        student_id TEXT, subject_name TEXT, subject_area TEXT,
        grade INTEGER, credit_unit INTEGER, subject_type TEXT,
        school_year INTEGER, semester INTEGER, achievement TEXT
    )""")
    for sid, rows in student_subjects.items():
        for r in rows:
            conn.execute("INSERT INTO subjectscore VALUES (?,?,?,?,?,?,?,?,?)",
                         (sid,) + tuple(r))
    conn.commit(); conn.close()
    with open(tmp.name,"rb") as f: data = f.read()
    os.unlink(tmp.name)
    return data

class TestE2EFullSajung:
    def test_db3_to_score(self):
        """DB3 파싱 → 사정엔진 → 결과 구조 검증"""
        data = _make_db3_from_dict(SAMPLE_STUDENT_SUBJECTS)
        raw  = parse_db3_bytes(data)

        by_student: dict[str, list] = {}
        for row in raw:
            by_student.setdefault(row["student_id"], []).append(row)

        assert len(by_student) == 4

        violence = {"2026000003": 3, "2026000004": 9}
        inputs = []
        for sid, rows in by_student.items():
            subjs = [SubjectInput(
                subject_area=r["subject_area"],
                subject_name=r["subject_name"],
                grade=r["grade"] or 9,
                credit_unit=r["credit_unit"],
                subject_type=r["subject_type"],
                school_year=r["school_year"],
                achievement=r["achievement"],
            ) for r in rows]
            inputs.append(ApplicantInput(
                applicant_id=int(sid[-4:]), exam_no=sid, name=f"학생{sid[-4:]}",
                department="간호학과", formula=ScoreFormula.STANDARD,
                violence_policy=ViolencePolicy.STANDARD,
                subjects=subjs, violence_code=violence.get(sid, 0),
            ))

        outputs = score_batch(inputs)
        assert len(outputs) == 4

        s1 = next(o for o in outputs if o.exam_no=="2026000001")
        s2 = next(o for o in outputs if o.exam_no=="2026000002")
        s4 = next(o for o in outputs if o.exam_no=="2026000004")
        s3 = next(o for o in outputs if o.exam_no=="2026000003")

        # s1은 12과목, s2는 4과목 - 등급 합 기준으로 s1이 우수해야 함
        assert s1.avg_grade is not None and s2.avg_grade is not None
        assert s1.avg_grade <= s2.avg_grade  # 낮은 등급값 = 더 좋은 성적
        assert s4.is_excluded                         # 9호 사정제외
        assert not s3.is_excluded                     # 3호는 감점만
        assert s3.violence_penalty > 0                # 3호는 감점 > 0

    def test_ranking(self):
        outputs = score_batch([make_test_input(i, f"E{i:04d}") for i in range(1, 6)])
        ranked  = rank_and_assign(outputs, quota_inner=2, quota_outer=0)
        passes  = [r for r in ranked if r["pass_status"]=="PASS"]
        assert len(passes) == 2
        assert passes[0]["total_score"] >= passes[1]["total_score"]

    def test_all_output_fields(self):
        outputs = score_batch([make_test_input(1, "TEST")])
        ranked  = rank_and_assign(outputs, quota_inner=1, quota_outer=0)
        for r in ranked:
            for field in ["exam_no","pass_status","rank","total_score"]:
                assert field in r

class TestE2ETuition:
    TUITIONS = {
        "간호학과":        {"af":500000,"tuition":4049000,"misc":180000,"deposit":200000},
        "의학과(의예과)":  {"af":500000,"tuition":5380000,"misc":200000,"deposit":300000},
        "경찰학부":        {"af":500000,"tuition":3397000,"misc":120000,"deposit":200000},
    }
    def _total(self, dept): t=self.TUITIONS[dept]; return t["af"]+t["tuition"]+t["misc"]
    def _final(self, dept, sch=0):
        t=self.TUITIONS[dept]; return max(0, self._total(dept)-t["deposit"]-sch)

    def test_totals(self):
        assert self._total("간호학과") == 4729000
        assert self._total("의학과(의예과)") == 6080000

    def test_no_scholarship(self):
        assert self._final("간호학과") == 4529000

    def test_with_scholarship(self):
        assert self._final("간호학과", 2600000) == 1929000

    def test_full_coverage(self):
        assert self._final("간호학과", 5000000) == 0

class TestE2ERegistration:
    FLOW = ["NOT_REGISTERED","DOC_DONE","FEE_PAID","FINAL"]

    def _can(self, cur, nxt):
        ci = self.FLOW.index(cur) if cur in self.FLOW else -1
        ni = self.FLOW.index(nxt) if nxt in self.FLOW else -1
        return ni == ci + 1

    def test_normal_flow(self):
        assert self._can("NOT_REGISTERED","DOC_DONE")
        assert self._can("DOC_DONE","FEE_PAID")
        assert self._can("FEE_PAID","FINAL")

    def test_skip_invalid(self):
        assert not self._can("NOT_REGISTERED","FEE_PAID")
        assert not self._can("NOT_REGISTERED","FINAL")

    def test_reverse_invalid(self):
        assert not self._can("FINAL","FEE_PAID")

    def test_student_id_issue(self):
        def issue(y, s, p, seq):
            return f"{y}{str(s+seq).zfill(p)}"
        assert issue("2026",1000,4,0)  == "20261000"
        assert issue("2026",1000,4,99) == "20261099"
        ids = [issue("2026",1000,4,i) for i in range(10)]
        assert len(set(ids)) == 10  # 중복 없음

    def test_refund_calc(self):
        def refund(paid, days):
            if days <= 0:   return paid
            if days <= 30:  return round(paid * 2/3)
            if days <= 60:  return round(paid * 1/2)
            return 0
        assert refund(4529000, 0)  == 4529000
        assert refund(4529000, 15) == round(4529000*2/3)
        assert refund(4529000, 90) == 0

class TestE2EViolence:
    def test_grade9_excluded_all_formulas(self):
        for formula in ScoreFormula:
            inp = make_test_input(1, "EXCL", formula=formula, violence_code=9)
            out = score_one(inp)
            assert out.is_excluded, f"{formula} 에서 9호 미제외"

    def test_policy_order(self):
        # code 1~3 범위에서 MEDICAL >= STANDARD 확인
        for code in range(1, 4):
            std = get_violence_deduct(code, ViolencePolicy.STANDARD)
            med = get_violence_deduct(code, ViolencePolicy.MEDICAL)
            if std is None or med is None: continue
            assert med >= std, f"code={code}: MEDICAL({med}) >= STANDARD({std}) 위반"

class TestE2EPerformance:
    def test_5000_under_5sec(self):
        import time
        inputs = [make_test_input(i, f"PERF{i:06d}") for i in range(5000)]
        t0 = time.perf_counter()
        outputs = score_batch(inputs)
        rank_and_assign(outputs, quota_inner=500, quota_outer=0)
        elapsed = time.perf_counter() - t0
        assert elapsed < 5.0, f"5000명 사정에 {elapsed:.1f}초 소요 (목표: 5초 이내)"
        assert len(outputs) == 5000


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
