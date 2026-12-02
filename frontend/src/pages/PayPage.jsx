// ---------- Թեստային վճարման էջ՝ ամրագրման կանխավճար ----------
// Իրական գումար չի գանձվում, աշխատում է միայն localhost-ում
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLanguage, usePageTitle } from "../i18n/LanguageContext.jsx";
import { ThemeToggle } from "../theme.jsx";
import LangSelect from "../components/LangSelect.jsx";
import { useToast } from "../components/Toast.jsx";
import { userAuth as auth } from "../auth/createAuth.js";
import { useBodyClass } from "../hooks.js";
import { formatPrice } from "../format.js";

// Վերջնական վիճակներ՝ վճարված, ժամկետն անցել է, արդեն վճարված է, մուտք գործեք, չի գտնվել
const RESULTS = {
  paid: { icon: "✅", title: "payDoneTitle", text: "payDoneText" },
  expired: { icon: "⌛", title: "payExpiredTitle", text: "payExpiredText" },
  already: { icon: "ℹ️", title: "payAlreadyTitle", text: "payAlreadyText" },
  login: { icon: "🔒", title: "payLoginTitle", text: "payLoginText" },
  missing: { icon: "❔", title: "payMissingTitle", text: "payMissingText" },
  localOnly: { icon: "🧪", title: "payLocalTitle", text: "payLocalText" },
};

// Քարտի տեսակը՝ ըստ առաջին թվանշանների (նույն կանոնները, ինչ սերվերում)
function detectBrand(digits) {
  if (/^9051/.test(digits)) return "ArCa";
  if (/^220[0-4]/.test(digits)) return "МИР";
  if (/^4/.test(digits)) return "VISA";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "AmEx";
  if (/^62/.test(digits)) return "UnionPay";
  return "";
}

// Սերվերի դաշտերի անունները → էջի դաշտերը
const CARD_FIELDS = { number: "cardNumber", expiry: "cardExpiry", cvc: "cardCvc", name: "cardName" };
const EMPTY_CARD = { cardNumber: "", cardExpiry: "", cardCvc: "", cardName: "" };

// Մնացած վայրկյանները մինչև վճարման ժամկետի ավարտը
function secondsLeft(payment) {
  return Math.max(0, Math.floor((new Date(payment.expiresAt) - Date.now()) / 1000));
}

export default function PayPage() {
  useBodyClass("pay-page");
  usePageTitle("payPageTitle");
  const { t, translateServer, formatDate } = useLanguage();
  const showToast = useToast();
  const [params] = useSearchParams();
  const paymentId = Number(params.get("id"));

  const [state, setState] = useState(null); // { payment, booking }
  const [resultKey, setResultKey] = useState(null);
  const [card, setCard] = useState(EMPTY_CARD);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [left, setLeft] = useState(0);

  // Էջը բացելիս՝ վճարման և ամրագրման տվյալները
  useEffect(() => {
    if (!Number.isInteger(paymentId) || paymentId <= 0) return setResultKey("missing");
    let cancelled = false;
    (async () => {
      try {
        const response = await auth.fetch("/api/payment?id=" + paymentId);
        const result = await response.json();
        if (cancelled) return;
        if (response.status === 401) return setResultKey("login");
        if (response.status === 403) return setResultKey("localOnly");
        if (!response.ok) return setResultKey("missing");
        setState(result);
        if (result.payment.status === "expired" || result.payment.status === "void") return setResultKey("expired");
        if (result.payment.status !== "awaiting") return setResultKey("already");
        setLeft(secondsLeft(result.payment));
      } catch (e) {
        if (!cancelled) showToast(t("networkError"));
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentId]);

  // 15 րոպեի հաշվիչը՝ ամեն վայրկյան
  useEffect(() => {
    if (!state || resultKey) return;
    const id = setInterval(() => {
      const seconds = secondsLeft(state.payment);
      setLeft(seconds);
      if (seconds === 0) setResultKey("expired");
    }, 1000);
    return () => clearInterval(id);
  }, [state, resultKey]);

  // Համարը խմբավորվում է 4-ական թվանշանով, իսկ ժամկետին «/»-ն ավելանում է ինքնաբերաբար
  function onCardChange(event) {
    const { id } = event.target;
    let value = event.target.value;
    if (id === "cardNumber") {
      value = value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
    } else if (id === "cardExpiry") {
      const digits = value.replace(/\D/g, "").slice(0, 4);
      value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
    }
    setCard((c) => ({ ...c, [id]: value }));
    setErrors((e) => ({ ...e, [id]: "" }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!state) return;
    setSending(true);
    try {
      const response = await auth.fetch("/api/payment/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: state.payment.id,
          number: card.cardNumber,
          expiry: card.cardExpiry,
          cvc: card.cardCvc.trim(),
          name: card.cardName.trim(),
        }),
      });
      const result = await response.json();
      if (response.ok) {
        setState((s) => ({ ...s, payment: result.payment }));
        setResultKey("paid");
        return;
      }
      const next = {};
      Object.entries(result.errors || {}).forEach(([field, message]) => {
        next[CARD_FIELDS[field]] = translateServer(message);
      });
      setErrors(next);
      if (result.error) {
        showToast(translateServer(result.error));
        if (/15/.test(result.error)) setResultKey("expired");
      }
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setSending(false);
    }
  }

  const field = (id, labelKey, inputProps, extra = null) => (
    <div className={"field" + (errors[id] ? " invalid" : "")}>
      <label htmlFor={id}>{t(labelKey)}</label>
      {extra ? (
        <div className="card-number-wrap">
          <input id={id} value={card[id]} onChange={onCardChange} autoComplete="off" {...inputProps} />
          {extra}
        </div>
      ) : (
        <input id={id} value={card[id]} onChange={onCardChange} autoComplete="off" {...inputProps} />
      )}
      <small className="error-msg" id={id + "Error"}>{errors[id] || ""}</small>
    </div>
  );

  const result = resultKey && RESULTS[resultKey];
  const timeText = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");

  return (
    <>
      <header>
        <div className="container header-inner">
          <Link className="logo logo-link" to="/">Table<span>Book</span></Link>
          <div className="header-actions">
            <LangSelect />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="pay-main">
        {state && !result && (
          <section className="pay-card" id="payView">
            <h1>{t("payTitle")}</h1>
            <dl className="pay-summary">
              <div><dt>{t("labelRestaurant")}</dt><dd>{state.booking.restaurant}</dd></div>
              <div><dt>{t("factTable")}</dt><dd>{t("tableN", { n: state.booking.table })}</dd></div>
              <div><dt>{t("factWhen")}</dt><dd>{formatDate(state.booking.date) + ", " + state.booking.time}</dd></div>
              <div className="pay-amount"><dt>{t("payDeposit")}</dt><dd>{formatPrice(state.payment.amount)}</dd></div>
            </dl>
            <p className={"pay-timer" + (left < 120 ? " urgent" : "")} id="payTimer" role="timer">
              {t("payTimeLeft", { time: timeText })}
            </p>

            <form id="payForm" noValidate autoComplete="off" onSubmit={onSubmit}>
              <div className="pay-brands" aria-hidden="true">
                <span>VISA</span><span>Mastercard</span><span>ArCa</span><span>МИР</span><span>AmEx</span><span>UnionPay</span>
              </div>
              {field("cardNumber", "cardNumber", { type: "text", inputMode: "numeric", maxLength: 23, placeholder: "0000 0000 0000 0000" },
                <span className="card-brand" id="cardBrand">{detectBrand(card.cardNumber.replace(/\D/g, ""))}</span>)}
              <div className="form-row">
                {field("cardExpiry", "cardExpiry", { type: "text", inputMode: "numeric", maxLength: 5, placeholder: "MM/YY" })}
                {field("cardCvc", "cardCvc", { type: "password", inputMode: "numeric", maxLength: 4, placeholder: "CVC" })}
              </div>
              {field("cardName", "cardName", { type: "text", maxLength: 60 })}
              <button className="submit-btn" id="payBtn" type="submit" disabled={sending}>
                {t("payButton", { amount: formatPrice(state.payment.amount) })}
              </button>
              <p className="pay-note">{t("payHoldNote")}</p>
            </form>

            <details className="pay-test-cards">
              <summary>{t("payTestCards")}</summary>
              <ul>
                <li><code>4111 1111 1111 1111</code> · Visa</li>
                <li><code>5555 5555 5555 4444</code> · Mastercard</li>
                <li><code>9051 0000 0000 0009</code> · ArCa</li>
                <li><code>2200 0000 0000 0004</code> · Mir</li>
                <li><code>4000 0000 0000 0002</code> · <span>{t("payDeclinedCard")}</span></li>
              </ul>
              <p>{t("payTestCardsHint")}</p>
            </details>
          </section>
        )}

        {/* Արդյունքը կամ սխալը (վճարված, ժամկետը անցել է, մուտք գործեք) */}
        {result && (
          <section className="pay-card pay-result" id="payResult">
            <div className="pay-result-icon">{result.icon}</div>
            <h1>{t(result.title)}</h1>
            <p>{t(result.text, state ? {
              amount: formatPrice(state.payment.amount), card: state.payment.cardBrand, last4: state.payment.cardLast4,
            } : {})}</p>
            {/* Վճարելուց հետո գլխավոր էջը ցույց է տալիս «գումարը սառեցված է» հաղորդագրությունը */}
            <Link className="submit-btn pay-back-btn" to={resultKey === "paid" ? "/?paid=1" : "/"}>{t("payBackToSite")}</Link>
          </section>
        )}
      </main>
    </>
  );
}
