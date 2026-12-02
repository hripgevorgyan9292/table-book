import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { adminAuth as auth } from "../../auth/createAuth.js";

// Ադմինի մուտքի ձևը. onLogin(user)-ը կանչվում է հաջող մուտքից հետո
export default function AdminLogin({ hidden, onLogin }) {
  const { t, translateServer } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = email.trim();
    setErrors({ email: trimmed ? "" : t("errEmailEmpty"), password: password ? "" : t("errLoginPassword") });
    if (!trimmed || !password) return;

    setSending(true);
    try {
      // Ադմինի առանձին մուտք. հյուրի հաշիվը մերժվում է և մուտք չի գործում
      const response = await auth.fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        // 403՝ ճիշտ գաղտնաբառ, բայց հաշիվը ադմին չէ
        setErrors({ email: "", password: response.status === 403 ? t("notAdminAccount") : translateServer(result.error) });
        return;
      }
      auth.save(result);
      setEmail("");
      setPassword("");
      onLogin(result.user);
    } catch (e) {
      setErrors({ email: "", password: t("networkError") });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="admin-box" id="loginView" hidden={hidden}>
      <h1>{t("adminLoginTitle")}</h1>
      <p className="section-lead">{t("adminLoginLead")}</p>
      <form id="adminLoginForm" noValidate onSubmit={handleSubmit}>
        <div className={"field" + (errors.email ? " invalid" : "")}>
          <label htmlFor="adminEmail">{t("labelEmail")}</label>
          <input
            type="email" id="adminEmail" name="email" autoComplete="username" value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((er) => ({ ...er, email: "" })); }}
          />
          <small className="error-msg" id="adminEmailError">{errors.email}</small>
        </div>
        <div className={"field" + (errors.password ? " invalid" : "")}>
          <label htmlFor="adminPassword">{t("labelPassword")}</label>
          <input
            type="password" id="adminPassword" name="password" autoComplete="current-password" value={password}
            onChange={(e) => { setPassword(e.target.value); setErrors((er) => ({ ...er, password: "" })); }}
          />
          <small className="error-msg" id="adminPasswordError">{errors.password}</small>
        </div>
        <button className="submit-btn" type="submit" disabled={sending}>{t("loginSubmit")}</button>
      </form>
    </section>
  );
}
