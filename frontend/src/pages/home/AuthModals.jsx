import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import Modal from "./Modal.jsx";
import { postJson } from "./helpers.js";

// Դաշտ՝ վերնագրով և սխալի տողով. սխալի դեպքում ստանում է «invalid» class
function Field({ id, name, label, type = "text", autoComplete, value, error, onChange }) {
  return (
    <div className={"field" + (error ? " invalid" : "")}>
      <label htmlFor={id}>{label}</label>
      <input type={type} id={id} name={name} autoComplete={autoComplete} value={value} onChange={(e) => onChange(id, e.target.value)} />
      <small className="error-msg" id={id + "Error"}>{error || ""}</small>
    </div>
  );
}

const EMPTY_SIGNUP = { firstName: "", lastName: "", email: "", password: "", passwordConfirm: "" };

// ---------- Գրանցում ----------
export function SignupModal({ open, onClose, onSwitch, onDone }) {
  const { t, translateServer } = useLanguage();
  const showToast = useToast();
  const [values, setValues] = useState(EMPTY_SIGNUP);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  // Դաշտում գրելիս հանել տվյալ դաշտի սխալը
  const change = (id, value) => {
    setValues((v) => ({ ...v, [id]: value }));
    setErrors((e) => ({ ...e, [id]: "" }));
  };

  function validateForm() {
    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const email = values.email.trim().toLowerCase();
    const { password, passwordConfirm } = values;
    const found = {};

    if (!firstName) found.firstName = t("errFirstName");
    if (!lastName) found.lastName = t("errLastName");

    if (!email) {
      found.email = t("errEmailEmpty");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      found.email = t("errEmailInvalid");
    }

    if (!password) {
      found.password = t("errPasswordEmpty");
    } else if (password.length < 6) {
      found.password = t("errPasswordShort");
    }

    if (!passwordConfirm) {
      found.passwordConfirm = t("errPasswordConfirmEmpty");
    } else if (password !== passwordConfirm) {
      found.passwordConfirm = t("errPasswordMismatch");
    }

    setErrors(found);
    return Object.keys(found).length === 0 ? { firstName, lastName, email, password } : null;
  }

  // Ուղարկել տվյալները սերվերին, որը դրանք պահում է տվյալների բազայում
  async function submit(event) {
    event.preventDefault();
    const formData = validateForm();
    if (!formData) return;

    setSending(true);
    try {
      const { ok, result } = await postJson("/api/signup", formData);

      if (!ok) {
        const serverErrors = {};
        Object.entries(result.errors || {}).forEach(([id, message]) => { serverErrors[id] = translateServer(message); });
        setErrors((e) => ({ ...e, ...serverErrors }));
        if (result.error) showToast(translateServer(result.error));
        return;
      }

      setValues(EMPTY_SIGNUP);
      onDone(result, t("welcome", { name: result.user.firstName }));
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setSending(false);
    }
  }

  const field = (id, label, type, autoComplete) => (
    <Field id={id} name={id} label={t(label)} type={type} autoComplete={autoComplete} value={values[id]} error={errors[id]} onChange={change} />
  );

  return (
    <Modal id="signupModal" open={open} onClose={onClose} labelledBy="signupTitle">
      <h2 id="signupTitle">{t("signupTitle")}</h2>
      <form id="signupForm" noValidate onSubmit={submit}>
        <div className="form-row">
          {field("firstName", "labelFirstName", "text", "given-name")}
          {field("lastName", "labelLastName", "text", "family-name")}
        </div>
        {field("email", "labelEmail", "email", "email")}
        {field("password", "labelPassword", "password", "new-password")}
        {field("passwordConfirm", "labelPasswordConfirm", "password", "new-password")}
        <button className="submit-btn" type="submit" disabled={sending}>{t("signupSubmit")}</button>
      </form>
      <p className="modal-switch">
        <span>{t("haveAccount")}</span>{" "}
        <button className="link-btn" type="button" onClick={onSwitch}>{t("loginLink")}</button>
      </p>
    </Modal>
  );
}

const EMPTY_LOGIN = { loginEmail: "", loginPassword: "" };

// ---------- Մուտք ----------
export function LoginModal({ open, onClose, onSwitch, onDone }) {
  const { t, translateServer } = useLanguage();
  const showToast = useToast();
  const [values, setValues] = useState(EMPTY_LOGIN);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const change = (id, value) => {
    setValues((v) => ({ ...v, [id]: value }));
    setErrors((e) => ({ ...e, [id]: "" }));
  };

  async function submit(event) {
    event.preventDefault();
    const email = values.loginEmail.trim();
    const password = values.loginPassword;

    setErrors({
      loginEmail: email ? "" : t("errEmailEmpty"),
      loginPassword: password ? "" : t("errLoginPassword"),
    });
    if (!email || !password) return;

    setSending(true);
    try {
      const { ok, result } = await postJson("/api/login", { email, password });

      if (!ok) {
        setErrors((e) => ({ ...e, loginPassword: translateServer(result.error) }));
        return;
      }

      setValues(EMPTY_LOGIN);
      onDone(result, t("welcomeBack", { name: result.user.firstName }));
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal id="loginModal" open={open} onClose={onClose} labelledBy="loginTitle">
      <h2 id="loginTitle">{t("loginTitle")}</h2>
      <form id="loginForm" noValidate onSubmit={submit}>
        <Field id="loginEmail" name="email" label={t("labelEmail")} type="email" autoComplete="email" value={values.loginEmail} error={errors.loginEmail} onChange={change} />
        <Field id="loginPassword" name="password" label={t("labelPassword")} type="password" autoComplete="current-password" value={values.loginPassword} error={errors.loginPassword} onChange={change} />
        <button className="submit-btn" type="submit" disabled={sending}>{t("loginSubmit")}</button>
      </form>
      <p className="modal-switch">
        <span>{t("noAccount")}</span>{" "}
        <button className="link-btn" type="button" onClick={onSwitch}>{t("signupLink")}</button>
      </p>
    </Modal>
  );
}
