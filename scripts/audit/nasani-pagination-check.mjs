import assert from 'node:assert/strict';
import { pageModel,pageSize,PAGE_SIZES } from '../../src/admin/components/nasaniPagination.js';
import {filterAdminBlogPosts} from '../../src/admin/components/moduleCatalog.js';
const tests=[
 ['Giá trị mẫu 10/20/50/100/200',()=>assert.deepEqual(PAGE_SIZES,[10,20,50,100,200])],
 ['Giá trị sai trở về 10',()=>assert.equal(pageSize('bad'),10)],
 ['Không bản ghi',()=>assert.deepEqual([pageModel(0,99,10).first,pageModel(0,99,10).end],[0,0])],
 ['Một trang',()=>assert.equal(pageModel(9,1,10).last,1)],
 ['Trang cuối 103 mục',()=>assert.deepEqual([pageModel(103,11,10).first,pageModel(103,11,10).end],[101,103])],
 ['Xóa bản ghi cuối trang',()=>assert.equal(pageModel(20,3,10).page,2)],
 ['Chuyển limit',()=>assert.equal(pageModel(103,1,50).last,3)],
 ['Dấu ba chấm ở giữa',()=>assert.deepEqual(pageModel(200,10,10).pages,[1,2,'…',8,9,10,11,12,'…',19,20])],
 ['Trang đầu không có số 0',()=>assert.equal(pageModel(201,-1,10).page,1)],
 ['Lọc không dấu và trạng thái trước phân trang',()=>{const rows=Array.from({length:27},(_,i)=>({title:i%2?'Đánh giá':'Tin tức',status:i%3?'published':'draft'}));const filtered=filterAdminBlogPosts(rows,'danh gia','published');assert.equal(filtered.length,9);assert.equal(pageModel(filtered.length,3,10).page,1);}]
];
for(const [name,test] of tests){test();console.log('PASS:',name);}console.log(`${tests.length}/${tests.length} PASS`);
