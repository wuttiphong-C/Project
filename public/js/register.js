document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const owner_name = document.getElementById('owner_name')?.value?.trim();
        const mill_id = document.getElementById('mill_id')?.value;
        const username = document.getElementById('username')?.value?.trim();
        const password = document.getElementById('password')?.value || '';

        const isAlphaNum = (v) => /^[A-Za-z0-9]+$/.test(String(v || ''));

        if (!owner_name || !mill_id || !username || !password) {
            window.FormUtils?.showToast?.('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
            return;
        }

        if (String(password).length < 6) {
            window.FormUtils?.showToast?.('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'error');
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
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ owner_name, mill_id: Number(mill_id), username, password })
            });

            const json = await res.json().catch(() => null);
            if (!res.ok) {
                window.FormUtils?.showToast?.(json?.message || 'สมัครไม่สำเร็จ', 'error');
                return;
            }

            window.FormUtils?.showToast?.('สมัครสมาชิกสำเร็จ', 'success');
            setTimeout(() => {
                window.location.href = '/login.html';
            }, 700);
        } catch (err) {
            console.error(err);
            window.FormUtils?.showToast?.('เกิดข้อผิดพลาด โปรดลองใหม่', 'error');
        }
    });
});
