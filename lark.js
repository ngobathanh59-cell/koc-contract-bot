// lark.js - Lark Open API client (tenant access token + helpers)
const DOMAIN = process.env.LARK_DOMAIN || 'https://open.larksuite.com';

let cachedToken = null;
let tokenExpireAt = 0;

async function getTenantToken() {
  if (cachedToken && Date.now() < tokenExpireAt - 60000) return cachedToken;
  const res = await fetch(`${DOMAIN}/open-apis/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: process.env.LARK_APP_ID,
      app_secret: process.env.LARK_APP_SECRET,
    }),
  });
  const data = await res.json();
  if (data.code !== 0) throw new Error(`Lark auth failed: ${data.code} ${data.msg}`);
  cachedToken = data.tenant_access_token;
  tokenExpireAt = Date.now() + data.expire * 1000;
  return cachedToken;
}

async function larkFetch(path, { method = 'GET', body, query, raw = false } = {}) {
  const token = await getTenantToken();
  let url = `${DOMAIN}${path}`;
  if (query) {
    const qs = new URLSearchParams(query).toString();
    url += (url.includes('?') ? '&' : '?') + qs;
  }
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  if (raw) return res;
  const data = await res.json();
  if (data.code !== 0) {
    throw new Error(`Lark API ${method} ${path} failed: ${data.code} ${data.msg}`);
  }
  return data.data;
}

const APP_TOKEN = () => process.env.BASE_APP_TOKEN;
const TABLE_ID = () => process.env.TABLE_ID;

async function getRecord(recordId) {
  const d = await larkFetch(
    `/open-apis/bitable/v1/apps/${APP_TOKEN()}/tables/${TABLE_ID()}/records/${recordId}`,
    { query: { text_field_as_array: 'false' } }
  );
  return d.record;
}

async function updateRecord(recordId, fields) {
  return larkFetch(
    `/open-apis/bitable/v1/apps/${APP_TOKEN()}/tables/${TABLE_ID()}/records/${recordId}`,
    { method: 'PUT', body: { fields } }
  );
}

async function listFields() {
  const d = await larkFetch(
    `/open-apis/bitable/v1/apps/${APP_TOKEN()}/tables/${TABLE_ID()}/fields`,
    { query: { page_size: '100' } }
  );
  return d.items || [];
}

async function updateFieldOptions(fieldId, fieldName, type, options) {
  return larkFetch(
    `/open-apis/bitable/v1/apps/${APP_TOKEN()}/tables/${TABLE_ID()}/fields/${fieldId}`,
    { method: 'PUT', body: { field_name: fieldName, type, property: { options } } }
  );
}

async function listFolderFiles(folderToken) {
  const files = [];
  let pageToken = '';
  do {
    const d = await larkFetch('/open-apis/drive/v1/files', {
      query: { folder_token: folderToken, page_size: '200', ...(pageToken ? { page_token: pageToken } : {}) },
    });
    files.push(...(d.files || []));
    pageToken = d.has_more ? d.next_page_token : '';
  } while (pageToken);
  return files;
}

async function copyFile(fileToken, type, name, destFolderToken) {
  const d = await larkFetch(`/open-apis/drive/v1/files/${fileToken}/copy`, {
    method: 'POST',
    body: { name, type, folder_token: destFolderToken },
  });
  return d.file;
}

async function downloadAttachment(fileToken, fieldId, recordId) {
  const extra = JSON.stringify({
    bitablePerm: {
      tableId: TABLE_ID(),
      attachments: { [fieldId]: { [recordId]: [fileToken] } },
    },
  });
  const d = await larkFetch('/open-apis/drive/v1/medias/batch_get_tmp_download_url', {
    query: { file_tokens: fileToken, extra },
  });
  const url = d.tmp_download_urls && d.tmp_download_urls[0] && d.tmp_download_urls[0].tmp_download_url;
  if (!url) throw new Error('No tmp download url for attachment ' + fileToken);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Attachment download HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function listDocBlocks(documentId) {
  const items = [];
  let pageToken = '';
  do {
    const d = await larkFetch(`/open-apis/docx/v1/documents/${documentId}/blocks`, {
      query: { page_size: '500', document_revision_id: '-1', ...(pageToken ? { page_token: pageToken } : {}) },
    });
    items.push(...(d.items || []));
    pageToken = d.has_more ? d.page_token : '';
  } while (pageToken);
  return items;
}

async function batchUpdateBlocks(documentId, requests) {
  for (let i = 0; i < requests.length; i += 190) {
    await larkFetch(`/open-apis/docx/v1/documents/${documentId}/blocks/batch_update`, {
      method: 'PATCH',
      body: { requests: requests.slice(i, i + 190) },
      query: { document_revision_id: '-1' },
    });
  }
}

async function createChildBlocks(documentId, parentBlockId, children, index) {
  const d = await larkFetch(
    `/open-apis/docx/v1/documents/${documentId}/blocks/${parentBlockId}/children`,
    {
      method: 'POST',
      body: { children, ...(index !== undefined ? { index } : {}) },
      query: { document_revision_id: '-1' },
    }
  );
  return d.children || [];
}

async function uploadDocImage(documentId, imageBlockId, buffer, fileName) {
  const token = await getTenantToken();
  const form = new FormData();
  form.append('file_name', fileName || 'image.jpg');
  form.append('parent_type', 'docx_image');
  form.append('parent_node', imageBlockId);
  form.append('size', String(buffer.length));
  form.append('file', new Blob([buffer]), fileName || 'image.jpg');
  const res = await fetch(`${DOMAIN}/open-apis/drive/v1/medias/upload_all`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = await res.json();
  if (data.code !== 0) throw new Error(`Upload image failed: ${data.code} ${data.msg}`);
  return data.data.file_token;
}

async function setImageBlockToken(documentId, imageBlockId, fileToken) {
  await larkFetch(`/open-apis/docx/v1/documents/${documentId}/blocks/${imageBlockId}`, {
    method: 'PATCH',
    body: { replace_image: { token: fileToken } },
    query: { document_revision_id: '-1' },
  });
}

module.exports = {
  larkFetch,
  getTenantToken,
  getRecord,
  updateRecord,
  listFields,
  updateFieldOptions,
  listFolderFiles,
  copyFile,
  downloadAttachment,
  listDocBlocks,
  batchUpdateBlocks,
  createChildBlocks,
  uploadDocImage,
  setImageBlockToken,
};
