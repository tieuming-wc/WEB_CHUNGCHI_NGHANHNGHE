// Hồ sơ tay nghề: xem chứng nhận theo khóa hoặc chứng chỉ do đơn vị cấp xác nhận.
import { initLayout } from '../components/layout.js';
import { COURSES, allLessons } from '../data/courses.js';
import { getCredentials, REG_STATUS } from '../services/certs.js';
import { $, esc } from '../utils/dom.js';
import { formatDate } from '../utils/format.js';
import { pageUrl, assetUrl, currentRelative } from '../utils/paths.js';

const skill = $('#main').dataset.kind === 'skill';
const session = await initLayout({ active: skill ? 'certificate' : 'completion', title: skill ? 'Chứng chỉ tay nghề' : 'Chứng nhận khóa học' });
const root = $('#credential-content');
const link = (page, label, primary = false, params) =>
  `<a class="btn ${primary ? 'btn-primary' : 'btn-ghost'}" href="${pageUrl(page, params)}">${esc(label)}</a>`;
const login = () => link('login', 'Đăng nhập xem hồ sơ', true, { next: currentRelative() });
const meta = (label, value) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;

function paper({ sample, state, title, owner, detail, fields }) {
  const type = skill ? 'skill' : 'course';
  // Ảnh mẫu đã có tên và trạng thái. Hồ sơ cá nhân dùng viền ảnh với dữ liệu thật ở giữa.
  return `<article class="credential-paper" aria-label="${esc(title)}">
    ${sample ? `<img class="credential-sample" src="${assetUrl('credential-' + type + '.webp')}" alt="">` : ''}
    <div class="${sample ? 'sr-only' : 'credential-frame'}">
      <h2 class="sr-only">${esc(title)}</h2>
      <p class="paper-recipient-label">${skill ? 'Người được cấp chứng chỉ' : 'Trao cho học viên'}</p>
      <p class="owner">${esc(owner)}</p>
      <p class="detail">${esc(detail)}</p>
      <dl class="credential-meta">${fields.join('')}</dl>
      ${sample ? '' : `<img class="paper-mark" src="${assetUrl('credential-mark-' + type + '.svg')}" alt="">`}
      <p class="credential-state">${esc(state)}</p>
    </div></article>`;
}

function panel(title, items, actions) {
  return `<aside class="credential-panel"><h2>${esc(title)}</h2><ul>${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
    <div class="credential-actions">${actions.join('')}</div></aside>`;
}

function picker(label, items, selected) {
  if (items.length < 2) return '';
  return `<div class="field credential-picker"><label for="credential-pick">${esc(label)}</label><select id="credential-pick">
    ${items.map((item, i) => `<option value="${i}" ${i === selected ? 'selected' : ''}>${esc(item)}</option>`).join('')}</select></div>`;
}

function courseView(data, index) {
  const record = data.courses[index];
  const { course, complete } = record;
  const sheet = paper({ sample: !complete && course.id === 'may-tre-cap3',
    state: complete ? 'Đã hoàn thành' : 'Mẫu minh họa · Chưa cấp',
    title: 'Chứng nhận hoàn thành khóa học', owner: complete ? session.profile.name : 'Nguyễn Minh An',
    detail: course.title, fields: [meta('Phạm vi', 'Trên Bàn Tay Vàng'), meta('Ngày hoàn thành', complete ? formatDate(record.issuedAt) : 'Chưa cấp')] });
  const actions = !session ? [login()] : [complete ? link('seller-product-form', 'Đăng bán sản phẩm', true) :
    link('course-detail', record.done ? 'Tiếp tục học' : 'Vào khóa học', true, { id: course.id })];
  actions.push(link('skill-certificate', 'Xem chứng chỉ tay nghề'));
  const aside = panel('Quyền từ chứng nhận', ['Đăng bán sản phẩm thủ công trên chợ sau khi hoàn thành khóa học.',
    'Đăng sản phẩm đấu giá yêu cầu chứng chỉ tay nghề đã xác minh.'], actions);
  const rows = data.courses.map(({ course: c, done, total, complete: earned }) => `<div class="course-row"><div><strong>${esc(c.title)}</strong>
    <p class="muted small">${!session ? `${total} bài học` : earned ? 'Đã có chứng nhận' : `${done}/${total} bài hoàn thành`}</p>
    ${session ? `<progress value="${done}" max="${total}" aria-label="Tiến độ ${esc(c.title)}"></progress>` : ''}</div>
    ${link('course-detail', done && !earned ? 'Tiếp tục học' : 'Xem khóa học', false, { id: c.id })}</div>`).join('');
  return picker('Chọn khóa học', data.courses.map(c => c.course.title), index) +
    `<div class="credential-grid">${sheet}${aside}</div><section class="credential-bottom"><h2>Khóa học và tiến độ</h2>
    <p class="muted">Hoàn thành toàn bộ bài học và đạt bài thực hành cuối khóa để nhận chứng nhận.</p>${rows}</section>`;
}

function skillView(data, index) {
  const record = data.skills[index];
  const valid = record?.status === 'valid';
  const sheet = paper({ sample: !record,
    state: record ? (valid ? 'Đã xác minh' : 'Đã hết hiệu lực') : 'Mẫu minh họa · Chưa cấp',
    title: 'Chứng chỉ tay nghề', owner: record?.holderName || 'Trần Thanh Hà',
    detail: record ? `${record.craft} · ${record.level}` : 'Gốm mỹ nghệ · Bậc tay nghề minh họa',
    fields: [meta('Phạm vi', 'Toàn quốc'), meta('Đơn vị cấp', record?.issuer || 'Theo chứng chỉ gốc'),
      ...(record ? [meta('Số chứng chỉ', record.serial), meta('Ngày cấp', formatDate(record.issuedAt))] : [])] });
  const actions = !session ? [login()] : [valid ? link('seller-product-form', 'Đăng bán sản phẩm', true) : link('certificate-register', 'Đăng ký đánh giá', true)];
  actions.push(link('certificate-lookup', 'Tra cứu mã', false, record ? { code: record.code } : undefined));
  const aside = panel('Quyền của chuyên gia', ['Đăng bán sản phẩm trên chợ.',
    valid ? 'Đã đủ điều kiện đăng sản phẩm đấu giá khi tính năng mở.' : 'Chứng chỉ còn hiệu lực mở quyền đăng sản phẩm đấu giá khi tính năng ra mắt.'], actions);
  const regs = data.registrations.filter(r => r.kind === 'skill').sort((a, b) => b.createdAt - a.createdAt);
  const history = session ? `<section class="credential-bottom"><h2>Hồ sơ đánh giá của tôi</h2>
    ${regs.length ? regs.map(r => `<div class="course-row"><div><strong>${esc(r.craft)}</strong><p class="small muted">${esc(r.code)} · ${formatDate(r.createdAt)}</p></div>
      <span>${esc(REG_STATUS[r.status] || r.status)}</span></div>`).join('') : '<p class="muted">Bạn chưa gửi hồ sơ đánh giá tay nghề.</p>'}
    ${valid ? link('certificate-register', 'Đăng ký đánh giá nghề khác') : ''}</section>` : '';
  return picker('Chọn chứng chỉ', data.skills.map(r => `${r.craft} · ${r.level} · ${r.code}`), index) +
    `<div class="credential-grid">${sheet}${aside}</div>${history}`;
}

async function load() {
  root.setAttribute('aria-busy', 'true');
  try {
    const data = session?.profile ? await getCredentials(session.user.uid) : {
      courses: COURSES.map(course => ({ course, total: allLessons(course).length, done: 0, complete: false })), skills: [], registrations: [] };
    let selected = Math.max(0, skill ? data.skills.findIndex(c => c.status === 'valid') : data.courses.findIndex(c => c.complete));
    const render = () => {
      root.innerHTML = skill ? skillView(data, selected) : courseView(data, selected);
      const select = $('#credential-pick');
      if (select) select.onchange = () => { selected = Number(select.value); render(); $('#credential-pick').focus(); };
    };
    render();
  } catch (error) {
    console.error(error);
    root.innerHTML = '<p class="alert alert-error" role="alert">Chưa tải được hồ sơ tay nghề.</p><button class="btn btn-ghost" id="retry">Thử lại</button>';
    $('#retry').onclick = load;
  } finally { root.setAttribute('aria-busy', 'false'); }
}
await load();
