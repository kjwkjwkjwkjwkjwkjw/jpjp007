/**
 * src/context/AppContext.jsx — 전역 상태 (로그인 유저 + 현재 플랜)
 */
import { createContext, useContext, useState, useCallback } from "react";
import { authAPI } from "../api/client.js";

const AppCtx = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser]       = useState(() => {
    try { return JSON.parse(localStorage.getItem("uis_user") || "null"); }
    catch { return null; }
  });
  const [currentPlan, setCurrentPlan] = useState(null);
  const [school, setSchool]   = useState({
    name: "○○대학교", nameEn: "UNIVERSITY",
    logoText: "UIS", themeColor: "blue",
    code: "", year: "2026", admType: "수시2차모집",
  });

  const login = useCallback((userData, token) => {
    localStorage.setItem("uis_token", token);
    localStorage.setItem("uis_user", JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem("uis_token");
    localStorage.removeItem("uis_user");
    setUser(null);
    setCurrentPlan(null);
  }, []);

  const isAuthenticated = !!user && !!localStorage.getItem("uis_token");

  return (
    <AppCtx.Provider value={{
      user, login, logout, isAuthenticated,
      currentPlan, setCurrentPlan,
      school, setSchool,
    }}>
      {children}
    </AppCtx.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
};

/**
 * src/hooks/useQuery.js — 데이터 페칭 훅
 */
import { useState, useEffect, useCallback, useRef } from "react";

export function useQuery(fetcher, deps = [], { enabled = true, initial = null } = {}) {
  const [data,    setData]    = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const mountedRef = useRef(true);

  const run = useCallback(async () => {
    if (!enabled) return;
    setLoading(true); setError(null);
    try {
      const d = await fetcher();
      if (mountedRef.current) setData(d);
    } catch (e) {
      if (mountedRef.current) setError(e.message || "오류가 발생했습니다");
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [enabled, ...deps]);

  useEffect(() => {
    mountedRef.current = true;
    run();
    return () => { mountedRef.current = false; };
  }, [run]);

  return { data, loading, error, refetch: run, setData };
}

export function useMutation(fn) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const mutate = useCallback(async (...args) => {
    setLoading(true); setError(null);
    try {
      return await fn(...args);
    } catch (e) {
      const msg = e.message || "오류가 발생했습니다";
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [fn]);

  return { mutate, loading, error, clearError: () => setError(null) };
}

// 파일 업로드 + 백그라운드 폴링
export function useUpload(uploadFn, statusFn) {
  const [phase,    setPhase]    = useState("idle");   // idle|uploading|processing|done|error
  const [progress, setProgress] = useState(0);
  const [result,   setResult]   = useState(null);
  const [error,    setError]    = useState(null);
  const pollRef = useRef(null);

  const upload = useCallback(async (...args) => {
    setPhase("uploading"); setProgress(0); setError(null); setResult(null);
    try {
      const res = await uploadFn(...args);
      const taskId = res?.task_id;
      if (!taskId) { setPhase("done"); setResult(res); return; }

      setPhase("processing");
      pollRef.current = setInterval(async () => {
        try {
          const st = await statusFn(taskId);
          setProgress(st.progress || 0);
          if (st.status === "DONE") {
            clearInterval(pollRef.current);
            setPhase("done"); setResult(st);
          } else if (st.status === "FAILED") {
            clearInterval(pollRef.current);
            setPhase("error"); setError(st.message);
          }
        } catch { clearInterval(pollRef.current); setPhase("error"); }
      }, 800);
    } catch (e) {
      setPhase("error"); setError(e.message);
    }
  }, [uploadFn, statusFn]);

  useEffect(() => () => clearInterval(pollRef.current), []);

  const reset = () => { setPhase("idle"); setProgress(0); setResult(null); setError(null); };
  return { upload, phase, progress, result, error, reset };
}

/**
 * src/main.jsx — 앱 진입점
 */
import { StrictMode } from "react";
import { createRoot }  from "react-dom/client";
import { AppProvider, useApp } from "./context/AppContext.jsx";

// 지연 import (코드 분할)
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>
);
