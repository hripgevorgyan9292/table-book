import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import { CityOptions } from "../../components/Shared.jsx";
import Modal from "./Modal.jsx";
import { matchCity, postJson } from "./adminApi.js";

// Սերվերի դաշտերի անունները → էջի դաշտերի id-ները
const RESTAURANT_FIELDS = { name: "rName", city: "rCity", cuisine: "rCuisine", address: "rAddress", description: "rDescription", imageUrl: "rImageUrl" };

// Ռեստորանի ավելացում կամ փոխում։ restaurant=null՝ նոր ռեստորան, defaultCity՝ նոր ռեստորանի քաղաքը։
// onSaved(addedId)-ը կանչվում է պահպանելուց հետո (addedId՝ միայն նոր ռեստորանի համար)
export default function RestaurantModal({ restaurant, defaultCity, onClose, onSaved }) {
  const { t, translateServer } = useLanguage();
  const showToast = useToast();
  const [form, setForm] = useState(() => {
    const values = {};
    Object.keys(RESTAURANT_FIELDS).forEach((field) => { values[field] = restaurant ? restaurant[field] ?? "" : ""; });
    // Նոր ռեստորանի քաղաքը՝ ձախում ընտրվածը, կամ Երևան
    if (!restaurant) values.city = defaultCity || "yerevan";
    return values;
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  // Հղումով լցնելու վիճակը՝ key (թարգմանության բանալի) կամ text, և kind («error», «success»)
  const [importStatus, setImportStatus] = useState({ key: "importHint", text: null, kind: "" });
  const nameRef = useRef(null);
  const urlRef = useRef(null);

  // Բացելիս՝ փոխելու դեպքում անվան դաշտը, նորի դեպքում՝ հղման դաշտը
  useEffect(() => {
    (restaurant ? nameRef : urlRef).current.focus();
  }, [restaurant]);

  function change(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  // Ռեստորանի կայքի կամ էջի հղումով լցնել ձևը (պահպանվում է միայն «Պահպանել»-ով)
  async function handleImport(event) {
    event.preventDefault();
    const url = importUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      setImportStatus({ key: "errImportUrl", text: null, kind: "error" });
      return;
    }

    setImporting(true);
    setImportStatus({ key: "importLoading", text: null, kind: "" });
    try {
      const { ok, result } = await postJson("/api/admin/restaurants/import", { url });
      if (!ok) {
        setImportStatus({ key: null, text: translateServer(result.error), kind: "error" });
        return;
      }
      // Լցնել միայն այն դաշտերը, որոնք գտնվել են էջում. մնացածը մնում են ինչպես կային
      const found = result.restaurant;
      const city = matchCity(found.city, found.address);
      setForm((prev) => {
        const next = { ...prev };
        ["name", "cuisine", "address", "description", "imageUrl"].forEach((field) => {
          if (found[field]) next[field] = found[field];
        });
        if (city) next.city = city;
        return next;
      });
      setErrors((prev) => {
        const next = { ...prev };
        ["name", "cuisine", "address", "description", "imageUrl"].forEach((field) => {
          if (found[field]) next[field] = "";
        });
        return next;
      });
      setImportStatus({ key: city || !found.city ? "importDone" : "importDoneNoCity", text: null, kind: "success" });
    } catch (e) {
      setImportStatus({ key: "networkError", text: null, kind: "error" });
    } finally {
      setImporting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const data = {};
    Object.keys(RESTAURANT_FIELDS).forEach((field) => { data[field] = String(form[field]).trim(); });

    if (!data.name) {
      setErrors((prev) => ({ ...prev, name: t("errName") }));
      return;
    }

    setSaving(true);
    try {
      const url = restaurant ? "/api/restaurants/update" : "/api/restaurants";
      const { ok, result } = await postJson(url, restaurant ? { id: restaurant.id, ...data } : data);

      if (!ok) {
        const fieldErrors = {};
        Object.entries(result.errors || {}).forEach(([field, message]) => { fieldErrors[field] = translateServer(message); });
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
        if (result.error) showToast(translateServer(result.error));
        setSaving(false);
        return;
      }

      onClose();
      showToast(t("restaurantSaved"));
      onSaved(restaurant ? null : result.restaurant.id);
    } catch (e) {
      showToast(t("networkError"));
      setSaving(false);
    }
  }

  // Մեկ դաշտ՝ պիտակով և սխալի տողով
  const field = (name, label, input) => (
    <div className={"field" + (errors[name] ? " invalid" : "")}>
      <label htmlFor={RESTAURANT_FIELDS[name]}>{t(label)}</label>
      {input}
      <small className="error-msg" id={RESTAURANT_FIELDS[name] + "Error"}>{errors[name] || ""}</small>
    </div>
  );
  const inputProps = (name) => ({
    id: RESTAURANT_FIELDS[name],
    name,
    value: form[name],
    onChange: (e) => change(name, e.target.value),
  });

  return (
    <Modal id="restaurantModal" labelledBy="restaurantFormTitle" onClose={onClose}>
      <h2 id="restaurantFormTitle">{t(restaurant ? "restaurantFormEdit" : "restaurantFormAdd")}</h2>
      <form className="import-box" id="importForm" noValidate onSubmit={handleImport}>
        <label htmlFor="importUrl">{t("importLabel")}</label>
        <div className="import-row">
          <input
            type="url" id="importUrl" name="url" placeholder="https://…" maxLength={2000} ref={urlRef}
            value={importUrl} onChange={(e) => setImportUrl(e.target.value)}
          />
          <button className="search-btn" type="submit" disabled={importing}>{t("importBtn")}</button>
        </div>
        <small className={"import-status" + (importStatus.kind ? " " + importStatus.kind : "")} id="importStatus">
          {importStatus.text ?? t(importStatus.key)}
        </small>
      </form>
      <form id="restaurantForm" noValidate onSubmit={handleSubmit}>
        {field("name", "labelName", <input type="text" maxLength={80} ref={nameRef} {...inputProps("name")} />)}
        {field("city", "labelCity", <select {...inputProps("city")}><CityOptions /></select>)}
        <div className="form-row">
          {field("cuisine", "labelCuisine", <input type="text" maxLength={40} {...inputProps("cuisine")} />)}
          {field("address", "labelAddress", <input type="text" maxLength={120} {...inputProps("address")} />)}
        </div>
        {field("description", "labelDescription", <textarea rows={3} maxLength={300} {...inputProps("description")} />)}
        {field("imageUrl", "labelImage", <input type="url" maxLength={500} {...inputProps("imageUrl")} />)}
        <button className="submit-btn" type="submit" disabled={saving}>{t("saveBtn")}</button>
      </form>
    </Modal>
  );
}
