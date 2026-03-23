/**
 * src/api/client.js
 * fetch 기반 API 클라이언트 + JWT 인터셉터
 */

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

// ── 기본 fetch 래퍼 ──────────────────────────────────────────

async function request(method, path, { body, params, form } = {}) {
  const token = localStorage.getItem("uis_token");
  const url = new URL(BASE + path);

  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v != null && v !== "") url.searchParams.set(k, v);
    });
  }

  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body)  headers["Content-Type"]  = "application/json";

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: form ? form : (body ? JSON.stringify(body) : undefined),
  });

  // 401 → 자동 로그아웃
  if (res.status === 401) {
    localStorage.removeItem("uis_token");
    localStorage.removeItem("uis_user");
    window.location.href = "/login";
    throw new Error("인증이 만료되었습니다. 다시 로그인해주세요.");
  }

  if (res.status === 204) return null;

  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.message || `HTTP ${res.status}`);
  return data;
}

const http = {
  get:    (path, params) => request("GET",    path, { params }),
  post:   (path, body)   => request("POST",   path, { body }),
  put:    (path, body)   => request("PUT",    path, { body }),
  patch:  (path, body)   => request("PATCH",  path, { body }),
  delete: (path)         => request("DELETE", path),

  // 파일 업로드 (FormData)
  upload(path, formData) {
    const token = localStorage.getItem("uis_token");
    return fetch(BASE + path, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then(async r => {
      if (r.status === 204) return null;
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || `HTTP ${r.status}`);
      return d;
    });
  },
};

export default http;

// ── SSE 연결 헬퍼 ─────────────────────────────────────────────
export function connectSSE(path, { onMessage, onDone, onError } = {}) {
  const token = localStorage.getItem("uis_token");
  // SSE는 GET만 가능 → POST 후 세션 ID를 받아 GET으로 폴링하는 방식 사용
  // 여기서는 EventSource 대신 fetch + ReadableStream 사용
  const url   = BASE + path;

  const ctrl  = new AbortController();

  (async () => {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "text/event-stream",
        },
        signal: ctrl.signal,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const chunk of lines) {
          if (chunk.startsWith("data: ")) {
            try {
              const data = JSON.parse(chunk.slice(6));
              onMessage?.(data);
              if (data.status === "DONE" || data.status === "FAILED") {
                onDone?.(data);
                return;
              }
            } catch {}
          }
        }
      }
    } catch (e) {
      if (e.name !== "AbortError") onError?.(e);
    }
  })();

  return () => ctrl.abort(); // cleanup 함수 반환
}


// ── 도메인별 API ─────────────────────────────────────────────

// 인증
export const authAPI = {
  login: (username, password) => {
    const form = new URLSearchParams({ username, password });
    return fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    }).then(async r => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || "로그인 실패");
      return d;
    });
  },
  me:             () => http.get("/auth/me"),
  logout:         () => http.post("/auth/logout"),
  changePassword: (body) => http.post("/auth/change-password", body),
};

// 모집 계획
export const planAPI = {
  list:    (schoolCode)       => http.get("/admission/plans", { school_code: schoolCode }),
  get:     (planId)           => http.get(`/admission/plans/${planId}`),
  create:  (body)             => http.post("/admission/plans", body),
  publish: (planId)           => http.post(`/admission/plans/${planId}/publish`),
};

// 모집단위
export const unitAPI = {
  list:   (planId)          => http.get(`/admission/plans/${planId}/units`),
  create: (body)            => http.post("/admission/units", body),
  update: (unitId, body)    => http.put(`/admission/units/${unitId}`, body),
  delete: (unitId)          => http.delete(`/admission/units/${unitId}`),
};

// 전형
export const jeonAPI = {
  list:   (planId) => http.get(`/admission/plans/${planId}/jeonhyung`),
  create: (body)   => http.post("/admission/jeonhyung", body),
};

// 수험생
export const applicantAPI = {
  list:    (planId, params) => http.get(`/admission/plans/${planId}/applicants`, params),
  get:     (planId, id)     => http.get(`/admission/plans/${planId}/applicants/${id}`),
  create:  (planId, body)   => http.post(`/admission/plans/${planId}/applicants`, body),
  update:  (planId, id, body) => http.put(`/admission/plans/${planId}/applicants/${id}`, body),
  delete:  (planId, id)     => http.delete(`/admission/plans/${planId}/applicants/${id}`),
  export:  (planId, params) => {
    const token = localStorage.getItem("uis_token");
    const url = new URL(`${BASE}/admission/plans/${planId}/applicants/export`);
    if (params) Object.entries(params).forEach(([k,v])=>v&&url.searchParams.set(k,v));
    window.open(url.toString() + `&token=${token}`, "_blank");
  },
  bulkUpload: (planId, file, overwrite = false) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("overwrite", overwrite);
    return http.upload(`/admission/plans/${planId}/applicants/bulk-upload`, fd);
  },
};

// DB3 학생부
export const db3API = {
  upload: (planId, file, overwrite = false) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("plan_id", planId);
    fd.append("overwrite", overwrite);
    return http.upload("/db3/upload", fd);
  },
  status:      (planId)    => http.get("/db3/status", { plan_id: planId }),
  uploadStatus:(taskId)    => http.get(`/db3/upload-status/${taskId}`),
  subjects:    (examNo, planId) => http.get(`/db3/subjects/${examNo}`, { plan_id: planId }),
  calcAll:     (planId)    => http.post("/db3/calc-all", null, { params: { plan_id: planId } }),
  behaviorCheck:(planId)   => http.get("/db3/behavior-check", { plan_id: planId }),
};

// 수능 성적
export const suneungAPI = {
  upload: (planId, file) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("plan_id", planId);
    return http.upload("/suneung/upload", fd);
  },
  uploadStatus: (taskId)      => http.get(`/suneung/upload-status/${taskId}`),
  get:          (examNo, planId) => http.get(`/suneung/${examNo}`, { plan_id: planId }),
  checkMin:     (planId)      => http.post("/suneung/check-min", null, { params: { plan_id: planId } }),
};

// 사정 엔진
export const scoringAPI = {
  run:     (planId)                     => connectSSE(`/scoring/run/${planId}`),
  results: (planId, params)             => http.get(`/scoring/results/${planId}`, params),
  summary: (planId)                     => http.get(`/scoring/results/${planId}/summary`),
  confirm: (planId)                     => http.post(`/scoring/results/${planId}/confirm`),
  fillup:  (planId, applicantId)        => http.post(`/scoring/fillup/${planId}`, null, { params: { applicant_id: applicantId } }),
  sessions:(planId)                     => http.get(`/scoring/sessions/${planId}`),
};

// 등록관리
export const registrationAPI = {
  status:       (planId, dept)   => http.get("/registration/status", { plan_id: planId, dept }),
  docConfirm:   (applicantId)    => http.post("/registration/doc-confirm", { applicant_id: applicantId }),
  feeConfirm:   (body)           => http.post("/registration/fee-confirm", body),
  feeUpload:    (planId, file)   => {
    const fd = new FormData(); fd.append("file", file); fd.append("plan_id", planId);
    return http.upload("/registration/fee-upload", fd);
  },
  finalConfirm: (applicantId)    => http.post("/registration/final-confirm", { applicant_id: applicantId }),
  cancel:       (body)           => http.post("/registration/cancel", body),
  issueStudentId:(body)          => http.post("/registration/issue-student-id", body),
};

// 장학금
export const scholarshipAPI = {
  upload: (planId, file, category) => {
    const fd = new FormData();
    fd.append("file", file); fd.append("plan_id", planId); fd.append("category", category);
    return http.upload("/scholarship/upload", fd);
  },
  save:      (id, body) => http.post(`/scholarship/student/${id}`, body),
  calcFinal: (id)       => http.get(`/scholarship/calc-final/${id}`),
  summary:   (planId)   => http.get("/scholarship/summary", { plan_id: planId }),
};

// 등록금
export const tuitionAPI = {
  list:         (planId, schoolCode) => http.get("/tuition", { plan_id: planId, school_code: schoolCode }),
  create:       (body)               => http.post("/tuition", body),
  update:       (id, body)           => http.put(`/tuition/${id}`, body),
  copyFromPrev: (planId, schoolCode) => http.post("/tuition/copy-from-prev", null, { params: { plan_id: planId, school_code: schoolCode } }),
};

// 통계보고서
export const reportAPI = {
  competition:   (planId) => http.get("/reports/competition",        { plan_id: planId }),
  scoreDist:     (planId) => http.get("/reports/score-distribution", { plan_id: planId }),
  regSummary:    (planId) => http.get("/reports/registration-summary",{ plan_id: planId }),
  schSummary:    (planId) => http.get("/scholarship/summary",         { plan_id: planId }),
};
