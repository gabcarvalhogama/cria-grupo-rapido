const CONFIG_KEY = 'evolutionConfig';
const FORM_KEY = 'evolutionForm';

function showStatus(elId, message, type) {
  const el = document.getElementById(elId);
  el.textContent = message;
  el.className = `status ${type}`;
}

function sanitizeNumber(num) {
  return num.replace(/\D/g, '');
}

async function loadStorage(key) {
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (data) => resolve(data[key] || {}));
  });
}

async function saveStorage(key, value) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, resolve);
  });
}

async function patchConfig(patch) {
  const existing = await loadStorage(CONFIG_KEY);
  await saveStorage(CONFIG_KEY, { ...existing, ...patch });
}

// --- Tabs ---
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// --- Auto-save: nome do grupo, número 1, número 2 ---
function saveFormFields() {
  const groupName = document.getElementById('groupName').value.trim();
  const number1 = document.getElementById('number1').value.trim();
  const number2 = document.getElementById('number2').value.trim();
  saveStorage(FORM_KEY, { groupName, number1, number2 });
}

['groupName', 'number1', 'number2'].forEach((id) => {
  document.getElementById(id).addEventListener('input', saveFormFields);
});

// --- Auto-save: URL da imagem (persiste separado do botão salvar) ---
document.getElementById('imageUrl').addEventListener('input', () => {
  patchConfig({ imageUrl: document.getElementById('imageUrl').value.trim() });
});

// --- Números extras dinâmicos ---
let extraCount = 0;

document.getElementById('btnAddNumber').addEventListener('click', () => {
  extraCount++;
  const index = extraCount;
  const row = document.createElement('div');
  row.className = 'extra-number-row';
  row.dataset.index = index;

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = `5511${String(index).padStart(9, '0')}`;
  input.setAttribute('aria-label', `Número extra ${index}`);

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn-remove';
  removeBtn.title = 'Remover';
  removeBtn.innerHTML = '&times;';
  removeBtn.addEventListener('click', () => row.remove());

  row.appendChild(input);
  row.appendChild(removeBtn);
  document.getElementById('extraNumbers').appendChild(row);
  input.focus();
});

// --- Salvar configurações ---
document.getElementById('btnSalvar').addEventListener('click', async () => {
  const baseUrl = document.getElementById('baseUrl').value.trim().replace(/\/$/, '');
  const instance = document.getElementById('instance').value.trim();
  const apikey = document.getElementById('apikey').value.trim();

  if (!baseUrl || !instance || !apikey) {
    showStatus('statusConfig', 'Preencha todos os campos de configuração.', 'error');
    return;
  }

  const imageUrl = document.getElementById('imageUrl').value.trim();
  await saveStorage(CONFIG_KEY, { baseUrl, instance, apikey, imageUrl });
  showStatus('statusConfig', 'Configurações salvas com sucesso!', 'success');
});

// --- Criar grupo ---
document.getElementById('btnCriar').addEventListener('click', async () => {
  const groupName = document.getElementById('groupName').value.trim();
  const number1 = sanitizeNumber(document.getElementById('number1').value);
  const number2 = sanitizeNumber(document.getElementById('number2').value);

  if (!groupName) {
    showStatus('status', 'Informe o nome do grupo.', 'error');
    return;
  }
  if (!number1 || !number2) {
    showStatus('status', 'Informe os números 1 e 2.', 'error');
    return;
  }

  const config = await loadStorage(CONFIG_KEY);
  if (!config.baseUrl || !config.instance || !config.apikey) {
    showStatus('status', 'Configure a URL, instância e API Key na aba "Configurar".', 'error');
    return;
  }

  const participants = [number1, number2];
  document.querySelectorAll('#extraNumbers .extra-number-row input').forEach((input) => {
    const n = sanitizeNumber(input.value);
    if (n) participants.push(n);
  });

  const btn = document.getElementById('btnCriar');
  btn.disabled = true;
  showStatus('status', 'Criando grupo...', 'loading');

  try {
    const response = await fetch(`${config.baseUrl}/group/create/${config.instance}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': config.apikey },
      body: JSON.stringify({ subject: groupName, participants }),
    });

    const data = await response.json();

    if (!response.ok) {
      const errMsg = data?.message || data?.error || `Erro ${response.status}`;
      showStatus('status', `Falha: ${errMsg}`, 'error');
      return;
    }

    const groupJid = data?.groupJid || data?.id || '';

    if (groupJid && config.imageUrl) {
      showStatus('status', 'Grupo criado! Aplicando imagem...', 'loading');
      try {
        await fetch(
          `${config.baseUrl}/group/updateGroupPicture/${config.instance}?groupJid=${encodeURIComponent(groupJid)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': config.apikey },
            body: JSON.stringify({ image: config.imageUrl }),
          }
        );
      } catch (_) {}
    }

    const idLine = groupJid ? `\nID: ${groupJid}` : '';
    const imgLine = config.imageUrl && groupJid ? '\nImagem aplicada.' : '';
    showStatus('status', `Grupo criado com sucesso!${idLine}${imgLine}`, 'success');

    document.getElementById('extraNumbers').innerHTML = '';
    extraCount = 0;
  } catch (err) {
    showStatus('status', `Erro de conexão: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

// --- Carregar dados salvos na inicialização ---
(async () => {
  const [config, form] = await Promise.all([
    loadStorage(CONFIG_KEY),
    loadStorage(FORM_KEY),
  ]);

  if (config.baseUrl) document.getElementById('baseUrl').value = config.baseUrl;
  if (config.instance) document.getElementById('instance').value = config.instance;
  if (config.apikey) document.getElementById('apikey').value = config.apikey;
  if (config.imageUrl) document.getElementById('imageUrl').value = config.imageUrl;

  if (form.groupName) document.getElementById('groupName').value = form.groupName;
  if (form.number1) document.getElementById('number1').value = form.number1;
  if (form.number2) document.getElementById('number2').value = form.number2;
})();
