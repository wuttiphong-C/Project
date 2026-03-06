document.addEventListener('DOMContentLoaded', () => {
    const session = window.OwnerSession?.get?.();
    if (!session || !session.mill_id) {
        window.location.href = '/login.html';
        return;
    }

    // อ่าน id จาก query string เพื่อดึงรายละเอียดรายการนั้น ๆ
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    // ตั้งค่า text ให้ element ตาม id (ถ้าไม่พบ element จะข้าม)
    const setText = (targetId, value) => {
        const el = document.getElementById(targetId);
        if (el) el.textContent = value ?? '-';
    };

    // แปลงวันที่ให้แสดงแบบไทย (dd/mm/yyyy)
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('th-TH', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        } catch {
            return String(dateStr);
        }
    };

    // แปลงสถานะจาก API ให้เป็นข้อความที่แสดงบนหน้า detail
    const statusLabel = (row) => {
        if (!row) return '-';
        if (row.status === 'cancelled') return 'ยกเลิกแล้ว';
        if (row.status === 'completed') return 'เสร็จสิ้น';
        return row.review_status === 'reviewed' ? 'ตรวจสอบแล้ว' : 'รอการตรวจสอบ';
    };

    // ดึงรายละเอียดจาก API แล้วเติมข้อมูลลงหน้า
    const fetchDetail = async () => {
        if (!id) {
            // ไม่มี id ก็แสดงค่าเริ่มต้นไว้ ไม่ต้องยิง API
            setText('announced-by', '-');
            setText('full-name', '-');
            setText('phone', '-');
            setText('sacks', '-');
            setText('inspection-date', '-');
            setText('status', '-');
            return;
        }

        try {
            // GET /api/milling-requests/:id
            const resp = await fetch(`/api/milling-requests/${encodeURIComponent(id)}`);
            const json = await resp.json();

            if (!resp.ok || !json || json.success !== true) {
                throw new Error((json && json.message) || 'ไม่สามารถดึงข้อมูลได้');
            }

            const data = json.data || {};

            // ใส่ค่าลงหน้ารายละเอียด
            setText('announced-by', 'โรงสี');
            setText('full-name', data.customer_name || '-');
            setText('phone', data.phone || '-');
            setText('sacks', data.sacks ?? '-');
            setText('inspection-date', formatDate(data.dropoff_date));
            setText('status', statusLabel(data));
        } catch (err) {
            console.error(err);

            // Fallback: localStorage when backend/API is not available
            try {
                const data = window.LocalApi?.millingRequests?.getById?.(id);
                if (data) {
                    setText('announced-by', 'โรงสี');
                    setText('full-name', data.customer_name || '-');
                    setText('phone', data.phone || '-');
                    setText('sacks', data.sacks ?? '-');
                    setText('inspection-date', formatDate(data.dropoff_date));
                    setText('status', statusLabel(data));
                    if (window.FormUtils && typeof window.FormUtils.showToast === 'function') {
                        window.FormUtils.showToast('แสดงข้อมูลจากเครื่อง (ออฟไลน์)', 'success');
                    }
                    return;
                }
            } catch (e) {
                console.error('Local fallback failed:', e);
            }

            if (window.FormUtils && typeof window.FormUtils.showToast === 'function') {
                window.FormUtils.showToast('ดึงข้อมูลไม่สำเร็จ', 'error');
            } else {
                alert('ดึงข้อมูลไม่สำเร็จ');
            }
        }
    };

    // เริ่มต้นทำงานเมื่อหน้าโหลดเสร็จ
    fetchDetail();
});
