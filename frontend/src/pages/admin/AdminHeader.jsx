import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { ThemeToggle } from "../../theme.jsx";
import LangSelect from "../../components/LangSelect.jsx";
import NotificationBell from "../../components/NotificationBell.jsx";
import { adminAuth as auth } from "../../auth/createAuth.js";

// Վերևի ժապավենը՝ լոգո, գլխավոր էջի հղում, լեզու, ռեժիմ, ադմինի անունը, 🔔 և «Ելք»
export default function AdminHeader({ user, onNotification, onLogout }) {
  const { t } = useLanguage();
  const role = user && user.isAdmin ? " · " + t("adminTag") : "";

  return (
    <header>
      <div className="container header-inner">
        <Link className="logo logo-link" to="/">Table<span>Book</span> <span className="admin-tag">{t("adminTag")}</span></Link>
        <div className="header-actions">
          <Link className="outline-btn admin-login-link" to="/">{t("mainPageBtn")}</Link>
          <LangSelect />
          <ThemeToggle />
          <span className="user-name" id="adminName" hidden={!user}>
            {user ? "👤 " + user.firstName + " " + user.lastName + role : ""}
          </span>
          {/* Ծանուցումներ՝ հյուրը վճարեց կանխավճարը, հյուրը չեղարկեց և գումարը վերադարձվեց */}
          {user && user.isAdmin && (
            <NotificationBell
              listUrl="/api/admin/notifications"
              readUrl="/api/admin/notifications/read"
              request={auth.fetch}
              onNew={onNotification}
            />
          )}
          <button className="outline-btn" id="logoutBtn" type="button" hidden={!user} onClick={onLogout}>{t("logout")}</button>
        </div>
      </div>
    </header>
  );
}
