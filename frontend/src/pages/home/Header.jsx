import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { ThemeToggle } from "../../theme.jsx";
import LangSelect from "../../components/LangSelect.jsx";
import NotificationBell from "../../components/NotificationBell.jsx";
import { userAuth as auth } from "../../auth/createAuth.js";

// Վերևի ժապավենը. լոգո, «Ուղեցույց» հղում, լեզու, ռեժիմ, մուտք/գրանցում կամ անուն և «Ելք»
export default function Header({ user, loginBtnRef, onLogin, onSignup, onLogout, onGuideLink, onNotification }) {
  const { t } = useLanguage();
  return (
    <header>
      <div className="container header-inner">
        <div className="logo">Table<span>Book</span></div>
        <nav>
          {/* Բացում է ձախ վահանակի ուղեցույցը */}
          <a href="#how" onClick={(event) => { event.preventDefault(); onGuideLink(); }}>{t("guideTitle")}</a>
        </nav>
        <div className="header-actions">
          <LangSelect />
          <ThemeToggle />
          <button className="outline-btn" id="loginBtn" type="button" hidden={!!user} ref={loginBtnRef} onClick={onLogin}>{t("login")}</button>
          <button className="signup-btn" id="signupBtn" type="button" hidden={!!user} onClick={onSignup}>{t("signup")}</button>
          <span className="user-name" id="userName" hidden={!user}>{user ? "👤 " + user.firstName + " " + user.lastName : ""}</span>
          {/* 🔔 Ծանուցումներ՝ ադմինի հաստատում (գումարը գանձվեց), մերժում (գումարը վերադարձվեց), 15 րոպեն անցավ */}
          {user && (
            <NotificationBell
              listUrl="/api/notifications"
              readUrl="/api/notifications/read"
              request={auth.fetch}
              onNew={onNotification}
            />
          )}
          <Link className="outline-btn admin-login-link" id="adminPanelLink" to="/admin">{t("adminPanelBtn")}</Link>
          <button className="outline-btn" id="logoutBtn" type="button" hidden={!user} onClick={onLogout}>{t("logout")}</button>
        </div>
      </div>
    </header>
  );
}
