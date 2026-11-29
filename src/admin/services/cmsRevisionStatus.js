export function showRevisionStatus(revision, conflict=false, pathname=location.pathname) {
    const root=document.querySelector('.admin-content') || document.querySelector('.admin-main');
    if (!root || !pathname.startsWith('/admin/dashboard')) return;
    let el=document.getElementById('cms-revision-status');
    if(!el){el=document.createElement('div');el.id='cms-revision-status';el.setAttribute('role','status');el.className='nas-revision-status';root.prepend(el);}
    el.textContent=conflict?'Xung đột dữ liệu. Nội dung đang nhập chưa được lưu. Sao chép nội dung cần giữ, tải lại và đối chiếu trước khi sửa tiếp.':`Phiên bản CMS: ${String(revision || 'chưa xác minh').slice(0,12)}`;
    el.classList.toggle('nas-revision-conflict', conflict);
    if(conflict){const button=document.createElement('button');button.type='button';button.textContent='Tải lại để đối chiếu';button.addEventListener('click',()=>{if(confirm('Bạn đã sao chép nội dung chưa lưu? Tải lại sẽ bỏ thay đổi chưa lưu.')) location.reload();});el.append(button);}
}
