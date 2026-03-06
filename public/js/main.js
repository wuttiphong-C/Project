// Main JavaScript for all pages

// เติม query string ของโรงสี (mill_id/mill_name) ลงในลิงก์ไปหน้า milling.html
// ใช้ตอนผู้ใช้กดปุ่ม “สีข้าว” จากการ์ดโรงสี เพื่อให้หน้าแบบฟอร์มรู้ว่าเลือกโรงสีไหน
function applyMillParamsToLink(link) {
    if (!(link instanceof HTMLAnchorElement)) return;

    const millName = link.getAttribute('data-mill-name');
    const millId = link.getAttribute('data-mill-id');
    const rawHref = link.getAttribute('href');

    if (!rawHref || !millName) return;
    if (!rawHref.includes('milling.html')) return;

    try {
        const url = new URL(rawHref, window.location.origin);
        // mill_id เป็น optional (บางลิงก์อาจมีแค่ชื่อ)
        if (millId) url.searchParams.set('mill_id', millId);
        url.searchParams.set('mill_name', millName);
        // เขียนกลับเป็น path+query เพื่อให้ลิงก์เป็นแบบ relative
        link.setAttribute('href', url.pathname + url.search + url.hash);
    } catch {
        // ignore malformed href
    }
}

// เขียนพารามิเตอร์โรงสีให้ทุกลิงก์ที่มี data-mill-name (มักอยู่ที่หน้า index)
function rewriteAllMillLinks() {
    const millLinks = document.querySelectorAll('a[data-mill-name]');
    millLinks.forEach(applyMillParamsToLink);
}

// ดักคลิกแบบ capture เพื่อ “ประกัน” ว่าทันก่อน browser จะนำทาง
// แก้เคสผู้ใช้คลิกเร็วมาก ๆ ก่อน DOMContentLoaded ทำงาน
document.addEventListener('click', (e) => {
    const el = e.target;
    if (!(el instanceof Element)) return;

    const link = el.closest('a[data-mill-name]');
    if (!(link instanceof HTMLAnchorElement)) return;
    applyMillParamsToLink(link);
}, true);

// ทำอีกรอบตอนโหลดสคริปต์ (best-effort) เพื่อให้ href ถูกตั้งค่าไว้ก่อน
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => rewriteAllMillLinks());
} else {
    rewriteAllMillLinks();
}

// เมนูมือถือ: เปิด/ปิด และปิดอัตโนมัติเมื่อคลิกลิงก์ในเมนู
document.addEventListener('DOMContentLoaded', () => {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            const isOpen = mobileMenu.classList.contains('hidden');
            if (isOpen) {
                mobileMenu.classList.remove('hidden');
                mobileMenuBtn.setAttribute('aria-expanded', 'true');
            } else {
                mobileMenu.classList.add('hidden');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
            }
        });

        // Close menu when a link is clicked
        const links = mobileMenu.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
            });
        });
    }

});

// Toast Notification Utility: แสดงแจ้งเตือนมุมขวาล่าง (success/error)
// ออกแบบให้ใช้ได้ทุกหน้า: ถ้าไม่มี container จะสร้างให้เอง
function showToast(message, type = 'success', duration = 4000) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = type === 'success'
        ? 'fixed bottom-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-pulse'
        : 'fixed bottom-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-pulse';

    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, duration);
}

// แปลงวันที่เป็นรูปแบบ DD/MM/YYYY (ใช้แสดงผลในหน้าเว็บ)
function formatDateToDDMMYYYY(date) {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
}

// แปลงข้อความ DD/MM/YYYY เป็น Date (ใช้ตอนต้องการคำนวณ/เปรียบเทียบวันที่)
function parseDateFromDDMMYYYY(dateString) {
    const [day, month, year] = dateString.split('/');
    return new Date(year, month - 1, day);
}

// ตรวจสอบเบอร์โทรไทยแบบง่าย: 9-10 หลัก (อนุญาตช่องว่าง/ขีด)
function isValidPhoneNumber(phone) {
    const cleaned = phone.replace(/[\s\-]/g, '');
    return /^\d{9,10}$/.test(cleaned);
}

// แสดง error ใต้ฟิลด์ฟอร์ม (พร้อมใส่ class ที่ทำให้ input เป็นสถานะ error)
function showFieldError(fieldId, errorId, message) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(errorId);

    if (field && errorEl) {
        field.classList.add('input-error');
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
    }
}

// ล้าง error ของฟิลด์ (เอา class error ออก + ซ่อนข้อความ)
function clearFieldError(fieldId, errorId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(errorId);

    if (field && errorEl) {
        field.classList.remove('input-error');
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
    }
}

// ผูก event ให้ฟิลด์: เมื่อผู้ใช้พิมพ์/เปลี่ยนค่า ให้ล้าง error ที่เคยขึ้น
function setupFormValidation(formId, validationConfig) {
    const form = document.getElementById(formId);
    if (!form) return;

    // On change, clear errors
    Object.keys(validationConfig).forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('change', () => {
                const errorId = validationConfig[fieldId].errorId;
                clearFieldError(fieldId, errorId);
            });
            field.addEventListener('input', () => {
                const errorId = validationConfig[fieldId].errorId;
                clearFieldError(fieldId, errorId);
            });
        }
    });
}

// ตั้งสถานะปุ่ม submit: disable และสลับข้อความ/สปินเนอร์
// ใช้ร่วมกันหลายฟอร์มที่มี id ชื่อเดียวกัน (btn-text/btn-spinner)
function setButtonLoading(buttonId, isLoading = true) {
    const btn = document.getElementById(buttonId);
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');

    if (btn) {
        btn.disabled = isLoading;
        if (btnText) btnText.style.display = isLoading ? 'none' : 'inline';
        if (btnSpinner) btnSpinner.style.display = isLoading ? 'inline' : 'none';
    }
}

// รวม utility ไว้ที่ window.FormUtils เพื่อให้ไฟล์ JS หน้าอื่นเรียกใช้ได้
window.FormUtils = {
    showToast,
    formatDateToDDMMYYYY,
    parseDateFromDDMMYYYY,
    isValidPhoneNumber,
    showFieldError,
    clearFieldError,
    setupFormValidation,
    setButtonLoading,
};

// Owner session helper (token + owner info) for owner-only pages and API calls
(() => {
    const KEY = 'rice_mill_owner_session_v1';

    const normalize = (value) => (value || '').toString().trim();

    const resolveMillIdFromName = (name) => {
        const raw = normalize(name);
        if (!raw) return null;
        const compact = raw.replace(/\s+/g, '');
        const lower = raw.toLowerCase();

        const map = {
            'โรงสีจังหวัลอยกลาง': 1,
            'โรงสีกลาง': 1,
            'CentralMill': 1,
            'โรงสีเหนือวิลเลจ': 2,
            'โรงสีเหนือ': 2,
            'NorthernMill': 2,
            'โรงสีใต้พรีเมี่ยม': 3,
            'โรงสีใต้': 3,
            'SouthernMill': 3,
        };

        if (map[compact] !== undefined) return map[compact];
        if (raw.includes('กลาง') || lower.includes('central')) return 1;
        if (raw.includes('เหนือ') || lower.includes('north')) return 2;
        if (raw.includes('ใต้') || lower.includes('south')) return 3;
        return null;
    };

    const get = () => {
        if (!window.localStorage) return null;
        try {
            const raw = window.localStorage.getItem(KEY);
            if (!raw) return null;
            const s = JSON.parse(raw);
            if (!s || typeof s !== 'object') return null;
            if (s.exp && Date.now() > Number(s.exp)) {
                window.localStorage.removeItem(KEY);
                return null;
            }
            return s;
        } catch {
            return null;
        }
    };

    const set = (session) => {
        if (!window.localStorage) return;
        window.localStorage.setItem(KEY, JSON.stringify(session || {}));
    };

    const clear = () => {
        if (!window.localStorage) return;
        window.localStorage.removeItem(KEY);
    };

    window.OwnerSession = {
        get,
        set,
        clear,
        resolveMillIdFromName,
    };

    // Auto-redirect if an owner-only page is opened without a session
    try {
        const path = window.location && window.location.pathname ? window.location.pathname : '';
        if (path.startsWith('/owner-')) {
            const s = get();
            if (!s) {
                window.location.href = '/login.html';
            }
        }
    } catch {
        // ignore
    }

    // Attach Authorization header automatically for same-origin /api calls
    try {
        const originalFetch = window.fetch.bind(window);
        window.fetch = (input, init = {}) => {
            const session = get();
            if (!session || !session.token) return originalFetch(input, init);

            let url;
            try {
                url = (typeof input === 'string') ? input : (input && input.url);
            } catch {
                url = null;
            }

            if (typeof url === 'string') {
                // Only attach for same-origin API requests
                const isApiPath = url.startsWith('/api/') || url.startsWith('/api?') || url.includes('/api/');
                if (isApiPath) {
                    const headers = new Headers(init.headers || (input && input.headers) || undefined);
                    if (!headers.has('Authorization')) {
                        headers.set('Authorization', `Bearer ${session.token}`);
                    }
                    return originalFetch(input, { ...init, headers });
                }
            }

            return originalFetch(input, init);
        };
    } catch {
        // ignore
    }
})();

// Local fallback data store (for running as static files without backend/MySQL)
// Owner pages will use this when /api requests fail.
(() => {
    const KEY = 'rice_mill_milling_requests_v1';

    const safeParse = (raw) => {
        try {
            return JSON.parse(raw);
        } catch {
            return null;
        }
    };

    const loadList = () => {
        const raw = window.localStorage ? window.localStorage.getItem(KEY) : null;
        const parsed = raw ? safeParse(raw) : null;
        return Array.isArray(parsed) ? parsed : [];
    };

    const saveList = (rows) => {
        if (!window.localStorage) return;
        window.localStorage.setItem(KEY, JSON.stringify(rows || []));
    };

    const todayPlus = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        d.setHours(0, 0, 0, 0);
        return d.toISOString().slice(0, 10);
    };

    const ensureSeed = () => {
        const existing = loadList();
        if (existing.length > 0) return existing;

        const now = new Date().toISOString();
        const seed = [
            {
                request_id: 1,
                mill_id: 1,
                mill_name: 'Central Mill',
                mill_name_th: 'โรงสีจังหวัลอยกลาง',
                rice_type: 'white_rice',
                customer_name: 'นายสมชาย ใจดี',
                phone: '0812345678',
                address: '123 หมู่ 1 ตำบลตัวอย่าง อำเภอตัวอย่าง',
                sacks: 10,
                dropoff_date: todayPlus(3),
                expected_return_date: todayPlus(5),
                status: 'pending',
                review_status: 'pending_review',
                notes: 'ตัวอย่างข้อมูล',
                created_at: now,
                updated_at: now,
            },
            {
                request_id: 2,
                mill_id: 2,
                mill_name: 'Northern Mill',
                mill_name_th: 'โรงสีเหนือวิลเลจ',
                rice_type: 'brown_rice',
                customer_name: 'นางสาว จันทร์ดี พราว',
                phone: '0893456789',
                address: '456 หมู่ 2 ตำบลตัวอย่าง อำเภอตัวอย่าง',
                sacks: 8,
                dropoff_date: todayPlus(4),
                expected_return_date: todayPlus(6),
                status: 'in_progress',
                review_status: 'reviewed',
                notes: 'ตัวอย่างข้อมูล',
                created_at: now,
                updated_at: now,
            },
            {
                request_id: 3,
                mill_id: 3,
                mill_name: 'Southern Mill',
                mill_name_th: 'โรงสีใต้ พรีเมี่ยม',
                rice_type: 'sticky_rice',
                customer_name: 'นายอานนท์ มั่นคง',
                phone: '0864567890',
                address: '789 หมู่ 3 ตำบลตัวอย่าง อำเภอตัวอย่าง',
                sacks: 12,
                dropoff_date: todayPlus(2),
                expected_return_date: todayPlus(4),
                status: 'completed',
                review_status: 'reviewed',
                notes: 'ตัวอย่างข้อมูล',
                created_at: now,
                updated_at: now,
            },
        ];
        saveList(seed);
        return seed;
    };

    const nextId = (rows) => {
        let maxId = 0;
        for (const r of rows) {
            const id = Number(r && r.request_id);
            if (Number.isFinite(id) && id > maxId) maxId = id;
        }
        return maxId + 1;
    };

    const sortNewestFirst = (rows) => {
        return [...rows].sort((a, b) => {
            const ta = new Date(a?.created_at || 0).getTime();
            const tb = new Date(b?.created_at || 0).getTime();
            return tb - ta;
        });
    };

    const list = ({ limit = 100, offset = 0, millId } = {}) => {
        const seeded = ensureSeed();
        const ordered = sortNewestFirst(seeded);
        const filtered = (millId ? ordered.filter(r => Number(r?.mill_id) === Number(millId)) : ordered);
        const start = Math.max(0, Number(offset) || 0);
        const end = start + (Number(limit) || 100);
        return filtered.slice(start, end);
    };

    const getById = (id) => {
        const seeded = ensureSeed();
        const num = Number(id);

        const row = seeded.find(r => Number(r.request_id) === num) || null;
        if (!row) return null;

        // Enforce per-mill access if session exists
        const sessionMill = window.OwnerSession?.get?.()?.mill_id;
        if (sessionMill && Number(row.mill_id) !== Number(sessionMill)) return null;

        return row;
    };

    const create = (payload) => {
        const rows = loadList();
        const now = new Date().toISOString();
        const id = nextId(rows);
        const row = {
            request_id: id,
            mill_id: payload?.mill_id ? Number(payload.mill_id) : null,
            rice_type: payload?.rice_type || 'white_rice',
            customer_name: payload?.customer_name || '-',
            phone: payload?.phone || '-',
            address: payload?.address || '',
            sacks: Number(payload?.sacks) || 0,
            dropoff_date: payload?.dropoff_date || todayPlus(1),
            expected_return_date: null,
            status: 'pending',
            review_status: 'pending_review',
            notes: payload?.notes || '',
            created_at: now,
            updated_at: now,
        };
        const merged = [row, ...rows];
        saveList(merged);
        return row;
    };

    const update = (id, patch) => {
        const rows = loadList();
        const num = Number(id);
        let updatedRow = null;
        const now = new Date().toISOString();

        const sessionMill = window.OwnerSession?.get?.()?.mill_id;

        const merged = rows.map((r) => {
            if (Number(r.request_id) !== num) return r;

            if (sessionMill && Number(r.mill_id) !== Number(sessionMill)) return r;

            updatedRow = {
                ...r,
                ...patch,
                updated_at: now,
            };
            return updatedRow;
        });

        if (!updatedRow) return null;
        saveList(merged);
        return updatedRow;
    };

    const remove = (id) => {
        const rows = loadList();
        const num = Number(id);
        const sessionMill = window.OwnerSession?.get?.()?.mill_id;
        const before = rows.length;
        const kept = rows.filter(r => {
            if (Number(r.request_id) !== num) return true;
            if (sessionMill && Number(r.mill_id) !== Number(sessionMill)) return true;
            return false;
        });
        saveList(kept);
        return kept.length !== before;
    };

    window.LocalApi = {
        millingRequests: {
            list,
            getById,
            create,
            update,
            delete: remove,
            _loadRaw: loadList,
            _saveRaw: saveList,
            _ensureSeed: ensureSeed,
        }
    };
})();
