import { useEffect } from "react";

// style.css-ը որոշ էջերի համար օգտագործում է <body>-ի class-ը (admin-page, pay-page)
export function useBodyClass(className) {
  useEffect(() => {
    if (!className) return;
    document.body.classList.add(className);
    return () => document.body.classList.remove(className);
  }, [className]);
}
