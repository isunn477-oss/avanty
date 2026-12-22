(() => {
  "use strict";
  const gate = document.getElementById("cms-gate");
  const denied = document.getElementById("cms-denied");
  const accessStatus = document.getElementById("cms-access-status");
  const form = document.getElementById("cms-form");
  const items = document.getElementById("cms-items");
  const listStatus = document.getElementById("cms-list-status");
  const listSearch = document.getElementById("cms-list-search");
  const listMessage = document.getElementById("cms-list-status-message");
  const saveStatus = document.getElementById("cms-save-status");
  const preview = document.getElementById("cms-preview");
  const previewContent = document.getElementById("cms-preview-content");
  const publishButton = document.getElementById("cms-publish");
  const archiveButton = document.getElementById("cms-archive");
  const recordStatus = document.getElementById("cms-record-status");
  if (!gate || !denied || !form || !items) return;

  let role = "reader";
  let currentRecord = null;
  let loadedItems = [];
  let busy = false;

  const field = (id) => document.getElementById(id);
  const readFields = () => ({
    slug: field("cms-slug").value.trim(),
    contentType: field("cms-type").value,
    locale: field("cms-locale").value,
    title: field("cms-title-field").value.trim(),
    summary: field("cms-summary").value.trim(),
    bodyMarkdown: field("cms-body").value,
    changeNote: field("cms-change-note").value.trim(),
  });

  function announce(message, kind = "info", target = saveStatus) {
    target.textContent = message;
    target.dataset.kind = kind;
  }

  async function request(path, options = {}) {
    const response = await fetch(path, {
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
      ...options,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload.detail || payload.title || payload.message || "A operação não foi concluída.";
      const error = new Error(message);
      error.status = response.status;
      error.code = payload.code || "REQUEST_FAILED";
      throw error;
    }
    return payload;
  }

  function setBusy(value) {
    busy = value;
    document.querySelectorAll(".cms-actions button, #cms-refresh, #cms-new").forEach((button) => {
      button.disabled = value;
    });
  }

  function updateRecordStatus(status) {
    currentRecord = currentRecord ? { ...currentRecord, status } : null;
    recordStatus.textContent = (status || "draft").toUpperCase();
    recordStatus.dataset.status = status || "draft";
  }

  function fillForm(record = null) {
    currentRecord = record;
    field("cms-id").value = record?.id || "";
    field("cms-slug").value = record?.slug || "";
    field("cms-type").value = record?.contentType || "essay";
    field("cms-locale").value = record?.locale || "pt-BR";
    field("cms-title-field").value = record?.title || "";
    field("cms-summary").value = record?.summary || "";
    field("cms-body").value = record?.bodyMarkdown || "";
    field("cms-change-note").value = "";
    field("cms-editor-title").textContent = record ? "Editar documento" : "Novo documento";
    updateRecordStatus(record?.status || "draft");
    publishButton.hidden = role !== "admin";
    archiveButton.hidden = role !== "admin";
    announce(record ? "Documento carregado. As alterações serão registradas no histórico." : "Novo rascunho local. Salve para persistir no banco.");
  }

  function renderList() {
    const query = listSearch.value.trim().toLocaleLowerCase();
    const visible = loadedItems.filter((item) =>
      (item.title + " " + item.slug).toLocaleLowerCase().includes(query),
    );
    items.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement("li");
      empty.className = "cms-empty";
      empty.textContent = query ? "Nenhum documento corresponde ao filtro." : "Nenhum documento neste estado editorial.";
      items.append(empty);
      return;
    }

    for (const item of visible) {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cms-item-button";
      button.dataset.id = item.id;
      const title = document.createElement("strong");
      title.textContent = item.title;
      const slug = document.createElement("span");
      slug.textContent = "/" + item.slug + "/";
      const status = document.createElement("small");
      status.textContent = item.status.toUpperCase();
      button.append(title, slug, status);
      button.addEventListener("click", () => loadRecord(item));
      li.append(button);
      items.append(li);
    }
  }

  async function loadItems() {
    listMessage.textContent = "Consultando documentos e permissões…";
    try {
      const status = listStatus.value;
      const payload = await request("/api/v1/content?status=" + encodeURIComponent(status) + "&limit=50");
      loadedItems = Array.isArray(payload.data) ? payload.data : [];
      renderList();
      listMessage.textContent = loadedItems.length + " documento(s) carregado(s).";
    } catch (error) {
      loadedItems = [];
      renderList();
      listMessage.textContent = error.message + " [" + error.code + "]";
    }
  }

  async function loadRecord(item) {
    try {
      const query = new URLSearchParams({ slug: item.slug, status: item.status });
      const payload = await request("/api/v1/content?" + query.toString());
      fillForm(payload.data);
    } catch (error) {
      announce(error.message + " [" + error.code + "]", "error");
    }
  }

  async function saveRecord(status) {
    if (busy) return;
    if (!form.reportValidity()) return;
    const fields = readFields();
    const id = field("cms-id").value;
    const payload = { ...fields, ...(id ? { id } : {}), ...(status ? { status } : {}) };
    setBusy(true);
    announce("Gravando e validando permissões no servidor…");
    try {
      const result = await request("/api/v1/content", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      fillForm(result.data);
      announce(status === "published" ? "Conteúdo publicado." : status === "review" ? "Conteúdo enviado para revisão." : "Rascunho salvo.", "success");
      await loadItems();
    } catch (error) {
      announce(error.message + " [" + error.code + "]", "error");
    } finally {
      setBusy(false);
    }
  }

  function showPreview() {
    const fields = readFields();
    previewContent.replaceChildren();
    const title = document.createElement("h3");
    title.textContent = fields.title || "Documento sem título";
    const summary = document.createElement("p");
    summary.textContent = fields.summary;
    const body = document.createElement("pre");
    body.textContent = fields.bodyMarkdown;
    previewContent.append(title, summary, body);
    preview.hidden = false;
    preview.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  async function initialize() {
    try {
      const session = await request("/api/v1/auth/session");
      if (!session.authenticated) {
        accessStatus.textContent = session.mfaRequired
          ? "Conclua a verificação em duas etapas no portal de acesso."
          : "Entre com uma conta editorial autorizada.";
        denied.hidden = false;
        return;
      }
      role = session.user?.role || "reader";
      if (role !== "editor" && role !== "admin") {
        accessStatus.textContent = "Sua sessão é válida, mas não possui permissão editorial.";
        denied.hidden = false;
        return;
      }
      accessStatus.textContent = "Identidade verificada · função " + role + " · autorização no servidor";
      field("cms-status-dot").dataset.kind = "success";
      gate.hidden = false;
      publishButton.hidden = role !== "admin";
      archiveButton.hidden = role !== "admin";
      fillForm();
      await loadItems();
    } catch (error) {
      accessStatus.textContent = error.message + " [" + error.code + "]";
      denied.hidden = false;
    }
  }

  field("cms-refresh").addEventListener("click", loadItems);
  listStatus.addEventListener("change", loadItems);
  listSearch.addEventListener("input", renderList);
  field("cms-new").addEventListener("click", () => fillForm());
  field("cms-preview-button").addEventListener("click", showPreview);
  field("cms-preview-close").addEventListener("click", () => { preview.hidden = true; });
  field("cms-save-draft").addEventListener("click", () => saveRecord("draft"));
  field("cms-send-review").addEventListener("click", () => saveRecord("review"));
  publishButton.addEventListener("click", () => {
    if (role === "admin" && window.confirm("Publicar este conteúdo? A publicação ficará disponível para visitantes.")) {
      saveRecord("published");
    }
  });
  archiveButton.addEventListener("click", () => {
    if (role === "admin" && window.confirm("Arquivar este conteúdo? Ele deixará de aparecer no acervo público.")) {
      saveRecord("archived");
    }
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  initialize();
})();
