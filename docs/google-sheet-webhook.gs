/**
 * AB Glow — Google Sheet backend (Google Apps Script web app)  ·  v3.5 (CRM + branch logins + fast reads + pickup points + campaigns + faster writes + order email alerts + daily/weekly reports, reminders, stock)
 *
 * Stores orders, leads, the product catalogue, branches, delivery coverage,
 * delivery settings and an audit trail in one Google Sheet. The website talks
 * to it only from the server, using a shared SECRET.
 *
 * ── SETUP (first time) ──────────────────────────────────────────────────────
 * 1. Create a Google Sheet (or open the existing AB Glow sheet — nothing in it
 *    is deleted; missing tabs and columns are added automatically).
 * 2. Extensions → Apps Script. Replace all code with this file. Save.
 * 3. Project Settings (gear) → Script Properties → Add property:
 *        Name: SECRET    Value: a long random string (32+ characters)
 *    Use the same value for GOOGLE_SHEET_WEBHOOK_SECRET in Vercel.
 * 4. Deploy → New deployment → Select type: Web app
 *        Execute as: Me          Who has access: Anyone
 *    Deploy → Authorise → copy the Web app URL (ends with /exec).
 * 5. Vercel → Project → Settings → Environment Variables (Production):
 *        GOOGLE_SHEET_WEBHOOK_URL     = the /exec URL
 *        GOOGLE_SHEET_WEBHOOK_SECRET  = the SECRET from step 3
 *    Then redeploy the site.
 * 6. Open /admin → Products / Branches and click "Copy defaults into the Sheet"
 *    once, so the Sheet holds the editable catalogue.
 *
 * ── UPDATING from v1 ────────────────────────────────────────────────────────
 * Paste this file over the old code, add the SECRET script property (step 3),
 * then Deploy → Manage deployments → (pencil) Edit → Version: New version →
 * Deploy. The URL stays the same. Existing Orders/Leads rows are kept as-is.
 *
 * Anyone with the /exec URL can reach this script, so every read and every
 * admin write requires SECRET. Without SECRET only legacy appends work.
 */

var TABS = {
  Orders: [
    "orderId", "createdAt", "dateTime", "customer", "phone", "area", "address", "landmark", "pincode",
    "items", "itemsJson", "subtotal", "deliveryFee", "coldPackFee", "codFee", "discount", "total",
    "paymentType", "paymentId", "paymentStatus", "branch", "branchId", "assignmentMethod", "assignmentNote",
    "coupon", "source", "utm", "whatsappConsent", "status", "myShare", "ownerShare",
    "notes", "version", "updatedAt",
    "idempotencyKey", "orderUpdatesConsent", "marketingConsent", "createdBy",
    "fulfilment", "pickupFee", "latestUtm", "interestedArea",
  ],
  Staff: ["id", "username", "name", "role", "active", "passwordHash", "passwordVersion", "createdAt", "updatedAt", "version", "branchId"],
  Customers: [
    "phone", "name", "area", "address", "landmark", "pincode", "preferredBranchId",
    "orderUpdatesConsent", "marketingConsent", "consentUpdatedAt", "source", "notes",
    "createdAt", "createdBy", "updatedAt", "version", "tags",
  ],
  Enquiries: [
    "id", "createdAt", "name", "phone", "source", "sourceRef", "message", "stage", "assignedTo",
    "nextAction", "nextActionAt", "customerPhone", "branchId", "marketingConsent", "notes",
    "createdBy", "updatedAt", "version", "area", "utm", "latestUtm",
  ],
  PickupPoints: [
    "id", "slug", "name", "publicName", "area", "pincode", "address", "addressApproved", "lat", "lng", "coordsVerified",
    "mapsUrl", "phone", "hours", "instructions", "access", "refrigerated", "pickupFee", "coldPackOnPickup", "coldPackPickupFee",
    "operationalConfirmed", "status", "updatedAt",
  ],
  FollowUps: [
    "id", "dueAt", "assignedTo", "note", "status", "customerPhone", "enquiryId",
    "createdAt", "createdBy", "doneAt", "updatedAt", "version",
  ],
  Leads: ["dateTime", "createdAt", "phone", "whatsappConsent", "source", "utm", "page", "status"],
  Products: ["slug", "name", "category", "price", "size", "short", "description", "highlights", "image", "status", "badge", "hidden", "updatedAt", "stock"],
  Branches: ["id", "name", "isHeadOffice", "phones", "address", "city", "lat", "lng", "coordsVerified", "mapsUrl", "active", "updatedAt"],
  Coverage: ["pincode", "branchId", "note", "updatedAt"],
  Settings: ["key", "value", "updatedAt"],
  Audit: ["at", "entity", "entityId", "field", "from", "to", "actor", "note"],
};

var ORDER_STATUSES = ["New", "Accepted", "Packed", "Dispatched", "Delivered", "Ready for pickup", "Collected", "Cancelled"];
var PAYMENT_STATUSES = ["Unpaid", "Paid online", "Collected", "Refunded"];
var TEXT_COLS = {
  phone: 1, pincode: 1, orderId: 1, id: 1, slug: 1, branchId: 1, key: 1, value: 1, phones: 1, entityId: 1,
  customerPhone: 1, enquiryId: 1, username: 1, passwordHash: 1, idempotencyKey: 1, assignedTo: 1, preferredBranchId: 1,
  sourceRef: 1, createdBy: 1,
};

/** Fields staff may change through updateRecord, per tab. Anything else is ignored. */
var EDITABLE = {
  Staff: ["name", "active", "passwordHash", "passwordVersion", "branchId"],
  Customers: ["name", "area", "address", "landmark", "pincode", "preferredBranchId", "orderUpdatesConsent", "marketingConsent", "consentUpdatedAt", "tags"],
  Enquiries: ["name", "phone", "source", "message", "stage", "assignedTo", "nextAction", "nextActionAt", "customerPhone", "branchId", "marketingConsent"],
  FollowUps: ["dueAt", "assignedTo", "note", "status", "doneAt"],
};
var KEYS = { Staff: "id", Customers: "phone", Enquiries: "id", FollowUps: "id" };
var NOTE_TABS = { Customers: 1, Enquiries: 1 };

// ── helpers ─────────────────────────────────────────────────────────────────

function secret_() {
  return PropertiesService.getScriptProperties().getProperty("SECRET") || "";
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function now_() {
  return new Date().toISOString();
}

/** Returns the sheet, creating it and adding any missing header columns (never removes). */
var SH_ = {}, HDR_ = {};
function sheet_(name) {
  if (SH_[name]) return SH_[name];
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    try {
      sh = ss.insertSheet(name);
    } catch (e) {
      sh = ss.getSheetByName(name); // created by a parallel request
    }
  }
  var want = TABS[name];
  SH_[name] = sh;
  if (sh.getLastRow() === 0) {
    sh.appendRow(want);
    sh.setFrozenRows(1);
    return sh;
  }
  // Header check is cached for 6 hours so normal requests skip it (speed).
  var cache = CacheService.getScriptCache();
  var ck = "hdrok_" + name + "_" + want.length;
  if (cache.get(ck)) return sh;
  var have = headers_(sh);
  var missing = want.filter(function (c) { return have.indexOf(c) === -1; });
  if (missing.length) {
    sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]);
    delete HDR_[sh.getName()];
  }
  cache.put(ck, "1", 21600);
  return sh;
}

function headers_(sh) {
  var n = sh.getName();
  if (!HDR_[n]) HDR_[n] = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  return HDR_[n];
}

/** Read ONE column (fast lookups instead of reading the whole tab). Returns [{row, v}]. */
function col_(name, col) {
  var sh = sheet_(name);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var j = headers_(sh).indexOf(col);
  if (j === -1) return [];
  return sh.getRange(2, j + 1, last - 1, 1).getValues().map(function (r, i) { return { row: i + 2, v: String(r[0]) }; });
}

/** Read one row as an object. */
function row_(name, rowIndex) {
  var sh = sheet_(name);
  var h = headers_(sh);
  var r = sh.getRange(rowIndex, 1, 1, h.length).getValues()[0];
  var o = { _row: rowIndex };
  h.forEach(function (k, j) { o[k] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
  return o;
}

function findRow_(name, col, value) {
  var hits = col_(name, col).filter(function (x) { return x.v === String(value); });
  return hits.length ? row_(name, hits[hits.length - 1].row) : null;
}

function cell_(col, v) {
  if (v === undefined || v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "object") return JSON.stringify(v);
  var s = String(v);
  // Keep IDs/phones/pincodes as text, and stop formula injection from user input.
  if (TEXT_COLS[col] || /^[=+\-@]/.test(s)) return "'" + s;
  return v;
}

function readAll_(name) {
  var sh = sheet_(name);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var h = headers_(sh);
  return sh.getRange(2, 1, last - 1, h.length).getValues().map(function (r, i) {
    var o = { _row: i + 2 };
    h.forEach(function (k, j) {
      var v = r[j];
      o[k] = v instanceof Date ? v.toISOString() : v;
    });
    return o;
  });
}

function strip_(rows) {
  return rows.map(function (r) { var o = {}; for (var k in r) if (k !== "_row") o[k] = r[k]; return o; });
}

function append_(name, obj) {
  var sh = sheet_(name);
  var h = headers_(sh);
  sh.appendRow(h.map(function (k) { return cell_(k, obj[k]); }));
}

function writeRow_(name, rowIndex, obj) {
  var sh = sheet_(name);
  var h = headers_(sh);
  sh.getRange(rowIndex, 1, 1, h.length).setValues([h.map(function (k) { return cell_(k, obj[k]); })]);
}

function audit_(entity, id, field, from, to, actor, note) {
  append_("Audit", { at: now_(), entity: entity, entityId: id, field: field, from: from === undefined ? "" : String(from), to: to === undefined ? "" : String(to), actor: actor || "admin", note: note || "" });
}

function rev_(name) {
  return Number(PropertiesService.getScriptProperties().getProperty("rev_" + name) || 0);
}

function bumpRev_(name) {
  var r = rev_(name) + 1;
  PropertiesService.getScriptProperties().setProperty("rev_" + name, String(r));
  return r;
}

// ── entry points ────────────────────────────────────────────────────────────

function doPost(e) {
  var data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json_({ ok: false, error: "Invalid JSON" });
  }
  var s = secret_();
  var authed = !!s && data.secret === s;
  var action = data.action || (data.type === "lead" ? "appendLead" : "appendOrder");

  // Legacy v1 appends are allowed without a secret only while SECRET is unset.
  var publicActions = { appendOrder: 1, appendLead: 1 };
  if (!authed && !(publicActions[action] && !s)) {
    return json_({ ok: false, error: s ? "unauthorised" : "SECRET script property is not set", code: s ? 401 : 503 });
  }

  // Reads run without the lock so they don't queue behind each other.
  // Every write still takes the lock, which is what keeps saves safe.
  var READS = { getAll: 1, getStore: 1, listOrders: 1, listLeads: 1, listAudit: 1, listStaff: 1,
    listCustomers: 1, listEnquiries: 1, listFollowUps: 1, couponUsed: 1, rateCheck: 1 };
  if (READS[action]) {
    try {
      return json_(ACTIONS[action](data));
    } catch (err) {
      return json_({ ok: false, error: String(err && err.message ? err.message : err), code: 500 });
    }
  }
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(8000); // fail fast; the website retries instead of hanging
  } catch (err) {
    return json_({ ok: false, error: "Sheet is busy, please retry", code: 503 });
  }
  try {
    var fn = ACTIONS[action];
    if (!fn) return json_({ ok: false, error: "Unknown action: " + action, code: 400 });
    var out = fn(data);
    SpreadsheetApp.flush();
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err), code: 500 });
  } finally {
    lock.releaseLock();
  }
}

/** Legacy GET (v1 coupon check) — needs ?secret= once SECRET is set. */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var s = secret_();
  if (s && p.secret !== s) return json_({ ok: false, error: "unauthorised" });
  if (p.action === "couponUsed") return json_(ACTIONS.couponUsed({ phone: p.phone }));
  return json_({ ok: true, version: 3 });
}

var ACTIONS = {
  ping: function () {
    Object.keys(TABS).forEach(sheet_);
    return { ok: true, version: 3 };
  },

  appendOrder: function (d) {
    var o = d.order || d;
    if (!o.orderId) return { ok: false, error: "orderId required", code: 400 };
    // A retried submission (same idempotency key, or same payment id) returns the original order.
    // Only the three key columns are read, not the whole Orders tab.
    var dup = (o.idempotencyKey && findRow_("Orders", "idempotencyKey", o.idempotencyKey)) ||
      (o.paymentId && findRow_("Orders", "paymentId", o.paymentId));
    if (dup) return { ok: true, duplicate: true, orderId: String(dup.orderId), branch: dup.branch, total: dup.total };
    if (col_("Orders", "orderId").some(function (x) { return x.v === String(o.orderId); }))
      return { ok: false, error: "Duplicate orderId", code: 409 };
    o.version = 1;
    o.updatedAt = now_();
    if (!o.status) o.status = "New";
    append_("Orders", o);
    upsertCustomerFromOrder_(o);
    alertNewOrder_(o);
    reduceStock_(o);
    return { ok: true, orderId: o.orderId };
  },

  appendLead: function (d) {
    var o = d.lead || d;
    if (!o.phone) return { ok: false, error: "phone required", code: 400 };
    if (!o.createdAt) o.createdAt = now_();
    append_("Leads", o);
    // Every genuine website form submission also becomes an enquiry for staff.
    append_("Enquiries", {
      id: "ENQ-" + Utilities_id_(), createdAt: o.createdAt, name: o.name || "", phone: o.phone, source: "Website",
      sourceRef: "lead:" + o.createdAt + ":" + o.phone,
      message: o.message || ("₹100 first-order offer sign-up (" + (o.page || "website") + ")"),
      stage: "New", assignedTo: "", nextAction: o.nextAction || "Send ₹100 code / welcome message", nextActionAt: "",
      marketingConsent: o.whatsappConsent === "Yes" ? "Yes" : "No", createdBy: "website", updatedAt: now_(), version: 1,
      area: o.area || "", utm: o.utm || "", latestUtm: o.latestUtm || "",
    });
    return { ok: true };
  },

  /** One-time: turn Leads rows saved before v3 into enquiries (skips ones already imported). */
  importLeads: function (d) {
    var have = {};
    readAll_("Enquiries").forEach(function (e) { if (e.sourceRef) have[String(e.sourceRef)] = 1; });
    var n = 0;
    readAll_("Leads").forEach(function (l) {
      var when = l.createdAt || l.dateTime;
      var ref = "lead:" + when + ":" + l.phone;
      if (!l.phone || have[ref]) return;
      append_("Enquiries", {
        id: "ENQ-" + Utilities_id_(), createdAt: when, name: "", phone: l.phone, source: "Website", sourceRef: ref,
        message: "₹100 first-order offer sign-up", stage: "New", marketingConsent: String(l.whatsappConsent) === "Yes" ? "Yes" : "No",
        createdBy: d.actor || "import", updatedAt: now_(), version: 1,
      });
      have[ref] = 1;
      n++;
    });
    return { ok: true, imported: n };
  },

  listStaff: function () { return { ok: true, staff: strip_(readAll_("Staff")) }; },

  /** Everything the dashboard needs in ONE request (much faster than 5–6 separate calls). */
  getAll: function () {
    var store = ACTIONS.getStore();
    var staff = strip_(readAll_("Staff")).map(function (s) { var o = {}; for (var k in s) if (k !== "passwordHash") o[k] = s[k]; return o; });
    return {
      ok: true, version: 3.2,
      orders: strip_(readAll_("Orders")),
      customers: strip_(readAll_("Customers")),
      enquiries: strip_(readAll_("Enquiries")),
      followUps: strip_(readAll_("FollowUps")),
      staff: staff,
      store: { products: store.products, branches: store.branches, coverage: store.coverage, settings: store.settings, pickupPoints: store.pickupPoints, revs: store.revs },
    };
  },
  listCustomers: function () { return { ok: true, customers: strip_(readAll_("Customers")) }; },
  listEnquiries: function () { return { ok: true, enquiries: strip_(readAll_("Enquiries")) }; },
  listFollowUps: function () { return { ok: true, followUps: strip_(readAll_("FollowUps")) }; },

  /** Create a Staff / Customers / Enquiries / FollowUps row. Fails if the key or username exists. */
  createRecord: function (d) {
    var tab = d.tab;
    if (!KEYS[tab]) return { ok: false, error: "Unknown tab", code: 400 };
    var item = d.item || {};
    var key = KEYS[tab];
    if (!item[key]) return { ok: false, error: key + " required", code: 400 };
    var rows = readAll_(tab);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][key]) === String(item[key])) return { ok: false, error: "Already exists", code: 409, existing: strip_([rows[i]])[0] };
      if (tab === "Staff" && String(rows[i].username).toLowerCase() === String(item.username).toLowerCase())
        return { ok: false, error: "That username is taken", code: 409 };
    }
    item.createdAt = item.createdAt || now_();
    item.updatedAt = now_();
    item.version = 1;
    append_(tab, item);
    audit_(tab, item[key], "created", "", "", d.actor);
    var out = {}; for (var k in item) if (k !== "passwordHash") out[k] = item[k];
    return { ok: true, record: out };
  },

  /** Update with optimistic locking; stale versions are rejected with the current record. */
  updateRecord: function (d) {
    var tab = d.tab;
    if (!KEYS[tab]) return { ok: false, error: "Unknown tab", code: 400 };
    var key = KEYS[tab];
    var row = findRow_(tab, key, d.key);
    if (!row) return { ok: false, error: "Not found", code: 404 };
    var current = Number(row.version) || 0;
    var clean = function (r) { var o = {}; for (var k in r) if (k !== "_row" && k !== "passwordHash") o[k] = r[k]; return o; };
    if (Number(d.expectedVersion) !== current)
      return { ok: false, conflict: true, code: 409, error: "Someone else changed this since you opened it. Reload to see the latest.", record: clean(row) };
    var ch = d.changes || {};
    var allowed = EDITABLE[tab];
    allowed.forEach(function (f) {
      if (ch[f] === undefined) return;
      var before = cellOut_(row[f]), after = cellOut_(ch[f]);
      if (before === after) return;
      audit_(tab, d.key, f, f === "passwordHash" ? "(hidden)" : before, f === "passwordHash" ? "(changed)" : after, d.actor);
      row[f] = ch[f];
    });
    if (ch.note && NOTE_TABS[tab]) {
      var line = "[" + now_().slice(0, 16).replace("T", " ") + " " + (d.actor || "staff") + "] " + String(ch.note);
      row.notes = row.notes ? String(row.notes) + "\n" + line : line;
      audit_(tab, d.key, "note", "", String(ch.note), d.actor);
    }
    row.version = current + 1;
    row.updatedAt = now_();
    writeRow_(tab, row._row, row);
    return { ok: true, record: clean(row) };
  },

  couponUsed: function (d) {
    var phone = String(d.phone || "").replace(/\D/g, "").slice(-10);
    if (!phone) return { used: false };
    var ph = col_("Orders", "phone"), cp = col_("Orders", "coupon"), st = col_("Orders", "status");
    var used = ph.some(function (x, i) {
      return x.v.replace(/\D/g, "").slice(-10) === phone && cp[i] && cp[i].v.length > 0 && st[i] && st[i].v.toLowerCase() !== "cancelled";
    });
    return { ok: true, used: used };
  },

  getStore: function () {
    var settings = {};
    readAll_("Settings").forEach(function (r) { if (r.key) settings[r.key] = r.value; });
    return {
      ok: true,
      products: strip_(readAll_("Products")),
      branches: strip_(readAll_("Branches")),
      coverage: strip_(readAll_("Coverage")),
      settings: settings,
      pickupPoints: strip_(readAll_("PickupPoints")),
      revs: { products: rev_("products"), branches: rev_("branches"), coverage: rev_("coverage"), settings: rev_("settings"), pickupPoints: rev_("pickupPoints") },
    };
  },

  /** Upsert products by slug. Products are never deleted (hide them instead). */
  saveProducts: function (d) { return upsert_("Products", "products", "slug", d); },
  /** Upsert branches by id. */
  saveBranches: function (d) { return upsert_("Branches", "branches", "id", d); },
  /** Upsert pickup points by id (kept separate from the 7 branches). */
  savePickupPoints: function (d) { return upsert_("PickupPoints", "pickupPoints", "id", d); },

  /** Replace the coverage list (explicit owner edit). */
  saveCoverage: function (d) {
    if (Number(d.expectedRev) !== rev_("coverage")) return conflict_("coverage");
    var sh = sheet_("Coverage");
    var before = {};
    readAll_("Coverage").forEach(function (r) { before[String(r.pincode)] = String(r.branchId); });
    var items = d.items || [];
    var last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, sh.getLastColumn()).clearContent();
    var h = headers_(sh);
    if (items.length) {
      sh.getRange(2, 1, items.length, h.length).setValues(items.map(function (it) {
        it.updatedAt = now_();
        return h.map(function (k) { return cell_(k, it[k]); });
      }));
    }
    var after = {};
    items.forEach(function (it) { after[String(it.pincode)] = String(it.branchId); });
    Object.keys(before).concat(Object.keys(after)).forEach(function (pin, i, all) {
      if (all.indexOf(pin) !== i) return;
      if (before[pin] !== after[pin]) audit_("coverage", pin, "branchId", before[pin] || "", after[pin] || "(removed)", d.actor);
    });
    return { ok: true, rev: bumpRev_("coverage") };
  },

  saveSettings: function (d) {
    if (Number(d.expectedRev) !== rev_("settings")) return conflict_("settings");
    var rows = readAll_("Settings");
    var byKey = {};
    rows.forEach(function (r) { byKey[r.key] = r; });
    var values = d.values || {};
    Object.keys(values).forEach(function (k) {
      var v = typeof values[k] === "object" ? JSON.stringify(values[k]) : String(values[k]);
      var r = byKey[k];
      if (r) {
        if (String(r.value) !== v) {
          audit_("settings", k, "value", r.value, v, d.actor);
          writeRow_("Settings", r._row, { key: k, value: v, updatedAt: now_() });
        }
      } else {
        audit_("settings", k, "value", "", v, d.actor);
        append_("Settings", { key: k, value: v, updatedAt: now_() });
      }
    });
    return { ok: true, rev: bumpRev_("settings") };
  },

  listOrders: function () {
    return { ok: true, orders: strip_(readAll_("Orders")) };
  },

  listLeads: function () {
    return { ok: true, leads: strip_(readAll_("Leads")) };
  },

  listAudit: function (d) {
    var rows = strip_(readAll_("Audit"));
    if (d.entity) rows = rows.filter(function (r) { return r.entity === d.entity; });
    if (d.entityId) rows = rows.filter(function (r) { return String(r.entityId) === String(d.entityId); });
    return { ok: true, audit: rows.slice(-500) };
  },

  /**
   * Update one order with optimistic locking. The caller sends the version it
   * last saw; if someone saved in between, nothing is written and the current
   * record is returned so the dashboard can show the conflict.
   */
  updateOrder: function (d) {
    var row = findRow_("Orders", "orderId", d.orderId);
    if (!row) return { ok: false, error: "Order not found", code: 404 };
    var current = Number(row.version) || 0;
    if (Number(d.expectedVersion) !== current) {
      var c = {}; for (var k in row) if (k !== "_row") c[k] = row[k];
      return { ok: false, conflict: true, error: "This order was changed by someone else. Reload to see the latest version.", code: 409, order: c };
    }
    var ch = d.changes || {};
    var actor = d.actor || "admin";
    if (ch.status !== undefined) {
      if (ORDER_STATUSES.indexOf(ch.status) === -1) return { ok: false, error: "Invalid status", code: 400 };
      if (ch.status !== row.status) { audit_("order", row.orderId, "status", row.status, ch.status, actor); row.status = ch.status; }
    }
    if (ch.paymentStatus !== undefined) {
      if (PAYMENT_STATUSES.indexOf(ch.paymentStatus) === -1) return { ok: false, error: "Invalid payment status", code: 400 };
      if (ch.paymentStatus !== row.paymentStatus) { audit_("order", row.orderId, "paymentStatus", row.paymentStatus, ch.paymentStatus, actor); row.paymentStatus = ch.paymentStatus; }
    }
    if (ch.branchId !== undefined) {
      // The website validates coverage before calling; we record what it sends.
      if (String(ch.branchId) !== String(row.branchId)) {
        audit_("order", row.orderId, "branch", row.branch || row.branchId, ch.branchName || ch.branchId, actor, ch.reason || "");
        row.branchId = ch.branchId;
        row.branch = ch.branchName || ch.branchId;
        row.assignmentMethod = "manual";
        row.assignmentNote = ch.reason || "Reassigned in dashboard";
      }
    }
    if (ch.note) {
      var line = "[" + now_().slice(0, 16).replace("T", " ") + " " + actor + "] " + String(ch.note);
      row.notes = row.notes ? String(row.notes) + "\n" + line : line;
      audit_("order", row.orderId, "note", "", String(ch.note), actor);
    }
    row.version = current + 1;
    row.updatedAt = now_();
    var idx = row._row;
    writeRow_("Orders", idx, row);
    var out = {}; for (var k2 in row) if (k2 !== "_row") out[k2] = row[k2];
    return { ok: true, order: out };
  },

  // Login rate limiting shared across all server instances.
  rateCheck: function (d) {
    var c = CacheService.getScriptCache();
    var n = Number(c.get("rl_" + d.key) || 0);
    return { ok: true, count: n };
  },
  rateFail: function (d) {
    var c = CacheService.getScriptCache();
    var n = Number(c.get("rl_" + d.key) || 0) + 1;
    c.put("rl_" + d.key, String(n), Number(d.windowSeconds) || 900);
    return { ok: true, count: n };
  },
  rateReset: function (d) {
    CacheService.getScriptCache().remove("rl_" + d.key);
    return { ok: true };
  },
};

function conflict_(name) {
  return { ok: false, conflict: true, code: 409, rev: rev_(name), error: "Someone else saved " + name + " since you loaded the page. Reload and try again." };
}

function upsert_(tab, revName, key, d) {
  if (Number(d.expectedRev) !== rev_(revName)) return conflict_(revName);
  var rows = readAll_(tab);
  var byKey = {};
  rows.forEach(function (r) { byKey[String(r[key])] = r; });
  (d.items || []).forEach(function (it) {
    var k = String(it[key]);
    if (!k) return;
    it.updatedAt = now_();
    var r = byKey[k];
    if (r) {
      var changed = TABS[tab].filter(function (c) { return c !== "updatedAt" && it[c] !== undefined && String(cellOut_(r[c])) !== String(cellOut_(it[c])); });
      if (!changed.length) return;
      changed.forEach(function (c) { audit_(revName, k, c, r[c], cellOut_(it[c]), d.actor); });
      for (var c2 in r) if (c2 !== "_row" && it[c2] === undefined) it[c2] = r[c2];
      writeRow_(tab, r._row, it);
    } else {
      audit_(revName, k, "created", "", "", d.actor);
      append_(tab, it);
    }
  });
  return { ok: true, rev: bumpRev_(revName) };
}

function cellOut_(v) {
  if (v === undefined || v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function Utilities_id_() {
  var u = typeof Utilities !== "undefined" && Utilities.getUuid ? Utilities.getUuid() : String(Math.random()).slice(2) + String(Date.now());
  return u.replace(/-/g, "").slice(0, 10).toUpperCase();
}

/**
 * Create or update the customer for an order, matched on the 10-digit phone.
 * Contact details follow the latest order. Order-update consent follows the
 * latest checkout choice. Marketing consent is only ever switched ON here
 * (when ticked); switching it off is an explicit staff/customer action.
 */
function upsertCustomerFromOrder_(o) {
  var phone = String(o.phone || "").replace(/\D/g, "").slice(-10);
  if (phone.length !== 10) return;
  var row = findRow_("Customers", "phone", phone);
  var orderUpd = String(o.orderUpdatesConsent || o.whatsappConsent || "No") === "Yes" ? "Yes" : "No";
  var mkt = String(o.marketingConsent) === "Yes";
  if (!row) {
    append_("Customers", {
      phone: phone, name: o.customer, area: o.area, address: o.address, landmark: o.landmark, pincode: o.pincode,
      preferredBranchId: o.branchId || "", orderUpdatesConsent: orderUpd, marketingConsent: mkt ? "Yes" : "No",
      consentUpdatedAt: now_(), source: "Website order", createdAt: now_(), createdBy: "website", updatedAt: now_(), version: 1,
    });
    return;
  }
  var before = { name: row.name, address: row.address, orderUpdatesConsent: row.orderUpdatesConsent, marketingConsent: row.marketingConsent };
  row.name = o.customer || row.name;
  row.area = o.area || row.area;
  row.address = o.address || row.address;
  row.landmark = o.landmark || row.landmark;
  row.pincode = o.pincode || row.pincode;
  if (!row.preferredBranchId && o.branchId) row.preferredBranchId = o.branchId;
  row.orderUpdatesConsent = orderUpd;
  if (mkt) row.marketingConsent = "Yes";
  if (before.orderUpdatesConsent !== row.orderUpdatesConsent || before.marketingConsent !== row.marketingConsent) row.consentUpdatedAt = now_();
  row.version = (Number(row.version) || 0) + 1;
  row.updatedAt = now_();
  writeRow_("Customers", row._row, row);
  audit_("Customers", phone, "order", "", o.orderId, "website");
}


/**
 * Free email alert for each new order (Gmail notification on your phone).
 * Setup: Project Settings → Script Properties → add ALERT_EMAIL = your Gmail address.
 * Optional: CRM_URL (default https://ab-glow-beauty-shop.vercel.app/admin/orders/).
 * Never blocks or fails an order: any email problem is ignored.
 */
function alertNewOrder_(o) {
  try {
    var props = PropertiesService.getScriptProperties();
    var to = props.getProperty("ALERT_EMAIL");
    if (!to) {
      console.warn("Order alert skipped: ALERT_EMAIL is not set (Project Settings → Script Properties).");
      return { sent: false, reason: "ALERT_EMAIL not set" };
    }
    var crm = props.getProperty("CRM_URL") || "https://ab-glow-beauty-shop.vercel.app/admin/orders/";
    var lines = [];
    try {
      JSON.parse(o.itemsJson || "[]").forEach(function (i) { lines.push("- " + i.name + " x" + i.qty + " = Rs " + i.total); });
    } catch (e) {
      if (o.items) lines.push(String(o.items));
    }
    var body = [
      "New order " + o.orderId,
      "",
      lines.join("\n"),
      "",
      "Total: Rs " + o.total + "  (" + (o.paymentType || "") + ")",
      "Customer: " + (o.customer || "(no name)") + "  ·  " + o.phone,
      "Address: " + (o.address || "(not given — will share on WhatsApp)"),
      o.pincode ? "Pincode: " + o.pincode : "",
      "Branch: " + (o.branch || "To confirm"),
      "",
      "Open in CRM: " + crm + encodeURIComponent(o.orderId),
    ].filter(function (l) { return l !== ""; }).join("\n");
    var subject = "🛒 New order " + o.orderId + " · Rs " + o.total;
    MailApp.sendEmail({ to: to, subject: subject, body: body, htmlBody: orderEmailHtml_(o, crm), name: "AB Glow Orders" });
    console.log("Order alert sent to " + to + ": " + subject + " (emails left today: " + MailApp.getRemainingDailyQuota() + ")");
    return { sent: true, to: to, subject: subject };
  } catch (e) {
    // Never stop an order because of an email problem; just record why.
    console.error("Order alert NOT sent: " + (e && e.message ? e.message : e));
    return { sent: false, reason: String(e && e.message ? e.message : e) };
  }
}

/**
 * Run this once from the Apps Script editor (choose testAlertEmail → ▶ Run).
 * It asks Google for permission to send email (click Allow), then sends a sample order
 * alert in the real format and writes the result in the log below the editor.
 */
function testAlertEmail() {
  var r = alertNewOrder_({
    orderId: "TEST-ALERT",
    itemsJson: JSON.stringify([{ name: "AB Special Cream", qty: 1, total: 499 }]),
    total: 579,
    paymentType: "WhatsApp",
    customer: "Test customer",
    phone: "9000000000",
    address: "Test address\nLocation: https://maps.google.com/?q=17.4849,78.4138",
    branch: "To confirm",
  });
  if (r && r.sent) console.log("✅ Test email sent to " + r.to + ". Check Gmail (and Spam).");
  else console.error("❌ Test email NOT sent: " + (r && r.reason));
  return r;
}


/** Escape customer-typed text before putting it in the email. */
function esc_(v) {
  return String(v === undefined || v === null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Order alert email in the website's look: royal blue header, gold accents, cream background. */
function orderEmailHtml_(o, crm) {
  var ROYAL = "#1A2FA8", NAVY = "#14237E", GOLD = "#C99D2F", CREAM = "#F8F6F0", INK = "#162378", MUTED = "#5C637A";
  var items = [];
  try { items = JSON.parse(o.itemsJson || "[]"); } catch (e) { items = []; }
  var rows = items.map(function (i) {
    return '<tr><td style="padding:8px 0;color:' + INK + ';font-size:15px;">' + esc_(i.name) + ' &times; ' + esc_(i.qty) +
      '</td><td align="right" style="padding:8px 0;color:' + INK + ';font-size:15px;">&#8377;' + esc_(i.total) + '</td></tr>';
  }).join("");
  if (!rows && o.items) rows = '<tr><td colspan="2" style="padding:8px 0;color:' + INK + ';">' + esc_(o.items) + '</td></tr>';
  var fee = function (label, v) {
    return Number(v) ? '<tr><td style="padding:3px 0;color:' + MUTED + ';font-size:13px;">' + label + '</td><td align="right" style="padding:3px 0;color:' + MUTED + ';font-size:13px;">&#8377;' + esc_(v) + '</td></tr>' : "";
  };
  var addr = String(o.address || "");
  var mapMatch = addr.match(/https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/);
  var mapUrl = mapMatch ? mapMatch[0] : "";
  var addrText = addr.replace(/\n?Location:\s*https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/, "").trim();
  var phone = String(o.phone || "").replace(/\D/g, "").slice(-10);
  var btn = function (href, label, bg, fg) {
    return '<a href="' + esc_(href) + '" style="display:inline-block;margin:4px 6px 4px 0;padding:11px 18px;border-radius:999px;background:' + bg +
      ';color:' + fg + ';font-weight:bold;font-size:14px;text-decoration:none;">' + label + '</a>';
  };
  var crmLink = crm + encodeURIComponent(o.orderId);
  return [
    '<!doctype html><html><body style="margin:0;padding:0;background:' + CREAM + ';">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + CREAM + ';font-family:Montserrat,Arial,Helvetica,sans-serif;">',
    '<tr><td align="center" style="padding:20px 12px;">',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6e2d6;">',
    // Header (royal blue band like the website)
    '<tr><td bgcolor="' + ROYAL + '" style="background:' + ROYAL + ';background-image:linear-gradient(135deg,#2747E0,' + ROYAL + ',' + NAVY + ');padding:22px 24px;">',
    '<div style="font-family:Georgia,\'Playfair Display\',serif;font-size:22px;color:#ffffff;">AB Glow<sup style="font-size:10px;color:' + GOLD + ';">&trade;</sup></div>',
    '<div style="font-size:10px;letter-spacing:3px;color:#d6defa;text-transform:uppercase;">and Beauty Cream</div>',
    '<div style="margin-top:16px;font-size:11px;letter-spacing:3px;color:' + GOLD + ';text-transform:uppercase;font-weight:bold;">New order</div>',
    '<div style="margin-top:4px;font-family:Georgia,\'Playfair Display\',serif;font-size:28px;color:#ffffff;">' + esc_(o.orderId) + '</div>',
    '<div style="margin-top:6px;font-size:20px;color:#ffffff;font-weight:bold;">&#8377;' + esc_(o.total) + ' <span style="font-size:13px;font-weight:normal;color:#d6defa;">&middot; ' + esc_(o.paymentType || "") + '</span></div>',
    '</td></tr>',
    // Items
    '<tr><td style="padding:20px 24px 6px;">',
    '<div style="font-size:11px;letter-spacing:2px;color:' + GOLD + ';text-transform:uppercase;font-weight:bold;">Items</div>',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px;border-bottom:1px solid #eeeae0;">' + rows + '</table>',
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px;">',
    fee("Delivery", o.deliveryFee), fee("Cold pack", o.coldPackFee), fee("COD fee", o.codFee),
    '<tr><td style="padding:8px 0 0;color:' + INK + ';font-size:16px;font-weight:bold;">Total</td><td align="right" style="padding:8px 0 0;color:' + INK + ';font-size:16px;font-weight:bold;">&#8377;' + esc_(o.total) + '</td></tr>',
    '</table></td></tr>',
    // Customer
    '<tr><td style="padding:16px 24px 6px;">',
    '<div style="font-size:11px;letter-spacing:2px;color:' + GOLD + ';text-transform:uppercase;font-weight:bold;">Customer</div>',
    '<div style="margin-top:6px;color:' + INK + ';font-size:15px;font-weight:bold;">' + esc_(o.customer || "(no name)") + '</div>',
    '<div style="color:' + INK + ';font-size:15px;">+91 ' + esc_(phone) + '</div>',
    '<div style="margin-top:6px;color:' + MUTED + ';font-size:14px;">' + (addrText ? esc_(addrText).replace(/\n/g, "<br>") : "Address not given (will share on WhatsApp)") + (o.pincode ? " &middot; " + esc_(o.pincode) : "") + '</div>',
    '<div style="margin-top:6px;color:' + MUTED + ';font-size:13px;">Branch: <b style="color:' + INK + ';">' + esc_(o.branch || "To confirm") + '</b></div>',
    '</td></tr>',
    // Buttons
    '<tr><td style="padding:14px 24px 22px;">',
    btn(crmLink, "Open in CRM", GOLD, "#14237E"),
    mapUrl ? btn(mapUrl, "Open map", ROYAL, "#ffffff") : "",
    phone ? btn("https://wa.me/91" + phone, "WhatsApp customer", "#25D366", "#ffffff") : "",
    phone ? btn("tel:+91" + phone, "Call", "#ffffff;border:1px solid #d9d4c5", INK) : "",
    '</td></tr>',
    '<tr><td style="padding:12px 24px;background:' + CREAM + ';color:' + MUTED + ';font-size:11px;">AB Glow and Beauty Cream&trade; &middot; Where glow meets true beauty. &middot; Automatic order alert</td></tr>',
    '</table></td></tr></table></body></html>',
  ].join("");
}


// ══ v3.5 automatic emails (free, run by Google on a timer) ═══════════════════
// SETUP: after pasting, choose installAutomations → ▶ Run once (click Allow).
// It creates: daily summary 9 pm, stuck-order check every 2 hours (9 am–9 pm),
// reorder list 9 am, weekly report Monday 9 am. Emails go to ALERT_EMAIL.
// Low-stock alerts: type a number in the Products tab "stock" column; each order
// lowers it, and you get an email when it falls to 5 or below. Empty = not tracked.

var TZ_ = "Asia/Kolkata";

function installAutomations() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (["dailySummary", "stuckOrders", "reorderList", "weeklyReport"].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("dailySummary").timeBased().everyDays(1).atHour(21).inTimezone(TZ_).create();
  ScriptApp.newTrigger("stuckOrders").timeBased().everyHours(2).create();
  ScriptApp.newTrigger("reorderList").timeBased().everyDays(1).atHour(9).inTimezone(TZ_).create();
  ScriptApp.newTrigger("weeklyReport").timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(9).inTimezone(TZ_).create();
  console.log("✅ Automations installed: daily 9 pm, stuck orders every 2 h, reorder list 9 am, weekly Monday 9 am.");
}

function alertTo_() { return PropertiesService.getScriptProperties().getProperty("ALERT_EMAIL"); }
function site_() { return (PropertiesService.getScriptProperties().getProperty("CRM_URL") || "https://ab-glow-beauty-shop.vercel.app/admin/orders/").replace(/\/admin\/orders\/?$/, ""); }
function ist_(d, f) { return Utilities.formatDate(d, TZ_, f || "yyyy-MM-dd"); }
function orderDate_(o) { var d = new Date(o.createdAt || o.dateTime); return isNaN(d) ? null : d; }
function rs_(n) { return "&#8377;" + Math.round(Number(n) || 0).toLocaleString("en-IN"); }
function liveOrders_() { return readAll_("Orders").filter(function (o) { return o.orderId && o.status !== "Cancelled"; }); }

/** Shared email frame in the website look. */
function frame_(kicker, title, inner) {
  return '<!doctype html><html><body style="margin:0;background:#F8F6F0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F6F0;font-family:Montserrat,Arial,sans-serif;"><tr><td align="center" style="padding:20px 12px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6e2d6;">' +
    '<tr><td bgcolor="#1A2FA8" style="background:#1A2FA8;background-image:linear-gradient(135deg,#2747E0,#1A2FA8,#14237E);padding:22px 24px;">' +
    '<div style="font-family:Georgia,serif;font-size:20px;color:#fff;">AB Glow<sup style="font-size:9px;color:#C99D2F;">&trade;</sup></div>' +
    '<div style="margin-top:14px;font-size:11px;letter-spacing:3px;color:#C99D2F;text-transform:uppercase;font-weight:bold;">' + kicker + '</div>' +
    '<div style="margin-top:4px;font-family:Georgia,serif;font-size:24px;color:#fff;">' + title + '</div></td></tr>' +
    '<tr><td style="padding:18px 24px;color:#162378;font-size:14px;">' + inner + '</td></tr>' +
    '<tr><td style="padding:12px 24px;background:#F8F6F0;color:#5C637A;font-size:11px;">AB Glow and Beauty Cream&trade; &middot; Automatic email &middot; <a style="color:#1A2FA8" href="' + site_() + '/admin">Open CRM</a></td></tr>' +
    '</table></td></tr></table></body></html>';
}
function tiles_(pairs) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + pairs.map(function (p) {
    return '<td style="padding:4px;"><div style="background:#EEF1FB;border-radius:12px;padding:12px;"><div style="font-size:10px;letter-spacing:2px;color:#C99D2F;text-transform:uppercase;font-weight:bold;">' + p[0] + '</div><div style="font-size:20px;font-weight:bold;color:#162378;">' + p[1] + '</div></div></td>';
  }).join("") + '</tr></table>';
}
function list_(rows) {
  if (!rows.length) return '<p style="color:#5C637A;">Nothing here. 👍</p>';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows.map(function (r) {
    return '<tr><td style="padding:8px 0;border-bottom:1px solid #eeeae0;">' + r + '</td></tr>';
  }).join("") + '</table>';
}
function orderLine_(o, extra) {
  return '<a style="color:#1A2FA8;font-weight:bold;text-decoration:none" href="' + site_() + '/admin/orders/' + encodeURIComponent(o.orderId) + '">' + esc_(o.orderId) + '</a> &middot; ' +
    esc_(o.customer || "No name") + ' &middot; ' + rs_(o.total) + ' &middot; <span style="color:#5C637A">' + esc_(o.status) + (extra ? " &middot; " + extra : "") + '</span>';
}
function send_(subject, html) {
  var to = alertTo_();
  if (!to) { console.warn("Skipped (ALERT_EMAIL not set): " + subject); return false; }
  MailApp.sendEmail({ to: to, subject: subject, htmlBody: html, body: subject + " — open the CRM: " + site_() + "/admin", name: "AB Glow CRM" });
  console.log("Sent: " + subject);
  return true;
}

/** 1. Daily summary at 9 pm. */
function dailySummary() {
  var today = ist_(new Date());
  var all = readAll_("Orders").filter(function (o) { return o.orderId; });
  var todays = all.filter(function (o) { var d = orderDate_(o); return d && ist_(d) === today; });
  var live = todays.filter(function (o) { return o.status !== "Cancelled"; });
  var sales = live.reduce(function (a, o) { return a + (Number(o.total) || 0); }, 0);
  var open = all.filter(function (o) { return ["New", "Accepted", "Packed", "Dispatched", "Ready for pickup"].indexOf(o.status) >= 0; });
  var unpaid = all.filter(function (o) { return o.status !== "Cancelled" && (o.paymentStatus || "Unpaid") === "Unpaid" && ["Delivered", "Collected"].indexOf(o.status) >= 0; });
  var html = tiles_([["Orders today", live.length], ["Sales today", rs_(sales)], ["Still open", open.length]]) +
    '<h3 style="font-family:Georgia,serif;color:#162378;">Today&rsquo;s orders</h3>' + list_(live.map(function (o) { return orderLine_(o); })) +
    '<h3 style="font-family:Georgia,serif;color:#162378;">Delivered but not marked paid</h3>' + list_(unpaid.slice(0, 20).map(function (o) { return orderLine_(o, esc_(o.paymentStatus || "Unpaid")); }));
  send_("📊 AB Glow today: " + live.length + " orders · Rs " + Math.round(sales), frame_("Daily summary", ist_(new Date(), "EEE d MMM"), html));
}

/** 2. Orders waiting too long (New for 2+ hours). Each order is reminded once. */
function stuckOrders() {
  var h = Number(ist_(new Date(), "H"));
  if (h < 9 || h > 21) return;
  var props = PropertiesService.getScriptProperties();
  var done = JSON.parse(props.getProperty("STUCK_SENT") || "[]");
  var cutoff = Date.now() - 2 * 3600 * 1000;
  var stuck = readAll_("Orders").filter(function (o) {
    var d = orderDate_(o);
    return o.orderId && o.status === "New" && d && d.getTime() < cutoff && done.indexOf(String(o.orderId)) < 0;
  });
  if (!stuck.length) return;
  send_("⏰ " + stuck.length + " order(s) waiting 2+ hours", frame_("Needs action", stuck.length + " order(s) still New", list_(stuck.map(function (o) {
    var hrs = Math.round((Date.now() - orderDate_(o).getTime()) / 3600000);
    return orderLine_(o, hrs + " h waiting");
  }))));
  done = done.concat(stuck.map(function (o) { return String(o.orderId); })).slice(-300);
  props.setProperty("STUCK_SENT", JSON.stringify(done));
}

/** 3. Customers due a reorder (last delivered order 25–35 days ago, nothing newer). */
function reorderList() {
  var last = {};
  liveOrders_().forEach(function (o) {
    var p = String(o.phone || "").replace(/\D/g, "").slice(-10), d = orderDate_(o);
    if (p.length === 10 && d && (!last[p] || d > last[p].d)) last[p] = { d: d, o: o };
  });
  var tagged = {};
  readAll_("Customers").forEach(function (c) { tagged[String(c.phone)] = String(c.tags || "") + " " + String(c.marketingConsent || ""); });
  var due = Object.keys(last).filter(function (p) {
    var days = (Date.now() - last[p].d.getTime()) / 86400000;
    var st = last[p].o.status;
    return days >= 25 && days < 36 && (st === "Delivered" || st === "Collected") && String(tagged[p] || "").indexOf("Do not disturb") < 0;
  });
  if (!due.length) return;
  send_("🔁 " + due.length + " customer(s) due for a reorder", frame_("Reorder reminders", due.length + " customer(s) to message", list_(due.map(function (p) {
    var o = last[p].o, days = Math.round((Date.now() - last[p].d.getTime()) / 86400000);
    var msg = "Hi " + String(o.customer || "").split(" ")[0] + ", this is AB Glow. It's been about a month since your last cream. Would you like us to send a fresh one?";
    return esc_(o.customer || "No name") + ' &middot; +91 ' + p + ' &middot; <span style="color:#5C637A">' + days + ' days ago</span><br>' +
      '<a style="display:inline-block;margin-top:6px;padding:7px 14px;border-radius:999px;background:#25D366;color:#fff;font-weight:bold;text-decoration:none;font-size:13px;" href="https://wa.me/91' + p + '?text=' + encodeURIComponent(msg) + '">WhatsApp</a>';
  }))));
}

/** 4. Weekly report (last 7 days vs the 7 before). */
function weeklyReport() {
  var now = Date.now(), wk = 7 * 86400000;
  var all = liveOrders_();
  var cur = all.filter(function (o) { var d = orderDate_(o); return d && now - d.getTime() < wk; });
  var prev = all.filter(function (o) { var d = orderDate_(o); return d && now - d.getTime() >= wk && now - d.getTime() < 2 * wk; });
  var sum = function (a) { return a.reduce(function (x, o) { return x + (Number(o.total) || 0); }, 0); };
  var by = function (key) {
    var m = {};
    cur.forEach(function (o) { var k = o[key] || "To confirm"; m[k] = (m[k] || 0) + (Number(o.total) || 0); });
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return esc_(k) + ' &middot; <b>' + rs_(m[k]) + '</b>'; });
  };
  var prod = {};
  cur.forEach(function (o) { try { JSON.parse(o.itemsJson || "[]").forEach(function (i) { prod[i.name] = (prod[i.name] || 0) + (Number(i.qty) || 0); }); } catch (e) {} });
  var firstSeen = {};
  all.forEach(function (o) { var p = String(o.phone), d = orderDate_(o); if (d && (!firstSeen[p] || d < firstSeen[p])) firstSeen[p] = d; });
  var newCust = Object.keys(firstSeen).filter(function (p) { return now - firstSeen[p].getTime() < wk; }).length;
  var s1 = sum(cur), s0 = sum(prev);
  var change = s0 ? Math.round(((s1 - s0) / s0) * 100) + "% vs last week" : "first week of data";
  var html = tiles_([["Sales", rs_(s1)], ["Orders", cur.length], ["New customers", newCust]]) +
    '<p style="color:#5C637A;">' + change + '</p>' +
    '<h3 style="font-family:Georgia,serif;">By branch</h3>' + list_(by("branch")) +
    '<h3 style="font-family:Georgia,serif;">Products sold</h3>' + list_(Object.keys(prod).sort(function (a, b) { return prod[b] - prod[a]; }).map(function (k) { return esc_(k) + ' &middot; <b>' + prod[k] + '</b>'; }));
  send_("📈 AB Glow weekly: Rs " + Math.round(s1) + " · " + cur.length + " orders", frame_("Weekly report", "Last 7 days", html));
}

/** 5. Stock: lower the Products "stock" number on each order; email at 5 or below. */
function reduceStock_(o) {
  try {
    var items = JSON.parse(o.itemsJson || "[]");
    if (!items.length) return;
    var rows = readAll_("Products");
    var low = [];
    items.forEach(function (i) {
      var r = rows.filter(function (x) { return String(x.slug) === String(i.slug) || String(x.name) === String(i.name); })[0];
      if (!r || r.stock === "" || r.stock === undefined || isNaN(Number(r.stock))) return;
      var left = Math.max(0, Number(r.stock) - (Number(i.qty) || 0));
      sheet_("Products").getRange(r._row, headers_(sheet_("Products")).indexOf("stock") + 1, 1, 1).setValues([[left]]);
      if (left <= 5) low.push(esc_(r.name) + ' &middot; <b style="color:' + (left ? "#C99D2F" : "#b91c1c") + '">' + left + ' left</b>');
    });
    if (low.length) send_("📦 Low stock: " + low.length + " product(s)", frame_("Low stock", "Time to restock", list_(low) +
      '<p style="color:#5C637A;font-size:12px;">Update the number in the Sheet → Products → stock after restocking. If it reaches 0, set the product to "Out of stock" in the CRM.</p>'));
  } catch (e) {
    console.error("Stock update skipped: " + (e && e.message ? e.message : e));
  }
}

/** Run any of these by hand to see a sample right now. */
function testDailySummary() { dailySummary(); }
function testWeeklyReport() { weeklyReport(); }
