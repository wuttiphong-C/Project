/* Owner - Check Participation (dynamic)
   Data source: /api/milling-requests
   Updates: PUT /api/milling-requests/:id
*/

document.addEventListener('DOMContentLoaded', () => {
  const session = window.OwnerSession?.get?.();
  if (!session || !session.mill_id) {
    window.location.href = '/login.html';
    return;
  }

  const tableBody = document.getElementById('check-rows');
  const emptyState = document.getElementById('check-empty');

  // ตัวช่วยแสดง toast (ใช้ FormUtils ถ้ามี ไม่งั้น fallback เป็น alert)
  const toast = (message, type = 'success') => {
    if (window.FormUtils && typeof window.FormUtils.showToast === 'function') {
      window.FormUtils.showToast(message, type);
      return;
    }
    // Fallback (in case toast container is missing)
    alert(message);
  };

  // Escape HTML เพื่อกัน XSS เวลานำข้อความจาก API มาใส่ใน innerHTML
  const esc = (value) => {
    const str = String(value ?? '');
    return str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  };

  // แปลง review_status ให้เป็นข้อความภาษาไทย
  const reviewLabel = (val) => (val === 'reviewed' ? 'ตรวจสอบแล้ว' : 'รอการตรวจสอบ');

  // เลือกชื่อโรงสีที่ใช้แสดงในตาราง (กันเคสชื่อไทยใน DB เพี้ยนเป็น ???)
  const resolveMillName = (row) => {
    if (!row) return '-';

    const th = String(row.mill_name_th ?? '').trim();
    const en = String(row.mill_name ?? '').trim();
    const id = Number(row.mill_id);

    // If Thai name is present and not just question marks, use it
    if (th && !/^[?\s]+$/.test(th)) return th;

    // Fallback mapping (matches the home page cards)
    if (id === 1) return 'โรงสีจังหวัลอยกลาง';
    if (id === 2) return 'โรงสีเหนือวิลเลจ';
    if (id === 3) return 'โรงสีใต้ พรีเมี่ยม';

    if (en) return en;
    return '-';
  };

  // เลือกสี/กรอบของ badge สถานะ ตาม status และ review_status
  const badgeClass = (row) => {
    if (!row) return 'border border-gray-300 bg-rice-50 text-slate-700';

    if (row.status === 'cancelled') {
      return 'border border-gray-300 bg-rice-50 text-red-700';
    }

    if ((row.review_status ?? 'pending_review') === 'reviewed') {
      return 'border border-green-200 bg-green-50 text-green-800';
    }

    // pending_review
    return 'border border-rice-700 bg-grain-100 text-grain-600';
  };

  // ใส่แถว “กำลังโหลด...” เพื่อให้ผู้ใช้รู้ว่าระบบกำลังดึงข้อมูล
  const setLoadingRow = () => {
    if (!tableBody) return;
    tableBody.innerHTML = `
      <tr class="odd:bg-white even:bg-rice-50">
        <td class="border border-gray-300 px-3 py-3 text-center text-gray-500" colspan="5">กำลังโหลดข้อมูล...</td>
      </tr>
    `;
  };

  // render รายการคำขอเป็นแถวตาราง + ปุ่ม action (รายละเอียด/ยกเลิก/ลบ)
  const renderRows = (rows) => {
    if (!tableBody) return;

    if (!rows || rows.length === 0) {
      tableBody.innerHTML = '';
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');

    tableBody.innerHTML = rows
      .map((r, idx) => {
        const id = r.request_id;
        const name = r.customer_name || '-';
        const millName = resolveMillName(r);
        const cancelled = r.status === 'cancelled';

        const reviewStatus = r.review_status ?? 'pending_review';

        const disabled = cancelled ? 'disabled' : '';
        const rowOpacity = cancelled ? 'opacity-60' : '';

        const statusBadge = `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs ${badgeClass(r)}">${esc(cancelled ? 'ยกเลิกแล้ว' : reviewLabel(reviewStatus))}</span>`;

        const cancelLabel = cancelled ? 'คำขอถูกยกเลิกแล้ว' : 'ยกเลิกคำขอ';

        return `
          <tr class="odd:bg-white even:bg-rice-50 ${rowOpacity}">
            <td class="border border-gray-300 px-3 py-2">${idx + 1}</td>
            <td class="border border-gray-300 px-3 py-2">${esc(name)}</td>
            <td class="border border-gray-300 px-3 py-2">${esc(millName)}</td>
            <td class="border border-gray-300 px-3 py-2">${statusBadge}</td>
            <td class="border border-gray-300 px-3 py-2">
              <div class="flex flex-wrap gap-2">
                <a href="/owner-check-detail.html?id=${id}" class="btn-secondary px-3 py-1 text-xs">รายละเอียด</a>
                <button type="button" data-action="cancel" data-id="${id}" class="btn-primary px-3 py-1 text-xs" ${disabled}>${esc(cancelLabel)}</button>
                <button type="button" data-action="delete" data-id="${id}" class="btn-secondary px-3 py-1 text-xs text-red-700">ลบ</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  };

  // ดึงข้อมูลจาก API แล้ว render ลงตาราง
  const fetchRows = async () => {
    setLoadingRow();

    try {
      const resp = await fetch(`/api/milling-requests?view=check&limit=100&offset=0&mill_id=${encodeURIComponent(session.mill_id)}`);
      const json = await resp.json();

      if (!resp.ok || !json || json.success !== true) {
        throw new Error((json && json.message) || 'ไม่สามารถดึงข้อมูลได้');
      }

      renderRows(json.data);
    } catch (err) {
      console.error(err);

      // Fallback: load from localStorage when backend/API is not available
      try {
        const localRows = window.LocalApi?.millingRequests?.list({ limit: 100, offset: 0, millId: session.mill_id }) || [];
        renderRows(localRows);
        if (!localRows || localRows.length === 0) {
          toast('ยังไม่มีรายการ', 'error');
        }
        return;
      } catch (e) {
        console.error('Local fallback failed:', e);
      }

      if (tableBody) {
        tableBody.innerHTML = `
          <tr class="odd:bg-white even:bg-rice-50">
            <td class="border border-gray-300 px-3 py-3 text-center text-red-700" colspan="5">เกิดข้อผิดพลาดในการดึงข้อมูล</td>
          </tr>
        `;
      }
      toast('ดึงข้อมูลไม่สำเร็จ', 'error');
    }
  };

  // เรียก API เพื่ออัปเดตข้อมูลบางส่วนของคำขอ (PUT)
  const updateRequest = async (id, payload) => {
    try {
      const resp = await fetch(`/api/milling-requests/${id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json || json.success !== true) {
        const message = (json && json.message) || 'อัปเดตไม่สำเร็จ';
        throw new Error(message);
      }

      return json;
    } catch (err) {
      // Fallback: localStorage update
      const updated = window.LocalApi?.millingRequests?.update?.(id, payload);
      if (!updated) throw err;
      return { success: true, data: updated };
    }
  };

  // เรียก API เพื่อลบคำขอ (DELETE)
  const deleteRequest = async (id) => {
    try {
      const resp = await fetch(`/api/milling-requests/${id}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
        }
      );

      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json || json.success !== true) {
        const message = (json && json.message) || 'ลบไม่สำเร็จ';
        throw new Error(message);
      }

      return json;
    } catch (err) {
      // Fallback: localStorage delete
      const ok = window.LocalApi?.millingRequests?.delete?.(id);
      if (!ok) throw err;
      return { success: true };
    }
  };

  // event delegation: คลิกปุ่มในตาราง (ยกเลิก/ลบ) แล้วทำงานตาม data-action
  document.addEventListener('click', async (e) => {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;

    const cancelBtn = el.closest('button[data-action="cancel"]');
    if (cancelBtn) {
      const id = cancelBtn.getAttribute('data-id');
      if (!id) return;

      const ok = confirm('ยืนยันการยกเลิกคำขอนี้?');
      if (!ok) return;

      try {
        cancelBtn.setAttribute('disabled', 'true');
        await updateRequest(id, { status: 'cancelled' });
        toast('ยกเลิกคำขอเรียบร้อย', 'success');
        await fetchRows();
      } catch (err) {
        console.error(err);
        cancelBtn.removeAttribute('disabled');
        toast(err.message || 'ยกเลิกไม่สำเร็จ', 'error');
      }
      return;
    }

    const deleteBtn = el.closest('button[data-action="delete"]');
    if (deleteBtn) {
      const id = deleteBtn.getAttribute('data-id');
      if (!id) return;

      const ok = confirm('ยืนยันการลบคำขอนี้? (ลบแล้วไม่สามารถกู้คืนได้)');
      if (!ok) return;

      try {
        deleteBtn.setAttribute('disabled', 'true');
        await deleteRequest(id);
        toast('ลบคำขอเรียบร้อย', 'success');
        await fetchRows();
      } catch (err) {
        console.error(err);
        deleteBtn.removeAttribute('disabled');
        toast(err.message || 'ลบไม่สำเร็จ', 'error');
      }
    }
  });

  fetchRows();
});
