// contract.js — logic tao hop dong: copy template Lark Docs, dien placeholder, chen anh CCCD
const lark = require('./lark');
const fmt = require('./format');

// Ten cot trong Base (co the override bang env FIELD_*)
const F = {
  ID_KOC: process.env.FIELD_ID_KOC || 'ID KOC',
  TEMPLATE: process.env.FIELD_TEMPLATE || 'Template',
  HO_TEN: process.env.FIELD_HO_TEN || 'Họ và Tên Bên B',
  DIA_CHI: process.env.FIELD_DIA_CHI || 'Địa chỉ Bên B',
  MST: process.env.FIELD_MST || 'MST Bên B',
  THUONG_HIEU: process.env.FIELD_THUONG_HIEU || 'Thương hiệu',
  NGAY_AIR: process.env.FIELD_NGAY_AIR || 'Ngày dự kiến air',
  HH_TU_NHIEN: process.env.FIELD_HH_TU_NHIEN || '% Hoa hồng tự nhiên',
  HH_ADS: process.env.FIELD_HH_ADS || '% Hoa hồng chạy ads',
  CHI_PHI: process.env.FIELD_CHI_PHI || 'Chi phí',
  SO_LUONG_CLIP: process.env.FIELD_SO_LUONG_CLIP || 'Số lượng clip',
  THANH_TIEN: process.env.FIELD_THANH_TIEN || 'Thành tiền',
  PCT_TNCN: process.env.FIELD_PCT_TNCN || '% thuế TNCN',
  THUE_TNCN: process.env.FIELD_THUE_TNCN || 'Thuế TNCN',
  TONG_SAU_THUE: process.env.FIELD_TONG_SAU_THUE || 'Tổng giá trị sau thuế',
  SDT: process.env.FIELD_SDT || 'SDT Bên B',
  CCCD: process.env.FIELD_CCCD || 'CCCD Bên B',
  CCCD_NGAY_CAP: process.env.FIELD_CCCD_NGAY_CAP || 'CCCD Ngày Cấp',
  CCCD_NOI_CAP: process.env.FIELD_CCCD_NOI_CAP || 'CCCD Nơi Cấp',
  GMAIL: process.env.FIELD_GMAIL || 'Gmail Bên B',
  STK: process.env.FIELD_STK || 'STK bên B',
  CCCD_TRUOC: process.env.FIELD_CCCD_TRUOC || 'Mặt trước CCCD',
  CCCD_SAU: process.env.FIELD_CCCD_SAU || 'Mặt sau CCCD',
  // Cot output moi (thuoc quyen MKT)
  KET_QUA: process.env.FIELD_KET_QUA || 'Kết quả (MKT)',
  TRANG_THAI: process.env.FIELD_TRANG_THAI || 'Trạng thái (MKT)',
};

function plain(v) {
  // chuyen field value bat ky ve string
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(plain).join(', ');
  if (typeof v === 'object') {
    if ('text' in v) return String(v.text ?? '');
    if ('name' in v) return String(v.name ?? '');
    if ('value' in v) return plain(v.value);
  }
  return String(v);
}

function buildReplacements(fields) {
  const now = fmt.nowVN();
  const tongSauThue = Number(fields[F.TONG_SAU_THUE]) || 0;
  const map = {
    '{NGAY_HOP_DONG}': fmt.formatDateVN(now),
    '{HO_TEN}': plain(fields[F.HO_TEN]),
    '{DIA_CHI}': plain(fields[F.DIA_CHI]),
    '{MST}': plain(fields[F.MST]),
    '{SDT}': plain(fields[F.SDT]),
    '{GMAIL}': plain(fields[F.GMAIL]),
    '{CCCD}': plain(fields[F.CCCD]),
    '{CCCD_NGAY_CAP}': fmt.formatDateSlash(fields[F.CCCD_NGAY_CAP]) || plain(fields[F.CCCD_NGAY_CAP]),
    '{CCCD_NOI_CAP}': plain(fields[F.CCCD_NOI_CAP]),
    '{STK}': plain(fields[F.STK]),
    '{THUONG_HIEU}': plain(fields[F.THUONG_HIEU]),
    '{NGAY_DU_KIEN_AIR}': fmt.formatDateSlash(fields[F.NGAY_AIR]) || plain(fields[F.NGAY_AIR]),
    '{ID_KOC}': plain(fields[F.ID_KOC]),
    '{SO_LUONG_CLIP}': plain(fields[F.SO_LUONG_CLIP]) || '1',
    '{CHI_PHI}': fmt.formatNumber(fields[F.CHI_PHI]),
    '{THANH_TIEN}': fmt.formatNumber(fields[F.THANH_TIEN]),
    '{THUE_TNCN}': fmt.formatNumber(fields[F.THUE_TNCN]),
    '{TONG_SAU_THUE}': fmt.formatNumber(fields[F.TONG_SAU_THUE]),
    '{BANG_CHU}': fmt.numberToVietnameseWords(tongSauThue),
  };
  // Placeholder % — xu ly ca 2 kieu "{X}%" va "{X}" de output luon co dung 1 dau %
  const pctPairs = [
    ['HOA_HONG_TU_NHIEN', fields[F.HH_TU_NHIEN]],
    ['HOA_HONG_CHAY_ADS', fields[F.HH_ADS]],
    ['PHAN_TRAM_THUE_TNCN', fields[F.PCT_TNCN]],
  ];
  const ordered = [];
  for (const [key, val] of pctPairs) {
    const pv = fmt.formatPercent(val);
    ordered.push([`{${key}}%`, pv]); // "{X}%" -> "5%"
    ordered.push([`{${key}}`, pv]);  // "{X}"  -> "5%"
  }
  for (const [k, v] of Object.entries(map)) ordered.push([k, v]);
  return ordered; // mang [placeholder, value] — thay theo thu tu (dai truoc, ngan sau)
}

function blockTextInfo(block) {
  // tra ve {container, elements} cho cac block co text
  const containers = [
    'text', 'heading1', 'heading2', 'heading3', 'heading4', 'heading5',
    'heading6', 'heading7', 'heading8', 'heading9', 'bullet', 'ordered',
    'quote', 'todo', 'callout',
  ];
  for (const c of containers) {
    if (block[c] && Array.isArray(block[c].elements)) return { container: c, node: block[c] };
  }
  return null;
}

function applyReplacementsToBlock(block, replacements) {
  const info = blockTextInfo(block);
  if (!info) return null;
  const { container, node } = info;
  const fullText = node.elements.map((e) => e.text_run?.content ?? '').join('');
  if (!fullText.includes('{')) return null;
  let changed = false;

  // 1) thay trong tung run (placeholder nam tron trong 1 run)
  const newElements = node.elements.map((e) => {
    if (!e.text_run) return e;
    let content = e.text_run.content;
    for (const [ph, val] of replacements) {
      if (content.includes(ph)) {
        content = content.split(ph).join(val);
        changed = true;
      }
    }
    return { ...e, text_run: { ...e.text_run, content } };
  });

  // 2) neu van con placeholder bi cat ngang qua nhieu run -> gop text, giu style run dau
  let mergedText = newElements.map((e) => e.text_run?.content ?? '').join('');
  let spansRuns = false;
  for (const [ph] of replacements) {
    if (mergedText.includes(ph)) { spansRuns = true; break; }
  }
  let finalElements = newElements;
  if (spansRuns) {
    for (const [ph, val] of replacements) mergedText = mergedText.split(ph).join(val);
    const style = newElements.find((e) => e.text_run)?.text_run?.text_element_style || {};
    finalElements = [{ text_run: { content: mergedText, text_element_style: style } }];
    changed = true;
  }
  if (!changed) return null;
  return {
    block_id: block.block_id,
    update_text_elements: { elements: finalElements },
  };
}

async function replacePlaceholdersInDoc(documentId, replacements) {
  const blocks = await lark.listDocBlocks(documentId);
  const requests = [];
  for (const b of blocks) {
    const req = applyReplacementsToBlock(b, replacements);
    if (req) requests.push(req);
  }
  if (requests.length) await lark.batchUpdateBlocks(documentId, requests);
  return { blocks, updated: requests.length };
}

async function insertCccdImages(documentId, blocks, fields, fieldIdByName, recordId) {
  // tim block "Mặt trước CCCD" / "Mặt sau CCCD", chen anh ngay sau
  const jobs = [
    { label: 'Mặt trước CCCD', field: F.CCCD_TRUOC },
    { label: 'Mặt sau CCCD', field: F.CCCD_SAU },
  ];
  // fresh block list de co thu tu chinh xac (sau khi batch update, block_id khong doi)
  const rootChildrenOwner = blocks.find((b) => b.block_type === 1); // page block
  if (!rootChildrenOwner) return;
  const pageId = rootChildrenOwner.block_id;
  const pageChildren = rootChildrenOwner.children || [];

  for (const job of jobs) {
    const att = fields[job.field];
    const fileToken = Array.isArray(att) && att[0]?.file_token ? att[0].file_token : null;
    if (!fileToken) continue;
    // vi tri: sau block co text dung bang label
    let index;
    for (let i = 0; i < pageChildren.length; i++) {
      const blk = blocks.find((b) => b.block_id === pageChildren[i]);
      if (!blk) continue;
      const info = blk && blockTextInfo(blk);
      const txt = info ? info.node.elements.map((e) => e.text_run?.content ?? '').join('').trim() : '';
      if (txt === job.label) { index = i + 1; }
    }
    const fieldId = fieldIdByName[job.field];
    let buffer;
    try {
      buffer = await lark.downloadAttachment(fileToken, fieldId, recordId);
    } catch (e) {
      console.error(`Khong tai duoc anh "${job.field}": ${e.message}`);
      continue;
    }
    const created = await lark.createChildBlocks(
      documentId, pageId,
      [{ block_type: 27, image: {} }],
      index // undefined -> append cuoi
    );
    const imgBlockId = created[0]?.block_id;
    if (!imgBlockId) continue;
    const name = (Array.isArray(att) && att[0]?.name) || 'cccd.jpg';
    const imgToken = await lark.uploadDocImage(documentId, imgBlockId, buffer, name);
    await lark.setImageBlockToken(documentId, imgBlockId, imgToken);
  }
}

async function generateContract(recordId) {
  const record = await lark.getRecord(recordId);
  const fields = record.fields || {};

  const templateName = plain(fields[F.TEMPLATE]);
  if (!templateName) throw new Error(`Chưa chọn Template cho record ${recordId}`);
  const idKoc = plain(fields[F.ID_KOC]) || 'contract';

  // tim file template trong folder mau
  const folder = process.env.TEMPLATE_FOLDER_TOKEN;
  if (!folder) throw new Error('Thiếu TEMPLATE_FOLDER_TOKEN');
  const files = await lark.listFolderFiles(folder);
  const tmpl = files.find(
    (f) => f.type === 'docx' && (f.name === templateName || f.name.replace(/\.docx$/i, '') === templateName)
  );
  if (!tmpl) throw new Error(`Không tìm thấy file mẫu "${templateName}" trong folder mẫu`);

  // copy template -> hop dong moi
  const outFolder = process.env.OUTPUT_FOLDER_TOKEN || folder;
  const docName = `${idKoc} ${fmt.formatDateDash(fmt.nowVN())}`;
  const newFile = await lark.copyFile(tmpl.token, 'docx', docName, outFolder);
  const documentId = newFile.token;

  // dien placeholder
  const replacements = buildReplacements(fields);
  const { blocks } = await replacePlaceholdersInDoc(documentId, replacements);

  // chen anh CCCD
  const fieldMeta = await lark.listFields();
  const fieldIdByName = Object.fromEntries(fieldMeta.map((f) => [f.field_name, f.field_id]));
  try {
    await insertCccdImages(documentId, blocks, fields, fieldIdByName, recordId);
  } catch (e) {
    console.error('Chen anh CCCD loi (bo qua):', e.message);
  }

  const url = newFile.url || `${(process.env.LARK_TENANT_URL || 'https://chenglovehair.sg.larksuite.com')}/docx/${documentId}`;
  return { url, docName, documentId };
}

async function syncTemplates() {
  const folder = process.env.TEMPLATE_FOLDER_TOKEN;
  if (!folder) throw new Error('Thiếu TEMPLATE_FOLDER_TOKEN');
  const files = (await lark.listFolderFiles(folder)).filter((f) => f.type === 'docx');
  const names = files.map((f) => f.name.replace(/\.docx$/i, ''));

  const fieldsMeta = await lark.listFields();
  const tf = fieldsMeta.find((f) => f.field_name === F.TEMPLATE);
  if (!tf) throw new Error(`Không tìm thấy cột "${F.TEMPLATE}"`);
  const existing = tf.property?.options || [];
  const existingNames = new Set(existing.map((o) => o.name));
  const toAdd = names.filter((n) => !existingNames.has(n));
  if (toAdd.length) {
    const options = [...existing, ...toAdd.map((n) => ({ name: n }))];
    await lark.updateFieldOptions(tf.field_id, tf.field_name, tf.type, options);
  }
  return { templates: names, added: toAdd };
}

module.exports = { generateContract, syncTemplates, F, plain };
