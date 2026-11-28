import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import { MenuList } from "../../components/Shared.jsx";
import Modal from "./Modal.jsx";
import { fetchMenu, postJson } from "./adminApi.js";

// Սերվերի դաշտերի անունները → էջի դաշտերի id-ները
const DISH_FIELDS = { category: "dCategory", name: "dName", description: "dDescription", price: "dPrice", imageUrl: "dImage" };
const emptyDish = (category) => ({ category, name: "", description: "", price: "", imageUrl: "" });

// Ռեստորանի ճաշացանկի խմբագրում՝ ավելացնել, փոխել, ջնջել ուտեստներ։
// data = { restaurant, items, categories }՝ արդեն բեռնված ճաշացանկը
export default function MenuEditorModal({ data, onClose }) {
  const { t, translateServer, cityName } = useLanguage();
  const showToast = useToast();
  const { restaurant } = data;
  const [items, setItems] = useState(data.items);
  const [categories, setCategories] = useState(data.categories);
  // Վերևի բաժնի ընտրությունը («»՝ բոլորը)
  const [category, setCategory] = useState("");
  // editing՝ այն ուտեստը, որը հիմա փոխվում է
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => emptyDish(data.categories[0] || ""));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  // Այն ուտեստի id-ն, որը հիմա ջնջվում է
  const [deletingId, setDeletingId] = useState(null);
  const modalRef = useRef(null);
  const closeRef = useRef(null);
  const formRef = useRef(null);
  const nameRef = useRef(null);

  // Բացելիս՝ վերևից և կուրսորը × կոճակի վրա
  useEffect(() => {
    modalRef.current.scrollTop = 0;
    closeRef.current.focus();
  }, []);

  // Ճաշացանկը նորից բեռնել. newCategory՝ վերևի բաժինը, որը պետք է ընտրել դրանից հետո
  async function loadMenu(newCategory) {
    try {
      const { ok, result } = await fetchMenu(restaurant.id);
      if (!ok) {
        showToast(translateServer(result.error));
        return;
      }
      setItems(result.items);
      setCategories(result.categories);
      // Եթե ընտրված բաժնում ուտեստ չի մնացել, վերադառնալ «Բոլորը»-ին
      const shown = newCategory ?? category;
      setCategory(shown && result.items.some((item) => item.category === shown) ? shown : "");
    } catch (e) {
      showToast(t("networkError"));
    }
  }

  // Ձևը վերադառնում է «Ավելացնել» վիճակին. բաժինը մնում է նույնը, որ հարմար լինի մի քանի ուտեստ անընդմեջ ավելացնել
  function resetDishForm() {
    setForm((prev) => emptyDish(prev.category || categories[0] || ""));
    setErrors({});
    setEditing(null);
  }

  function editDish(dish) {
    setEditing(dish);
    const values = {};
    Object.keys(DISH_FIELDS).forEach((field) => { values[field] = String(dish[field] ?? ""); });
    setForm(values);
    setErrors({});
    // Ձևը ներքևում է՝ թերթել մինչև այն
    formRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    nameRef.current.focus({ preventScroll: true });
  }

  function change(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const dish = {
      category: form.category,
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      imageUrl: form.imageUrl.trim(),
    };
    if (!dish.name) return setErrors((prev) => ({ ...prev, name: t("errDishName") }));
    if (form.price === "" || !Number.isInteger(dish.price) || dish.price < 0) {
      return setErrors((prev) => ({ ...prev, price: t("errPrice") }));
    }
    if (dish.imageUrl && !/^https:\/\/\S+$/.test(dish.imageUrl)) return setErrors((prev) => ({ ...prev, imageUrl: t("errImage") }));

    setSaving(true);
    try {
      const { ok, result } = editing
        ? await postJson("/api/admin/menu/update", { id: editing.id, ...dish })
        : await postJson("/api/admin/menu", { restaurantId: restaurant.id, ...dish });
      if (!ok) {
        const fieldErrors = {};
        Object.entries(result.errors || {}).forEach(([field, message]) => { fieldErrors[field] = translateServer(message); });
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
        if (result.error) showToast(translateServer(result.error));
        return;
      }
      showToast(t(editing ? "dishSaved" : "dishAdded"));
      // Եթե ընտրված է այլ բաժին, անցնել ավելացված կամ փոխված ուտեստի բաժնին, որ այն երևա
      await loadMenu(category && category !== dish.category ? dish.category : undefined);
      resetDishForm();
      formRef.current.scrollIntoView({ block: "end" });
      nameRef.current.focus({ preventScroll: true });
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setSaving(false);
    }
  }

  async function deleteDish(dish) {
    if (!window.confirm(t("deleteDishConfirm", { name: dish.name }))) return;
    setDeletingId(dish.id);
    try {
      const { ok, result } = await postJson("/api/admin/menu/delete", { id: dish.id });
      showToast(ok ? t("dishDeleted") : translateServer(result.error));
      if (editing && editing.id === dish.id) resetDishForm();
      await loadMenu();
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setDeletingId(null);
    }
  }

  // Բաժինների կոճակներ վերևում՝ «Բոլորը» և այն բաժինները, որտեղ ուտեստ կա (ինչպես գլխավոր էջում)
  const tabs = ["", ...categories.filter((key) => items.some((item) => item.category === key))];

  // «Փոխել» և «Ջնջել» կոճակները ուտեստի տողում
  const renderActions = (dish) => (
    <div className="menu-item-actions">
      <button type="button" className="outline-btn" onClick={() => editDish(dish)}>{t("editBtn")}</button>
      <button type="button" className="cancel-btn" disabled={deletingId === dish.id} onClick={() => deleteDish(dish)}>{t("deleteBtn")}</button>
    </div>
  );

  // Մեկ դաշտ՝ պիտակով և սխալի տողով
  const field = (name, label, input) => (
    <div className={"field" + (errors[name] ? " invalid" : "")}>
      <label htmlFor={DISH_FIELDS[name]}>{t(label)}</label>
      {input}
      <small className="error-msg" id={DISH_FIELDS[name] + "Error"}>{errors[name] || ""}</small>
    </div>
  );
  const inputProps = (name) => ({
    id: DISH_FIELDS[name],
    name,
    value: form[name],
    onChange: (e) => change(name, e.target.value),
  });

  return (
    <Modal id="menuEditorModal" className="modal menu-modal" labelledBy="menuEditorTitle" onClose={onClose} modalRef={modalRef} closeRef={closeRef}>
      <h2 id="menuEditorTitle">{t("menuEditorTitle", { name: restaurant.name })}</h2>
      <p className="menu-meta" id="menuEditorMeta">
        {[restaurant.cuisine, cityName(restaurant.city), t("menuDishCount", { n: items.length })].filter(Boolean).join(" · ")}
      </p>
      <div className="menu-tabs" id="menuEditorTabs" hidden={items.length === 0}>
        {tabs.map((key) => (
          <button key={key || "all"} type="button" className={"menu-tab" + (key === category ? " active" : "")} onClick={() => setCategory(key)}>
            {key ? t("menuCat_" + key) : t("menuAll")}
          </button>
        ))}
      </div>
      <p className="menu-empty" id="menuEditorEmpty" hidden={items.length > 0}>{t("menuEmptyAdmin")}</p>
      <div className="menu-list" id="menuEditorList">
        <MenuList
          items={items} categories={categories} category={category} renderExtra={renderActions}
          itemClassName={(dish) => (editing && editing.id === dish.id ? "editing" : "")}
        />
      </div>
      {/* Ներքևում՝ նոր ուտեստ ավելացնելու (կամ ընտրվածը փոխելու) ձևը */}
      <form className="dish-form" id="dishForm" noValidate onSubmit={handleSubmit} ref={formRef}>
        <h3 className="dish-form-title" id="dishFormTitle">
          {editing ? t("dishFormEdit", { name: editing.name }) : t("dishFormAdd")}
        </h3>
        <div className="form-row">
          {field("category", "labelCategory", (
            <select {...inputProps("category")}>
              {categories.map((key) => <option key={key} value={key}>{t("menuCat_" + key)}</option>)}
            </select>
          ))}
          {field("price", "labelPrice", <input type="number" min="0" step="50" inputMode="numeric" {...inputProps("price")} />)}
        </div>
        {field("name", "labelDishName", <input type="text" maxLength={80} ref={nameRef} {...inputProps("name")} />)}
        {field("description", "labelDishDescription", <input type="text" maxLength={200} {...inputProps("description")} />)}
        {field("imageUrl", "labelDishImage", <input type="url" maxLength={500} placeholder="https://…" {...inputProps("imageUrl")} />)}
        <div className="dish-form-actions">
          <button className="submit-btn" type="submit" id="dishSubmit" disabled={saving}>{t(editing ? "saveDish" : "addDish")}</button>
          <button className="outline-btn" type="button" id="dishCancel" hidden={!editing} onClick={resetDishForm}>{t("cancelEdit")}</button>
        </div>
      </form>
    </Modal>
  );
}
