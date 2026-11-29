import assert from 'node:assert/strict';
import { getPortfolioItemsPerPage, getPortfolioPage, getPaginationRange } from '../../src/utils/pagination.js';
const items = Array.from({ length: 25 }, (_, i) => ({ id: i+1, categorySlug: i%2 ? 'seo' : 'website' }));
const read = (width, page, category='all', list=items) => getPortfolioPage(list, category, page, getPortfolioItemsPerPage(width));
const tests = [
 ['desktop one row',()=>assert.deepEqual(read(1440,1).items.map(i=>i.id),[1,2,3])],
 ['desktop second page',()=>assert.deepEqual(read(1440,2).items.map(i=>i.id),[4,5,6])],
 ['desktop last page',()=>assert.deepEqual(read(1440,9).items.map(i=>i.id),[25])],
 ['tablet two cards',()=>assert.deepEqual(read(1024,2).items.map(i=>i.id),[3,4])],
 ['769 boundary',()=>assert.equal(read(769,1).items.length,2)],
 ['1025 boundary',()=>assert.equal(read(1025,1).items.length,3)],
 ['mobile native swipe keeps all',()=>{const p=read(768,9);assert.equal(p.items.length,25);assert.equal(p.paginated,false)}],
 ['filter before pagination',()=>assert.deepEqual(read(1440,2,'seo').items.map(i=>i.id),[8,10,12])],
 ['clamp after data deletion',()=>{const p=read(1440,9,'all',items.slice(0,4));assert.equal(p.currentPage,2);assert.equal(p.items[0].id,4)}],
 ['empty filter',()=>{const p=read(1440,4,'not-found');assert.equal(p.totalItems,0);assert.equal(p.currentPage,1);assert.equal(p.totalPages,1);assert.deepEqual(p.items,[])}],
 ['invalid page number',()=>assert.equal(read(1440,-2).currentPage,1)],
 ['bounded numeric buttons',()=>assert.deepEqual(getPaginationRange(20,100),{startPage:18,endPage:22})],
 ['one item needs no pages',()=>assert.equal(read(1440,1,'all',items.slice(0,1)).totalPages,1)],
 ['every project reachable exactly once',()=>assert.deepEqual(Array.from({length:9},(_,i)=>read(1440,i+1).items).flat(),items)],
];
for (const [name,test] of tests) { test(); console.log('PASS',name); }
console.log(`${tests.length}/${tests.length} PASS`);
