/* Owner - Results (dynamic)
   Data source: /api/milling-requests
   Detail: /owner-result-detail.html?id=:id
*/

document.addEventListener('DOMContentLoaded', () => {
  const session = window.OwnerSession?.get?.();
  if (!session || !session.mill_id) {
    window.location.href = '/login.html';
    return;
  }

  const tableBody = document.getElementById('results-rows');
  const emptyState = document.getElementById('results-empty');

  // Escape HTML เพื่อกันข้อความจาก API ทำให้ HTML เพี้ยน/XSS
  const esc = (value) => {
    const str = String(value ?? '');
    return str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  };

  // เลือกชื่อโรงสีสำหรับแสดงในตาราง (รองรับกรณีชื่อไทยใน DB เป็น ???)
  const resolveMillName = (row) => {
    if (!row) return '-';

    const th = String(row.mill_name_th ?? '').trim();
    const en = String(row.mill_name ?? '').trim();
    const id = Number(row.mill_id);

    // Prefer Thai name if it isn't just replacement question marks
    if (th && !/^[?\s]+$/.test(th)) return th;

    // Fallback mapping (matches the home page cards)
    if (id === 1) return 'โรงสีจังหวัลอยกลาง';
    if (id === 2) return 'โรงสีเหนือวิลเลจ';
    if (id === 3) return 'โรงสีใต้ พรีเมี่ยม';

    if (en) return en;
    return '-';
  };

  // แปลงสถานะในระบบให้เป็นข้อความที่แสดงในคอลัมน์ “สถานะ”
  const statusLabel = (row) => {
    if (!row) return 'รอการตรวจสอบ';

    if (row.status === 'cancelled') return 'ยกเลิกแล้ว';
    if (row.status === 'completed') return 'เสร็จสิ้น';

    // Fallback to review_status for non-completed flows
    return row.review_status === 'reviewed' ? 'ตรวจสอบแล้ว' : 'รอการตรวจสอบ';
  };

  // เลือกสีข้อความของลิงก์สถานะ เพื่อให้ผู้ใช้มองออกง่าย
  const statusColorClass = (row) => {
    if (!row) return 'text-slate-700';

    if (row.status === 'cancelled') return 'text-red-600';
    if (row.status === 'completed') return 'text-green-600';

    return row.review_status === 'reviewed' ? 'text-green-600' : 'text-slate-700';
  };

  // แสดงแถว loading ระหว่างรอดึงข้อมูล
  const setLoadingRow = () => {
    if (!tableBody) return;
    tableBody.innerHTML = `
      <tr class="odd:bg-white even:bg-rice-50">
        <td class="border border-slate-300 px-3 py-3 text-center text-gray-500" colspan="4">กำลังโหลดข้อมูล...</td>
      </tr>
    `;
  };

  // render แถวตาราง: ชื่อ-นามสกุล + โรงสี + สถานะ (คลิกไปหน้า detail)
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
        const full = r.customer_name || '-';
        const millName = resolveMillName(r);
        const label = statusLabel(r);
        const color = statusColorClass(r);

        return `
          <tr class="odd:bg-white even:bg-rice-50">
            <td class="border border-slate-300 px-3 py-2">${idx + 1}</td>
            <td class="border border-slate-300 px-3 py-2">${esc(full)}</td>
            <td class="border border-slate-300 px-3 py-2">${esc(millName)}</td>
            <td class="border border-slate-300 px-3 py-2">
              <a href="/owner-result-detail.html?id=${encodeURIComponent(id)}" class="btn-link ${color}">${esc(label)}</a>
            </td>
          </tr>
        `;
      })
      .join('');
  };

  // ดึงรายการจาก API แล้ว render
  const fetchRows = async () => {
    setLoadingRow();

    try {
      const resp = await fetch(`/api/milling-requests?view=results&limit=100&offset=0&mill_id=${encodeURIComponent(session.mill_id)}`);
      const json = await resp.json();

      if (!resp.ok || !json || json.success !== true) {
        throw new Error((json && json.message) || 'ไม่สามารถดึงข้อมูลได้');
      }

      renderRows(json.data);
    } catch (err) {
      console.error(err);

      // Fallback: localStorage when backend/API is not available
      try {
        const localRows = window.LocalApi?.millingRequests?.list({ limit: 100, offset: 0, millId: session.mill_id }) || [];
        renderRows(localRows);
        if (window.FormUtils && typeof window.FormUtils.showToast === 'function') {
          window.FormUtils.showToast(localRows.length ? 'แสดงข้อมูลจากเครื่อง (ออฟไลน์)' : 'ยังไม่มีรายการ', localRows.length ? 'success' : 'error');
        }
        return;
      } catch (e) {
        console.error('Local fallback failed:', e);
      }

      if (tableBody) {
        tableBody.innerHTML = `
          <tr class="odd:bg-white even:bg-rice-50">
            <td class="border border-slate-300 px-3 py-3 text-center text-red-700" colspan="4">เกิดข้อผิดพลาดในการดึงข้อมูล</td>
          </tr>
        `;
      }
      if (emptyState) emptyState.classList.add('hidden');

      if (window.FormUtils && typeof window.FormUtils.showToast === 'function') {
        window.FormUtils.showToast('ดึงข้อมูลไม่สำเร็จ', 'error');
      } else {
        alert('ดึงข้อมูลไม่สำเร็จ');
      }
    }
  };

  fetchRows();
});
