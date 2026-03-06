document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('username')?.value?.trim();
        const password = document.getElementById('password')?.value || '';

        const isAlphaNum = (v) => /^[A-Za-z0-9]+$/.test(String(v || ''));

        if (!username || !password) {
            window.FormUtils?.showToast?.('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
            return;
        }

        if (!isAlphaNum(username)) {
            window.FormUtils?.showToast?.('username ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข', 'error');
            return;
        }

        if (!isAlphaNum(password)) {
            window.FormUtils?.showToast?.('password ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษและตัวเลข', 'error');
            return;
        }

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const json = await res.json().catch(() => null);
            if (!res.ok) {
                // Offline fallback: allow demo login to enable per-mill filtering when DB is unavailable
                const millId = window.OwnerSession?.resolveMillIdFromName?.(username);
                if (res.status === 503 && millId) {
                    const exp = Date.now() + 24 * 60 * 60 * 1000;
                    window.OwnerSession?.set?.({
                        token: `offline-${Date.now()}`,
                        owner_id: 0,
                        owner_name: username,
                        mill_name: username,
                        mill_id: millId,
                        exp,
                        offline: true,
                    });
                    window.FormUtils?.showToast?.('เข้าสู่ระบบแบบออฟไลน์สำเร็จ', 'success');
                    setTimeout(() => {
                        window.location.href = '/owner-dashboard.html';
                    }, 600);
                    return;
                }

                window.FormUtils?.showToast?.(json?.message || 'เข้าสู่ระบบไม่สำเร็จ', 'error');
                return;
            }

            // Save session for owner-only pages and authenticated APIs
            const exp = Date.now() + 24 * 60 * 60 * 1000;
            if (json?.token && json?.data?.mill_id) {
                window.OwnerSession?.set?.({
                    token: json.token,
                    owner_id: json.data.owner_id,
                    owner_name: json.data.owner_name,
                    mill_name: json.data.mill_name,
                    mill_id: json.data.mill_id,
                    exp,
                });
            }

            window.FormUtils?.showToast?.('เข้าสู่ระบบสำเร็จ', 'success');
            setTimeout(() => {
                window.location.href = '/owner-dashboard.html';
            }, 600);
        } catch (err) {
            console.error(err);
            // Offline fallback if network/API unavailable
            const millId = window.OwnerSession?.resolveMillIdFromName?.(username);
            if (millId) {
                const exp = Date.now() + 24 * 60 * 60 * 1000;
                window.OwnerSession?.set?.({
                    token: `offline-${Date.now()}`,
                    owner_id: 0,
                    owner_name: username,
                    mill_name: username,
                    mill_id: millId,
                    exp,
                    offline: true,
                });
                window.FormUtils?.showToast?.('เข้าสู่ระบบแบบออฟไลน์สำเร็จ', 'success');
                setTimeout(() => {
                    window.location.href = '/owner-dashboard.html';
                }, 600);
                return;
            }

            window.FormUtils?.showToast?.('เกิดข้อผิดพลาด โปรดลองใหม่', 'error');
        }
    });

    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', () => {
            window.location.href = '/register.html';
        });
    }
});
