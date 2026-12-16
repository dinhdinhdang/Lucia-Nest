// Dữ liệu mẫu. Ở giai đoạn có Admin, phần này sẽ lấy từ cơ sở dữ liệu qua API.
const COLORS = {
  'Hồng kẹo': '#ff5c93', 'Vàng bơ': '#ffd43b', 'Cam san hô': '#ff7a59', 'Xanh biển': '#3a86ff',
  'Tím lilac': '#b48cff', 'Trắng kem': '#f4ece0', 'Đen': '#2a2429', 'Đỏ cherry': '#e5383b',
  'Xanh bơ': '#8fd14f', 'Be': '#d9b99b', 'Xanh mint': '#5fd3b5'
};

const CATS = [
  { slug: 'tote', name: 'Túi tote', shape: 'tote', color: '#ff7a59' },
  { slug: 'deo-vai', name: 'Túi đeo vai', shape: 'shoulder', color: '#b48cff' },
  { slug: 'xach-tay', name: 'Túi xách tay', shape: 'handbag', color: '#ff5c93' },
  { slug: 'deo-cheo', name: 'Túi đeo chéo', shape: 'crossbody', color: '#3a86ff' },
  { slug: 'clutch', name: 'Clutch dự tiệc', shape: 'clutch', color: '#e5383b' },
  { slug: 'balo', name: 'Balo mini', shape: 'backpack', color: '#8fd14f' },
  { slug: 'vi', name: 'Ví cầm tay', shape: 'wallet', color: '#ffd43b' }
];

// Thương hiệu mẫu. Ở giai đoạn Admin, bạn tự thêm, sửa thương hiệu và logo.
const BRANDS = ['Lucia Nest', 'Mira', 'Coco Lane', 'Hanna Studio'];
const BRAND_COLOR = { 'Lucia Nest': '#ff6f4e', 'Mira': '#b48cff', 'Coco Lane': '#d9b99b', 'Hanna Studio': '#3a86ff' };
const MATERIALS = ['Da PU', 'Da tổng hợp vân saffiano', 'Vải canvas', 'Nylon chống nước'];
const SIZE_ADJ = { 'Mini': -80000, 'Vừa': 0, 'Lớn': 120000, 'Một size': 0 };

// [id, tên, danh mục, thương hiệu, chất liệu, giá, giá gốc (0 = không giảm), màu, size, đã bán, số ngày từ lúc lên kệ, điểm, số đánh giá, flash sale]
const RAW = [
  ['t1', 'Túi tote Sunny Day', 'tote', 0, 2, 590000, 0, ['Vàng bơ', 'Cam san hô', 'Trắng kem'], ['Vừa', 'Lớn'], 820, 5, 4.8, 126, 0],
  ['t2', 'Túi tote Weekend Market', 'tote', 1, 0, 890000, 1190000, ['Hồng kẹo', 'Be', 'Đen'], ['Vừa', 'Lớn'], 410, 40, 4.7, 88, 1],
  ['t3', 'Túi tote Nylon City', 'tote', 0, 3, 650000, 0, ['Xanh biển', 'Đen', 'Xanh mint'], ['Lớn'], 260, 12, 4.6, 41, 0],
  ['v1', 'Túi đeo vai Cloud Hobo', 'deo-vai', 1, 0, 990000, 0, ['Tím lilac', 'Trắng kem', 'Hồng kẹo'], ['Mini', 'Vừa'], 690, 3, 4.9, 203, 0],
  ['v2', 'Túi đeo vai Moon Bag', 'deo-vai', 1, 1, 1150000, 1450000, ['Be', 'Đen', 'Đỏ cherry'], ['Vừa'], 350, 70, 4.7, 64, 1],
  ['v3', 'Túi đeo vai Peachy', 'deo-vai', 0, 0, 720000, 0, ['Cam san hô', 'Vàng bơ'], ['Mini', 'Vừa'], 150, 8, 4.5, 22, 0],
  ['x1', 'Túi xách tay Candy Box', 'xach-tay', 1, 1, 1290000, 0, ['Hồng kẹo', 'Xanh mint', 'Vàng bơ'], ['Mini', 'Vừa', 'Lớn'], 980, 2, 4.9, 312, 0],
  ['x2', 'Túi xách tay Lady Grace', 'xach-tay', 1, 1, 1490000, 1890000, ['Đen', 'Be', 'Đỏ cherry'], ['Vừa', 'Lớn'], 540, 55, 4.8, 97, 1],
  ['x3', 'Túi xách tay Lemonade', 'xach-tay', 0, 0, 850000, 0, ['Vàng bơ', 'Trắng kem'], ['Mini', 'Vừa'], 220, 15, 4.6, 35, 0],
  ['c1', 'Túi đeo chéo Mini Pop', 'deo-cheo', 0, 0, 490000, 0, ['Hồng kẹo', 'Xanh biển', 'Vàng bơ', 'Xanh bơ'], ['Mini'], 1250, 20, 4.8, 410, 0],
  ['c2', 'Túi đeo chéo Saddle Sweet', 'deo-cheo', 1, 1, 790000, 990000, ['Cam san hô', 'Be', 'Đen'], ['Mini', 'Vừa'], 610, 60, 4.7, 150, 1],
  ['c3', 'Túi đeo chéo Phone Pouch', 'deo-cheo', 0, 3, 390000, 0, ['Tím lilac', 'Xanh mint', 'Đen'], ['Mini'], 900, 4, 4.6, 180, 0],
  ['p1', 'Clutch Starlight', 'clutch', 2, 1, 690000, 0, ['Đỏ cherry', 'Đen', 'Hồng kẹo'], ['Một size'], 300, 6, 4.8, 58, 0],
  ['p2', 'Clutch Pearl Night', 'clutch', 2, 0, 750000, 950000, ['Trắng kem', 'Tím lilac'], ['Một size'], 180, 45, 4.7, 29, 0],
  ['b1', 'Balo mini Jelly', 'balo', 0, 3, 690000, 0, ['Xanh bơ', 'Hồng kẹo', 'Xanh biển'], ['Mini', 'Vừa'], 470, 10, 4.7, 77, 0],
  ['b2', 'Balo mini Campus', 'balo', 0, 2, 590000, 790000, ['Be', 'Đen', 'Vàng bơ'], ['Vừa'], 330, 80, 4.5, 40, 1],
  ['w1', 'Ví cầm tay Berry', 'vi', 0, 1, 350000, 0, ['Hồng kẹo', 'Đỏ cherry', 'Tím lilac'], ['Một size'], 760, 7, 4.8, 133, 0],
  ['w2', 'Ví dài Classic Zip', 'vi', 1, 1, 450000, 590000, ['Đen', 'Be', 'Xanh biển'], ['Một size'], 520, 90, 4.6, 61, 0]
];

const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const PRODUCTS = RAW.map(([id, name, cat, b, m, price, compare, colors, sizes, sold, age, rating, reviews, flash], i) => {
  const shape = CATS.find(c => c.slug === cat).shape;
  // tồn kho mẫu cho từng biến thể (màu × size)
  const stock = {};
  colors.forEach((c, ci) => sizes.forEach((s, si) => { stock[c + '|' + s] = (i * 7 + ci * 5 + si * 3) % 11 === 0 ? 0 : ((i + ci * 3 + si * 2) % 14) + 1; }));
  return {
    id, name, cat, shape, slug: slugify(name), brand: BRANDS[(i + b) % BRANDS.length], material: MATERIALS[m], price, compare, colors, sizes, sold, age, rating, reviews, flash: !!flash, stock,
    sku: 'LC-' + id.toUpperCase(),
    desc: `${name} mang màu sắc tươi sáng, form dáng gọn gàng, dễ phối cùng trang phục đi làm, đi học hay dạo phố. Ngăn trong rộng, có ngăn khóa kéo nhỏ để điện thoại, ví và son.`,
    specs: { 'Chất liệu': MATERIALS[m], 'Lót trong': 'Vải polyester', 'Khóa': 'Khóa kim loại mạ vàng', 'Kích thước (Vừa)': '26 × 18 × 10 cm', 'Trọng lượng': '420 g', 'Xuất xứ': 'Việt Nam' },
    care: 'Lau bằng khăn mềm hơi ẩm. Tránh để túi tiếp xúc trực tiếp với nắng gắt và nước trong thời gian dài. Khi không dùng, nhồi giấy bên trong để giữ form và cất trong túi vải đi kèm.'
  };
});

const COUPONS = {
  LUCIA10: { type: 'pct', value: 10, max: 100000, label: 'Giảm 10%, tối đa 100.000₫' },
  GIAM50K: { type: 'cash', value: 50000, min: 500000, label: 'Giảm 50.000₫ cho đơn từ 500.000₫' },
  FREESHIP: { type: 'ship', label: 'Miễn phí vận chuyển' }
};

// 34 tỉnh, thành sau sắp xếp đơn vị hành chính 2025 (bỏ cấp quận/huyện, chỉ còn tỉnh → phường/xã)
const PROVINCES = [
  ['TP Hồ Chí Minh', 'hcm'], ['Hà Nội', 'hn'], ['Đà Nẵng', 'mt'], ['Hải Phòng', 'mb'], ['Cần Thơ', 'mn'], ['Huế', 'mt'],
  ['An Giang', 'mn'], ['Bắc Ninh', 'mb'], ['Cà Mau', 'mn'], ['Cao Bằng', 'mb'], ['Đắk Lắk', 'mt'], ['Điện Biên', 'mb'],
  ['Đồng Nai', 'mn'], ['Đồng Tháp', 'mn'], ['Gia Lai', 'mt'], ['Hà Tĩnh', 'mt'], ['Hưng Yên', 'mb'], ['Khánh Hòa', 'mt'],
  ['Lai Châu', 'mb'], ['Lâm Đồng', 'mt'], ['Lạng Sơn', 'mb'], ['Lào Cai', 'mb'], ['Nghệ An', 'mt'], ['Ninh Bình', 'mb'],
  ['Phú Thọ', 'mb'], ['Quảng Ngãi', 'mt'], ['Quảng Ninh', 'mb'], ['Quảng Trị', 'mt'], ['Sơn La', 'mb'], ['Tây Ninh', 'mn'],
  ['Thái Nguyên', 'mb'], ['Thanh Hóa', 'mt'], ['Tuyên Quang', 'mb'], ['Vĩnh Long', 'mn']
];
// Phí ship mẫu theo vùng (shop đặt kho ở TP HCM). Giai đoạn sau sẽ gọi API GHN/GHTK để tính chính xác.
const SHIP_FEE = { hcm: 20000, mn: 30000, mt: 35000, hn: 35000, mb: 40000 };
const SETTINGS = {
  freeShip: 799000, shopName: 'Lucia Nest', hotline: '0900 000 000', pickup: '',
  // Khoá API thật phải cất ở backend, không để trong trình duyệt. Ở bản xem thử chỉ lưu để thử giao diện.
  carriers: { 'SPX Express': { on: true, token: '', shop: '', test: true }, 'GHN': { on: true, token: '', shop: '', test: true }, 'GHTK': { on: true, token: '', shop: '', test: true }, 'Viettel Post': { on: false, token: '', shop: '', test: true }, 'J&T Express': { on: false, token: '', shop: '', test: true } },
  gateways: { momo: false, zalopay: false, vnpay: false, card: false },
  autoBank: { on: true, provider: 'SePay', key: '' }, ga4: '', gsc: '', migr: 2
};
// Kênh bán. markup: giá kênh = giá web + %; fee: phí sàn (%) để tính lợi nhuận. Kết nối thật cần app được sàn duyệt.
const CHANNELS = [
  { id: 'web', name: 'Website', on: true, connected: true, markup: 0, fee: 0, syncStock: true, syncPrice: true, pull: true },
  { id: 'shopee', name: 'Shopee', on: true, connected: false, markup: 15, fee: 14, syncStock: true, syncPrice: true, pull: true },
  { id: 'tiktok', name: 'TikTok Shop', on: true, connected: false, markup: 12, fee: 10, syncStock: true, syncPrice: true, pull: true },
  { id: 'facebook', name: 'Facebook / Messenger', on: true, connected: false, markup: 0, fee: 0, syncStock: false, syncPrice: false, pull: false },
  { id: 'lazada', name: 'Lazada', on: false, connected: false, markup: 15, fee: 12, syncStock: true, syncPrice: true, pull: true },
  { id: 'offline', name: 'Bán trực tiếp / Zalo', on: true, connected: true, markup: 0, fee: 0, syncStock: false, syncPrice: false, pull: false }
];
const chName = id => (CHANNELS.find(c => c.id === id) || { name: id || 'Website' }).name;
const chPrice = (p, ch) => (p.chPrice && p.chPrice[ch]) || Math.round(p.price * (1 + ((CHANNELS.find(c => c.id === ch) || {}).markup || 0) / 100) / 1000) * 1000;
const PAY_ST = { paid: 'Đã thanh toán', unpaid: 'Chưa thanh toán', cod: 'COD · chờ thu', cod_done: 'COD · đã thu', refunded: 'Đã hoàn tiền' };
const PAY_NAME = { platform: 'Sàn thu hộ', cod: 'COD', bank: 'Chuyển khoản VietQR', momo: 'Ví MoMo', zalopay: 'ZaloPay', vnpay: 'VNPay', card: 'Thẻ quốc tế' };

// Tài khoản nhận tiền mẫu cho VietQR. Đổi thành tài khoản thật của shop trước khi chạy.
const BANK = { bin: '970436', bank: 'Vietcombank', account: '0123456789', owner: 'TEN CHU SHOP' };

const PAGES = {
  'doi-tra': ['Chính sách đổi trả', 'Đổi size, đổi màu miễn phí trong 7 ngày kể từ khi nhận hàng nếu túi còn nguyên tem, chưa qua sử dụng. Hoàn tiền 100% nếu sản phẩm lỗi do nhà sản xuất. Liên hệ hotline hoặc nhắn tin fanpage kèm mã đơn để được hỗ trợ.'],
  'van-chuyen': ['Chính sách giao hàng', 'Giao toàn quốc qua GHN, GHTK, Viettel Post, J&T. Nội thành TP HCM 1–2 ngày, các tỉnh 2–5 ngày. Miễn phí giao hàng cho đơn từ 799.000₫. Được kiểm tra hàng trước khi thanh toán với đơn COD.'],
  'bao-mat': ['Chính sách bảo mật', 'Thông tin cá nhân của khách hàng chỉ dùng để xử lý đơn hàng và chăm sóc khách hàng, không chia sẻ cho bên thứ ba ngoài đơn vị vận chuyển và cổng thanh toán.']
};

const SEO = {
  siteTitle: 'Lucia Nest – Túi xách nữ & đồ xinh tối giản',
  siteDesc: 'Lucia Nest bán túi xách nữ, ví và phụ kiện màu sắc tươi sáng, thiết kế tối giản. Giao toàn quốc, đổi trả 7 ngày, thanh toán COD, VietQR, ví điện tử.',
  domain: 'https://ten-mien-cua-ban.vn'
};
CATS.forEach(c => { c.intro = `Khám phá ${c.name.toLowerCase()} Lucia Nest với nhiều màu sắc tươi sáng, form gọn đẹp, giá tốt. Giao nhanh toàn quốc, đổi trả trong 7 ngày.`; c.seoTitle = ''; c.seoDesc = ''; });

const BLOG = [
  { id: 'b1', slug: '5-cach-phoi-tui-deo-cheo-di-lam', title: '5 cách phối túi đeo chéo đi làm vừa gọn vừa sang', tags: ['Phối đồ'], at: '2026-12-10', author: 'Lucia Nest', published: true, cover: { shape: 'crossbody', color: 'Cam san hô' }, products: ['c1', 'c2', 'c3'],
    excerpt: 'Túi đeo chéo không chỉ dành cho dạo phố. Chọn đúng màu và dây đeo, bạn có thể mang nó đến văn phòng mỗi ngày.',
    body: '## Chọn túi màu trung tính cho ngày thường\nMột chiếc túi màu be hoặc kem phối được với gần như mọi bộ đồ công sở, từ sơ mi trắng đến blazer xám.\n\n## Thêm một điểm nhấn màu sắc\nNgày cần tươi tắn hơn, hãy chọn túi màu cam san hô hoặc xanh biển đi cùng trang phục đơn sắc.\n\n## Dây đeo ngắn cho dáng thanh lịch\nĐiều chỉnh dây để túi nằm ngang hông giúp tổng thể gọn gàng, không bị luộm thuộm.\n\n## Túi nhỏ, đồ vừa đủ\nMang theo điện thoại, ví mỏng, son và thẻ nhân viên là đủ cho một ngày làm việc.\n\n## Đổi túi theo mùa\nMùa lễ hội có thể chọn tông đỏ cherry, mùa hè chọn vàng bơ hoặc mint để thêm sức sống.' },
  { id: 'b2', slug: 'cach-bao-quan-tui-da-pu-ben-dep', title: 'Cách bảo quản túi da PU luôn bền đẹp như mới', tags: ['Mẹo hay'], at: '2026-12-05', author: 'Lucia Nest', published: true, cover: { shape: 'handbag', color: 'Be' }, products: ['x1', 'x2', 'v2'],
    excerpt: 'Vài thói quen nhỏ giúp chiếc túi da PU của bạn giữ form, không bong tróc và luôn sạch sẽ.',
    body: '## Lau sạch sau mỗi lần dùng\nDùng khăn mềm hơi ẩm lau nhẹ bề mặt, sau đó để khô tự nhiên ở nơi thoáng mát.\n\n## Tránh nắng gắt và nước\nÁnh nắng trực tiếp làm da PU nhanh khô và nứt. Gặp mưa, hãy lau khô ngay.\n\n## Nhồi giấy khi cất\nNhồi giấy mềm vào trong túi và cất trong túi vải để giữ form, tránh bụi.' },
  { id: 'b3', slug: 'chon-size-tui-theo-dang-nguoi', title: 'Chọn size túi xách hợp dáng người: mini, vừa hay lớn?', tags: ['Hướng dẫn'], at: '2026-11-28', author: 'Lucia Nest', published: true, cover: { shape: 'tote', color: 'Vàng bơ' }, products: ['t1', 't2', 'v1'],
    excerpt: 'Kích thước túi ảnh hưởng nhiều đến tỷ lệ cơ thể. Đây là cách chọn nhanh theo chiều cao và phong cách.',
    body: '## Người nhỏ nhắn\nTúi mini hoặc size vừa giúp tổng thể cân đối, không bị túi "nuốt" mất dáng.\n\n## Người cao\nTúi tote lớn hoặc túi đeo vai dáng hobo tạo cảm giác thoải mái, phóng khoáng.\n\n## Đi làm cần mang laptop\nChọn tote size lớn có ngăn chống sốc và quai đủ dài để đeo vai.' }
];

const SLIDES = [
  { tag: 'Bộ sưu tập mới', t: 'Rực rỡ như kẹo ngọt', d: 'Những chiếc túi màu cam san hô, kem, caramel cho mùa lễ hội. Giảm đến 25% tuần này.', href: 'c-new', bg: '#ff6f4e', ink: '#fff', shape: 'handbag', color: 'Trắng kem' },
  { tag: 'Bán chạy nhất', t: 'Túi đeo chéo Mini Pop', d: 'Gọn nhẹ vừa đủ điện thoại, ví và son. Hơn 1.200 bạn đã chọn.', href: 'p-tui-deo-cheo-mini-pop', bg: '#f2d3ad', ink: '#2b1d16', shape: 'crossbody', color: 'Cam san hô' },
  { tag: 'Flash sale mỗi ngày', t: 'Giờ vàng giá sốc', d: 'Số lượng có hạn, mỗi khách mua tối đa 2 sản phẩm.', href: 'c-sale', bg: '#b3743d', ink: '#fff', shape: 'shoulder', color: 'Be' }
];

const THEME = { main: '#ff6f4e', accent: '#b3743d', soft: '#f2d3ad', promo: 'Miễn phí giao hàng cho đơn từ 799.000₫ · Nhập LUCIA10 giảm 10% đơn đầu tiên' };

// ---------- Kho hàng: lô nhập, giá vốn FIFO, lịch sử ----------
const INV = { lots: [], ledger: [], receipts: [], inited: false };
const INV_TYPE = { open: 'Tồn đầu kỳ', nhap: 'Nhập hàng', ban: 'Bán hàng', hoan: 'Nhận hàng hoàn', huy: 'Huỷ đơn', dc_tang: 'Kiểm kê tăng', dc_giam: 'Kiểm kê giảm', loi: 'Chuyển sang hàng lỗi', loi_huy: 'Xuất huỷ hàng lỗi', loi_ve: 'Hàng lỗi sửa xong' };
const defCost = p => p.cost || Math.round(p.price * 0.45);
function invLog(p, key, qty, type, ref, cost) { INV.ledger.unshift({ at: Date.now(), pid: p.id, key, qty, after: p.stock[key] || 0, type, ref: ref || '', cost: Math.round(cost || 0) }); if (INV.ledger.length > 3000) INV.ledger.length = 3000; }
function invInit() {
  if (INV.inited) return;
  PRODUCTS.forEach(p => Object.entries(p.stock).forEach(([k, q]) => { if (q > 0) { INV.lots.push({ id: 'DK-' + p.id + '-' + k, pid: p.id, key: k, qty: q, left: q, cost: defCost(p), at: Date.now(), ref: 'Tồn đầu kỳ' }); invLog(p, k, q, 'open', 'Tồn đầu kỳ', defCost(p)); } }));
  INV.inited = true;
}
// Nhập vào kho: tạo một lô mới với giá vốn riêng
function invIn(p, key, qty, cost, type, ref) {
  if (qty <= 0) return;
  INV.lots.push({ id: (ref || 'L') + '-' + p.id + '-' + key + '-' + INV.lots.length, pid: p.id, key, qty, left: qty, cost: Math.round(cost), at: Date.now(), ref: ref || '' });
  p.stock[key] = (p.stock[key] || 0) + qty; invLog(p, key, qty, type, ref, cost);
}
// Xuất kho theo FIFO: lô nhập trước bán trước. Trả về tổng giá vốn của số lượng xuất.
function invOut(p, key, qty, type, ref) {
  let need = qty, cogs = 0;
  INV.lots.filter(l => l.pid === p.id && l.key === key && l.left > 0).sort((a, b) => a.at - b.at).forEach(l => { const take = Math.min(l.left, need); l.left -= take; need -= take; cogs += take * l.cost; });
  if (need > 0) cogs += need * defCost(p);
  p.stock[key] = Math.max(0, (p.stock[key] || 0) - qty); invLog(p, key, -qty, type, ref, cogs / qty);
  return cogs;
}
const lotAvg = (p, key) => { const ls = INV.lots.filter(l => l.pid === p.id && l.key === key && l.left > 0), n = ls.reduce((a, l) => a + l.left, 0); return n ? Math.round(ls.reduce((a, l) => a + l.left * l.cost, 0) / n) : defCost(p); };

// ---------- Lưu dữ liệu Admin ----------
// Luôn lưu một bản trong trình duyệt (localStorage). Khi đã cấu hình Supabase (config.js),
// cloud.js đọc/ghi dữ liệu thật trên máy chủ, bản trong trình duyệt chỉ là bản dự phòng.
const DB_KEY = 'lumi_db';
const replaceArr = (arr, v) => { if (Array.isArray(v)) arr.splice(0, arr.length, ...v); };
const replaceObj = (obj, v) => { if (v && typeof v === 'object') { Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, v); } };
const dbSnapshot = () => ({ channels: CHANNELS, seo: SEO, blog: BLOG, inv: INV, products: PRODUCTS, coupons: COUPONS, pages: PAGES, slides: SLIDES, theme: THEME, brands: BRANDS, cats: CATS, colors: COLORS, bank: BANK, ship: SHIP_FEE, settings: SETTINGS, size_adj: SIZE_ADJ, provinces: PROVINCES });
function saveDB() {
  let ok = true;
  try { localStorage.setItem(DB_KEY, JSON.stringify(dbSnapshot())); } catch (e) { ok = false; }
  if (window.Cloud && Cloud.on) { Cloud.dirty(); return true; }
  return ok;
}
function resetDB() { try { localStorage.removeItem(DB_KEY); } catch (e) {} }
function applyDB(d) {
  d = d || {};
  replaceArr(PRODUCTS, d.products); replaceArr(SLIDES, d.slides); replaceArr(BRANDS, d.brands); replaceArr(CATS, d.cats);
  replaceObj(COUPONS, d.coupons); replaceObj(PAGES, d.pages); replaceObj(THEME, d.theme); replaceObj(COLORS, d.colors);
  replaceObj(BANK, d.bank); replaceObj(SHIP_FEE, d.ship); if (d.settings) Object.assign(SETTINGS, d.settings);
  replaceArr(CHANNELS, d.channels); replaceObj(SEO, d.seo); replaceArr(BLOG, d.blog); replaceObj(INV, d.inv);
  replaceObj(SIZE_ADJ, d.size_adj); replaceArr(PROVINCES, d.provinces);
  if ((SETTINGS.migr || 0) < 2) { SETTINGS.gateways = { momo: false, zalopay: false, vnpay: false, card: false }; SETTINGS.carriers = { 'SPX Express': { on: true, token: '', shop: '', test: true }, ...SETTINGS.carriers }; SETTINGS.autoBank = SETTINGS.autoBank || { on: true, provider: 'SePay', key: '' }; SETTINGS.migr = 2; }
  invInit();
}
(() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(DB_KEY)) || {}; } catch (e) {}
  applyDB(d);
})();
// Xuất kho cho đơn khách đặt trên web khi đã có máy chủ: máy chủ đã giữ hàng cho đơn,
// admin ghi nhận chính thức (trừ tồn, giá vốn FIFO, lịch sử kho) khi mở trang quản trị.
function invTakeOrder(o) {
  if (!o.pending || o.invDone) return;
  o.items.forEach(l => { const p = PRODUCTS.find(x => x.id === l.id); if (p) { l.cogs = invOut(p, l.color + '|' + l.size, l.qty, 'ban', o.code); p.sold = (p.sold || 0) + l.qty; } });
  if (o.coupon && COUPONS[o.coupon]) COUPONS[o.coupon].used = (COUPONS[o.coupon].used || 0) + 1;
  o.invDone = true;
}
